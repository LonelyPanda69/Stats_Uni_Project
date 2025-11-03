// server/routes/rapidnfl.js
import express from "express";
import axios from "axios";
import { db } from "../firebase/firebaseAdmin.js";

const router = express.Router();

const RAPID_API_KEY =
  process.env.RAPID_API_KEY ||
  "dcaf562b23msha2bcc8c31a69e2fp1e57d2jsn984f09ffea81";
const BASE_URL = "https://nfl-api-data.p.rapidapi.com";

const RAPID_HEADERS = {
  "x-rapidapi-host": "nfl-api-data.p.rapidapi.com",
  "x-rapidapi-key": RAPID_API_KEY,
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchWithRetry(
  url,
  { params = {} } = {},
  { retries = 3, baseDelay = 600 } = {}
) {
  for (let attempt = 0; ; attempt++) {
    const res = await axios.get(url, {
      headers: RAPID_HEADERS,
      params,
      validateStatus: () => true,
    });
    if (res.status >= 200 && res.status < 300) return res;
    const { status, headers } = res;
    if (
      (status === 429 || (status >= 500 && status < 600)) &&
      attempt < retries
    ) {
      const retryAfter = headers?.["retry-after"];
      const delay = retryAfter
        ? Number(retryAfter) * 1000
        : baseDelay * 2 ** attempt + Math.random() * 300;
      await sleep(delay);
      continue;
    }
    throw new Error(`HTTP ${status} ${url}`);
  }
}

/* =============================================================================
   TEAMS
============================================================================= */
router.get("/update-teams", async (_req, res) => {
  const teamIds = [
    1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21,
    22, 23, 24, 25, 26, 27, 28, 29, 30, 33, 34,
  ];
  const batch = db.batch();
  const stored = [];
  try {
    for (const id of teamIds) {
      try {
        const r = await axios.get(`${BASE_URL}/nfl-team-info/v1/data`, {
          params: { id },
          headers: RAPID_HEADERS,
          validateStatus: () => true,
        });
        const team = r?.data?.team;
        if (!team) continue;

        const basic = {
          id: team.id ?? id,
          abbreviation: team.abbreviation ?? "",
          name: team.name ?? team.displayName ?? "",
          location: team.location ?? "",
          displayName: team.displayName ?? "",
          color: team.color ?? "#000000",
          logo: team.logo ?? "",
          record: team.recordSummary || "N/A",
          divisionStanding: team.standingSummary || "N/A",
          seasonSummary: team.seasonSummary || "N/A",
          updatedAt: Date.now(),
        };
        batch.set(db.collection("nfl_teams").doc(String(basic.id)), basic);
        stored.push(basic.id);
      } catch (e) {
        console.warn(`[teams] ${id} -> ${e.message}`);
      }
    }
    await batch.commit();
    res.json({ message: "NFL team data stored", count: stored.length });
  } catch (error) {
    console.error("Error storing NFL teams:", error.message);
    res.status(500).json({ error: "Failed to update NFL teams" });
  }
});

router.get("/teams", async (_req, res) => {
  try {
    const snap = await db.collection("nfl_teams").get();
    res.json(snap.docs.map((d) => d.data()));
  } catch (e) {
    console.error("read teams:", e.message);
    res.status(500).json({ error: "Failed to read NFL teams" });
  }
});

router.get("/team/:id", async (req, res) => {
  try {
    const r = await axios.get(`${BASE_URL}/nfl-team-info/v1/data`, {
      params: { id: req.params.id },
      headers: RAPID_HEADERS,
    });
    res.json(r.data.team);
  } catch (e) {
    console.error("team info:", e.message);
    res.status(500).json({ error: "Failed to fetch team info" });
  }
});

/* =============================================================================
   TEAM STATS  (nfl_team_stats/{teamId_year})
============================================================================= */

const STATS_COLL = "nfl_team_stats";
const STATS_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

// --- transform helpers for statistics.splits.categories[].stats[] ---
function buildIndexFromCategories(categories = []) {
  const idx = {};
  for (const cat of categories) {
    for (const s of cat.stats || []) {
      if (!s?.name) continue;
      idx[s.name] = s.value;
      if (s.perGameValue != null) idx[`${s.name}__perGame`] = s.perGameValue;
      if (s.rank != null) idx[`${s.name}__rank`] = s.rank;
    }
  }
  return idx;
}

function categoriesToMap(categories = []) {
  const out = {};
  for (const cat of categories) {
    out[cat.name] = {
      displayName: cat.displayName,
      abbreviation: cat.abbreviation,
      stats: (cat.stats || []).map((s) => ({
        key: s.name,
        label: s.displayName,
        value: s.value ?? null,
        displayValue: s.displayValue ?? null,
        perGameValue: s.perGameValue ?? null,
        perGameDisplayValue: s.perGameDisplayValue ?? null,
        rank: s.rank ?? null,
        rankDisplayValue: s.rankDisplayValue ?? null,
        abbr: s.abbreviation ?? null,
        short: s.shortDisplayName ?? null,
        desc: s.description ?? "",
      })),
    };
  }
  return out;
}

function deriveHead(index) {
  const pick = (...keys) => {
    for (const k of keys) if (index[k] != null) return index[k];
    return null;
  };
  return {
    pointsPerGame: pick("totalPointsPerGame", "pointsPerGame"),
    yardsPerGame: pick("yardsPerGame", "netYardsPerGame", "netTotalYards"),
    turnoverDifferential: pick("turnOverDifferential", "turnoverDifferential"),
    thirdDownConvPct: pick("thirdDownConvPct"),
    redzoneTouchdownPct: pick("redzoneTouchdownPct"),
  };
}

async function fetchTeamStatisticsFromApi(teamId, year) {
  const r = await fetchWithRetry(`${BASE_URL}/nfl-team-statistics`, {
    params: { id: teamId, year },
  });
  return r.data;
}

async function readStatsDoc(teamId, year) {
  return db.collection(STATS_COLL).doc(`${teamId}_${year}`).get();
}

async function writeTeamStatsDoc(teamId, year, apiPayload) {
  const categories = apiPayload?.statistics?.splits?.categories || [];
  const index = buildIndexFromCategories(categories);
  const doc = {
    id: Number(teamId),
    year: Number(year),
    updatedAt: Date.now(),
    head: deriveHead(index),
    index,
    categories: categoriesToMap(categories),
    raw: apiPayload,
  };
  await db
    .collection(STATS_COLL)
    .doc(`${teamId}_${year}`)
    .set(doc, { merge: true });
}

// GET /api/nfl/team-stats?id=22&year=2024
router.get("/team-stats", async (req, res) => {
  try {
    const teamId = String(req.query.id || "").trim();
    const year = Number(req.query.year) || new Date().getFullYear();
    const force = String(req.query.refresh || req.query.force || "") === "1";
    if (!teamId) return res.status(400).json({ error: "Missing ?id" });

    const snap = await readStatsDoc(teamId, year);
    const fresh =
      snap.exists &&
      !force &&
      Date.now() - (snap.data()?.updatedAt || 0) < STATS_TTL_MS;

    if (fresh) return res.json(snap.data());

    const api = await fetchTeamStatisticsFromApi(teamId, year);
    await writeTeamStatsDoc(teamId, year, api);
    const after = await readStatsDoc(teamId, year);
    res.json(after.exists ? after.data() : { id: teamId, year, raw: api });
  } catch (e) {
    console.error("team-stats:", e.message);
    res.status(500).json({ error: e.message || "Failed to get team stats" });
  }
});

// POST /api/nfl/team-stats/refresh?id=22&year=2024
router.post("/team-stats/refresh", async (req, res) => {
  try {
    const teamId = String(req.body?.id || req.query?.id || "").trim();
    const year =
      Number(req.body?.year || req.query?.year) || new Date().getFullYear();
    if (!teamId) return res.status(400).json({ error: "Missing team id" });

    const api = await fetchTeamStatisticsFromApi(teamId, year);
    await writeTeamStatsDoc(teamId, year, api);
    const snap = await readStatsDoc(teamId, year);
    res.json(snap.exists ? snap.data() : { id: teamId, year, raw: api });
  } catch (e) {
    console.error("team-stats refresh:", e.message);
    res
      .status(500)
      .json({ error: e.message || "Failed to refresh team stats" });
  }
});

// Optional: GET alias for manual testing in the browser
router.get("/team-stats/refresh", async (req, res) => {
  try {
    const teamId = String(req.query?.id || "").trim();
    const year = Number(req.query?.year) || new Date().getFullYear();
    if (!teamId) return res.status(400).json({ error: "Missing team id" });

    const api = await fetchTeamStatisticsFromApi(teamId, year);
    await writeTeamStatsDoc(teamId, year, api);
    const snap = await readStatsDoc(teamId, year);
    res.json(snap.exists ? snap.data() : { id: teamId, year, raw: api });
  } catch (e) {
    console.error("team-stats GET refresh:", e.message);
    res
      .status(500)
      .json({ error: e.message || "Failed to refresh team stats" });
  }
});

// Batch refresh: POST /api/nfl/update-team-stats?year=2024
router.post("/update-team-stats", async (req, res) => {
  try {
    const year = Number(req.query.year) || new Date().getFullYear();
    const teamsSnap = await db.collection("nfl_teams").get();
    const ids = teamsSnap.docs.map((d) => d.data()?.id).filter(Boolean);

    let ok = 0,
      fail = 0;
    for (const id of ids) {
      try {
        const api = await fetchTeamStatisticsFromApi(id, year);
        await writeTeamStatsDoc(id, year, api);
        ok++;
        await sleep(600);
      } catch (e) {
        console.warn(`[team-stats] ${id} failed: ${e.message}`);
        fail++;
      }
    }
    res.json({ message: "Batch update complete", year, ok, fail });
  } catch (e) {
    console.error("update-team-stats:", e.message);
    res.status(500).json({ error: e.message || "Batch update failed" });
  }
});

export default router;

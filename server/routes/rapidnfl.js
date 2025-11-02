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

// =====================================================================================
// TEAMS (unchanged)
// =====================================================================================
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
    res.json({
      message: "NFL team data successfully stored in Firestore",
      count: stored.length,
    });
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
    res.status(500).json({ error: "Failed to read NFL teams from Firestore" });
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

// =====================================================================================
// LEAGUE LEADERS (new parser for your sample structure)
// =====================================================================================

const LEADERS_TTL_MS = 10 * 60 * 1000;
let LEADERS_MEM = { at: 0, data: null };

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

async function getAllTeamIdsFromFS() {
  const snap = await db.collection("nfl_teams").get();
  const ids = snap.docs.map((d) => d.data()?.id).filter(Boolean);
  return [...new Set(ids.map((x) => String(x)))];
}

async function getAllTeamIdsFallback() {
  try {
    const r = await fetchWithRetry(`${BASE_URL}/nfl-team-listing/v1/data`);
    const list = Array.isArray(r.data) ? r.data : r.data?.teams || [];
    return list.map((t, i) =>
      String(t.id ?? t.teamId ?? t.uid ?? t.slug ?? t.abbrev ?? i + 1)
    );
  } catch {
    // worst-case: all 1..34
    return Array.from({ length: 34 }, (_, i) => String(i + 1));
  }
}

// ---- mapping of API category -> our canonical keys
const CAT_MAP = [
  { id: "passYds", rx: [/^passingYards$/i, /passingLeader/i, /\bpy?ds\b/i] },
  { id: "passTd", rx: [/^passingTouchdowns$/i, /pass.*TD/i] },
  { id: "rushYds", rx: [/^rushingYards$/i, /rushingLeader/i, /\bry?ds\b/i] },
  {
    id: "recvYds",
    rx: [/^receivingYards$/i, /receivingLeader/i, /\brec.*yd/i],
  },
  { id: "receptions", rx: [/^receptions$/i] },
  {
    id: "qbRating",
    rx: [/^quarterbackRating$/i, /\bQBR\b/i, /\bRAT(ING)?\b/i],
  },
  { id: "totalTackles", rx: [/^totalTackles$/i, /\btack/i] },
  { id: "sacks", rx: [/^sacks?$/i] },
  { id: "ints", rx: [/^interceptions?$/i, /\bINTS?\b/i] },
  { id: "rushingTouchdowns", rx: [/^rushingTouchdowns$/i] },
  { id: "receivingTouchdowns", rx: [/^receivingTouchdowns$/i] },
];

// helper: find our canonical id from api category name/abbr
function mapCategory(name = "", abbr = "") {
  const src = `${name} ${abbr}`.trim();
  for (const m of CAT_MAP) {
    if (m.rx.some((re) => re.test(src))) return m.id;
  }
  return null;
}

// The sample you posted looks like: { leaders: { categories: [ { name, abbreviation, leaders: [{displayValue, value, ...}] } ] } }
function flattenFromLeadersObject(json) {
  const out = {};
  const categories = json?.leaders?.categories;
  if (!Array.isArray(categories)) return out;

  for (const c of categories) {
    const ourId = mapCategory(c?.name, c?.abbreviation);
    if (!ourId) continue;

    const entries = Array.isArray(c?.leaders) ? c.leaders : [];
    for (const e of entries) {
      const value = Number(e?.value);
      if (!Number.isFinite(value)) continue;

      const row = {
        // We often don't get athlete identity in this response. Keep the display string for UI.
        name:
          e?.athlete?.displayName || e?.athlete?.name || e?.displayValue || "—",
        teamName:
          e?.athlete?.team?.displayName ||
          e?.athlete?.team?.name ||
          e?.team?.displayName ||
          e?.team?.name ||
          "",
        headshot: e?.athlete?.headshot?.href || e?.athlete?.headshot?.url || "",
        value,
        cat: ourId,
        raw: e?.displayValue || null, // preserves "176/268, 1799 YDS, 10 TD, 5 INT" etc.
      };

      if (!out[ourId]) out[ourId] = [];
      out[ourId].push(row);
    }
  }

  return out;
}

// Keep the older flexible flattener as a fallback (for any other response shapes we might see)
function flattenLoose(json) {
  const groups =
    json?.items ||
    json?.leaders ||
    json?.categories ||
    json?.groups ||
    (Array.isArray(json) ? json : []) ||
    [];

  const out = {};
  const athleteOf = (e) => e?.athlete || e?.player || e?.athl || e || {};

  for (const g of groups) {
    const entries =
      g?.leaders || g?.athletes || g?.items || g?.players || g?.stats || [];
    for (const e of entries) {
      const a = athleteOf(e);
      const info = {
        name: a.displayName || a.fullName || a.name || e?.name || "—",
        teamName:
          a.team?.displayName ||
          a.team?.name ||
          e?.team?.displayName ||
          e?.team?.name ||
          "",
        headshot: a.headshot?.href || a.headshot?.url || e?.headshot || "",
      };

      const fields = [];
      if (e?.stats)
        for (const s of e.stats)
          fields.push({
            k: String(
              s?.name || s?.displayName || s?.abbreviation || ""
            ).toLowerCase(),
            v: s?.value ?? s?.displayValue,
          });
      if (e?.statistics)
        for (const s of e.statistics)
          fields.push({
            k: String(
              s?.name || s?.displayName || s?.abbreviation || ""
            ).toLowerCase(),
            v: s?.value ?? s?.displayValue,
          });
      for (const [k, v] of Object.entries(e)) {
        if (["athlete", "player", "team", "stats", "statistics"].includes(k))
          continue;
        fields.push({ k: String(k).toLowerCase(), v });
      }

      for (const m of CAT_MAP) {
        let best = null;
        for (const f of fields) {
          if (!f.k) continue;
          if (m.rx.some((rx) => rx.test(f.k))) {
            const n = Number(f.v);
            if (Number.isFinite(n) && (best == null || n > best)) best = n;
          }
        }
        if (best != null) {
          if (!out[m.id]) out[m.id] = [];
          out[m.id].push({ ...info, value: best, cat: m.id });
        }
      }
    }
  }
  return out;
}

// Try team-leaders for specific year(s). If empty, we still return {}.
async function fetchTeamLeaderMap(teamId, yearTryList) {
  for (const yr of yearTryList) {
    try {
      const r = await fetchWithRetry(
        `${BASE_URL}/nfl-team-leaders`,
        { params: { id: teamId, year: yr } },
        { retries: 2, baseDelay: 700 }
      );
      const flat1 = flattenFromLeadersObject(r.data);
      if (Object.keys(flat1).length) return flat1;

      // As a safety fallback, run our looser parser too
      const flat2 = flattenLoose(r.data);
      if (Object.keys(flat2).length) return flat2;
    } catch (e) {
      // keep looping through years
      console.warn(`[leaders] team ${teamId} year ${yr} error: ${e.message}`);
    }
  }
  return {};
}

function mergeAndRank(maps) {
  const merged = {};
  for (const m of maps) {
    for (const [k, arr] of Object.entries(m)) {
      merged[k] = (merged[k] || []).concat(arr);
    }
  }

  for (const k of Object.keys(merged)) {
    // de-dupe by name+team, keep max value
    const best = new Map();
    for (const row of merged[k]) {
      const key = `${row.name}::${row.teamName}`;
      const prev = best.get(key);
      if (!prev || row.value > prev.value) best.set(key, row);
    }
    merged[k] = Array.from(best.values())
      .sort((a, b) => b.value - a.value)
      .slice(0, 10);
  }
  return merged;
}

// ----- Firestore cache helpers
const LEADERS_COLL = "nfl_leaders";
async function readLeadersFromFSIfFresh() {
  const meta = await db.collection(LEADERS_COLL).doc("_meta").get();
  const updatedAt = meta.exists ? meta.data().updatedAt : 0;
  if (!updatedAt || Date.now() - updatedAt > LEADERS_TTL_MS) return null;

  const snap = await db.collection(LEADERS_COLL).get();
  const data = {};
  snap.forEach((doc) => {
    if (doc.id === "_meta") return;
    const d = doc.data();
    if (d?.rows) data[doc.id] = d.rows;
  });
  return Object.keys(data).length ? data : null;
}
async function writeLeadersToFS(merged) {
  const batch = db.batch();
  for (const [cat, rows] of Object.entries(merged)) {
    batch.set(
      db.collection(LEADERS_COLL).doc(cat),
      { updatedAt: Date.now(), rows },
      { merge: true }
    );
  }
  batch.set(
    db.collection(LEADERS_COLL).doc("_meta"),
    { updatedAt: Date.now() },
    { merge: true }
  );
  await batch.commit();
}

// ---------- Route (sequential, safe, year-aware)
router.get("/league-leaders", async (req, res) => {
  try {
    const refresh =
      String(req.query.refresh || req.query.force || "").toLowerCase() === "1";
    const yearParam = Number(req.query.year);
    const now = new Date().getFullYear();
    const yearTryList = [
      Number.isFinite(yearParam) ? yearParam : now,
      now - 1,
      2024,
      2023,
    ];

    if (
      !refresh &&
      LEADERS_MEM.data &&
      Date.now() - LEADERS_MEM.at < LEADERS_TTL_MS
    ) {
      return res.json(LEADERS_MEM.data);
    }
    if (!refresh) {
      const fsData = await readLeadersFromFSIfFresh();
      if (fsData) {
        LEADERS_MEM = { at: Date.now(), data: fsData };
        return res.json(fsData);
      }
    }

    // team ids (FS first, fallback list)
    let teamIds = await getAllTeamIdsFromFS();
    if (!teamIds.length) teamIds = await getAllTeamIdsFallback();
    if (!teamIds.length) return res.json({});

    // sequential + small delay to stay under 100/min (Pro)
    const results = [];
    let i = 0;
    for (const id of teamIds) {
      i++;
      try {
        const m = await fetchTeamLeaderMap(id, yearTryList);
        results.push(m);
      } catch (e) {
        console.warn(`[leaders] team ${id} error: ${e.message}`);
        results.push({});
      }
      // 2 requests max per team; 700ms keeps us ~85–90/min worst case
      await sleep(700);
    }

    const merged = mergeAndRank(results);
    await writeLeadersToFS(merged);
    LEADERS_MEM = { at: Date.now(), data: merged };

    console.log(
      `[leaders] year ${yearTryList[0]} (fallback ${yearTryList
        .slice(1)
        .join(", ")}) summary:`,
      Object.keys(merged)
    );
    res.json(merged);
  } catch (e) {
    console.error("league-leaders error:", e);
    res.status(500).json({ error: String(e.message || e) });
  }
});

export default router;

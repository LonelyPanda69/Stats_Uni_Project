import express from "express";
import axios from "axios";
import NodeCache from "node-cache";

const router = express.Router();
const cache = new NodeCache({ stdTTL: 3600 });

// /api/f1/races
router.get("/races", async (req, res) => {
  const season = req.query.season || "current";
  const round = req.query.round; // optional
  const key = `f1_races_${season}_${round || 'all'}`;
  try {
    const hit = cache.get(key);
    if (hit) {
      console.log("[F1] cache hit:", key);
      return res.json(hit);
    }

    const bases = [
      "https://api.jolpi.ca/ergast/f1",
      "https://ergast.com/api/f1",
      "http://ergast.com/api/f1",
    ];
    let data = null;
    let lastError = null;
    for (const base of bases) {
      const path = round
        ? `${base}/${encodeURIComponent(season)}/${encodeURIComponent(round)}/races.json`
        : `${base}/${encodeURIComponent(season)}/races.json`;
      try {
        const r = await axios.get(path, { timeout: 15000, headers: { 'User-Agent': 'StatNerds Server/1.0' } });
        data = r.data;
        break;
      } catch (e) {
        lastError = e;
        console.warn(`[F1] races fetch failed for ${path}:`, e?.response?.status || e.message);
      }
    }
    if (!data) throw lastError || new Error("All upstream requests failed");

    const races = data?.MRData?.RaceTable?.Races || [];
    const payload = {
      season: data?.MRData?.RaceTable?.season || String(season),
      races: races.map((r) => ({
        season: r?.season,
        round: Number(r?.round),
        raceName: r?.raceName,
        date: r?.date,
        time: r?.time || null,
        url: r?.url || null,
        circuit: {
          id: r?.Circuit?.circuitId,
          name: r?.Circuit?.circuitName,
          locality: r?.Circuit?.Location?.locality,
          country: r?.Circuit?.Location?.country,
        },
      })),
    };

    cache.set(key, payload, 600);
    console.log("[F1] races fetched:", season, round || "(all)", `count=${payload.races.length}`);
    res.json(payload);
  } catch (e) {
    console.error("[F1] /races error:", e?.response?.status, e?.response?.data || e.message);
    res.status(500).json({ error: "Failed to fetch F1 races" });
  }
});

router.get("/constructor-standings", async (req, res) => {
  try {
    const season = req.query.season || "current";
    const round = req.query.round; 
    const key = `f1_constructor_standings_${season}_${round || 'all'}`;

    const cached = cache.get(key);
    if (cached) {
      console.log("[F1] cache hit:", key);
      return res.json(cached);
    }

    // firsty priority jolpi api then fallback to Ergast
    const bases = [
      "https://api.jolpi.ca/ergast/f1",
      "https://ergast.com/api/f1",
    ];

    let data = null;
    let lastError = null;
    for (const base of bases) {
      const path = round
        ? `${base}/${encodeURIComponent(season)}/${encodeURIComponent(round)}/constructorStandings.json`
        : `${base}/${encodeURIComponent(season)}/constructorStandings.json`;
      try {
        const r = await axios.get(path, { timeout: 15000, headers: { 'User-Agent': 'StatNerds Server/1.0' } });
        data = r.data;
        break;
      } catch (e) {
        lastError = e;
        console.warn(`[F1] standings fetch failed for ${path}:`, e?.response?.status || e.message);
      }
    }

    if (!data) {
      throw lastError || new Error("All upstream requests failed");
    }
    const lists = data?.MRData?.StandingsTable?.StandingsLists || [];
    const standings = (lists[0]?.ConstructorStandings || []).map((c) => ({
      position: Number(c.position),
      points: Number(c.points),
      wins: Number(c.wins),
      constructorId: c.Constructor?.constructorId,
      name: c.Constructor?.name,
      nationality: c.Constructor?.nationality,
      url: c.Constructor?.url,
    }));

    const payload = {
      season: lists[0]?.season || String(season),
      round: lists[0]?.round || (round ? String(round) : undefined),
      standings,
    };
    cache.set(key, payload, 600); 
    console.log("[F1] standings fetched:", season, round || "(full)", `count=${standings.length}`);
    res.json(payload);
  } catch (e) {
    console.error("[F1] /constructor-standings error:", e?.response?.status, e?.response?.data || e.message);
    res.status(500).json({ error: "Failed to fetch F1 constructor standings" });
  }
});

// /api/f1/teams
router.get("/teams", async (_req, res) => {
  const key = "f1_teams_latest";
  try {
    const hit = cache.get(key);
    if (hit) {
      console.log("[F1] cache hit: ", key);
      return res.json(hit);
    }

    const r = await axios.get("https://api.openf1.org/v1/drivers", {
      params: { session_key: "latest" },
      timeout: 10000,
    });

    const drivers = Array.isArray(r.data) ? r.data : [];
    const map = new Map();
    for (const d of drivers) {
      const name = d?.team_name;
      if (!name) continue;
      if (!map.has(name)) {
        const id = name.toLowerCase().replace(/\s+/g, "_");
        map.set(name, {
          id,
          name,
          team_colour: d?.team_colour || null,
          drivers: [],
        });
      }
      const team = map.get(name);
      team.drivers.push({
        number: d?.driver_number ?? null,
        full_name: d?.full_name ?? null,
        name_acronym: d?.name_acronym ?? null,
      });
    }

    const teams = Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
    const payload = { label: "F1", teams };
    cache.set(key, payload);
    console.log("[F1] cache set: ", key, `(${teams.length} teams)`);
    res.json(payload);
  } catch (e) {
    console.error("[F1] /teams error:", e?.response?.data || e.message);
    res.status(500).json({ error: "Failed to fetch F1 teams" });
  }
});

// /api/f1/teams/:id
router.get("/teams/:id", async (req, res) => {
  const { id } = req.params; // id is team name in lowercase with underscores
  const key = `f1_team_${id}`;
  try {
    const hit = cache.get(key);
    if (hit) {
      console.log("[F1] cache hit: ", key);
      return res.json(hit);
    }

    const teamsHit = cache.get("f1_teams_latest");
    if (teamsHit?.teams?.length) {
      const found = teamsHit.teams.find((t) => String(t.id) === String(id));
      if (found) {
        const payload = { label: "F1", team: found };
        cache.set(key, payload);
        console.log("[F1] team served from teams cache: ", id);
        return res.json(payload);
      }
    }

    // Fallback: fetch drivers and construct the team directly
    const r = await axios.get("https://api.openf1.org/v1/drivers", {
      params: { session_key: "latest" },
      timeout: 10000,
    });

    const drivers = Array.isArray(r.data) ? r.data : [];
    const match = drivers.filter((d) => {
      const teamName = d?.team_name;
      if (!teamName) return false;
      const slug = teamName.toLowerCase().replace(/\s+/g, "_");
      return slug === id;
    });

    if (match.length === 0) {
      return res.status(404).json({ error: "Team not found" });
    }

    const teamName = match[0].team_name;
    const teamColour = match[0]?.team_colour || null;
    const team = {
      id,
      name: teamName,
      team_colour: teamColour,
      drivers: match.map((d) => ({
        number: d?.driver_number ?? null,
        full_name: d?.full_name ?? null,
        first_name: d?.first_name ?? null,
        last_name: d?.last_name ?? null,
        name_acronym: d?.name_acronym ?? null,
        country_code: d?.country_code ?? null,
        headshot_url: d?.headshot_url ?? null,
        broadcast_name: d?.broadcast_name ?? null,
      })),
    };

    const payload = { label: "F1", team };
    cache.set(key, payload);
    console.log("[F1] cache set: ", key);
    res.json(payload);
  } catch (e) {
    console.error("[F1] /teams/:id error:", e?.response?.data || e.message);
    res.status(500).json({ error: "Failed to fetch F1 team" });
  }
});

export default router;

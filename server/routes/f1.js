import express from "express";
import axios from "axios";
import NodeCache from "node-cache";

const router = express.Router();
const cache = new NodeCache({ stdTTL: 3600 });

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

export default router;

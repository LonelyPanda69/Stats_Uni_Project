// server/routes/nfl-league.js
import express from "express";
import { db } from "../firebase/firebaseAdmin.js";

const router = express.Router();
const STATS_COLL = "nfl_team_stats";
const TTL_MS = 10 * 60 * 1000; // 10 min
let MEMO = { at: 0, year: null, data: null };

router.get("/league-stats", async (req, res) => {
  try {
    const year = Number(req.query.year) || new Date().getFullYear();
    if (MEMO.data && MEMO.year === year && Date.now() - MEMO.at < TTL_MS) {
      return res.json(MEMO.data);
    }

    const snap = await db
      .collection(STATS_COLL)
      .where("year", "==", year)
      .get();
    const rows = snap.docs.map((d) => d.data());

    // helper
    const num = (v) => (v == null ? null : Number(v));
    const pick = (h, k) => (h && h[k] != null ? num(h[k]) : null);

    // collect per-team head metrics
    const teams = rows.map((r) => ({
      id: r.id,
      year: r.year,
      pointsPerGame: pick(r.head, "pointsPerGame"),
      yardsPerGame: pick(r.head, "yardsPerGame"),
      thirdDownConvPct: pick(r.head, "thirdDownConvPct"),
      redzoneTouchdownPct: pick(r.head, "redzoneTouchdownPct"),
      turnoverDifferential: pick(r.head, "turnoverDifferential"),
    }));

    // league averages (ignore nulls)
    const avg = (arr) => {
      const v = arr.filter((x) => x != null);
      if (!v.length) return null;
      return Number((v.reduce((a, b) => a + b, 0) / v.length).toFixed(2));
    };

    const league = {
      year,
      averages: {
        pointsPerGame: avg(teams.map((t) => t.pointsPerGame)),
        yardsPerGame: avg(teams.map((t) => t.yardsPerGame)),
        thirdDownConvPct: avg(teams.map((t) => t.thirdDownConvPct)),
        redzoneTouchdownPct: avg(teams.map((t) => t.redzoneTouchdownPct)),
        turnoverDifferential: avg(teams.map((t) => t.turnoverDifferential)),
      },
      top: {
        offense_ppg: teams
          .filter((t) => t.pointsPerGame != null)
          .sort((a, b) => b.pointsPerGame - a.pointsPerGame)
          .slice(0, 5),
        yards_per_game: teams
          .filter((t) => t.yardsPerGame != null)
          .sort((a, b) => b.yardsPerGame - a.yardsPerGame)
          .slice(0, 5),
        third_down_pct: teams
          .filter((t) => t.thirdDownConvPct != null)
          .sort((a, b) => b.thirdDownConvPct - a.thirdDownConvPct)
          .slice(0, 5),
        redzone_td_pct: teams
          .filter((t) => t.redzoneTouchdownPct != null)
          .sort((a, b) => b.redzoneTouchdownPct - a.redzoneTouchdownPct)
          .slice(0, 5),
        turnover_diff_best: teams
          .filter((t) => t.turnoverDifferential != null)
          .sort((a, b) => b.turnoverDifferential - a.turnoverDifferential)
          .slice(0, 5),
        turnover_diff_worst: teams
          .filter((t) => t.turnoverDifferential != null)
          .sort((a, b) => a.turnoverDifferential - b.turnoverDifferential)
          .slice(0, 5),
      },
    };

    MEMO = { at: Date.now(), year, data: league };
    res.json(league);
  } catch (e) {
    console.error("league-stats:", e.message);
    res.status(500).json({ error: "Failed to compute league stats" });
  }
});

export default router;

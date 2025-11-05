import express from "express";
import axios from "axios";
import NodeCache from "node-cache";

const router = express.Router();
const cache = new NodeCache({ stdTTL: 3600 });

const NBA_API_KEY =
  process.env.NBA_API_KEY || "7cf865ba57a229c95f31ec91b2272920";

// API-NBA client
const api = axios.create({
  baseURL: "https://v2.nba.api-sports.io",
  headers: {
    "x-rapidapi-key": NBA_API_KEY,
    "x-rapidapi-host": "v2.nba.api-sports.io",
  },
});

const cacheGetOrSet = async (key, fetcher) => {
  const hit = cache.get(key);
  if (hit) {
    console.log(`[NBA] cache hit: ${key}`);
    return hit;
  }
  const data = await fetcher();
  cache.set(key, data);
  console.log(`[NBA] cache set: ${key}`);
  return data;
};

// Health
router.get("/", (_req, res) => res.json({ ok: true, src: "API-NBA" }));

//TEAMS
router.get("/teams", async (req, res) => {
  const includeIntl =
    String(req.query.includeIntl || "false").toLowerCase() === "true";

  try {
    const data = await cacheGetOrSet(
      `nba_teams_standard_${includeIntl}`,
      async () => {
        const resp = await api.get("/teams", {
          params: { league: "standard" },
        });
        const raw = resp.data?.response || [];
        const filtered = includeIntl
          ? raw
          : raw.filter(
              (t) =>
                t?.nbaFranchise === true && t?.leagues?.standard?.conference
            );

        const teams = filtered
          .map((t) => ({
            id: t.id,
            name: t.name,
            code: t.code,
            city: t.city,
            conference: t.leagues?.standard?.conference ?? null,
            division: t.leagues?.standard?.division ?? null,
            logo: t.logo || "",
          }))
          .sort(
            (a, b) =>
              (a.city || "").localeCompare(b.city || "") ||
              a.name.localeCompare(b.name)
          );

        return { label: "NBA", league: "standard", teams };
      }
    );

    res.json(data);
  } catch (e) {
    console.error("NBA /teams error:", e?.response?.data || e.message);
    res.status(500).json({ error: "Failed to fetch NBA teams" });
  }
});

router.get("/teams/:id", async (req, res) => {
  const { id } = req.params;
  try {
    const data = await cacheGetOrSet(`nba_team_${id}`, async () => {
      const resp = await api.get("/teams", {
        params: { id, league: "standard" },
      });
      const t = (resp.data?.response || [])[0];
      if (!t) return null;
      return {
        label: "NBA",
        team: {
          id: t.id,
          name: t.name,
          code: t.code,
          city: t.city,
          conference: t.leagues?.standard?.conference ?? null,
          division: t.leagues?.standard?.division ?? null,
          logo: t.logo || "",
        },
      };
    });
    if (!data) return res.status(404).json({ error: "Team not found" });
    res.json(data);
  } catch (e) {
    console.error("NBA /teams/:id error:", e?.response?.data || e.message);
    res.status(500).json({ error: "Failed to fetch NBA team" });
  }
});

// GAMES
router.get("/games", async (req, res) => {
  const { season, league = "standard", onlyFinal } = req.query;

  const key = `nba_games_${season}_${league}_${onlyFinal ? "final" : "all"}`;

  try {
    const data = await cacheGetOrSet(key, async () => {
      let all = [];
      let page = 1;
      let hasMore = true;

      while (hasMore) {
        const resp = await api.get("/games", {
          params: { league, season, page },
        });
        const chunk = resp.data?.response || [];
        all.push(...chunk);
        hasMore = chunk.length === 100 && page < 5;
        page++;
      }

      if (String(onlyFinal).toLowerCase() === "true") {
        all = all.filter((g) => {
          const status = `${g.status?.long || ""} ${
            g.status?.short || ""
          }`.toLowerCase();
          return /final|finished|ft/.test(status);
        });
      }

      return { response: all };
    });

    res.json(data);
  } catch (e) {
    console.error("NBA /games error:", e?.message);
    res.status(500).json({ error: "Failed to fetch NBA games" });
  }
});

// leaderboard
router.get("/standings", async (req, res) => {
  const { season, conference, division, league = "standard", team } = req.query;
  if (!season)
    return res.status(400).json({ error: "season (YYYY) is required" });
  try {
    const data = await cacheGetOrSet(
      `nba_standings_${league}_${season}_${conference || "all"}_${
        division || "all"
      }_${team || "all"}`,
      async () => {
        const resp = await api.get("/standings", {
          params: { league, season, conference, division, team },
        });
        return resp.data;
      }
    );
    res.json(data);
  } catch (e) {
    console.error("NBA /standings error:", e?.response?.data || e.message);
    res.status(500).json({ error: "Failed to fetch NBA standings" });
  }
});

// Team Summary
router.get("/teams/:id/summary", async (req, res) => {
  const { id } = req.params;
  const season = req.query.season || 2025;

  try {
    console.log(`[NBA] Fetching summary for team ${id}, season ${season}`);

    const data = await cacheGetOrSet(
      `nba_team_summary_${id}_${season}`,
      async () => {
        const [teamResp, standingsResp, statsResp, gamesResp] =
          await Promise.all([
            api.get("/teams", { params: { id, league: "standard" } }),
            api.get("/standings", {
              params: { league: "standard", season, team: id },
            }),
            api.get("/teams/statistics", { params: { season, id } }),
            api.get("/games", {
              params: { season, team: id, league: "standard" },
            }),
          ]);

        const team = (teamResp.data?.response || [])[0] || null;
        const standing = (standingsResp.data?.response || [])[0] || null;
        const rawStats = (statsResp.data?.response || [])[0] || null;
        const games = gamesResp.data?.response || [] || [];

        const recent = [...games]
          .sort((a, b) => new Date(b.date.start) - new Date(a.date.start))
          .slice(0, 5);

        // This calculates per-game stats from season totals
        let stats = null;
        if (rawStats && rawStats.games) {
          const gamesPlayed = rawStats.games || 1;
          stats = {
            points: rawStats.points
              ? (rawStats.points / gamesPlayed).toFixed(1)
              : null,
            assists: rawStats.assists
              ? (rawStats.assists / gamesPlayed).toFixed(1)
              : null,
            rebounds: rawStats.totReb
              ? (rawStats.totReb / gamesPlayed).toFixed(1)
              : null,
            fgp: rawStats.fgp || null,
            tpp: rawStats.tpp || null,
            ftp: rawStats.ftp || null,
            steals: rawStats.steals
              ? (rawStats.steals / gamesPlayed).toFixed(1)
              : null,
            blocks: rawStats.blocks
              ? (rawStats.blocks / gamesPlayed).toFixed(1)
              : null,
            turnovers: rawStats.turnovers
              ? (rawStats.turnovers / gamesPlayed).toFixed(1)
              : null,
            fastBreakPoints: rawStats.fastBreakPoints
              ? (rawStats.fastBreakPoints / gamesPlayed).toFixed(1)
              : null,
            pointsInPaint: rawStats.pointsInPaint
              ? (rawStats.pointsInPaint / gamesPlayed).toFixed(1)
              : null,
            secondChancePoints: rawStats.secondChancePoints
              ? (rawStats.secondChancePoints / gamesPlayed).toFixed(1)
              : null,
          };
        }

        return {
          season: Number(season),
          team: team && {
            id: team.id,
            name: team.name,
            code: team.code,
            city: team.city,
            conference: team.leagues?.standard?.conference ?? null,
            division: team.leagues?.standard?.division ?? null,
            logo: team.logo || "",
            nbaFranchise: team.nbaFranchise ?? true,
          },
          standings: standing && {
            conference: standing?.conference?.name || null,
            conferenceRank: standing?.conference?.rank ?? null,
            division: standing?.division?.name || null,
            divisionRank: standing?.division?.rank ?? null,
            wins: standing?.win?.total ?? null,
            losses: standing?.loss?.total ?? null,
            winPct: standing?.win?.percentage ?? null,
            gamesPlayed: standing?.game?.played ?? null,
            streak: standing?.streak ?? null,
            home:
              standing?.win?.home != null && standing?.loss?.home != null
                ? { w: standing.win.home, l: standing.loss.home }
                : null,
            away:
              standing?.win?.away != null && standing?.loss?.away != null
                ? { w: standing.win.away, l: standing.loss.away }
                : null,
          },
          stats: stats,
          recentGames: recent.map((g) => ({
            id: g.id,
            date: g.date?.start,
            status: g.status?.long || g.status?.short,
            home: {
              id: g.teams?.home?.id,
              name: g.teams?.home?.name,
              code: g.teams?.home?.code,
              logo: g.teams?.home?.logo,
              score: g.scores?.home?.points,
            },
            away: {
              id: g.teams?.away?.id,
              name: g.teams?.away?.name,
              code: g.teams?.away?.code,
              logo: g.teams?.away?.logo,
              score: g.scores?.away?.points,
            },
          })),
        };
      }
    );

    if (!data?.team) return res.status(404).json({ error: "Team not found" });
    res.json(data);
  } catch (e) {
    console.error(
      "NBA /teams/:id/summary error:",
      e?.response?.data || e.message
    );
    res.status(500).json({ error: "Failed to fetch team summary" });
  }
});

export default router;

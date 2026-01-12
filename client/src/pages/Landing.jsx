/**
 * Landing
 */

import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import React, { useState, useEffect, useMemo, useRef } from "react";
import { getApiUrl } from "../lib/api.js";
import { getAflUpcomingGames, getAflStandings } from "../adapters/aflAdapter.js";

/* ========== Small UI atoms ========== */
function SectionTitle({ children }) {
  return <h2 className="text-lg font-bold mb-2">{children}</h2>;
}

function CardShell({ children, pad = true, className = "" }) {
  return (
    <div
      className={`rounded-2xl ${pad ? "p-4" : ""} ${className}`}
      style={{ background: "var(--panel)", border: "1px solid var(--line)" }}
    >
      {children}
    </div>
  );
}

// helper to build team url from stored prefs
function buildTeamPath({ sport, teamId, teamName }) {
  const id = teamId ?? teamName;
  if (!sport || !id) return null;
  switch ((sport || "").toLowerCase()) {
    case "nfl":
      return `/nfl/team/${encodeURIComponent(id)}`;
    case "nba":
      return `/nba/${encodeURIComponent(id)}`;
    case "afl":
      return `/afl/team/${encodeURIComponent(id)}`;
    case "f1":
      return `/f1/team/${encodeURIComponent(id)}`;
    default:
      return null;
  }
}

function PlaceholderRow({ height = 64, lines = 2 }) {
  return (
    <div className="mb-3">
      <div
        className="rounded-2xl overflow-hidden"
        style={{ background: "var(--panel)", border: "1px solid var(--line)" }}
      >
        <div className="flex items-center gap-3 p-3" style={{ height }}>
          <div
            className="w-10 h-10 rounded-md"
            style={{ background: "var(--card)" }}
          />
          <div className="flex-1">
            {Array.from({ length: lines }).map((_, i) => (
              <div
                key={i}
                className="h-3 mb-2 rounded"
                style={{ background: "var(--card)" }}
              />
            ))}
          </div>
          <div
            className="w-12 h-6 rounded"
            style={{ background: "var(--card)" }}
          />
        </div>
      </div>
    </div>
  );
}

/* ========== NFL helpers (existing) ========== */
const NFL_API = "https://nfl-api-data.p.rapidapi.com";
const RAPID_HEADERS = {
  "x-rapidapi-host": "nfl-api-data.p.rapidapi.com",
  "x-rapidapi-key": "dcaf562b23msha2bcc8c31a69e2fp1e57d2jsn984f09ffea81",
};

async function fetchScoreboardWeek(year, type, week) {
  const res = await fetch(
    `${NFL_API}/nfl-scoreboard-week-type?year=${encodeURIComponent(
      year
    )}&type=${encodeURIComponent(type)}&week=${encodeURIComponent(week)}`,
    { headers: RAPID_HEADERS }
  );
  if (!res.ok) return { events: [], meta: { year, type, week } };
  const j = await res.json();
  const events = j?.events || j?.items || j?.games || [];
  return { events, meta: { year, type, week } };
}

function getEventStart(ev) {
  const comp = ev?.competitions?.[0] || {};
  const iso = ev?.date || comp?.date || ev?.startDate || ev?.startTime || null;
  return iso ? new Date(iso) : null;
}

function normaliseGames(raw) {
  const unwrap = (v) => {
    if (v == null) return null;
    if (typeof v === "object") {
      if ("value" in v && v.value != null) return String(v.value);
      if ("displayValue" in v && v.displayValue != null)
        return String(v.displayValue);
      const maybeNum = Number(v);
      if (!Number.isNaN(maybeNum)) return String(maybeNum);
      return null;
    }
    return String(v);
  };

  const readScore = (comp) => {
    if (!comp) return "";
    let s =
      unwrap(comp.score) ??
      unwrap(comp.team?.score) ??
      unwrap(comp.points) ??
      unwrap(comp.total);
    if ((s == null || s === "") && Array.isArray(comp.linescores)) {
      const sum = comp.linescores.reduce((acc, ls) => {
        const v =
          unwrap(ls?.value) ?? unwrap(ls?.displayValue) ?? unwrap(ls?.score);
        const n = Number(v);
        return acc + (Number.isFinite(n) ? n : 0);
      }, 0);
      s = String(sum);
    }
    return s ?? "";
  };

  return raw.map((g) => {
    const comp = g?.competitions?.[0] || {};
    const competitors = comp?.competitors || [];
    const home =
      competitors.find((c) => c.homeAway === "home") || g?.homeTeam || {};
    const away =
      competitors.find((c) => c.homeAway === "away") || g?.awayTeam || {};

    const homeName =
      home?.team?.displayName || home?.displayName || home?.name || "Home";
    const awayName =
      away?.team?.displayName || away?.displayName || away?.name || "Away";

    const homeScore = readScore(home);
    const awayScore = readScore(away);

    const status =
      g?.status?.type?.name ||
      comp?.status?.type?.name ||
      g?.status ||
      (comp?.status?.type?.state === "in" ? "inprogress" : "scheduled");
    const start = g?.date || comp?.date || g?.startDate || g?.startTime || null;

    return {
      id:
        g?.id || g?.uid || `${homeName}-${awayName}-${start || Math.random()}`,
      homeName,
      awayName,
      homeScore: homeScore === undefined ? "" : String(homeScore),
      awayScore: awayScore === undefined ? "" : String(awayScore),
      status: String(status || "").toLowerCase(),
      start,
    };
  });
}

async function findLatestWeekWithGames(preferredYear) {
  const combos = [];
  for (let w = 22; w >= 1; w--)
    combos.push({ year: preferredYear, type: 2, week: w });
  for (let w = 5; w >= 1; w--)
    combos.push({ year: preferredYear, type: 3, week: w });
  for (let w = 22; w >= 1; w--)
    combos.push({ year: preferredYear - 1, type: 2, week: w });

  for (const c of combos) {
    const { events, meta } = await fetchScoreboardWeek(c.year, c.type, c.week);
    if (!Array.isArray(events) || !events.length) continue;
    const starts = events
      .map(getEventStart)
      .filter(Boolean)
      .sort((a, b) => a - b);
    if (!starts.length || starts[0] > new Date()) continue;
    return { games: normaliseGames(events), meta };
  }
  return { games: [], meta: null };
}

/* ========== Small display bits ========== */
function RecentGameRow({ g }) {
  const when =
    g.status === "scheduled"
      ? new Date(g.start).toLocaleString()
      : (g.status || "").toUpperCase();
  return (
    <div style={{ padding: "8px 0", borderBottom: "1px solid #222" }}>
      <div style={{ fontSize: 12, opacity: 0.7, marginBottom: 4 }}>{when}</div>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
        <div style={{ flex: 1, textAlign: "right" }}>
          <strong>{g.awayName}</strong>{" "}
          {g.awayScore !== "" && <span>({g.awayScore})</span>}
        </div>
        <div style={{ width: 18, textAlign: "center" }}>@</div>
        <div style={{ flex: 1 }}>
          <strong>{g.homeName}</strong>{" "}
          {g.homeScore !== "" && <span>({g.homeScore})</span>}
        </div>
      </div>
    </div>
  );
}

function WinnerRow({ title, team, value, suffix = "" }) {
  return (
    <CardShell className="mb-3">
      <div className="text-xs mb-2" style={{ color: "var(--muted)" }}>
        {title}
      </div>
      <div className="flex items-center gap-3">
        {team?.logo ? (
          <img
            src={team.logo}
            alt={team.name}
            className="w-8 h-8 object-contain rounded"
          />
        ) : (
          <div
            className="w-8 h-8 rounded"
            style={{ background: team?.color ? `#${team.color}` : "#222" }}
          />
        )}
        <div className="flex-1">
          <div className="font-semibold">{team?.name || "—"}</div>
          <div className="text-xs" style={{ color: "var(--muted)" }}>
            {value != null ? `${value}${suffix}` : "—"}
          </div>
        </div>
      </div>
    </CardShell>
  );
}

/* ========== Page ========== */
export default function Landing() {
  const { user, prefTeam, prefTeamName, prefSport, prefTeamId } = useAuth();
  const myTeamHref = buildTeamPath({
    sport: prefSport,
    teamId: prefTeamId,
    teamName: prefTeamName || prefTeam, // backward compat
  });
  const [search, setSearch] = useState("");
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const titleRef = useRef(null);

  // News feed
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        setLoading(true);
        const res = await fetch(getApiUrl("/api/news"));
        const data = res.ok ? await res.json() : { articles: [] };
        if (!alive) return;
        setArticles(data.articles || []);
      } catch (err) {
        console.error("Error fetching news: ", err);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [prefSport, prefTeamId]);

  const filteredArticles = useMemo(() => {
    if (!search) return articles;
    return articles.filter((a) =>
      a.title?.toLowerCase().includes(search.toLowerCase())
    );
  }, [articles, search]);

  /* ---------- Left: Recent Results (NFL, 2 only) ---------- */
  const [recent, setRecent] = useState({ games: [], meta: null, err: "" });

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        let yearGuess = new Date().getFullYear();
        try {
          const wlRes = await fetch(`${NFL_API}/nfl-whitelist`, {
            headers: RAPID_HEADERS,
          });
          if (wlRes.ok) {
            const wl = await wlRes.json();
            yearGuess =
              Number(wl?.current?.year) ||
              Number(wl?.year) ||
              Number(wl?.seasonYear) ||
              yearGuess;
          }
        } catch {}
        const found = await findLatestWeekWithGames(yearGuess);
        if (!alive) return;
        if (found.games.length === 0) {
          setRecent({ games: [], meta: null, err: "No recent games found." });
        } else {
          setRecent({ games: found.games, meta: found.meta, err: "" });
        }
      } catch (e) {
        if (alive)
          setRecent({
            games: [],
            meta: null,
            err: e.message || "Failed to load games",
          });
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  /* ---------- Right: NFL winners per category (names + logos) ---------- */
  const [league, setLeague] = useState(null);
  const [leagueErr, setLeagueErr] = useState("");
  const [teamMap, setTeamMap] = useState({});

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        setLeagueErr("");
        const r = await fetch(
          getApiUrl(`/api/nfl/league-stats?year=${new Date().getFullYear()}`)
        );
        if (!r.ok) throw new Error(`league-stats HTTP ${r.status}`);
        const j = await r.json();
        if (!alive) return;
        setLeague(j || null);
      } catch (e) {
        if (alive) setLeagueErr(e.message || "Failed to load league snapshot");
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const r = await fetch(getApiUrl(`/api/nfl/teams`));
        if (!r.ok) throw new Error(`teams HTTP ${r.status}`);
        const j = await r.json();
        const m = {};
        (j?.teams || j || []).forEach((t) => {
          const id = String(t.id ?? t.teamId ?? "").trim();
          const abbr = String(t.abbreviation ?? t.abbrev ?? "")
            .trim()
            .toUpperCase();
          const name =
            t.displayName ||
            t.name ||
            t.nickname ||
            t.fullName ||
            abbr ||
            id ||
            "Team";
          const logo = t.logo || t.logos?.[0]?.href || t.teamLogo || null;
          if (id) m[id] = { name, logo };
          if (abbr) m[abbr] = { name, logo };
        });
        if (!alive) return;
        setTeamMap(m);
      } catch {
        if (!alive) return;
        setTeamMap({});
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  function pickBest(rows, valueKey) {
    if (!Array.isArray(rows) || rows.length === 0) return null;
    const best = rows.reduce((a, b) => {
      const av = Number(a?.[valueKey]);
      const bv = Number(b?.[valueKey]);
      return Number.isFinite(bv) && (!Number.isFinite(av) || bv > av) ? b : a;
    }, rows[0]);

    const rowName =
      best?.team?.displayName ||
      best?.team?.name ||
      best?.displayName ||
      best?.name ||
      null;
    const rowLogo =
      best?.team?.logo || best?.team?.logos?.[0]?.href || best?.logo || null;
    const id = String(best?.team?.id ?? best?.teamId ?? best?.id ?? "").trim();
    const abbr = String(best?.team?.abbreviation ?? best?.abbreviation ?? "")
      .trim()
      .toUpperCase();

    const byId = id && teamMap[id] ? teamMap[id] : null;
    const byAbbr = !byId && abbr && teamMap[abbr] ? teamMap[abbr] : null;
    const meta = byId || byAbbr || { name: rowName, logo: rowLogo };

    return {
      team: {
        name: meta?.name || rowName || "—",
        logo: meta?.logo || rowLogo || null,
      },
      value: best?.[valueKey],
    };
  }

  /* ---------- F1: schedule + top teams by WINS ---------- */
  const [f1Schedule, setF1Schedule] = useState([]); // next 2 races
  const [f1TopWins, setF1TopWins] = useState([]); // top 3 by wins (with colour if available)
  const [f1TeamsMeta, setF1TeamsMeta] = useState([]); // for team_colour

  // --- NBA Top-3 by Wins ---
  const [nbaTop, setNbaTop] = useState({ rows: [], err: "", loading: true });
  const NBA_SEASON = 2025; // adjust if you want to drive from elsewhere

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        setNbaTop((s) => ({ ...s, loading: true, err: "" }));

        const [tRes, sRes] = await Promise.all([
          fetch(getApiUrl(`/api/nba/teams`)),
          fetch(
            getApiUrl(`/api/nba/standings?season=${NBA_SEASON}&league=standard`)
          ),
        ]);

        if (!tRes.ok) throw new Error(`NBA teams HTTP ${tRes.status}`);
        if (!sRes.ok) throw new Error(`NBA standings HTTP ${sRes.status}`);

        const tJson = await tRes.json();
        const sJson = await sRes.json();

        // Map team id -> { name, logo }
        const teamMeta = new Map(
          (tJson?.teams || []).map((t) => [
            t.id,
            { name: t.name, logo: t.logo },
          ])
        );

        // Normalize standings rows
        const rows = (sJson?.response || [])
          .map((r) => ({
            id: r.team?.id,
            wins: Number(r.win?.total || 0),
            losses: Number(r.loss?.total || 0),
            winPct: Number(r.win?.percentage || r.win?.pct || 0),
            conferenceRank: Number(r.conference?.rank || 999),
          }))
          .filter((r) => r.id != null);

        // Sort: wins desc, winPct desc, conf rank asc
        rows.sort(
          (a, b) =>
            b.wins - a.wins ||
            b.winPct - a.winPct ||
            a.conferenceRank - b.conferenceRank
        );

        const top3 = rows.slice(0, 3).map((r) => {
          const meta = teamMeta.get(r.id) || {};
          return {
            id: r.id,
            name: meta.name || "Team",
            logo: meta.logo || null,
            wins: r.wins,
            losses: r.losses,
          };
        });

        if (!alive) return;
        setNbaTop({ rows: top3, err: "", loading: false });
      } catch (e) {
        if (!alive) return;
        setNbaTop({
          rows: [],
          err: e.message || "Failed to load NBA standings",
          loading: false,
        });
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  // Schedule: /api/f1/races?season=current
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const r = await fetch(getApiUrl(`/api/f1/races?season=current`));
        if (!r.ok) throw new Error(`f1 races HTTP ${r.status}`);
        const j = await r.json();
        const races = Array.isArray(j?.races)
          ? j.races
          : Array.isArray(j)
          ? j
          : [];
        const withDate = races
          .map((r) => ({
            ...r,
            _start: new Date(
              `${r.date}${r.time ? "T" + r.time : "T00:00:00Z"}`
            ),
          }))
          .filter((r) => !isNaN(r._start.getTime()))
          .sort((a, b) => a._start - b._start);
        const upcoming = withDate
          .filter((r) => r._start > new Date())
          .slice(0, 2);
        const simplified = upcoming.map((r) => ({
          name: r.raceName || r.name || "Race",
          circuit:
            r.circuit?.name || r.Circuit?.circuitName || r.location || "",
          date: r._start.toISOString(),
        }));
        if (!alive) return;
        setF1Schedule(simplified);
      } catch {
        if (!alive) return;
        setF1Schedule([]);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  // Teams meta (for colours/logo): /api/f1/teams
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const r = await fetch(getApiUrl(`/api/f1/teams`));
        if (!r.ok) throw new Error(`f1 teams HTTP ${r.status}`);
        const j = await r.json();
        const metaTeams = Array.isArray(j?.teams)
          ? j.teams
          : Array.isArray(j)
          ? j
          : [];
        if (!alive) return;
        setF1TeamsMeta(metaTeams);
      } catch {
        if (!alive) return;
        setF1TeamsMeta([]);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  // Constructor standings → top 3 by wins: /api/f1/constructor-standings?season=current
  useEffect(() => {
    let alive = true;

    const norm = (s) =>
      String(s || "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, " ")
        .trim();
    function matchTeamMeta(standing, teams) {
      if (!standing || !Array.isArray(teams)) return null;
      const id = norm(standing.constructorId);
      const name = norm(standing.name);

      const hay = teams.map((t) => ({
        ...t,
        _id: norm(t.id),
        _n: norm(t.name),
      }));

      // exact/contains on id
      if (id) {
        const byId = hay.find((t) => t._id === id || t._id.includes(id));
        if (byId) return byId;
      }

      // fuzzy name
      if (name) {
        const byName = hay.find(
          (t) => t._n.includes(name) || name.includes(t._n)
        );
        if (byName) return byName;
      }

      return null;
    }

    (async () => {
      try {
        const r = await fetch(
          getApiUrl(`/api/f1/constructor-standings?season=current`)
        );
        if (!r.ok) throw new Error(`f1 constructor-standings HTTP ${r.status}`);
        const j = await r.json();

        const rows = Array.isArray(j?.standings)
          ? j.standings
          : Array.isArray(j)
          ? j
          : [];
        const top3 = [...rows]
          .sort(
            (a, b) =>
              Number(b.wins || 0) - Number(a.wins || 0) ||
              a.position - b.position
          )
          .slice(0, 3)
          .map((t) => {
            const meta = matchTeamMeta(t, f1TeamsMeta) || {};
            return {
              name: t.name || t.constructorName || meta.name || "Team",
              wins: Number(t.wins || 0),
              color: meta.team_colour || null,
              logo: meta.logo || meta.image || null,
            };
          });

        if (!alive) return;
        setF1TopWins(top3);
      } catch {
        if (!alive) return;
        setF1TopWins([]);
      }
    })();

    return () => {
      alive = false;
    };
  }, [f1TeamsMeta]);

    //------AFL Schedule ------
    const [aflSchedule, setAflSchedule] = useState([]);
    const [aflErr, setAflErr] = useState("");
    const [aflLoading, setAflLoading] = useState(true);
    const [aflTeams, setAflTeams] = useState([]);
    useEffect(() => {
      let alive = true;
      (async () => {
        try {
          const res = await fetch(getApiUrl("/api/afl/teams"));
          if (!res.ok) throw new Error("AFL teams failed");
          const json = await res.json();
          const teams = Array.isArray(json?.teams) ? json.teams : json;
          if (alive) setAflTeams(teams);
        } catch {
          if (alive) setAflTeams([]);
        }
      })();
      return () => {
        alive = false;
      };
    }, []);

    useEffect(() => {
      let alive = true;

      (async () => {
        try {
          setAflErr("");
          setAflLoading(true);
          
          const list = await getAflUpcomingGames(2);
          if (!alive) return;
          setAflSchedule(Array.isArray(list) ? list : []);
        } catch (e) {
          if (!alive) return;
          setAflErr(e.message || "Failed to load AFL schedule");
          setAflSchedule([]);
        } finally {
          if (alive) setAflLoading(false);
        }
      })();
      return () => {
        alive = false;
      };
    }, []);

    /* ---------- AFL Top Performers ---------- */
    const [aflLeaders, setAflLeaders] = useState({
      rows: [],
      loading: true,
      err: "",
    });


    useEffect(() => {
      let alive = true;

      const loadLeadersForYear = async (year) => {
        const standings = await getAflStandings(year);
        if (!Array.isArray(standings) || standings.length === 0) return null;

        const num = (v) => Number(v ?? 0) || 0;

        const rows = standings.map((r) => ({
          name: r.team,
          played: num(r.played),
          avgFor: r.played ? num(r.points_for) / num(r.played) : 0,
          avgAgainst: r.played ? num(r.points_against) / num(r.played) : 0,
          pct: num(r.percentage),
          rank: num(r.rank),
        }));

        const hasGames = rows.some((r) => r.played > 0);
        if (!hasGames) return null;

        return rows;
      };

      (async () => {
        try {
          setAflLeaders({ rows: [], loading: true, err: "" });

          const currentYear = new Date().getFullYear();

          // Try current season first
          let rows = await loadLeadersForYear(currentYear);

          // Fallback to last season if needed
          let usedYear = currentYear;
          if (!rows) {
            rows = await loadLeadersForYear(currentYear - 1);
            usedYear = currentYear - 1;
          }

          if (!rows) {
            throw new Error("No AFL standings available");
          }

          const topLadder = [...rows].sort((a, b) => a.rank - b.rank)[0];
          const bestOffense = [...rows].sort((a, b) => b.avgFor - a.avgFor)[0];
          const bestDefense = [...rows].sort((a, b) => a.avgAgainst - b.avgAgainst)[0];

          if (!alive) return;

          setAflLeaders({
            loading: false,
            err: "",
            rows: [
              {
                title: `Top of the Ladder (${usedYear})`,
                team: topLadder.name,
                value: `${topLadder.pct.toFixed(1)}%`,
              },
              {
                title: `Best Offense (${usedYear})`,
                team: bestOffense.name,
                value: bestOffense.avgFor.toFixed(1),
              },
              {
                title: `Best Defense (${usedYear})`,
                team: bestDefense.name,
                value: bestDefense.avgAgainst.toFixed(1),
              },
            ],
          });
        } catch (e) {
          if (!alive) return;
          setAflLeaders({
            rows: [],
            loading: false,
            err: "",
          });
        }
      })();

      return () => {
        alive = false;
      };
    }, []);

    function getAflLogoSrc(team) {
      if (!team?.logo) return null;
      if (team.logo.startsWith("http")) return team.logo;
      return `https://squiggle.com.au${team.logo}`;
    }

    const aflTeamByName = useMemo(() => {
      const map = {};
      aflTeams.forEach((t) => {
        map[t.name.toLowerCase()] = {
          name: t.name,
          logo: getAflLogoSrc(t),
        };
      });
      return map;
    }, [aflTeams]);

  return (
    <div className="min-h-screen w-full">
      {/* ===== Header (auth-aware) ===== */}
      <header className="w-full pt-6 pb-3">
        <CardShell className="mx-0">
          <div className="flex items-center justify-center gap-3 flex-wrap">
            {/* logo + date + title - centered */}
            <div className="flex flex-col items-center gap-4 flex-1">
              <img
                src="StatnerdsLogo.png"
                alt="StatNerds"
                className="block flex-shrink-0"
                style={{
                  width: "auto",
                  maxWidth: "100px",
                  height: "auto",
                  objectFit: "contain",
                }}
              />

              {/* Text block changes depending on auth */}
              <div
                ref={titleRef}
                className="flex flex-col items-center justify-center text-center"
              >
                <div className="text-sm" style={{ color: "var(--muted)" }}>
                  {new Date().toLocaleDateString(undefined, {
                    weekday: "long",
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </div>

                {user ? (
                  <>
                    <h1 className="text-2xl font-extrabold mt-1">
                      Welcome back, {user.displayName || user.email}
                    </h1>
                    <p
                      className="text-sm mt-1"
                      style={{ color: "var(--muted)" }}
                    >
                      {prefTeamName ? (
                        <>
                          Your team: <b>{prefTeamName}</b>{" "}
                          {prefSport ? (
                            <>({String(prefSport).toUpperCase()})</>
                          ) : null}
                        </>
                      ) : (
                        <>Pick a team to personalise your feed.</>
                      )}
                    </p>
                  </>
                ) : (
                  <>
                    <h1 className="text-2xl font-extrabold mt-1">
                      Welcome to StatNerds
                    </h1>
                    <p
                      className="text-sm mt-1"
                      style={{ color: "var(--muted)" }}
                    >
                      Your home for all your statistical needs.
                    </p>
                  </>
                )}
              </div>

              {/* actions below - centered */}
              <div className="flex items-center justify-center gap-2 mt-4">
                {user ? (
                  <>
                    {myTeamHref ? (
                      <Link to={myTeamHref}>
                        <button
                          className="px-3 py-2 rounded-lg border"
                          style={{ borderColor: "var(--line)" }}
                        >
                          My Team
                        </button>
                      </Link>
                    ) : (
                      <Link to="/pick-team">
                        <button
                          className="px-3 py-2 rounded-lg border opacity-80"
                          style={{ borderColor: "var(--line)" }}
                          title="Pick your team to enable this"
                        >
                          My Team
                        </button>
                      </Link>
                    )}

                    <Link to="/pick-team">
                      <button
                        className="px-3 py-2 rounded-lg border"
                        style={{ borderColor: "var(--line)" }}
                      >
                        Manage Team
                      </button>
                    </Link>
                  </>
                ) : (
                  <>
                    <Link to="/login">
                      <button
                        className="px-3 py-2 rounded-lg border"
                        style={{ borderColor: "var(--line)" }}
                      >
                        Sign in
                      </button>
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        </CardShell>
      </header>

      {/* ===== 12-col grid ===== */}
      <div className="w-full grid grid-cols-12 gap-6">
        {/* Left rail: Recent Results (NFL) + F1 Schedule */}
        <aside className="col-span-12 md:col-span-4 lg:col-span-3 px-3 md:px-4">
          {/* NFL recent results */}
          <CardShell>
            <SectionTitle>Recent Results (NFL)</SectionTitle>
            {recent.err ? (
              <div className="text-sm" style={{ color: "tomato" }}>
                {recent.err}
              </div>
            ) : recent.games.length === 0 ? (
              <>
                <PlaceholderRow />
                <PlaceholderRow />
                <div className="text-xs mt-1" style={{ color: "var(--muted)" }}>
                  No recent NFL games detected yet.
                </div>
              </>
            ) : (
              <>
                {recent.meta && (
                  <div
                    className="text-xs mb-2"
                    style={{ color: "var(--muted)" }}
                  >
                    Week {recent.meta.week} • Type {recent.meta.type} •{" "}
                    {recent.meta.year}
                  </div>
                )}
                {recent.games.slice(0, 2).map((g) => (
                  <RecentGameRow key={g.id} g={g} />
                ))}
              </>
            )}
          </CardShell>
          {/* AFL schedule */}
          <CardShell className="mt-4">
            <SectionTitle>AFL Schedule</SectionTitle>
            {aflLoading ? (
              <>
                <PlaceholderRow />
                <div className="text-xs mt-1" style={{ color: "var(--muted)" }}>
                  Loading upcoming AFL games…
                </div>
              </>
            ) : aflErr ? (
              <div className="text-sm" style={{ color: "tomato" }}>
                {aflErr}
              </div>
            ) : aflSchedule.length === 0 ? (
              <>
                <PlaceholderRow />
                <div className="text-xs mt-1" style={{ color: "var(--muted)" }}>
                  No upcoming AFL games found.
                </div>
              </>
            ) : (
              <div className="flex flex-col gap-3">
                {aflSchedule.map((g, i) => (
                  <div
                    key={`${g?.date}-${i}`}
                    className="flex items-start justify-between"
                    style={{
                      borderBottom: "1px solid var(--line)",
                      paddingBottom: 8,
                    }}
                  >
                    <div className="mr-3">
                      <div className="text-sm font-semibold">
                        {g.ateam} vs {g.hteam}
                      </div>
                      <div
                        className="text-xs"
                        style={{ color: "var(--muted)" }}
                      >
                        {g.venue} - Round {g.round}
                      </div>
                    </div>
                    <div className="text-xs" style={{ color: "var(--muted)" }}>
                      {g.date
                        ? new Date(g.date).toLocaleString(undefined, {
                            weekday: "short",
                            hour: "numeric",
                            minute: "2-digit",
                          })
                        : ""}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardShell>

          {/* F1 schedule */}
          <CardShell className="mt-4">
            <SectionTitle>F1 Schedule</SectionTitle>
            {f1Schedule.length === 0 ? (
              <>
                <PlaceholderRow />
                <div className="text-xs mt-1" style={{ color: "var(--muted)" }}>
                  No upcoming races found.
                </div>
              </>
            ) : (
              <div className="flex flex-col gap-3">
                {f1Schedule.map((r, i) => (
                  <div
                    key={`${r?.name || "Race"}-${i}`}
                    className="flex items-start justify-between"
                    style={{
                      borderBottom: "1px solid var(--line)",
                      paddingBottom: 8,
                    }}
                  >
                    <div className="mr-3">
                      <div className="text-sm font-semibold">
                        {r?.name || "Race"}
                      </div>
                      <div
                        className="text-xs"
                        style={{ color: "var(--muted)" }}
                      >
                        {r?.circuit || ""}
                      </div>
                    </div>
                    <div className="text-xs" style={{ color: "var(--muted)" }}>
                      {r?.date ? new Date(r.date).toLocaleString() : ""}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardShell>
        </aside>

        {/* Middle: Latest News */}
        <main className="col-span-12 md:col-span-8 lg:col-span-6 px-3 md:px-4">
          <div className="flex items-center justify-between">
            <SectionTitle>Latest News</SectionTitle>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter headlines…"
              className="px-3 py-2 rounded-lg text-sm"
              style={{
                background: "var(--panel)",
                border: "1px solid var(--line)",
                outline: "none",
              }}
            />
          </div>

          <div className="flex flex-col gap-6">
            {loading ? (
              <>
                <div
                  className="w-full h-64 rounded-2xl"
                  style={{
                    background: "var(--panel)",
                    border: "1px solid var(--line)",
                  }}
                />
                <div
                  className="w-full h-64 rounded-2xl"
                  style={{
                    background: "var(--panel)",
                    border: "1px solid var(--line)",
                  }}
                />
                <div
                  className="w-full h-64 rounded-2xl"
                  style={{
                    background: "var(--panel)",
                    border: "1px solid var(--line)",
                  }}
                />
              </>
            ) : filteredArticles.length > 0 ? (
              filteredArticles.map((article, index) => (
                <a
                  key={index}
                  href={article.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full shadow-lg rounded-2xl overflow-hidden hover:shadow-2xl transition-all duration-200"
                  style={{
                    border: "1px solid var(--line)",
                    background: "var(--card)",
                  }}
                >
                  {article.image && (
                    <img
                      src={article.image}
                      alt={article.title}
                      className="w-full h-80 object-cover"
                    />
                  )}
                  <div className="p-5">
                    <h2 className="text-xl font-semibold mb-1">
                      {article.title}
                    </h2>
                    {article.description && (
                      <p
                        className="mb-3 text-sm"
                        style={{ color: "var(--muted)" }}
                      >
                        {article.description}
                      </p>
                    )}
                    <div
                      className="flex justify-between text-xs"
                      style={{ color: "var(--muted)" }}
                    >
                      <span>{article.source}</span>
                      <span>
                        {article.publishedAt
                          ? new Date(article.publishedAt).toLocaleDateString()
                          : ""}
                      </span>
                    </div>
                  </div>
                </a>
              ))
            ) : (
              <p className="mt-2 text-sm" style={{ color: "var(--muted)" }}>
                No articles found.
              </p>
            )}
          </div>
        </main>

        {/* Right rail: Top Performers (NFL + F1 wins + NBA placeholder) */}
        <aside className="col-span-12 lg:col-span-3 px-3 md:px-4">
          {/* AFL top performers */}
          <CardShell>
            <SectionTitle>Top Performers (AFL)</SectionTitle>

            {aflLeaders.loading ? (
              <>
                <PlaceholderRow height={72} />
                <PlaceholderRow height={72} />
                <div className="text-xs mt-1" style={{ color: "var(--muted)" }}>
                  Loading AFL leaders…
                </div>
              </>
            ) : aflLeaders.err ? (
              <div className="text-sm" style={{ color: "tomato" }}>
                {aflLeaders.err}
              </div>
            ) : (
              <div className="flex flex-col">
                {aflLeaders.rows.map((r, i) => (
                  <WinnerRow
                    key={i}
                    title={r.title}
                    team={aflTeamByName[r.team.toLowerCase()] || { name: r.team }}
                    value={r.value}
                  />
                ))}
              </div>
            )}
          </CardShell>
          {/* NFL winners */}
          <CardShell>
            <SectionTitle>Top Performers (NFL)</SectionTitle>
            {leagueErr ? (
              <div className="text-sm" style={{ color: "tomato" }}>
                {leagueErr}
              </div>
            ) : !league ? (
              <>
                <PlaceholderRow height={72} />
                <PlaceholderRow height={72} />
                <div className="text-xs mt-1" style={{ color: "var(--muted)" }}>
                  Loading league snapshot…
                </div>
              </>
            ) : (
              <div className="flex flex-col">
                {(() => {
                  const winners = [];

                  const bestOff = pickBest(
                    league.top?.offense_ppg,
                    "pointsPerGame"
                  );
                  if (bestOff)
                    winners.push(
                      <WinnerRow
                        key="offense_ppg"
                        title="Top Offense (PPG)"
                        team={bestOff.team}
                        value={bestOff.value}
                      />
                    );

                  const best3rd = pickBest(
                    league.top?.third_down_pct,
                    "thirdDownConvPct"
                  );
                  if (best3rd)
                    winners.push(
                      <WinnerRow
                        key="third_down_pct"
                        title="Best 3rd-Down %"
                        team={best3rd.team}
                        value={best3rd.value}
                        suffix="%"
                      />
                    );

                  const bestRZ = pickBest(
                    league.top?.redzone_td_pct,
                    "redzoneTouchdownPct"
                  );
                  if (bestRZ)
                    winners.push(
                      <WinnerRow
                        key="redzone_td_pct"
                        title="Best Red-Zone TD %"
                        team={bestRZ.team}
                        value={bestRZ.value}
                        suffix="%"
                      />
                    );

                  return winners.length ? (
                    winners
                  ) : (
                    <>
                      <PlaceholderRow height={72} />
                      <div
                        className="text-xs mt-1"
                        style={{ color: "var(--muted)" }}
                      >
                        No leaders available.
                      </div>
                    </>
                  );
                })()}
              </div>
            )}
          </CardShell>


          {/* F1 top teams by wins */}
          <CardShell className="mt-4">
            <SectionTitle>Top Teams by Wins (F1)</SectionTitle>
            {f1TopWins.length === 0 ? (
              <>
                <PlaceholderRow height={72} />
                <div className="text-xs mt-1" style={{ color: "var(--muted)" }}>
                  No constructor data available.
                </div>
              </>
            ) : (
              <div className="flex flex-col">
                {f1TopWins.map((t, i) => (
                  <div
                    key={`${t.name}-${i}`}
                    className="flex items-center justify-between py-2"
                    style={{
                      borderBottom:
                        i < f1TopWins.length - 1
                          ? "1px solid var(--line)"
                          : "none",
                    }}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className="w-6 h-6 rounded"
                        style={{ background: t.color ? `#${t.color}` : "#222" }}
                        title={t.name}
                      />
                      <div className="font-semibold text-sm">
                        {i + 1}. {t.name}
                      </div>
                    </div>
                    <div className="text-xs" style={{ color: "var(--muted)" }}>
                      {t.wins} wins
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardShell>

          {/* NBA placeholder */}
          {/* NBA Top 3 by Wins */}
          <CardShell className="mt-4">
            <SectionTitle>Top Teams by Wins (NBA)</SectionTitle>

            {nbaTop.loading ? (
              <>
                <PlaceholderRow height={72} />
                <PlaceholderRow height={72} />
                <PlaceholderRow height={72} />
                <div className="text-xs mt-1" style={{ color: "var(--muted)" }}>
                  Loading NBA standings…
                </div>
              </>
            ) : nbaTop.err ? (
              <div className="text-sm" style={{ color: "tomato" }}>
                {nbaTop.err}
              </div>
            ) : nbaTop.rows.length === 0 ? (
              <>
                <PlaceholderRow height={72} />
                <div className="text-xs mt-1" style={{ color: "var(--muted)" }}>
                  No NBA standings available.
                </div>
              </>
            ) : (
              <div className="flex flex-col">
                {nbaTop.rows.map((t, i) => (
                  <div
                    key={t.id ?? i}
                    className="flex items-center justify-between py-2"
                    style={{
                      borderBottom:
                        i < nbaTop.rows.length - 1
                          ? "1px solid var(--line)"
                          : "none",
                    }}
                  >
                    <div className="flex items-center gap-3">
                      {t.logo ? (
                        <img
                          src={t.logo}
                          alt={t.name}
                          className="w-6 h-6 object-contain rounded"
                        />
                      ) : (
                        <div
                          className="w-6 h-6 rounded"
                          style={{ background: "#222" }}
                        />
                      )}
                      <div className="font-semibold text-sm">
                        {i + 1}. {t.name}
                      </div>
                    </div>
                    <div className="text-xs" style={{ color: "var(--muted)" }}>
                      {t.wins}-{t.losses}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardShell>
        </aside>
      </div>

      <div className="h-10" />
    </div>
  );
}

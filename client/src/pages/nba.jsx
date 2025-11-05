import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import SegmentedToggle from "../components/SegmentedToggle.jsx";
import CompareTool from "../components/CompareTool.jsx"; // ⬅️ NEW
import { getApiUrl } from "../lib/api.js";

/* Small UI atoms */

function Panel({ title, children, right }) {
  return (
    <section
      style={{
        border: "1px solid #2a2a2a",
        borderRadius: 12,
        padding: 16,
        background: "#151515",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", marginBottom: 8 }}>
        <h3 style={{ margin: 0, fontSize: 16, letterSpacing: 0.3 }}>{title}</h3>
        <div style={{ marginLeft: "auto" }}>{right}</div>
      </div>
      {children}
    </section>
  );
}

function Tile({ label, value, sub }) {
  return (
    <div
      style={{
        border: "1px solid #262626",
        background: "#141414",
        borderRadius: 12,
        padding: 16,
        minHeight: 92,
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
      }}
    >
      <div style={{ fontSize: 13, opacity: 0.7, marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 28, fontWeight: 800, lineHeight: 1 }}>{value}</div>
      {sub && (
        <div style={{ marginTop: 6, fontSize: 12, opacity: 0.65 }}>{sub}</div>
      )}
    </div>
  );
}

function ProgressRow({ label, pct, right }) {
  return (
    <div style={{ marginBottom: 8 }}>
      <div style={{ display: "flex", fontSize: 12, marginBottom: 6 }}>
        <span style={{ opacity: 0.85 }}>{label}</span>
        <span style={{ marginLeft: "auto", opacity: 0.7 }}>
          {right ?? `${Math.round(pct)}%`}
        </span>
      </div>
      <div
        style={{
          height: 8,
          background: "#222",
          borderRadius: 999,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${Math.max(0, Math.min(100, pct))}%`,
            height: "100%",
            background: "#3a82f7",
          }}
        />
      </div>
    </div>
  );
}

function BarRow({ name, value, max, right }) {
  const pct = max ? (value / max) * 100 : 0;
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            style={{
              fontSize: 13,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {name}
          </div>
          <div
            style={{
              height: 8,
              background: "#222",
              borderRadius: 999,
              overflow: "hidden",
              marginTop: 6,
            }}
          >
            <div
              style={{
                width: `${Math.max(0, Math.min(100, pct))}%`,
                height: "100%",
                background: "#4caf50",
              }}
            />
          </div>
        </div>
        <div
          style={{
            width: 48,
            textAlign: "right",
            fontSize: 12,
            opacity: 0.75,
          }}
        >
          {right ?? value}
        </div>
      </div>
    </div>
  );
}

/* Game & Ladder cards  */

function GameCard({ g }) {
  const hasScore = g.away.score != null && g.home.score != null;
  const isLive =
    g.status?.toLowerCase().includes("live") ||
    g.status?.toLowerCase().includes("in progress");

  const awayWon = hasScore && g.away.score > g.home.score;
  const homeWon = hasScore && g.home.score > g.away.score;

  return (
    <Link
      to={`/nba/${g.home.id}`}
      style={{ textDecoration: "none", color: "inherit" }}
    >
      <div
        style={{
          border: "1px solid #2a2a2a",
          borderRadius: 12,
          padding: 16,
          background: "#141414",
          cursor: "pointer",
          transition: "all 120ms ease",
          marginBottom: 12,
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.background = "#1b1b1b";
          e.currentTarget.style.borderColor = "#3a3a3a";
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = "#141414";
          e.currentTarget.style.borderColor = "#2a2a2a";
        }}
      >
        <div
          style={{
            fontSize: 16,
            fontWeight: 700,
            marginBottom: 8,
            textAlign: "center",
          }}
        >
          {g.away.name} vs {g.home.name}
        </div>

        {g.arena && (
          <div
            style={{
              fontSize: 13,
              opacity: 0.7,
              marginBottom: 8,
              textAlign: "center",
            }}
          >
            {g.arena}
          </div>
        )}

        <div
          style={{
            fontSize: 14,
            opacity: 0.8,
            marginBottom: 12,
            textAlign: "center",
          }}
        >
          {hasScore ? (
            <span style={{ color: "#4caf50", fontWeight: 600 }}>
              Final: {g.away.score} - {g.home.score}
            </span>
          ) : isLive ? (
            <span style={{ color: "#ff9800", fontWeight: 600 }}>
              LIVE: {g.away.score || 0} - {g.home.score || 0}
            </span>
          ) : (
            <span>{new Date(g.date).toLocaleDateString()}</span>
          )}
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginTop: 12,
          }}
        >
          <div
            style={{
              flex: 1,
              textAlign: "center",
              opacity: hasScore && homeWon ? 0.5 : 1,
              transition: "opacity 200ms",
            }}
          >
            {g.away.logo ? (
              <img
                src={g.away.logo}
                alt={g.away.name}
                style={{
                  width: 48,
                  height: 48,
                  objectFit: "contain",
                  marginBottom: 8,
                }}
              />
            ) : null}
            <div style={{ fontSize: 13, fontWeight: 600 }}>
              {g.away.code || g.away.name}
            </div>
            {hasScore && (
              <div
                style={{
                  fontSize: 20,
                  fontWeight: 700,
                  marginTop: 4,
                  color: awayWon ? "#4caf50" : "inherit",
                }}
              >
                {g.away.score}
              </div>
            )}
          </div>

          <div style={{ fontSize: 12, opacity: 0.5, padding: "0 16px" }}>
            {hasScore ? "—" : "vs"}
          </div>

          <div
            style={{
              flex: 1,
              textAlign: "center",
              opacity: hasScore && awayWon ? 0.5 : 1,
              transition: "opacity 200ms",
            }}
          >
            {g.home.logo ? (
              <img
                src={g.home.logo}
                alt={g.home.name}
                style={{
                  width: 48,
                  height: 48,
                  objectFit: "contain",
                  marginBottom: 8,
                }}
              />
            ) : null}
            <div style={{ fontSize: 13, fontWeight: 600 }}>
              {g.home.code || g.home.name}
            </div>
            {hasScore && (
              <div
                style={{
                  fontSize: 20,
                  fontWeight: 700,
                  marginTop: 4,
                  color: homeWon ? "#4caf50" : "inherit",
                }}
              >
                {g.home.score}
              </div>
            )}
          </div>
        </div>

        {hasScore && (
          <div
            style={{ marginTop: 12, textAlign: "center", fontSize: 12, opacity: 0.6 }}
          >
            {new Date(g.date).toLocaleDateString()}
          </div>
        )}
      </div>
    </Link>
  );
}

function LadderRow({ idx, team }) {
  const record = team.standings
    ? `${team.standings.wins}-${team.standings.losses}`
    : "—";
  return (
    <Link to={`/nba/${team.id}`} style={{ textDecoration: "none", color: "inherit" }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: "8px 10px",
          borderBottom: "1px solid #222",
          transition: "background 120ms ease",
          cursor: "pointer",
        }}
        onMouseEnter={(e) => (e.currentTarget.style.background = "#1b1b1b")}
        onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
      >
        <div
          style={{
            width: 22,
            height: 22,
            borderRadius: 6,
            background: "#222",
            display: "grid",
            placeItems: "center",
            fontSize: 12,
          }}
        >
          {idx}
        </div>
        {team.logo ? (
          <img src={team.logo} alt="" width={22} height={22} style={{ objectFit: "contain" }} />
        ) : (
          <div style={{ width: 22, height: 22, borderRadius: 4, background: "#222" }} />
        )}
        <div style={{ overflow: "hidden", flex: 1 }}>
          <strong style={{ fontSize: 14 }}>{team.name}</strong>
          <div style={{ fontSize: 12, opacity: 0.7 }}>{team.city}</div>
        </div>
        <div style={{ fontSize: 12, opacity: 0.8, fontWeight: 600 }}>{record}</div>
      </div>
    </Link>
  );
}

/*  News Card */

function NewsCard({ article }) {
  const timeAgo = (date) => {
    const seconds = Math.floor((new Date() - new Date(date)) / 1000);
    let interval = seconds / 31536000;
    if (interval > 1) return Math.floor(interval) + " years ago";
    interval = seconds / 2592000;
    if (interval > 1) return Math.floor(interval) + " months ago";
    interval = seconds / 86400;
    if (interval > 1) return Math.floor(interval) + " days ago";
    interval = seconds / 3600;
    if (interval > 1) return Math.floor(interval) + " hours ago";
    interval = seconds / 60;
    if (interval > 1) return Math.floor(interval) + " minutes ago";
    return Math.floor(seconds) + " seconds ago";
  };

  return (
    <a
      href={article.url}
      target="_blank"
      rel="noopener noreferrer"
      style={{ textDecoration: "none", color: "inherit", display: "block" }}
    >
      <div
        style={{
          border: "1px solid #2a2a2a",
          borderRadius: 10,
          overflow: "hidden",
          background: "#141414",
          cursor: "pointer",
          transition: "all 120ms ease",
          marginBottom: 16,
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.background = "#1b1b1b";
          e.currentTarget.style.borderColor = "#3a3a3a";
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = "#141414";
          e.currentTarget.style.borderColor = "#2a2a2a";
        }}
      >
        {article.image && (
          <div
            style={{
              width: "100%",
              height: 200,
              backgroundImage: `url(${article.image})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
            }}
          />
        )}
        <div style={{ padding: 16 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 8,
              fontSize: 12,
              opacity: 0.7,
            }}
          >
            <span style={{ fontWeight: 600 }}>{article.source || "Unknown"}</span>
            <span>{timeAgo(article.publishedAt)}</span>
          </div>
          <h4 style={{ margin: "0 0 8px 0", fontSize: 16, fontWeight: 600, lineHeight: 1.4 }}>
            {article.title}
          </h4>
          {article.description && (
            <p
              style={{
                margin: 0,
                fontSize: 14,
                opacity: 0.8,
                lineHeight: 1.5,
                display: "-webkit-box",
                WebkitLineClamp: 2,
                WebkitBoxOrient: "vertical",
                overflow: "hidden",
              }}
            >
              {article.description}
            </p>
          )}
        </div>
      </div>
    </a>
  );
}

/* Main */

export default function NBA() {
  const [tab, setTab] = useState("home");
  const [games, setGames] = useState([]);
  const [teams, setTeams] = useState([]);
  const [news, setNews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newsLoading, setNewsLoading] = useState(true);
  const [err, setErr] = useState("");

  const currentSeason = 2021;

  // Fetch data
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        setLoading(true);
        setErr("");

        const [tRes, sRes] = await Promise.all([
          fetch(`/api/nba/teams`),
          fetch(`/api/nba/standings?season=${currentSeason}&league=standard`),
        ]);

        if (!tRes.ok) throw new Error(`Teams API returned ${tRes.status}`);
        const tJson = await tRes.json();
        const sJson = await sRes.json();

        const gRes = await fetch(
          `/api/nba/games?season=${currentSeason}&league=standard&onlyFinal=true`
        );

        const gJson = await gRes.json();
        if (!alive) return;

        const allGames = (gJson.response || []).map((g) => ({
          id: g.id,
          date: g.date?.start,
          status: g.status?.long || g.status?.short || "Scheduled",
          arena: g.arena || null,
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
        }));

        const completedGames = allGames
          .filter((g) => g.away.score != null && g.home.score != null)
          .sort((a, b) => new Date(b.date) - new Date(a.date))
          .slice(0, 20);

        const standings = sJson.response || [];
        const standingsMap = {};
        standings.forEach((s) => {
          if (s.team?.id) {
            standingsMap[s.team.id] = {
              wins: s.win?.total || 0,
              losses: s.loss?.total || 0,
              winPct: s.win?.percentage || "0",
              conferenceRank: s.conference?.rank || 999,
              conference: s.conference?.name || "",
            };
          }
        });

        const nbaTeams = (tJson?.teams || [])
          .filter((team) => team.conference && team.conference !== "")
          .map((team) => ({
            ...team,
            standings: standingsMap[team.id] || {
              wins: 0,
              losses: 0,
              winPct: "0",
              conferenceRank: 999,
              conference: team.conference,
            },
          }));

        const sorted = [...nbaTeams].sort((a, b) => {
          if (a.conference !== b.conference) {
            return a.conference === "East" ? -1 : 1;
          }
          return (
            (a.standings?.conferenceRank || 999) -
            (b.standings?.conferenceRank || 999)
          );
        });

        setGames(completedGames);
        setTeams(sorted);
      } catch (e) {
        if (alive) setErr(e.message || "Failed to load NBA data");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  // News
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        setNewsLoading(true);
        const res = await fetch(getApiUrl("/api/news/nba"));
        if (!res.ok) throw new Error(`News API returned ${res.status}`);
        const data = await res.json();
        if (!alive) return;
        setNews((data.articles || []).slice(0, 5));
      } catch {
      } finally {
        if (alive) setNewsLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  /* ---------- CompareTool data sources ---------- */
  const loadTeamsForCompare = async () => {
    try {
      const res = await fetch("/api/nba/teams");
      if (!res.ok) throw new Error(`teams HTTP ${res.status}`);
      const data = await res.json();
      
      const teamsList = data?.teams || [];
      
      return teamsList.map(t => ({
        id: String(t.id),
        name: t.name,
        displayName: t.name,
        city: t.city,
        logo: t.logo,
        code: t.code,
        conference: t.conference,
        division: t.division,
      }));
    } catch (error) {
      console.error("Error loading teams for compare:", error);
      throw error;
    }
  };

  const loadTeamStatsForCompare = async (teamId) => {
    if (!teamId) {
      console.warn("loadTeamStatsForCompare called with undefined teamId");
      return null;
    }
    
    console.log(`[Compare] Loading data for team ${teamId}, season ${currentSeason}`);
    
    try {
      const res = await fetch(`/api/nba/teams/${teamId}/summary?season=${currentSeason}`);
      
      // Handles 404 error
      if (res.status === 404) {
        console.warn(`[Compare] No data found for team ${teamId} in season ${currentSeason}`);
        return {
          wins: 0, losses: 0, winPct: 0, conferenceRank: 0, divisionRank: 0,
          points: 0, assists: 0, rebounds: 0, fgp: 0, tpp: 0, ftp: 0,
          steals: 0, blocks: 0, turnovers: 0, fastBreakPoints: 0,
          pointsInPaint: 0, secondChancePoints: 0,
        };
      }
      
      if (!res.ok) {
        console.error(`[Compare] Failed to fetch: ${res.status}`);
        throw new Error(`HTTP ${res.status}`);
      }
      
      const json = await res.json();
      console.log(`[Compare] API Response:`, json);
      
      const stats = json?.stats || {};
      const standings = json?.standings || {};
      
      // Return both stats (per-game averages) and standings
      const result = {
        // Season Record
        wins: standings.wins ?? 0,
        losses: standings.losses ?? 0,
        winPct: standings.winPct ? Number(standings.winPct) * 100 : 0,
        conferenceRank: standings.conferenceRank ?? 0,
        divisionRank: standings.divisionRank ?? 0,
        
        // Team Statistics
        points: stats.points ? Number(stats.points) : 0,
        assists: stats.assists ? Number(stats.assists) : 0,
        rebounds: stats.rebounds ? Number(stats.rebounds) : 0,
        fgp: stats.fgp ? Number(stats.fgp) : 0,
        tpp: stats.tpp ? Number(stats.tpp) : 0,
        ftp: stats.ftp ? Number(stats.ftp) : 0,
        steals: stats.steals ? Number(stats.steals) : 0,
        blocks: stats.blocks ? Number(stats.blocks) : 0,
        turnovers: stats.turnovers ? Number(stats.turnovers) : 0,
        fastBreakPoints: stats.fastBreakPoints ? Number(stats.fastBreakPoints) : 0,
        pointsInPaint: stats.pointsInPaint ? Number(stats.pointsInPaint) : 0,
        secondChancePoints: stats.secondChancePoints ? Number(stats.secondChancePoints) : 0,
      };
      
      console.log(`[Compare] Returning data:`, result);
      return result;
    } catch (error) {
      console.error(`[Compare] Error loading team ${teamId}:`, error);
      return {
        wins: 0, losses: 0, winPct: 0, conferenceRank: 0, divisionRank: 0,
        points: 0, assists: 0, rebounds: 0, fgp: 0, tpp: 0, ftp: 0,
        steals: 0, blocks: 0, turnovers: 0, fastBreakPoints: 0,
        pointsInPaint: 0, secondChancePoints: 0,
      };
    }
  };

  // Custom formatters
  const formatDecimal = (val) => {
    if (val == null || isNaN(val)) return '—';
    return Number(val).toFixed(1);
  };
  
  const formatPercent = (val) => {
    if (val == null || isNaN(val)) return '—';
    return Number(val).toFixed(1) + '%';
  };
  
  const formatWhole = (val) => {
    if (val == null || isNaN(val)) return '—';
    return Math.round(Number(val));
  };

  const nbaMetricMeta = {
    // Season Record 
    wins: { label: "Wins", fmt: formatWhole },
    losses: { label: "Losses", fmt: formatWhole, invert: true },
    winPct: { label: "Win Percentage", fmt: formatPercent },
    conferenceRank: { label: "Conference Rank", fmt: formatWhole, invert: true },
    divisionRank: { label: "Division Rank", fmt: formatWhole, invert: true },
    
    // Offensive Stats
    points: { label: "Points per Game", fmt: formatDecimal },
    assists: { label: "Assists per Game", fmt: formatDecimal },
    rebounds: { label: "Rebounds per Game", fmt: formatDecimal },
    
    // Shooting Percentages
    fgp: { label: "Field Goal %", fmt: formatPercent },
    tpp: { label: "Three-Point %", fmt: formatPercent },
    ftp: { label: "Free Throw %", fmt: formatPercent },
    
    // Defensive Stats
    steals: { label: "Steals per Game", fmt: formatDecimal },
    blocks: { label: "Blocks per Game", fmt: formatDecimal },
    turnovers: { label: "Turnovers per Game", fmt: formatDecimal, invert: true },
    
    // Advanced Stats
    fastBreakPoints: { label: "Fast Break Points", fmt: formatDecimal },
    pointsInPaint: { label: "Points in the Paint", fmt: formatDecimal },
    secondChancePoints: { label: "Second Chance Points", fmt: formatDecimal },
  };

  if (loading) {
    return (
      <div style={{ padding: 24, textAlign: "center" }}>
        <div>Loading NBA data...</div>
        <div style={{ fontSize: 12, opacity: 0.6, marginTop: 8 }}>
          Fetching teams, standings, and recent games
        </div>
      </div>
    );
  }

  if (err) {
    return (
      <div style={{ padding: 24 }}>
        <div style={{ color: "tomato", marginBottom: 16 }}>
          <strong>Error:</strong> {err}
        </div>
        <button
          onClick={() => window.location.reload()}
          style={{
            padding: "8px 16px",
            background: "#333",
            border: "1px solid #555",
            borderRadius: 6,
            color: "#fff",
            cursor: "pointer",
          }}
        >
          Retry
        </button>
      </div>
    );
  }

  const totalGames = games.length;
  const totals = games.map((g) => (g.home.score || 0) + (g.away.score || 0));
  const totalPoints = totals.reduce((a, b) => a + b, 0);
  const avgPoints = totalGames > 0 ? totalPoints / totalGames : 0;

  const mean = avgPoints || 0;
  const variance =
    totalGames > 0
      ? totals.reduce((s, v) => s + Math.pow(v - mean, 2), 0) / totalGames
      : 0;
  const std = Math.sqrt(variance);
  const pointsSpreadIdx = mean ? (std / mean).toFixed(2) : "0.00";

  const highestGame = totals.length ? Math.max(...totals) : 0;
  const biggestMargin = games.length
    ? Math.max(
        ...games.map((g) =>
          Math.abs((g.home.score || 0) - (g.away.score || 0))
        )
      )
    : 0;

  const homeWins = games.filter(
    (g) => (g.home.score || 0) > (g.away.score || 0)
  ).length;
  const awayWins = games.filter(
    (g) => (g.away.score || 0) > (g.home.score || 0)
  ).length;
  const otGames = games.filter((g) => /OT/i.test(g.status || "")).length;

  const teamsByWins = [...teams].sort(
    (a, b) => (b.standings?.wins || 0) - (a.standings?.wins || 0)
  );
  const gap =
    teamsByWins.length >= 2
      ? Math.abs(
          (teamsByWins[0].standings?.wins || 0) -
            (teamsByWins[1].standings?.wins || 0)
        )
      : 0;

  const winsChart = teamsByWins.slice(0, 8).map((t) => ({
    name: t.name,
    wins: t.standings?.wins || 0,
  }));
  const maxWins = winsChart.length ? winsChart[0].wins : 0;

  const eastTeams = teams.filter((t) => t.conference === "East");
  const westTeams = teams.filter((t) => t.conference === "West");

  return (
    <div style={{ padding: 24 }}>
      {/* Header */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          textAlign: "center",
          marginBottom: 20,
        }}
      >
        <h1 style={{ margin: 0, fontSize: 36, letterSpacing: 1, textTransform: "uppercase" }}>
          NBA
        </h1>
        <div style={{ marginTop: 8 }}>
          <SegmentedToggle
            value={tab}
            onChange={(v) => setTab(String(v).toLowerCase())}
            options={[
              { label: "Home", value: "home" },
              { label: "Stats", value: "stats" },
              { label: "Compare", value: "compare" },
            ]}
          />
        </div>
        <div style={{ marginTop: 6, fontSize: 14, opacity: 0.7 }}>Season {2025}</div>
      </div>

      {/* Three-column layout*/}
      {tab === "compare" ? (
        <div style={{ maxWidth: 1200, margin: "0 auto" }}>
          <Panel title="Compare NBA Teams">
            <CompareTool
              sport="NBA"
              loadTeams={loadTeamsForCompare}
              loadTeamStats={loadTeamStatsForCompare}
              metricMeta={nbaMetricMeta}
            />
            <div style={{ marginTop: 8, fontSize: 12, opacity: 0.65 }}>
              Comparing stats for the NBA season. Teams showing all zeros did not play in this season (expansion teams, relocated teams, or inactive franchises).
            </div>
          </Panel>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "300px 1fr 320px", gap: 16 }}>
          <div>
            <Panel title="Recent Games">
              {games.length === 0 ? (
                <div style={{ opacity: 0.7, textAlign: "center", padding: 20 }}>
                  No recent games found
                </div>
              ) : (
                <div style={{ paddingRight: 4 }}>
                  {games.map((g) => (
                    <GameCard key={g.id} g={g} />
                  ))}
                </div>
              )}
            </Panel>
          </div>

          {/* Center – Home or Stats */}
          <div>
            {tab === "home" ? (
              <Panel title="NBA News & Highlights">
                {newsLoading ? (
                  <div style={{ padding: 20, textAlign: "center", opacity: 0.7 }}>
                    Loading news...
                  </div>
                ) : news.length === 0 ? (
                  <div
                    style={{
                      height: 220,
                      display: "grid",
                      placeItems: "center",
                      border: "1px dashed #333",
                      borderRadius: 10,
                      color: "#999",
                      textAlign: "center",
                      padding: 20,
                    }}
                  >
                    No NBA news available at the moment
                    <div style={{ fontSize: 12, marginTop: 8 }}>
                      Check back later for updates
                    </div>
                  </div>
                ) : (
                  <div style={{ paddingRight: 4 }}>
                    {news.map((article, idx) => (
                      <NewsCard key={idx} article={article} />
                    ))}
                  </div>
                )}
              </Panel>
            ) : (
              <Panel title="Wins by team — Top 8">
                {winsChart.map((t) => (
                  <BarRow key={t.name} name={t.name} value={t.wins} max={maxWins} />
                ))}
              </Panel>
            )}
          </div>

          {/* Right side – Standings by conference */}
          <div>
            <Panel title="Standings">
              {teams.length === 0 ? (
                <div style={{ opacity: 0.7 }}>No teams loaded</div>
              ) : (
                <div style={{ paddingRight: 4 }}>
                  {/* Eastern */}
                  <div style={{ marginBottom: 16 }}>
                    <div
                      style={{
                        marginBottom: 8,
                        fontSize: 13,
                        fontWeight: 700,
                        opacity: 0.9,
                        textTransform: "uppercase",
                        letterSpacing: 0.5,
                      }}
                    >
                      Eastern Conference
                    </div>
                    {eastTeams.map((t, i) => (
                      <LadderRow key={t.id} idx={i + 1} team={t} />
                    ))}
                  </div>

                  {/* Western */}
                  <div>
                    <div
                      style={{
                        marginBottom: 8,
                        marginTop: 24,
                        fontSize: 13,
                        fontWeight: 700,
                        opacity: 0.9,
                        textTransform: "uppercase",
                        letterSpacing: 0.5,
                      }}
                    >
                      Western Conference
                    </div>
                    {westTeams.map((t, i) => (
                      <LadderRow key={t.id} idx={i + 1} team={t} />
                    ))}
                  </div>
                </div>
              )}
            </Panel>
          </div>
        </div>
      )}
    </div>
  );
}
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import SegmentedToggle from "../components/SegmentedToggle.jsx";
import CompareTool from "../components/CompareTool.jsx";
import { getApiUrl } from "../lib/api.js";

/* Shared UI atoms */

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

/*  Cards for Home tab  */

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
            style={{
              marginTop: 12,
              textAlign: "center",
              fontSize: 12,
              opacity: 0.6,
            }}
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
    <Link
      to={`/nba/${team.id}`}
      style={{ textDecoration: "none", color: "inherit" }}
    >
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
          <img
            src={team.logo}
            alt=""
            width={22}
            height={22}
            style={{ objectFit: "contain" }}
          />
        ) : (
          <div
            style={{
              width: 22,
              height: 22,
              borderRadius: 4,
              background: "#222",
            }}
          />
        )}
        <div style={{ overflow: "hidden", flex: 1 }}>
          <strong style={{ fontSize: 14 }}>{team.name}</strong>
          <div style={{ fontSize: 12, opacity: 0.7 }}>{team.city}</div>
        </div>
        <div style={{ fontSize: 12, opacity: 0.8, fontWeight: 600 }}>
          {record}
        </div>
      </div>
    </Link>
  );
}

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
            <span style={{ fontWeight: 600 }}>
              {article.source || "Unknown"}
            </span>
            <span>{timeAgo(article.publishedAt)}</span>
          </div>
          <h4
            style={{
              margin: "0 0 8px 0",
              fontSize: 16,
              fontWeight: 600,
              lineHeight: 1.4,
            }}
          >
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

/*  Stats tab atoms  */

function BigStat({ label, value, sub }) {
  return (
    <div
      style={{
        border: "1px solid #2a2a2a",
        borderRadius: 12,
        padding: 18,
        background: "#141414",
        display: "grid",
        gap: 6,
        placeItems: "center",
        textAlign: "center",
        minHeight: 94,
      }}
    >
      <div style={{ fontSize: 12, opacity: 0.75 }}>{label}</div>
      <div style={{ fontSize: 30, fontWeight: 800, lineHeight: 1 }}>
        {value}
      </div>
      {sub ? <div style={{ fontSize: 12, opacity: 0.65 }}>{sub}</div> : null}
    </div>
  );
}

function MiniMeter({ label, right }) {
  const pct = Math.max(0, Math.min(100, (right ?? 0) * 100));
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "auto 1fr 46px",
        alignItems: "center",
        gap: 12,
        padding: "8px 12px",
      }}
    >
      <div style={{ fontWeight: 700, fontSize: 14 }}>{label}</div>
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
            width: `${pct}%`,
            height: "100%",
            background:
              "linear-gradient(90deg, rgba(255,163,26,1) 0%, rgba(255,204,112,1) 100%)",
          }}
        />
      </div>
      <div style={{ fontSize: 12, opacity: 0.75, textAlign: "right" }}>
        {Math.round(pct)}%
      </div>
    </div>
  );
}

function ListRow({ idx, name, value, max, logo, valueFmt = (v) => v }) {
  const pct = max ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "28px 28px 1fr 60px",
        gap: 10,
        alignItems: "center",
        padding: "8px 10px",
        borderRadius: 10,
        border: "1px solid #232323",
        background: "#141414",
      }}
    >
      <div
        style={{
          width: 28,
          height: 28,
          borderRadius: 8,
          background: "#1f1f1f",
          display: "grid",
          placeItems: "center",
          fontSize: 12,
          fontWeight: 700,
        }}
      >
        {idx}
      </div>
      {logo ? (
        <img
          src={logo}
          alt=""
          width={28}
          height={28}
          style={{ objectFit: "contain", borderRadius: 6, background: "#111" }}
        />
      ) : (
        <div
          style={{ width: 28, height: 28, borderRadius: 6, background: "#222" }}
        />
      )}
      <div style={{ minWidth: 0 }}>
        <div
          style={{
            fontSize: 14,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
            marginBottom: 6,
          }}
          title={name}
        >
          {name}
        </div>
        <div
          style={{
            height: 10,
            borderRadius: 999,
            background: "#222",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              width: `${pct}%`,
              height: "100%",
              background:
                "linear-gradient(90deg, rgba(58,130,247,1) 0%, rgba(94,171,255,1) 100%)",
            }}
          />
        </div>
      </div>
      <div
        style={{
          textAlign: "right",
          fontWeight: 700,
          fontSize: 13,
          color: "#dfe7ff",
          background: "#1a2744",
          border: "1px solid #2f4d87",
          borderRadius: 999,
          padding: "4px 10px",
          justifySelf: "end",
          minWidth: 46,
        }}
      >
        {valueFmt(value)}
      </div>
    </div>
  );
}

function NBAStatsOverview({ games, teams }) {
  // --- Standings helpers ---
  const withStand = teams.map((t) => ({
    id: t.id,
    name: t.name,
    logo: t.logo,
    wins: t.standings?.wins || 0,
    losses: t.standings?.losses || 0,
    winPct: parseFloat(t.standings?.winPct || t.standings?.winpct || 0) || 0,
  }));

  // Fallback: estimate finished games from standings
  const estFinishedFromStandings = Math.round(
    withStand.reduce((s, t) => s + t.wins + t.losses, 0) / 2
  );

  const gamesSampled =
    games.length > 0 ? games.length : estFinishedFromStandings;

  // Points Spread Index needs actual game totals. If there is none then it will be blank
  const totals = games.map((g) => (g.home.score || 0) + (g.away.score || 0));
  const mean = totals.length
    ? totals.reduce((a, b) => a + b, 0) / totals.length
    : 0;
  const std =
    totals.length > 0
      ? Math.sqrt(
          totals.reduce((s, v) => s + Math.pow(v - mean, 2), 0) / totals.length
        )
      : 0;
  const psi = totals.length ? std / mean : null;

  const byWins = [...withStand].sort((a, b) => b.wins - a.wins);
  const byWinPct = [...withStand].sort((a, b) => b.winPct - a.winPct);

  const totalWinsAll = byWins.reduce((s, t) => s + t.wins, 0) || 1;
  const share1 = byWins[0] ? byWins[0].wins / totalWinsAll : 0;
  const share2 = byWins[1]
    ? (byWins[0].wins + byWins[1].wins) / totalWinsAll
    : share1;
  const share3 = byWins[2]
    ? (byWins[0].wins + byWins[1].wins + byWins[2].wins) / totalWinsAll
    : share2;

  const winGap =
    byWins.length >= 2
      ? Math.max(0, (byWins[0].wins || 0) - (byWins[1].wins || 0))
      : "—";

  const leftTop = byWinPct.slice(0, 5);
  const rightAll = byWins;
  const maxLeft = leftTop[0]?.winPct || 1;
  const maxRight = rightAll[0]?.wins || 1;

  return (
    <div style={{ display: "grid", gap: 12 }}>
      <div
        style={{
          textAlign: "center",
          fontWeight: 700,
          letterSpacing: 0.3,
          opacity: 0.9,
        }}
      >
        This Season’s NBA Summary
      </div>

      {/* Tiles */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, 1fr)",
          gap: 12,
        }}
      >
        <BigStat
          label="Games sampled"
          value={String(gamesSampled)}
          sub="Finals ingested"
        />
        <BigStat
          label="Total Teams"
          value={teams.length}
          sub="Total number of NBA teams"
        />
        <BigStat
          label="Win gap (Top 2)"
          value={winGap}
          sub={`${byWins[0]?.name ?? "—"} vs ${byWins[1]?.name ?? "—"}`}
        />
      </div>

      {/* Field Distribution meters */}
      <div
        style={{
          border: "1px solid #2a2a2a",
          borderRadius: 12,
          background: "#141414",
          padding: "10px 12px",
        }}
      >
        <div
          style={{
            fontSize: 12,
            opacity: 0.7,
            marginBottom: 8,
            textAlign: "center",
          }}
        >
          Field Distribution: Top 1 / Top 2 / Top 3 (share of total wins)
        </div>
        <MiniMeter label={`Top 1 • ${byWins[0]?.name ?? "—"}`} right={share1} />
        <MiniMeter
          label={`Top 2 • ${
            [byWins[0]?.name, byWins[1]?.name].filter(Boolean).join(" + ") ||
            "—"
          }`}
          right={share2}
        />
        <MiniMeter
          label={`Top 3 • ${
            [byWins[0]?.name, byWins[1]?.name, byWins[2]?.name]
              .filter(Boolean)
              .join(", ") || "—"
          }`}
          right={share3}
        />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <Panel
          title="Win % — Top 5"
          right={
            <div style={{ fontSize: 12, opacity: 0.7 }}>Higher is better</div>
          }
        >
          <div style={{ display: "grid", gap: 8 }}>
            {leftTop.map((t, i) => (
              <ListRow
                key={t.id}
                idx={i + 1}
                name={t.name}
                logo={t.logo}
                value={t.winPct * 100}
                max={maxLeft * 100}
                valueFmt={(v) => `${v.toFixed(1)}%`}
              />
            ))}
          </div>
        </Panel>

        <Panel
          title="Wins by team"
          right={<div style={{ fontSize: 12, opacity: 0.7 }}>Season total</div>}
        >
          <div style={{ display: "grid", gap: 8 }}>
            {rightAll.map((t, i) => (
              <ListRow
                key={t.id}
                idx={i + 1}
                name={t.name}
                logo={t.logo}
                value={t.wins}
                max={maxRight}
              />
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}

/*  Main */

export default function NBA() {
  const [tab, setTab] = useState("home");
  const [games, setGames] = useState([]);
  const [teams, setTeams] = useState([]);
  const [news, setNews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newsLoading, setNewsLoading] = useState(true);
  const [err, setErr] = useState("");

  const currentSeason = 2025;

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        setLoading(true);
        setErr("");

        const [tRes, sRes] = await Promise.all([
          fetch(getApiUrl(`/api/nba/teams`)),
          fetch(
            getApiUrl(
              `/api/nba/standings?season=${currentSeason}&league=standard`
            )
          ),
        ]);

        if (!tRes.ok) throw new Error(`Teams API returned ${tRes.status}`);
        const tJson = await tRes.json();
        const sJson = await sRes.json();

        const gRes = await fetch(
          getApiUrl(
            `/api/nba/games?season=${currentSeason}&league=standard&onlyFinal=true`
          )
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
          .sort((a, b) => new Date(b.date) - new Date(a.date));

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
          if (a.conference !== b.conference)
            return a.conference === "East" ? -1 : 1;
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

  /* CompareTool data sources */

  const loadTeamsForCompare = async () => {
    const res = await fetch(getApiUrl("/api/nba/teams"));
    if (!res.ok) throw new Error(`teams HTTP ${res.status}`);
    const data = await res.json();
    const teamsList = data?.teams || [];
    return teamsList.map((t) => ({
      id: String(t.id),
      name: t.name,
      displayName: t.name,
      city: t.city,
      logo: t.logo,
      code: t.code,
      conference: t.conference,
      division: t.division,
    }));
  };

  const loadTeamStatsForCompare = async (teamId) => {
    if (!teamId) return null;
    const res = await fetch(
      getApiUrl(`/api/nba/teams/${teamId}/summary?season=${currentSeason}`)
    );
    if (res.status === 404) {
      return {
        wins: 0,
        losses: 0,
        winPct: 0,
        conferenceRank: 0,
        divisionRank: 0,
        points: 0,
        assists: 0,
        rebounds: 0,
        fgp: 0,
        tpp: 0,
        ftp: 0,
        steals: 0,
        blocks: 0,
        turnovers: 0,
        fastBreakPoints: 0,
        pointsInPaint: 0,
        secondChancePoints: 0,
      };
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();

    const stats = json?.stats || {};
    const standings = json?.standings || {};

    return {
      wins: standings.wins ?? 0,
      losses: standings.losses ?? 0,
      winPct: standings.winPct ? Number(standings.winPct) * 100 : 0,
      conferenceRank: standings.conferenceRank ?? 0,
      divisionRank: standings.divisionRank ?? 0,

      points: stats.points ? Number(stats.points) : 0,
      assists: stats.assists ? Number(stats.assists) : 0,
      rebounds: stats.rebounds ? Number(stats.rebounds) : 0,
      fgp: stats.fgp ? Number(stats.fgp) : 0,
      tpp: stats.tpp ? Number(stats.tpp) : 0,
      ftp: stats.ftp ? Number(stats.ftp) : 0,
      steals: stats.steals ? Number(stats.steals) : 0,
      blocks: stats.blocks ? Number(stats.blocks) : 0,
      turnovers: stats.turnovers ? Number(stats.turnovers) : 0,
      fastBreakPoints: stats.fastBreakPoints
        ? Number(stats.fastBreakPoints)
        : 0,
      pointsInPaint: stats.pointsInPaint ? Number(stats.pointsInPaint) : 0,
      secondChancePoints: stats.secondChancePoints
        ? Number(stats.secondChancePoints)
        : 0,
    };
  };

  // Compare metric meta
  const formatDecimal = (val) =>
    val == null || isNaN(val) ? "—" : Number(val).toFixed(1);
  const formatPercent = (val) =>
    val == null || isNaN(val) ? "—" : Number(val).toFixed(1) + "%";
  const formatWhole = (val) =>
    val == null || isNaN(val) ? "—" : Math.round(Number(val));

  const nbaMetricMeta = {
    wins: { label: "Wins", fmt: formatWhole },
    losses: { label: "Losses", fmt: formatWhole, invert: true },
    winPct: { label: "Win Percentage", fmt: formatPercent },
    conferenceRank: {
      label: "Conference Rank",
      fmt: formatWhole,
      invert: true,
    },
    divisionRank: { label: "Division Rank", fmt: formatWhole, invert: true },
    points: { label: "Points per Game", fmt: formatDecimal },
    assists: { label: "Assists per Game", fmt: formatDecimal },
    rebounds: { label: "Rebounds per Game", fmt: formatDecimal },
    fgp: { label: "Field Goal %", fmt: formatPercent },
    tpp: { label: "Three-Point %", fmt: formatPercent },
    ftp: { label: "Free Throw %", fmt: formatPercent },
    steals: { label: "Steals per Game", fmt: formatDecimal },
    blocks: { label: "Blocks per Game", fmt: formatDecimal },
    turnovers: {
      label: "Turnovers per Game",
      fmt: formatDecimal,
      invert: true,
    },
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
        <h1
          style={{
            margin: 0,
            fontSize: 36,
            letterSpacing: 1,
            textTransform: "uppercase",
          }}
        >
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
        <div style={{ marginTop: 6, fontSize: 14, opacity: 0.7 }}>
          Season {2025}
        </div>
      </div>

      {/* Layouts */}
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
              Comparing stats for the NBA season. Teams showing all zeros did
              not play in this season.
            </div>
          </Panel>
        </div>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "300px 1fr 320px",
            gap: 16,
          }}
        >
          {/* Left column: Recent games */}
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

          {/* Center column: Home or Stats */}
          <div>
            {tab === "home" ? (
              <Panel title="NBA News & Highlights">
                {newsLoading ? (
                  <div
                    style={{ padding: 20, textAlign: "center", opacity: 0.7 }}
                  >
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
              <Panel title="Season 2025">
                <NBAStatsOverview games={games} teams={teams} />
              </Panel>
            )}
          </div>

          {/* Right column: Leaderboards */}
          <div>
            <Panel title="Leaderboard">
              {teams.length === 0 ? (
                <div style={{ opacity: 0.7 }}>No teams loaded</div>
              ) : (
                <div style={{ paddingRight: 4 }}>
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

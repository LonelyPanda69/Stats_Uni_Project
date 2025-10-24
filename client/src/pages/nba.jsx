import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import SegmentedToggle from "../components/SegmentedToggle.jsx";

const todayISO = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

function Panel({ title, children }) {
  return (
    <section
      style={{
        border: "1px solid #2a2a2a",
        borderRadius: 12,
        padding: 16,
        background: "#151515",
      }}
    >
      <h3 style={{ marginTop: 0 }}>{title}</h3>
      {children}
    </section>
  );
}

function GameRow({ g }) {
  const hasScore = g.away.score != null && g.home.score != null;
  const score = hasScore ? `${g.away.score}–${g.home.score}` : g.status;
  return (
    <Link to={`/nba/${g.home.id}`} style={{ textDecoration: "none", color: "inherit" }}>
      <div
        style={{
          border: "1px solid #2a2a2a",
          borderRadius: 10,
          padding: 10,
          background: "#141414",
          display: "flex",
          alignItems: "center",
          gap: 8,
        }}
      >
        <span style={{ fontSize: 12, opacity: 0.7, minWidth: 72 }}>
          {new Date(g.date).toLocaleDateString()}
        </span>
        <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
          {g.away.logo ? <img src={g.away.logo} alt="" width={18} height={18} /> : null}
          <span style={{ fontSize: 13 }}>{g.away.code || g.away.name}</span>
          <span style={{ opacity: 0.6 }}>@</span>
          {g.home.logo ? <img src={g.home.logo} alt="" width={18} height={18} /> : null}
          <span style={{ fontSize: 13 }}>{g.home.code || g.home.name}</span>
        </div>
        <div style={{ marginLeft: "auto" }}>
          <strong>{score}</strong>
        </div>
      </div>
    </Link>
  );
}

function LadderRow({ idx, team }) {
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
        <div style={{ overflow: "hidden" }}>
          <strong style={{ fontSize: 14 }}>{team.name}</strong>
          <div style={{ fontSize: 12, opacity: 0.7 }}>{team.city}</div>
        </div>
      </div>
    </Link>
  );
}

export default function NBA() {
  const [tab, setTab] = useState("home");
  const [games, setGames] = useState([]);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  const date = todayISO();

useEffect(() => {
  let alive = true;
  (async () => {
    try {
      setLoading(true);
      const [gRes, tRes] = await Promise.all([
        fetch(`/api/nba/games?date=${date}&league=standard`),
        fetch(`/api/nba/teams`),
      ]);
      if (!gRes.ok) throw new Error(`games HTTP ${gRes.status}`);
      if (!tRes.ok) throw new Error(`teams HTTP ${tRes.status}`);

      const gJson = await gRes.json();
      const tJson = await tRes.json();

      if (!alive) return;

      const gamesParsed = (gJson.response || []).map((g) => ({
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
      }));

      const shuffled = [...(tJson?.teams || [])].sort(() => Math.random() - 0.5);

      setGames(gamesParsed);
      setTeams(shuffled);
    } catch (e) {
      if (alive) setErr(e.message || "Failed to load NBA data");
    } finally {
      if (alive) setLoading(false);
    }
  })();
  return () => {
    alive = false;
  };
}, [date]);

  if (loading) return <div style={{ padding: 24 }}>Loading…</div>;
  if (err) return <div style={{ padding: 24, color: "tomato" }}>Error: {err}</div>;

  const totalGames = games.length;
  const totalPoints = games.reduce(
    (sum, g) => sum + (g.home.score || 0) + (g.away.score || 0),
    0
  );
  const avgPoints = totalGames > 0 ? (totalPoints / totalGames).toFixed(1) : 0;

  return (
    <div style={{ padding: 24 }}>
      <div
  style={{
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    textAlign: "center",
    marginBottom: 24,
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
      onChange={setTab}
      options={[
        { label: "Home", value: "home" },
        { label: "Stats", value: "stats" },
      ]}
    />
  </div>

  <div style={{ marginTop: 6, fontSize: 14, opacity: 0.7 }}>
    Season {new Date().getFullYear()}
  </div>
</div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "300px 1fr 320px",
          gap: 16,
        }}
      >
        {/* leftside which will show the recent games */}
        <div>
          <Panel title="Recent">
            {games.length === 0 && <div style={{ opacity: 0.7 }}>No games today.</div>}
            <div style={{ display: "grid", gap: 10 }}>
              {games.map((g) => (
                <GameRow key={g.id} g={g} />
              ))}
            </div>
          </Panel>
        </div>

        {/* Center which has the home and stats toggle */}
        <div>
          {tab === "home" ? (
            <Panel title="Advertisement Feed">
              <div
                style={{
                  height: 220,
                  display: "grid",
                  placeItems: "center",
                  border: "1px dashed #333",
                  borderRadius: 10,
                  color: "#999",
                }}
              >
                Our advertisements will go here
              </div>
            </Panel>
          ) : (
            <Panel title="Today's Summary Stats">
              <div style={{ fontSize: 15, lineHeight: 1.8 }}>
                <div>🕹️ Total Games: <strong>{totalGames}</strong></div>
                <div>🏀 Total Combined Points: <strong>{totalPoints}</strong></div>
                <div>📊 Average Points per Game: <strong>{avgPoints}</strong></div>
              </div>
              {totalGames === 0 && (
                <div style={{ opacity: 0.6, marginTop: 12 }}>
                  No games found for today — check back later!
                </div>
              )}
            </Panel>
          )}
        </div>

        {/* rightside that shows the Leaderboard */}
        <div>
          <Panel title="Leaderboard">
            <div
              style={{
                maxHeight: "calc(100vh - 160px)",
                overflowY: "auto",
                paddingRight: 4,
              }}
            >
              {teams.map((t, i) => (
                <LadderRow
                  key={t.id}
                  idx={i + 1}
                  team={{
                    id: t.id,
                    name: t.name,
                    logo: t.logo,
                    city: t.city,
                  }}
                />
              ))}
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}

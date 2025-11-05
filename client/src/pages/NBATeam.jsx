import { useEffect, useMemo, useState } from "react";
import { useParams, useLocation, useNavigate, Link } from "react-router-dom";
import SegmentedToggle from "../components/SegmentedToggle.jsx";
import { getApiUrl } from "../lib/api.js";

function Stat({ label, value }) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        padding: "6px 0",
        borderBottom: "1px solid #222",
      }}
    >
      <span style={{ opacity: 0.8 }}>{label}</span>
      <strong>{value ?? "—"}</strong>
    </div>
  );
}

function useQuery() {
  const { search } = useLocation();
  return new URLSearchParams(search);
}

export default function NBATeam() {
  const { id } = useParams();
  const navigate = useNavigate();
  const query = useQuery();
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);

  const season = query.get("season") || 2023;
  const tabQuery = (query.get("tab") || "home").toLowerCase();
  const [tab, setTab] = useState(tabQuery === "stats" ? "stats" : "home");

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    params.set("tab", tab);
    params.set("season", season);
    navigate({ search: params.toString() }, { replace: true });
  }, [tab, season, navigate]);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        setLoading(true);
        console.log("Fetching team:", id, "season:", season);
        const r = await fetch(
          getApiUrl(`/api/nba/teams/${id}/summary?season=${season}`)
        );
        console.log("Response status:", r.status);
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const json = await r.json();
        console.log("Received data:", json);
        if (alive) setData(json);
      } catch (e) {
        console.error("Error loading team:", e);
        if (alive) setErr(e.message || "Failed to load team");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [id, season]);

  const team = data?.team;
  const s = data?.standings;
  const stats = data?.stats;
  const recent = data?.recentGames || [];

  const record = useMemo(() => {
    if (s?.wins == null || s?.losses == null) return "—";
    const pct =
      s?.winPct != null ? (Number(s.winPct) * 100).toFixed(1) + "%" : "—";
    return `${s.wins}-${s.losses} (${pct})`;
  }, [s]);

  if (loading) return <div style={{ padding: 24 }}>Loading team…</div>;
  if (err)
    return <div style={{ padding: 24, color: "tomato" }}>Error: {err}</div>;
  if (!team) return <div style={{ padding: 24 }}>Team not found.</div>;

  return (
    <div style={{ padding: 24 }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          marginBottom: 12,
        }}
      >
        <Link to="/nba" style={{ color: "#8ab4f8" }}>
          ← Back to NBA
        </Link>
        <div style={{ marginLeft: "auto" }}>
          <SegmentedToggle
            value={tab}
            onChange={setTab}
            options={[
              { label: "Home", value: "home" },
              { label: "Stats", value: "stats" },
            ]}
          />
        </div>
      </div>

      {/* Header */}
      <header
        style={{
          display: "flex",
          gap: 16,
          alignItems: "center",
          marginBottom: 16,
        }}
      >
        {team.logo ? (
          <img
            src={team.logo}
            alt={`${team.name} logo`}
            style={{ width: 96, height: 96, objectFit: "contain" }}
          />
        ) : (
          <div
            style={{
              width: 96,
              height: 96,
              borderRadius: 16,
              background: "#222",
              display: "grid",
              placeItems: "center",
              fontWeight: 800,
            }}
          >
            {(team.code || team.name || "??").slice(0, 3).toUpperCase()}
          </div>
        )}
        <div>
          <h1 style={{ margin: 0 }}>{team.name}</h1>
          <div style={{ opacity: 0.85 }}>{team.city || "—"}</div>
          <div style={{ opacity: 0.7, fontSize: 14 }}>
            {team.conference || "—"} {team.division ? `· ${team.division}` : ""}
          </div>
        </div>
        <div style={{ marginLeft: "auto", opacity: 0.7 }}>
          Season {data?.season}
        </div>
      </header>

      {tab === "home" ? (
        <HomePanel s={s} record={record} recent={recent} />
      ) : (
        <StatsPanel stats={stats} />
      )}
    </div>
  );
}

function HomePanel({ s, record, recent }) {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
        gap: 16,
      }}
    >
      <section
        style={{
          border: "1px solid #2a2a2a",
          borderRadius: 12,
          padding: 16,
          background: "#151515",
        }}
      >
        <h3 style={{ marginTop: 0 }}>Season Snapshot</h3>
        <Stat label="Record" value={record} />
        <Stat label="Conference Rank" value={s?.conferenceRank ?? "—"} />
        <Stat label="Division Rank" value={s?.divisionRank ?? "—"} />
        <Stat label="Games Played" value={s?.gamesPlayed ?? "—"} />
        {s?.home && <Stat label="Home" value={`${s.home.w}-${s.home.l}`} />}
        {s?.away && <Stat label="Away" value={`${s.away.w}-${s.away.l}`} />}
        {typeof s?.streak === "number" && (
          <Stat
            label="Streak"
            value={(s.streak >= 0 ? "W" : "L") + Math.abs(s.streak)}
          />
        )}
      </section>

      <section
        style={{
          border: "1px solid #2a2a2a",
          borderRadius: 12,
          padding: 16,
          background: "#151515",
        }}
      >
        <h3 style={{ marginTop: 0 }}>Recent Games</h3>
        {recent.length === 0 && (
          <div style={{ opacity: 0.7 }}>No games found.</div>
        )}
        {recent.map((g) => (
          <div
            key={g.id}
            style={{ padding: "8px 0", borderBottom: "1px solid #222" }}
          >
            <div style={{ fontSize: 12, opacity: 0.7 }}>
              {new Date(g.date).toLocaleDateString()}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <TeamSide side={g.away} />
              <span style={{ opacity: 0.6 }}>@</span>
              <TeamSide side={g.home} />
              <div style={{ marginLeft: "auto" }}>
                {g.away.score != null && g.home.score != null ? (
                  <strong>
                    {g.away.score}–{g.home.score}
                  </strong>
                ) : (
                  <span style={{ opacity: 0.7 }}>{g.status}</span>
                )}
              </div>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}

function StatsPanel({ stats }) {
  if (
    !stats ||
    (stats.points === null && stats.rebounds === null && stats.assists === null)
  ) {
    return (
      <div
        style={{
          border: "1px solid #2a2a2a",
          borderRadius: 12,
          padding: 16,
          background: "#151515",
        }}
      >
        <h3 style={{ marginTop: 0 }}>Team Averages</h3>
        <div style={{ opacity: 0.7, padding: "20px 0" }}>
          No statistics available for this season.
          <div style={{ marginTop: 8, fontSize: 14 }}>
            Try changing the season in the URL: ?season=2023
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
        gap: 16,
      }}
    >
      <section
        style={{
          border: "1px solid #2a2a2a",
          borderRadius: 12,
          padding: 16,
          background: "#151515",
        }}
      >
        <h3 style={{ marginTop: 0 }}>Team Averages</h3>
        <Stat label="Points (PPG)" value={stats?.points} />
        <Stat label="Rebounds (RPG)" value={stats?.rebounds} />
        <Stat label="Assists (APG)" value={stats?.assists} />
        <Stat label="FG%" value={stats?.fgp != null ? `${stats.fgp}%` : "—"} />
        <Stat label="3P%" value={stats?.tpp != null ? `${stats.tpp}%` : "—"} />
        <Stat label="FT%" value={stats?.ftp != null ? `${stats.ftp}%` : "—"} />
        {stats?.steals != null && <Stat label="Steals" value={stats.steals} />}
        {stats?.blocks != null && <Stat label="Blocks" value={stats.blocks} />}
        {stats?.turnovers != null && (
          <Stat label="Turnovers" value={stats.turnovers} />
        )}
      </section>
    </div>
  );
}

function TeamSide({ side }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
      {side.logo ? (
        <img
          src={side.logo}
          alt=""
          width={22}
          height={22}
          style={{ objectFit: "contain" }}
        />
      ) : (
        <div
          style={{ width: 22, height: 22, borderRadius: 4, background: "#222" }}
        />
      )}
      <span style={{ fontSize: 13 }}>{side.code || side.name}</span>
    </div>
  );
}

import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

function Panel({ title, children }) {
  return (
    <section style={{ border: "1px solid #2a2a2a", borderRadius: 12, padding: 16, background: "#151515" }}>
      {title ? <h3 style={{ marginTop: 0 }}>{title}</h3> : null}
      {children}
    </section>
  );
}

function LadderRow({ idx, team }) {
  return (
    <Link to={`/f1/team/${team.id}`} style={{ textDecoration: "none", color: "inherit" }}>
      <div
        style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 10px", borderBottom: "1px solid #222",
                 transition: "background 120ms ease" }}
        onMouseEnter={(e) => (e.currentTarget.style.background = "#1b1b1b")}
        onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
      >
        <div style={{ width: 22, height: 22, borderRadius: 6, background: "#222",
                      display: "grid", placeItems: "center", fontSize: 12 }}>{idx}</div>
        <div style={{ width: 22, height: 22, borderRadius: 11, background: `#${team.team_colour || "444"}` }} />
        <div style={{ minWidth: 0 }}>
          <strong style={{ fontSize: 14, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {team.name}
          </strong>
          <div style={{ fontSize: 12, opacity: 0.7 }}>{team.drivers?.map(d => d.acronym).join(", ")}</div>
        </div>
      </div>
    </Link>
  );
}

export default function F1() {
  const [tab, setTab] = useState("home");
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        setLoading(true);
        const r = await fetch("https://api.openf1.org/v1/drivers?session_key=latest");
        if (!r.ok) throw new Error(`drivers HTTP ${r.status}`);
        const drivers = await r.json();
        const teamMap = new Map();
        for (const d of drivers) {
          if (!d.team_name) continue;
          if (!teamMap.has(d.team_name)) {
            teamMap.set(d.team_name, {
              id: d.team_name.toLowerCase().replace(/\s+/g, "_"),
              name: d.team_name,
              team_colour: d.team_colour,
              drivers: [],
            });
          }
          teamMap.get(d.team_name).drivers.push({
            number: d.driver_number,
            name: d.full_name,
            acronym: d.name_acronym,
          });
        }

        let arr = Array.from(teamMap.values());
        arr = arr.sort(() => Math.random() - 0.5);

        if (!alive) return;
        setTeams(arr);
      } catch (e) {
        if (alive) setErr(e.message || "Failed to load F1 teams");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, []);

  const totalTeams = teams.length;
  const totalDrivers = useMemo(() => teams.reduce((s, t) => s + (t.drivers?.length || 0), 0), [teams]);
  const avgDrivers = totalTeams ? (totalDrivers / totalTeams).toFixed(1) : 0;

  if (loading) return <div style={{ padding: 24 }}>Loading…</div>;
  if (err) return <div style={{ padding: 24, color: "tomato" }}>Error: {err}</div>;

  return (
    <div style={{ padding: 24 }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", marginBottom: 24 }}>
        <h1 style={{ margin: 0, fontSize: 36, letterSpacing: 1, textTransform: "uppercase" }}>F1</h1>
        <div style={{ marginTop: 8, display: "flex", gap: 8 }}>
          <button
            onClick={() => setTab("home")}
            style={{ padding: "6px 12px", borderRadius: 999, border: "1px solid #2a2a2a",
                     background: tab === "home" ? "#2b5cff" : "transparent", color: "#fff" }}
          >
            Home
          </button>
          <button
            onClick={() => setTab("stats")}
            style={{ padding: "6px 12px", borderRadius: 999, border: "1px solid #2a2a2a",
                     background: tab === "stats" ? "#2b5cff" : "transparent", color: "#fff" }}
          >
            Stats
          </button>
        </div>
        <div style={{ marginTop: 6, fontSize: 14, opacity: 0.7 }}>Season {new Date().getFullYear()}</div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "300px 1fr 320px", gap: 16 }}>
        <Panel title="Recent">
          <div style={{ opacity: 0.7 }}>No sessions today.</div>
        </Panel>

        {tab === "home" ? (
          <Panel title="Advertisement Feed">
            <div style={{ height: 220, display: "grid", placeItems: "center",
                          border: "1px dashed #333", borderRadius: 10, color: "#999" }}>
              🪧 Placeholder — upcoming API-based advertisements here
            </div>
          </Panel>
        ) : (
          <Panel title="Today's Summary Stats">
            <div style={{ fontSize: 15, lineHeight: 1.8 }}>
              <div>🏁 Total Teams: <strong>{totalTeams}</strong></div>
              <div>👥 Total Drivers (latest session): <strong>{totalDrivers}</strong></div>
              <div>📊 Avg Drivers per Team: <strong>{avgDrivers}</strong></div>
            </div>
          </Panel>
        )}

        <Panel title="Leaderboard">
          <div style={{ maxHeight: "calc(100vh - 160px)", overflowY: "auto", paddingRight: 4 }}>
            {teams.map((t, i) => (
              <LadderRow key={t.id} idx={i + 1} team={t} />
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}

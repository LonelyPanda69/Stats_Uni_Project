import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import SegmentedToggle from "../components/SegmentedToggle";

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
        <div style={{ minWidth: 0, flex: 1, textAlign: "center" }}>
          <strong style={{ fontSize: 14, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {team.name}
          </strong>
          <div style={{ fontSize: 12, opacity: 0.7 }}>
            {team.drivers?.map(d => d.acronym).join(", ")}
          </div>
        </div>
      </div>
    </Link>
  );
}

export default function F1() {
  const [tab, setTab] = useState("home");
  const [standings, setStandings] = useState([]);
  const [teamsMeta, setTeamsMeta] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        setLoading(true);
        const [rStand, rMeta] = await Promise.all([
          fetch(`/api/f1/constructor-standings?season=current`),
          fetch(`/api/f1/teams`),
        ]);
        if (!rStand.ok) throw new Error(`standings HTTP ${rStand.status}`);
        if (!rMeta.ok) throw new Error(`teams HTTP ${rMeta.status}`);
        const [jsonStand, jsonMeta] = await Promise.all([rStand.json(), rMeta.json()]);
        if (!alive) return;
        const arr = Array.isArray(jsonStand.standings) ? jsonStand.standings : [];
        const metaTeams = Array.isArray(jsonMeta?.teams) ? jsonMeta.teams : [];
        setStandings(arr.sort((a, b) => a.position - b.position));
        setTeamsMeta(metaTeams);
      } catch (e) {
        if (alive) setErr(e.message || "Failed to load constructor standings");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, []);

  const totalTeams = standings.length;
  const totalPoints = useMemo(() => standings.reduce((s, t) => s + (t.points || 0), 0), [standings]);
  const avgPoints = totalTeams ? (totalPoints / totalTeams).toFixed(1) : 0;

  if (loading) return <div style={{ padding: 24 }}>Loading…</div>;
  if (err) return <div style={{ padding: 24, color: "tomato" }}>Error: {err}</div>;

  return (
    <div style={{ padding: 24 }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", marginBottom: 24 }}>
        <h1 style={{ margin: 0, fontSize: 36, letterSpacing: 1, textTransform: "uppercase" }}>F1</h1>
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
        <div style={{ marginTop: 6, fontSize: 14, opacity: 0.7 }}>Season {new Date().getFullYear()}</div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "300px 1fr 320px", gap: 16 }}>
        <Panel title="Recent">
          <div style={{ opacity: 0.7 }}>No sessions today.</div>
        </Panel>

        {tab === "home" ? (
          <Panel title="F1 News & Highlights">
            <div style={{ height: 220, display: "grid", placeItems: "center",
                          border: "1px dashed #333", borderRadius: 10, color: "#999" }}>
              🪧 Placeholder — upcoming API-based advertisements here
            </div>
          </Panel>
        ) : (
          <Panel title="Today's Summary Stats">
            <div style={{ fontSize: 15, lineHeight: 1.8 }}>
              <div>placeholder</div>
            </div>
          </Panel>
        )}

        <Panel title="Leaderboard">
          <div style={{ paddingRight: 4 }}>
            {standings.map((t) => (
              <ConstructorRow key={t.constructorId} team={t} meta={matchTeamMeta(t, teamsMeta)} />
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}

function ConstructorRow({ team, meta }) {
  const RowInner = (
    <div
      style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 10px", borderBottom: "1px solid #222",
               transition: "background 120ms ease" }}
      onMouseEnter={(e) => (e.currentTarget.style.background = "#1b1b1b")}
      onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
    >
      <div style={{ width: 22, height: 22, borderRadius: 6, background: "#222",
                    display: "grid", placeItems: "center", fontSize: 12 }}>{team.position}</div>
      <div style={{ width: 22, height: 22, borderRadius: 11, background: `#${meta?.team_colour || "2a2a2a"}` }} />
      <div style={{ minWidth: 0, flex: 1, textAlign: "center" }}>
        <strong style={{ fontSize: 14, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          {team.name}
        </strong>
        <div style={{ fontSize: 12, opacity: 0.7 }}>Points: {team.points} · Wins: {team.wins}</div>
      </div>
    </div>
  );

  return meta?.id ? (
    <Link to={`/f1/team/${meta.id}`} style={{ textDecoration: "none", color: "inherit" }}>
      {RowInner}
    </Link>
  ) : RowInner;
}

function matchTeamMeta(standing, teams) {
  if (!standing || !Array.isArray(teams)) return null;
  const id = String(standing.constructorId || "").toLowerCase();
  const name = String(standing.name || "").toLowerCase();

  const keywords = {
    mercedes: ["mercedes"],
    red_bull: ["red bull"],
    ferrari: ["ferrari"],
    mclaren: ["mclaren"],
    aston_martin: ["aston martin"],
    alpine: ["alpine"],
    rb: [
      "racing bulls",
      "rb f1",
      "rb f1 team",
      "visa cash app rb",
      "vcarb",
      "rb",
    ],
    williams: ["williams"],
    // fix sauber to stake / kick
    sauber: ["sauber", "stake", "kick sauber", "kick"],
    haas: ["haas"],
  };

  const pats = keywords[id] || [name];

  const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const hay = teams.map((t) => ({ ...t, _n: norm(t.name || "") }));

  if (id) {
    const byId = teams.find((t) => {
      const tid = String(t.id || "").toLowerCase();
      if (id === "rb") {
        if (tid.includes("red_bull")) return false;
        return tid.startsWith("rb") || tid.includes("racing_bulls") || tid.includes("rb_f1");
      }
      return tid === id || tid.includes(id);
    });
    if (byId) return byId;
  }

  for (const k of pats) {
    const kn = norm(k);
    const hit = hay.find((t) => {
      if (id === "rb" && t._n.includes("red bull")) return false;
      return t._n.includes(kn) || kn.includes(t._n);
    });
    if (hit) return hit;
  }

  const nn = norm(name);
  const byName = hay.find((t) => t._n.includes(nn) || nn.includes(t._n));
  if (byName) return byName;

  return null;
}

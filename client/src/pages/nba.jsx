import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

export default function NBA() {
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [q, setQ] = useState("");

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        setLoading(true);
        const r = await fetch("/api/nba/teams");
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const data = await r.json();
        if (alive) setTeams(data?.teams || []);
      } catch (e) {
        if (alive) setErr(e.message || "Failed to load teams");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, []);

  const filtered = useMemo(() => {
    const qq = q.trim().toLowerCase();
    return teams.filter(t =>
      !qq ||
      t.name.toLowerCase().includes(qq) ||
      (t.city || "").toLowerCase().includes(qq) ||
      (t.code || "").toLowerCase().includes(qq)
    );
  }, [teams, q]);

  if (loading) return <div style={{ padding: 24 }}>Loading NBA teams…</div>;
  if (err) return <div style={{ padding: 24, color: "tomato" }}>Error: {err}</div>;

  return (
    <div style={{ padding: 24 }}>
      <h1 style={{ marginBottom: 16, textAlign: "center" }}>NBA Teams</h1>

      <div style={{ display: "flex", gap: 12, marginBottom: 16, alignItems: "center" }}>
        <input
          value={q}
          onChange={e => setQ(e.target.value)}
          placeholder="Search teams…"
          style={{ padding: "8px 12px", minWidth: 260, borderRadius: 10, border: "1px solid #2a2a2a", background: "#111", color: "#eee" }}
        />
        <div style={{ marginLeft: "auto", opacity: 0.7 }}>
          Showing {filtered.length} / {teams.length}
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
          gap: 16,
        }}
      >
        {filtered.map(team => (
          <Link
            key={team.id}
            to={`/nba/${team.id}`}
            aria-label={`Open ${team.name} page`}
            style={{ textDecoration: "none" }}
          >
            <TeamCard team={team} />
          </Link>
        ))}
      </div>
    </div>
  );
}

function TeamCard({ team }) {
  const [imgOk, setImgOk] = useState(Boolean(team.logo));

  return (
    <div
      style={{
        border: "1px solid #2a2a2a",
        borderRadius: 12,
        padding: 16,
        background: "#151515",
        color: "#eee",
        boxShadow: "0 2px 6px rgba(0,0,0,0.25)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 10,
        cursor: "pointer",
        transition: "transform 120ms ease, border-color 120ms ease",
      }}
      onMouseEnter={e => (e.currentTarget.style.transform = "translateY(-2px)")}
      onMouseLeave={e => (e.currentTarget.style.transform = "translateY(0)")}
    >
      <div
        style={{
          width: "100%",
          height: 90,
          display: "grid",
          placeItems: "center",
          marginBottom: 4,
        }}
      >
        {imgOk ? (
          <img
            src={team.logo}
            alt={`${team.name} logo`}
            style={{ maxWidth: "120px", maxHeight: "80px", objectFit: "contain" }}
            loading="lazy"
            onError={() => setImgOk(false)}
          />
        ) : (
          <div
            title={team.name}
            style={{
              width: 80,
              height: 80,
              borderRadius: "50%",
              background: "#222",
              display: "grid",
              placeItems: "center",
              fontWeight: 800,
              fontSize: 22,
              letterSpacing: 1,
            }}
          >
            {(team.code || team.name || "??").toUpperCase().slice(0, 3)}
          </div>
        )}
      </div>

      <div style={{ textAlign: "center", lineHeight: 1.2 }}>
        <div style={{ fontWeight: 800, fontSize: 18 }}>{team.name}</div>
        <div style={{ fontSize: 13, opacity: 0.85 }}>{team.city || "—"}</div>
        <div style={{ fontSize: 12, opacity: 0.7, marginTop: 4 }}>
          {team.conference || "—"} {team.division ? `· ${team.division}` : ""}
        </div>
      </div>
    </div>
  );
}

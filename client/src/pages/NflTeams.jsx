import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import SegmentedToggle from "../components/SegmentedToggle.jsx";

// --- helper: treat AFC/NFC (and similar) as conferences, not teams
function isConferenceEntry(t) {
  const name = String(t.displayName || t.name || t.nickname || "")
    .trim()
    .toUpperCase();
  const abbr = String(t.abbrev || t.abbreviation || "")
    .trim()
    .toUpperCase();
  const type = String(t.type || t.groupType || t.category || "").toLowerCase();

  const looksLikeConferenceName =
    name === "AFC" || name === "NFC" || name.endsWith(" CONFERENCE");

  const looksLikeConferenceAbbr = abbr === "AFC" || abbr === "NFC";
  const looksLikeConferenceType =
    type === "conference" || type === "group" || type === "league";

  return (
    looksLikeConferenceName ||
    looksLikeConferenceAbbr ||
    looksLikeConferenceType
  );
}

// ——— Reusable bits to match NBA look ———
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

function LadderRow({ idx, team }) {
  return (
    <Link
      to={`/nfl/team/${team.id}`}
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
          <strong style={{ fontSize: 14 }}>{team.name || "Unknown"}</strong>
          {team.city && (
            <div style={{ fontSize: 12, opacity: 0.7 }}>{team.city}</div>
          )}
        </div>
      </div>
    </Link>
  );
}

export default function NFLTeams() {
  const [tab, setTab] = useState("home");
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        setLoading(true);
        const res = await fetch("/api/nfl/teams");
        if (!res.ok) throw new Error(`teams HTTP ${res.status}`);
        const data = await res.json();

        // Filter out conference rows (AFC/NFC) before normalising
        const list = Array.isArray(data) ? data : data?.teams || [];
        const filtered = list.filter((t) => !isConferenceEntry(t));

        // Normalize shape used by the ladder
        const normalized = filtered.map((t, i) => ({
          id:
            t.id ??
            t.teamId ??
            t.uid ??
            String(t.slug || t.abbrev || t.name || `team-${i}`),
          name: t.displayName || t.name || t.nickname || t.abbrev || "Unknown",
          city: t.location || t.city || "",
          logo: t.logo || t.logos?.[0]?.href || t.logos?.[0]?.url || "",
        }));

        // Alphabetical for now
        const sorted = normalized.sort((a, b) => a.name.localeCompare(b.name));

        if (alive) setTeams(sorted);
      } catch (e) {
        if (alive) setErr(e.message || "Failed to load NFL teams");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  if (loading) return <div style={{ padding: 24 }}>Loading…</div>;
  if (err)
    return <div style={{ padding: 24, color: "tomato" }}>Error: {err}</div>;

  return (
    <div style={{ padding: 24 }}>
      {/* Page header to match NBA */}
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
          NFL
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

      {/* Three-column layout like NBA: [left games] [center panel] [right ladder] */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "300px 1fr 320px",
          gap: 16,
        }}
      >
        {/* Left: Recent (placeholder for now) */}
        <div>
          <Panel title="Recent">
            <div style={{ opacity: 0.7 }}>Game feed coming soon for NFL.</div>
          </Panel>
        </div>

        {/* Center: Home / Stats */}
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
                <div>
                  🏈 Teams Loaded: <strong>{teams.length}</strong>
                </div>
                <div style={{ opacity: 0.7, fontSize: 13, marginTop: 8 }}>
                  Swap this for real game/league stats once your NFL endpoints
                  are ready.
                </div>
              </div>
            </Panel>
          )}
        </div>

        {/* Right: Ladder with clickable teams */}
        <div>
          <Panel title="Leaderboard">
            <div>
              {teams.map((t, i) => (
                <LadderRow
                  key={t.id || `${t.name}-${i}`}
                  idx={i + 1}
                  team={t}
                />
              ))}
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}

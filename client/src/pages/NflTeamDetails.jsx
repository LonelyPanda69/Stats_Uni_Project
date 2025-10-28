import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import SegmentedToggle from "../components/SegmentedToggle.jsx";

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

export default function NFLTeamDetails() {
  const { teamId } = useParams();
  const [team, setTeam] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("home");

  // Direct RapidAPI fetch (ok per your note)
  const RAPID_API_KEY = "dcaf562b23msha2bcc8c31a69e2fp1e57d2jsn984f09ffea81";
  const BASE_URL = "https://nfl-api-data.p.rapidapi.com";

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        setLoading(true);
        const r = await fetch(
          `${BASE_URL}/nfl-team-info/v1/data?id=${teamId}`,
          {
            headers: {
              "x-rapidapi-host": "nfl-api-data.p.rapidapi.com",
              "x-rapidapi-key": RAPID_API_KEY,
            },
          }
        );
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const json = await r.json();
        if (!alive) return;
        setTeam(json?.team || null);
      } catch (e) {
        if (alive) setError(e.message || "Failed to fetch team");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [teamId]);

  if (loading) return <div style={{ padding: 24 }}>Loading team…</div>;
  if (error)
    return <div style={{ padding: 24, color: "tomato" }}>Error: {error}</div>;
  if (!team) return <div style={{ padding: 24 }}>Team not found.</div>;

  const title = team.displayName || team.name || team.abbrev || "NFL Team";
  const logo = team.logo;
  const conf = team.conference || "—";
  const div = team.division || "—";
  const record = team.recordSummary || "—";
  const season = team.seasonSummary || `Season ${new Date().getFullYear()}`;
  const city = team.location || team.city || "";
  const clubhouse = team.clubhouse;

  return (
    <div style={{ padding: 24 }}>
      {/* Header & Controls (match NBA look) */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          marginBottom: 12,
        }}
      >
        <Link to="/nfl" style={{ color: "#8ab4f8" }}>
          ← Back to NFL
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

      {/* Team header */}
      <header
        style={{
          display: "flex",
          gap: 16,
          alignItems: "center",
          marginBottom: 16,
        }}
      >
        {logo ? (
          <img
            src={logo}
            alt={`${title} logo`}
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
            {(title || "NFL").slice(0, 3).toUpperCase()}
          </div>
        )}
        <div>
          <h1 style={{ margin: 0 }}>{title}</h1>
          {city && <div style={{ opacity: 0.85 }}>{city}</div>}
          <div style={{ opacity: 0.7, fontSize: 14 }}>
            {conf} {div ? `· ${div}` : ""}
          </div>
        </div>
        <div style={{ marginLeft: "auto", opacity: 0.7 }}>{season}</div>
      </header>

      {/* Panels */}
      {tab === "home" ? (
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
            <Stat label="Conference" value={conf} />
            <Stat label="Division" value={div} />
          </section>

          <section
            style={{
              border: "1px solid #2a2a2a",
              borderRadius: 12,
              padding: 16,
              background: "#151515",
            }}
          >
            <h3 style={{ marginTop: 0 }}>Links</h3>
            {clubhouse ? (
              <a
                href={clubhouse}
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: "#8ab4f8" }}
              >
                View Team Profile on ESPN
              </a>
            ) : (
              <div style={{ opacity: 0.7 }}>No external links found.</div>
            )}
          </section>
        </div>
      ) : (
        <section
          style={{
            border: "1px solid #2a2a2a",
            borderRadius: 12,
            padding: 16,
            background: "#151515",
          }}
        >
          <h3 style={{ marginTop: 0 }}>Team Stats</h3>
          <div style={{ opacity: 0.7 }}>Detailed NFL stats coming soon.</div>
        </section>
      )}
    </div>
  );
}

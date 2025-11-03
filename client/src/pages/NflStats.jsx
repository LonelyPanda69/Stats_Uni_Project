// src/pages/NflStats.jsx
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import SegmentedToggle from "../components/SegmentedToggle.jsx";

/* ========== Small UI bits ========== */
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

function StatCard({ label, value }) {
  return (
    <div
      style={{
        border: "1px solid #222",
        borderRadius: 10,
        padding: 12,
        background: "#0b1220",
        minHeight: 72,
        display: "grid",
        alignContent: "space-between",
      }}
    >
      <div style={{ fontSize: 12, opacity: 0.75 }}>{label}</div>
      <div style={{ fontSize: 20, fontWeight: 700 }}>{value ?? "—"}</div>
    </div>
  );
}

function StatRow({ s }) {
  return (
    <tr style={{ borderTop: "1px solid #111" }}>
      <td style={{ padding: "7px 10px" }}>{s.label || s.key}</td>
      <td
        style={{
          padding: "7px 10px",
          fontFamily: "ui-monospace, Menlo, monospace",
        }}
      >
        {s.displayValue ?? (s.value != null ? String(s.value) : "—")}
      </td>
      <td style={{ padding: "7px 10px" }}>
        {s.perGameDisplayValue ??
          (s.perGameValue != null ? String(s.perGameValue) : "—")}
      </td>
      <td style={{ padding: "7px 10px" }}>
        {s.rankDisplayValue ?? (s.rank != null ? `#${s.rank}` : "—")}
      </td>
    </tr>
  );
}

function CategoryCard({ name, cat }) {
  return (
    <div
      style={{
        border: "1px solid #222",
        borderRadius: 10,
        overflow: "hidden",
        marginBottom: 12,
      }}
    >
      <div
        style={{ background: "#0b1220", padding: "10px 12px", fontWeight: 700 }}
      >
        {cat.displayName || name}{" "}
        <span style={{ opacity: 0.6, fontWeight: 400 }}>
          ({cat.abbreviation})
        </span>
      </div>
      <table style={{ width: "100%", fontSize: 13 }}>
        <thead style={{ background: "#0f172a" }}>
          <tr>
            <th
              style={{ textAlign: "left", padding: "8px 10px", width: "40%" }}
            >
              Stat
            </th>
            <th style={{ textAlign: "left", padding: "8px 10px" }}>Value</th>
            <th style={{ textAlign: "left", padding: "8px 10px" }}>Per-Game</th>
            <th style={{ textAlign: "left", padding: "8px 10px" }}>Rank</th>
          </tr>
        </thead>
        <tbody>
          {(cat.stats || []).map((s, i) => (
            <StatRow key={s.key || i} s={s} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function LadderRow({ idx, team, active, onSelect }) {
  return (
    <button
      onClick={() => onSelect(team.id)}
      style={{
        display: "flex",
        alignItems: "center",
        gap: 8,
        padding: "8px 10px",
        width: "100%",
        textAlign: "left",
        border: "none",
        background: active ? "#1f2937" : "transparent",
        color: "inherit",
        cursor: "pointer",
        borderBottom: "1px solid #222",
        transition: "background 120ms ease, box-shadow 120ms ease",
        boxShadow: active ? "inset 0 0 0 1px #334155" : "none",
        borderRadius: active ? 8 : 0,
      }}
      onMouseEnter={(e) =>
        (e.currentTarget.style.background = active ? "#1f2937" : "#1b1b1b")
      }
      onMouseLeave={(e) =>
        (e.currentTarget.style.background = active ? "#1f2937" : "transparent")
      }
    >
      <div
        style={{
          width: 22,
          height: 22,
          borderRadius: 6,
          background: active ? "#334155" : "#222",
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
    </button>
  );
}

/* ========== Page ========== */
export default function NflStats() {
  // Page chrome
  const [tab, setTab] = useState("stats");

  // Teams
  const [teams, setTeams] = useState([]);
  const [teamsErr, setTeamsErr] = useState("");
  const [loadingTeams, setLoadingTeams] = useState(true);

  // Selection
  const [teamId, setTeamId] = useState("");
  const [statsYear, setStatsYear] = useState(new Date().getFullYear());

  // Stats data
  const [stats, setStats] = useState(null);
  const [statsErr, setStatsErr] = useState("");
  const [statsLoading, setStatsLoading] = useState(false);

  /* ---------- load teams from our backend ---------- */
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        setLoadingTeams(true);
        setTeamsErr("");
        const res = await fetch("/api/nfl/teams");
        if (!res.ok) throw new Error(`teams HTTP ${res.status}`);
        const data = await res.json();

        const list = Array.isArray(data) ? data : data?.teams || [];
        const filtered = list.filter((t) => {
          const name = String(t.displayName || t.name || t.nickname || "")
            .trim()
            .toUpperCase();
          const abbr = String(t.abbrev || t.abbreviation || "")
            .trim()
            .toUpperCase();
          const type = String(
            t.type || t.groupType || t.category || ""
          ).toLowerCase();
          const isConfName =
            name === "AFC" || name === "NFC" || name.endsWith(" CONFERENCE");
          const isConfAbbr = abbr === "AFC" || abbr === "NFC";
          const isConfType =
            type === "conference" || type === "group" || type === "league";
          return !(isConfName || isConfAbbr || isConfType);
        });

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

        normalized.sort((a, b) => a.name.localeCompare(b.name));

        if (!alive) return;
        setTeams(normalized);

        // pick first team if none selected
        if (!teamId && normalized.length) setTeamId(String(normalized[0].id));
      } catch (e) {
        if (alive) setTeamsErr(e.message || "Failed to load NFL teams");
      } finally {
        if (alive) setLoadingTeams(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []); // run once

  /* ---------- fetch stats for selection via our Express routes ---------- */
  useEffect(() => {
    if (!teamId) return;
    let alive = true;
    (async () => {
      try {
        setStatsLoading(true);
        setStatsErr("");
        const r = await fetch(
          `/api/nfl/team-stats?id=${encodeURIComponent(
            teamId
          )}&year=${statsYear}`
        );
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const j = await r.json();
        if (!alive) return;
        setStats(j);
      } catch (e) {
        if (alive) setStatsErr(e.message || "Failed to load team stats");
      } finally {
        if (alive) setStatsLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [teamId, statsYear]);

  async function refreshStats() {
    try {
      setStatsLoading(true);
      setStatsErr("");
      const r = await fetch(
        `/api/nfl/team-stats/refresh?id=${encodeURIComponent(
          teamId
        )}&year=${statsYear}`,
        { method: "POST" }
      );
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const j = await r.json();
      setStats(j);
    } catch (e) {
      setStatsErr(e.message || "Refresh failed");
    } finally {
      setStatsLoading(false);
    }
  }

  return (
    <div style={{ padding: 24 }}>
      {/* Header */}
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
            options={[{ label: "Stats", value: "stats" }]}
          />
        </div>
      </div>

      {/* Controls row */}
      <div
        style={{
          display: "flex",
          gap: 8,
          alignItems: "center",
          marginBottom: 12,
          flexWrap: "wrap",
        }}
      >
        <label style={{ fontSize: 13, opacity: 0.8 }}>Team:</label>
        <select
          value={teamId}
          onChange={(e) => setTeamId(e.target.value)}
          style={{
            background: "#111",
            border: "1px solid #333",
            color: "inherit",
            borderRadius: 8,
            padding: "6px 8px",
            minWidth: 200,
          }}
        >
          {teams.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>

        <label style={{ fontSize: 13, opacity: 0.8, marginLeft: 8 }}>
          Year:
        </label>
        <select
          value={statsYear}
          onChange={(e) => setStatsYear(Number(e.target.value))}
          style={{
            background: "#111",
            border: "1px solid #333",
            color: "inherit",
            borderRadius: 8,
            padding: "6px 8px",
          }}
        >
          {[
            new Date().getFullYear(),
            new Date().getFullYear() - 1,
            2024,
            2023,
          ].map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>

        <button
          onClick={refreshStats}
          disabled={!teamId || statsLoading}
          style={{
            background: "#0b1220",
            border: "1px solid #334155",
            color: "inherit",
            borderRadius: 8,
            padding: "6px 10px",
            cursor: "pointer",
            marginLeft: "auto",
          }}
        >
          {statsLoading ? "Refreshing…" : "Refresh"}
        </button>
      </div>

      {/* 3-column layout: left = team list, center = stats, right = (empty/room for future) */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "300px 1fr 320px",
          gap: 16,
        }}
      >
        {/* Left: team list (ladder-style navigation) */}
        <div>
          <Panel title="Teams">
            {teamsErr && <div style={{ color: "tomato" }}>{teamsErr}</div>}
            {!teamsErr && loadingTeams && (
              <div style={{ opacity: 0.7 }}>Loading teams…</div>
            )}
            {!teamsErr && !loadingTeams && (
              <div>
                {teams.map((t, i) => (
                  <LadderRow
                    key={t.id || `${t.name}-${i}`}
                    idx={i + 1}
                    team={t}
                    active={String(t.id) === String(teamId)}
                    onSelect={setTeamId}
                  />
                ))}
              </div>
            )}
          </Panel>
        </div>

        {/* Center: team stats */}
        <div>
          <Panel title="Team Stats">
            {statsErr && <div style={{ color: "tomato" }}>{statsErr}</div>}
            {!statsErr && statsLoading && (
              <div style={{ opacity: 0.7 }}>Loading stats…</div>
            )}
            {!statsErr && !statsLoading && stats && (
              <>
                {/* Headline cards */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(5, minmax(0,1fr))",
                    gap: 12,
                    marginBottom: 12,
                  }}
                >
                  {stats.head?.pointsPerGame != null && (
                    <StatCard
                      label="Points/Game"
                      value={stats.head.pointsPerGame}
                    />
                  )}
                  {stats.head?.yardsPerGame != null && (
                    <StatCard
                      label="Yards/Game"
                      value={stats.head.yardsPerGame}
                    />
                  )}
                  {stats.head?.turnoverDifferential != null && (
                    <StatCard
                      label="TO Differential"
                      value={stats.head.turnoverDifferential}
                    />
                  )}
                  {stats.head?.thirdDownConvPct != null && (
                    <StatCard
                      label="3rd Down %"
                      value={`${Number(stats.head.thirdDownConvPct).toFixed(
                        1
                      )}%`}
                    />
                  )}
                  {stats.head?.redzoneTouchdownPct != null && (
                    <StatCard
                      label="Red Zone TD %"
                      value={`${Number(stats.head.redzoneTouchdownPct).toFixed(
                        1
                      )}%`}
                    />
                  )}
                </div>

                {/* Grouped categories */}
                {stats.categories &&
                  Object.entries(stats.categories).map(([name, cat]) => (
                    <CategoryCard key={name} name={name} cat={cat} />
                  ))}
              </>
            )}
          </Panel>
        </div>

        {/* Right: reserved for future (e.g., team news, ads) */}
        <div>
          <Panel title=" ">{/* intentionally blank for now */}</Panel>
        </div>
      </div>
    </div>
  );
}

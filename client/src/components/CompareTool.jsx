import { useEffect, useMemo, useState } from "react";
import PropTypes from "prop-types";

/**
 * CompareTool.jsx — reusable two-team comparator for any sport
 *
 * Minimal assumptions:
 *  - You pass in async functions to load teams and to load a single team's stats
 *  - You can also pass metric metadata to control labels/formatting/sorting
 *  - Keeps layout consistent with the rest of StatNerds (cards, simple table, responsive)
 *
 * Example usage (NFL):
 * <CompareTool
 *   sport="NFL"
 *   loadTeams={getNflTeams}
 *   loadTeamStats={(id) => getNflTeamStatistics(id)}
 *   metricMeta={{
 *     passYds:{label:"Pass Yds", fmt:nf0}, rushYds:{label:"Rush Yds", fmt:nf0},
 *     ptsFor:{label:"Points For", fmt:nf1}, ptsAgainst:{label:"Points Against", fmt:nf1, invert:true},
 *   }}
 *   initialTeamA={"1"}
 *   initialTeamB={"2"}
 * />
 */

// --- simple formatters -------------------------------------------------------
const nf0 = new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 });

const defaultFmt = (v) => {
  if (typeof v === "number") return nf1.format(v);
  if (v == null) return "—";
  return String(v);
};

// Given two numeric values, return [aPct, bPct] bars (0..100)
function barPercents(a, b) {
  const aNum = typeof a === "number" ? a : 0;
  const bNum = typeof b === "number" ? b : 0;
  const max = Math.max(aNum, bNum, 0.0001);
  return [Math.round((aNum / max) * 100), Math.round((bNum / max) * 100)];
}

export default function CompareTool({
  sport,
  loadTeams,
  loadTeamStats,
  metricMeta = {}, // { key: {label, fmt, invert} }
  initialTeamA,
  initialTeamB,
  showTeamColorBackground = false,
}) {
  const [teams, setTeams] = useState([]);
  const [teamA, setTeamA] = useState(initialTeamA || "");
  const [teamB, setTeamB] = useState(initialTeamB || "");
  const [statsA, setStatsA] = useState(null);
  const [statsB, setStatsB] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // UX: sorting & filtering of metrics
  const [sortMode, setSortMode] = useState("none"); // none | diff | a-b | b-a
  const [metricFilter, setMetricFilter] = useState("");

  // Load teams on mount
  useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        setError("");
        const list = await loadTeams();
        if (!isMounted) return;
        const normalized = (list || []).map((t) => ({
          id: t.id ?? t.teamId ?? t.uid ?? t.abbreviation ?? t.name,
          name:
            t.displayName ||
            t.name ||
            t.nickname ||
            t.shortName ||
            t.abbreviation,
          logo:
            t.logo || (Array.isArray(t.logos) ? t.logos[0]?.href : undefined),
        }));
        setTeams(normalized);
        // Preselect if not given
        if (!teamA && normalized[0]) setTeamA(normalized[0].id);
        if (!teamB && normalized[1]) setTeamB(normalized[1].id);
      } catch (e) {
        console.error(e);
        if (!isMounted) return;
        setError("Failed to load teams");
      }
    })();
    return () => {
      isMounted = false;
    };
  }, [loadTeams]);

  // Load stats for A / B as they change
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        setLoading(true);
        setError("");
        const [a, b] = await Promise.all([
          teamA ? loadTeamStats(teamA) : null,
          teamB ? loadTeamStats(teamB) : null,
        ]);
        if (!alive) return;
        setStatsA(a);
        setStatsB(b);
      } catch (e) {
        console.error(e);
        if (!alive) return;
        setError("Failed to load team statistics");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [teamA, teamB, loadTeamStats]);

  const teamAInfo = teams.find((t) => String(t.id) === String(teamA));
  const teamBInfo = teams.find((t) => String(t.id) === String(teamB));

  // Derive metric keys to render: union of keys in both stats objects, filtered to numbers/strings
  const baseMetricKeys = useMemo(() => {
    const keys = new Set();
    [statsA, statsB].forEach((s) => {
      if (s && typeof s === "object") {
        Object.entries(s).forEach(([k, v]) => {
          if (
            v != null &&
            (typeof v === "number" || typeof v === "string") &&
            !k.startsWith("_")
          )
            keys.add(k);
        });
      }
    });
    // If metricMeta provided, prefer its order first
    const metaKeys = Object.keys(metricMeta);
    const ordered = [
      ...metaKeys,
      ...Array.from(keys).filter((k) => !metaKeys.includes(k)),
    ];
    return ordered;
  }, [statsA, statsB, metricMeta]);

  // Filter + sort
  const metricKeys = useMemo(() => {
    let arr = baseMetricKeys;
    if (metricFilter.trim()) {
      const f = metricFilter.trim().toLowerCase();
      arr = arr.filter((k) =>
        (metricMeta[k]?.label || niceLabel(k)).toLowerCase().includes(f)
      );
    }
    if (sortMode !== "none" && statsA && statsB) {
      const val = (k, s) => {
        const v = s?.[k];
        const n = typeof v === "number" ? v : Number(v);
        return Number.isFinite(n) ? n : 0;
      };
      arr = [...arr].sort((ka, kb) => {
        const aA = val(ka, statsA);
        const aB = val(ka, statsB);
        const bA = val(kb, statsA);
        const bB = val(kb, statsB);
        const diffA = Math.abs(aA - aB);
        const diffB = Math.abs(bA - bB);
        if (sortMode === "diff") return diffB - diffA;
        if (sortMode === "a-b") return aB - aA - (bB - bA); // larger A advantage first
        if (sortMode === "b-a") return aA - aB - (bA - bB); // larger B advantage first
        return 0;
      });
    }
    return arr;
  }, [baseMetricKeys, metricFilter, sortMode, metricMeta, statsA, statsB]);

  function swapTeams() {
    setTeamA((prev) => {
      const a = prev;
      setTeamB(a);
      return teamB;
    });
  }

  return (
    <div className="compare-tool w-full max-w-5xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-[var(--text)]">
          {sport || "Compare Teams"}
        </h2>
      </div>

      {/* Controls */}
      <div className="mb-8 space-y-4">
        {/* Team Selection */}
        <div className="flex flex-col sm:flex-row gap-3 items-end justify-center">
          <TeamSelect
            teams={teams}
            value={teamA}
            onChange={setTeamA}
            label="Team A"
          />
          <button
            type="button"
            className="px-4 py-3 text-xl text-[var(--muted)] hover:text-[var(--text)] transition-colors"
            onClick={swapTeams}
            title="Swap teams"
          >
            ⇄
          </button>
          <TeamSelect
            teams={teams}
            value={teamB}
            onChange={setTeamB}
            label="Team B"
          />
        </div>
        
        {/* Filter and Sort */}
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <input
            type="text"
            placeholder="Filter metrics..."
            value={metricFilter}
            onChange={(e) => setMetricFilter(e.target.value)}
            className="border border-[var(--line)] rounded px-3 py-2 bg-[var(--bg)] text-[var(--text)] placeholder-[var(--muted)] focus:outline-none focus:border-[var(--brand)] transition-colors"
          />
          <select
            className="border border-[var(--line)] rounded px-3 py-2 bg-[var(--bg)] text-[var(--text)] focus:outline-none focus:border-[var(--brand)] transition-colors cursor-pointer"
            value={sortMode}
            onChange={(e) => setSortMode(e.target.value)}
          >
            <option value="none">Default Order</option>
            <option value="diff">By Difference</option>
            <option value="a-b">Team A Advantage</option>
            <option value="b-a">Team B Advantage</option>
          </select>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded bg-red-500/10 border border-red-500/30 text-red-400 text-sm mb-6">
          {error}
        </div>
      )}

      {/* Comparison Table */}
      <div className="overflow-x-auto">
        <table className="min-w-full border-separate border-spacing-y-1">
          <thead>
            <tr>
              <th className="px-3 py-2 text-left"></th>
              <th className="px-3 py-2 w-2/5">
                <TeamCard
                  team={teamAInfo}
                  loading={loading && !statsA}
                  subtitle="Team A"
                  align="middle"
                  showTeamColorBackground={showTeamColorBackground}
                />
              </th>
              <th className="px-3 py-2 w-2/5">
                <TeamCard
                  team={teamBInfo}
                  loading={loading && !statsB}
                  subtitle="Team B"
                  align="middle"
                  showTeamColorBackground={showTeamColorBackground}
                />
              </th>
            </tr>
            <tr className="text-xs uppercase text-[var(--muted)]">
              <th className="px-3 py-2 text-left">Metric</th>
              <th className="px-3 py-2 w-2/5 text-left"></th>
              <th className="px-3 py-2 w-2/5 text-right"></th>
            </tr>
          </thead>
          <tbody>
            {metricKeys.length === 0 && (
              <tr>
                <td className="px-3 py-6 text-center text-[var(--muted)] text-sm" colSpan={3}>
                  {loading ? "Loading..." : "No metrics found"}
                </td>
              </tr>
            )}
            {metricKeys.map((key) => {
              const meta = metricMeta[key] || {};
              const label = meta.label || niceLabel(key);
              const fmt = meta.fmt || defaultFmt;
              const invert = !!meta.invert;
              const aVal = statsA?.[key];
              const bVal = statsB?.[key];
              const [aPct, bPct] = barPercents(aVal, bVal);
              const aText = fmt(aVal);
              const bText = fmt(bVal);

              const aNum = typeof aVal === "number" ? aVal : Number(aVal);
              const bNum = typeof bVal === "number" ? bVal : Number(bVal);
              const aBetter = invert ? aNum < bNum : aNum > bNum;
              const bBetter = invert ? bNum < aNum : bNum > aNum;

              return (
                <tr key={key} className="hover:bg-[var(--panel)] transition-colors">
                  <td className="px-3 py-3 text-sm text-[var(--text)] whitespace-nowrap">
                    {label}
                  </td>
                  <td className="px-3 py-3">
                    <BarRow
                      valueText={aText}
                      percent={aPct}
                      flip={invert}
                      align="left"
                    />
                    {Number.isFinite(aNum) && Number.isFinite(bNum) && (
                      <DeltaLine
                        a={aNum}
                        b={bNum}
                        invert={invert}
                        align="left"
                      />
                    )}
                    {aBetter && <Pill className="mt-1.5">Better</Pill>}
                  </td>
                  <td className="px-3 py-3">
                    <BarRow
                      valueText={bText}
                      percent={bPct}
                      flip={!invert}
                      align="right"
                    />
                    {Number.isFinite(aNum) && Number.isFinite(bNum) && (
                      <DeltaLine
                        a={aNum}
                        b={bNum}
                        invert={invert}
                        align="right"
                      />
                    )}
                    {bBetter && (
                      <Pill className="mt-1.5 float-right">Better</Pill>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

CompareTool.propTypes = {
  sport: PropTypes.string,
  loadTeams: PropTypes.func.isRequired,
  loadTeamStats: PropTypes.func.isRequired,
  metricMeta: PropTypes.object,
  initialTeamA: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  initialTeamB: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  showTeamColorBackground: PropTypes.bool,
};

// --- subcomponents -----------------------------------------------------------
function TeamSelect({ teams, value, onChange, label }) {
  return (
    <label className="flex flex-col flex-1 min-w-[200px]">
      <span className="text-xs text-[var(--muted)] mb-1">{label}</span>
      <select
        className="border border-[var(--line)] rounded px-4 py-3 text-base bg-[var(--bg)] text-[var(--text)] focus:outline-none focus:border-[var(--brand)] cursor-pointer"
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
      >
        {(!value || !teams.some((t) => String(t.id) === String(value))) && (
          <option value="" disabled>
            Select team…
          </option>
        )}
        {teams.map((t) => (
          <option key={t.id} value={t.id}>
            {t.name}
          </option>
        ))}
      </select>
    </label>
  );
}

function TeamCard({ team, subtitle, loading, align = "left", showTeamColorBackground = false }) {
  const logoStyle = (showTeamColorBackground && team?.color) ? {
    background: `linear-gradient(135deg, ${team.color}15 0%, ${team.color}25 100%)`,
    border: `1px solid ${team.color}40`,
    borderRadius: '8px',
    padding: '8px'
  } : {};
  
  return (
    <div className="p-4 border-b border-[var(--line)]">
      <div className="text-xs text-[var(--muted)] mb-2 text-center">
        {subtitle}
      </div>
      <div className="flex items-center justify-center gap-3">
        {team?.logo ? (
          <div style={logoStyle}>
            <img
              src={team.logo}
              alt="logo"
              className="w-20 h-16 object-contain"
            />
          </div>
        ) : (
          <div className="w-20 h-16 bg-[var(--panel)] flex items-center justify-center">
            {loading ? (
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-[var(--brand)]"></div>
            ) : (
              <span className="text-[var(--muted)]">?</span>
            )}
          </div>
        )}
        <div className="text-lg font-medium text-[var(--text)]">
          {team?.name || (loading ? "Loading…" : "—")}
        </div>
      </div>
    </div>
  );
}

function BarRow({ valueText, percent, flip = false, align = "left" }) {
  const pct = Math.max(0, Math.min(100, percent || 0));
  const width = `${pct}%`;
  const dir = align === "right" ? "flex-row-reverse" : "flex-row";
  const bar = (
    <div className="w-full h-1.5 bg-[var(--line)] overflow-hidden">
      <div
        className="h-full bg-[var(--brand)]"
        style={{ width }}
        aria-hidden
      />
    </div>
  );
  return (
    <div className={`flex ${dir} items-center gap-2 text-sm`}>
      {bar}
      <span className="tabular-nums min-w-[4ch] text-[var(--text)]">
        {valueText ?? "—"}
      </span>
    </div>
  );
}

function Pill({ children, className = "" }) {
  return (
    <span
      className={`inline-block text-[10px] px-2 py-0.5 text-[var(--ok)] ${className}`}
    >
      ✓ {children}
    </span>
  );
}

function DeltaLine({ a, b, invert = false, align = "left" }) {
  const diff = a - b;
  const abs = Math.abs(diff);
  const sign = diff === 0 ? "" : diff > 0 ? "+" : "−";
  const justify = align === "right" ? "justify-end" : "";
  
  return (
    <div className={`flex ${justify} text-[10px] text-[var(--muted)] mt-1`}>
      <span className="font-mono">
        {sign}{abs.toFixed(1)}
      </span>
    </div>
  );
}

function niceLabel(key) {
  return String(key)
    .replace(/_/g, " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/(yds|pct|avg)/gi, (m) => m.toUpperCase())
    .replace(/^./, (s) => s.toUpperCase());
}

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
    <div className="compare-tool w-full max-w-5xl mx-auto">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between mb-4">
        <div>
          <h2 className="text-2xl font-extrabold">
            {sport || "Compare Teams"}
          </h2>
          <p className="text-sm opacity-70">
            Select two teams to compare side-by-side.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2 sm:items-end">
          <div className="flex gap-2">
            <TeamSelect
              teams={teams}
              value={teamA}
              onChange={setTeamA}
              label="Team A"
            />
            <button
              type="button"
              className="px-3 py-2 rounded-lg border bg-white/70 hover:bg-white transition"
              onClick={swapTeams}
              title="Swap A and B"
            >
              ↔
            </button>
            <TeamSelect
              teams={teams}
              value={teamB}
              onChange={setTeamB}
              label="Team B"
            />
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Filter metrics…"
              value={metricFilter}
              onChange={(e) => setMetricFilter(e.target.value)}
              className="border rounded-lg px-3 py-2 bg-white/70 shadow-sm focus:outline-none"
            />
            <select
              className="border rounded-lg px-3 py-2 bg-white/70 shadow-sm focus:outline-none"
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value)}
              title="Sort metrics"
            >
              <option value="none">Sort: Default</option>
              <option value="diff">Sort: Largest difference</option>
              <option value="a-b">Sort: Team A advantage</option>
              <option value="b-a">Sort: Team B advantage</option>
            </select>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-md bg-red-50 text-red-700 text-sm mb-3">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
        <TeamCard
          team={teamAInfo}
          loading={loading && !statsA}
          subtitle="Team A"
        />
        <div className="hidden sm:block" />
        <TeamCard
          team={teamBInfo}
          loading={loading && !statsB}
          subtitle="Team B"
          align="right"
        />
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full border-separate border-spacing-y-2">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wider opacity-60">
              <th className="px-2 py-1">Metric</th>
              <th className="px-2 py-1 w-2/5">{teamAInfo?.name || "Team A"}</th>
              <th className="px-2 py-1 w-2/5 text-right">
                {teamBInfo?.name || "Team B"}
              </th>
            </tr>
          </thead>
          <tbody>
            {metricKeys.length === 0 && (
              <tr>
                <td className="px-2 py-3 text-sm opacity-70" colSpan={3}>
                  {loading
                    ? "Loading metrics…"
                    : "No comparable metrics found."}
                </td>
              </tr>
            )}
            {metricKeys.map((key) => {
              const meta = metricMeta[key] || {};
              const label = meta.label || niceLabel(key);
              const fmt = meta.fmt || defaultFmt;
              const invert = !!meta.invert; // if lower is better
              const aVal = statsA?.[key];
              const bVal = statsB?.[key];
              const [aPct, bPct] = barPercents(aVal, bVal);
              const aText = fmt(aVal);
              const bText = fmt(bVal);

              // Winner pill (ignores invert for the bar but indicates better side)
              const aNum = typeof aVal === "number" ? aVal : Number(aVal);
              const bNum = typeof bVal === "number" ? bVal : Number(bVal);
              const aBetter = invert ? aNum < bNum : aNum > bNum;
              const bBetter = invert ? bNum < aNum : bNum > aNum;

              return (
                <tr key={key} className="align-middle">
                  <td className="px-2 py-2 text-sm font-medium whitespace-nowrap">
                    {label}
                  </td>
                  <td className="px-2 py-2">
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
                    {aBetter && <Pill className="mt-1">Better</Pill>}
                  </td>
                  <td className="px-2 py-2">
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
                      <Pill className="mt-1 float-right">Better</Pill>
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
};

// --- subcomponents -----------------------------------------------------------
function TeamSelect({ teams, value, onChange, label }) {
  return (
    <label className="flex flex-col text-sm font-medium">
      <span className="mb-1">{label}</span>
      <select
        className="border rounded-lg px-3 py-2 bg-white/70 shadow-sm focus:outline-none"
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

function TeamCard({ team, subtitle, loading, align = "left" }) {
  return (
    <div className="p-4 rounded-2xl border bg-white/70 shadow-sm">
      <div
        className={`text-xs uppercase tracking-wide opacity-60 ${
          align === "right" ? "text-right" : ""
        }`}
      >
        {subtitle}
      </div>
      <div
        className={`flex items-center gap-3 mt-1 ${
          align === "right" ? "justify-end" : ""
        }`}
      >
        {team?.logo ? (
          <img
            src={team.logo}
            alt="logo"
            className="w-10 h-10 object-contain"
          />
        ) : (
          <div className="w-10 h-10 rounded bg-gray-200" />
        )}
        <div className="text-lg font-bold">
          {team?.name || (loading ? "Loading…" : "—")}
        </div>
      </div>
    </div>
  );
}

function BarRow({ valueText, percent, flip = false, align = "left" }) {
  // flip=true means visually emphasize smaller values as "better"
  const pct = Math.max(0, Math.min(100, percent || 0));
  const width = `${pct}%`;
  const dir = align === "right" ? "flex-row-reverse" : "flex-row";
  const bar = (
    <div className="w-full h-2 rounded bg-gray-200 overflow-hidden">
      <div
        className="h-full rounded bg-emerald-500"
        style={{ width }}
        aria-hidden
      />
    </div>
  );
  return (
    <div className={`flex ${dir} items-center gap-2 text-sm`}>
      {bar}
      <span className="tabular-nums min-w-[3ch] text-right">
        {valueText ?? "—"}
      </span>
      {flip && <span className="text-[10px] opacity-60">(lower better)</span>}
    </div>
  );
}

function Pill({ children, className = "" }) {
  return (
    <span
      className={`inline-block text-[10px] px-2 py-0.5 rounded-full border bg-white/70 ${className}`}
    >
      {children}
    </span>
  );
}

function DeltaLine({ a, b, invert = false, align = "left" }) {
  const diff = a - b;
  const abs = Math.abs(diff);
  const sign = diff === 0 ? "=" : diff > 0 ? "+" : "-";
  const better = invert
    ? diff < 0
      ? "A"
      : diff > 0
      ? "B"
      : "="
    : diff > 0
    ? "A"
    : diff < 0
    ? "B"
    : "=";
  const justify = align === "right" ? "justify-end" : "";
  return (
    <div className={`flex ${justify} text-[11px] opacity-70 mt-1`}>
      <span className="font-mono">
        Δ: {sign}
        {abs.toFixed(2)}{" "}
        {better !== "=" && <em className="not-italic">({better} better)</em>}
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

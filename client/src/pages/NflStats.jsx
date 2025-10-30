// src/pages/NflStats.jsx
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import SegmentedToggle from "../components/SegmentedToggle.jsx";

/* ========== Shared UI (same as your NFL pages) ========== */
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

function RecentGameRow({ g }) {
  const when =
    g.status === "scheduled"
      ? new Date(g.start).toLocaleString()
      : (g.status || "").toUpperCase();

  return (
    <div
      key={g.id}
      style={{ padding: "8px 0", borderBottom: "1px solid #222" }}
    >
      <div style={{ fontSize: 12, opacity: 0.7, marginBottom: 4 }}>{when}</div>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
        <div style={{ flex: 1, textAlign: "right" }}>
          <strong>{g.awayName}</strong>{" "}
          {g.awayScore !== "" && g.awayScore != null && (
            <span>({g.awayScore})</span>
          )}
        </div>
        <div style={{ width: 18, textAlign: "center" }}>@</div>
        <div style={{ flex: 1 }}>
          <strong>{g.homeName}</strong>{" "}
          {g.homeScore !== "" && g.homeScore != null && (
            <span>({g.homeScore})</span>
          )}
        </div>
      </div>
    </div>
  );
}

/* ========== API config ========== */
const NFL_API = "https://nfl-api-data.p.rapidapi.com";
const RAPID_HEADERS = {
  "x-rapidapi-host": "nfl-api-data.p.rapidapi.com",
  "x-rapidapi-key": "dcaf562b23msha2bcc8c31a69e2fp1e57d2jsn984f09ffea81",
};

/* ========== Helpers shared with your home page ========== */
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

function getEventStart(ev) {
  const comp = ev?.competitions?.[0] || {};
  const iso = ev?.date || comp?.date || ev?.startDate || ev?.startTime || null;
  return iso ? new Date(iso) : null;
}

function isFinal(ev) {
  const comp = ev?.competitions?.[0] || {};
  const stName = ev?.status?.type?.name || comp?.status?.type?.name || "";
  const stState = ev?.status?.type?.state || comp?.status?.type?.state || "";
  return (
    String(stState).toLowerCase() === "post" ||
    String(stName).toLowerCase().includes("final")
  );
}

function normaliseGames(raw) {
  const unwrap = (v) => {
    if (v == null) return null;
    if (typeof v === "object") {
      if ("value" in v && v.value != null) return String(v.value);
      if ("displayValue" in v && v.displayValue != null)
        return String(v.displayValue);
    }
    const n = Number(v);
    return Number.isFinite(n) ? String(n) : String(v);
  };

  const readScore = (comp) => {
    if (!comp) return "";
    let s =
      unwrap(comp.score) ??
      unwrap(comp.team?.score) ??
      unwrap(comp.points) ??
      unwrap(comp.total);
    if ((s == null || s === "") && Array.isArray(comp.linescores)) {
      const sum = comp.linescores.reduce((acc, ls) => {
        const v =
          unwrap(ls?.value) ?? unwrap(ls?.displayValue) ?? unwrap(ls?.score);
        const n = Number(v);
        return acc + (Number.isFinite(n) ? n : 0);
      }, 0);
      s = String(sum);
    }
    return s ?? "";
  };

  return raw.map((g) => {
    const comp = g?.competitions?.[0] || {};
    const competitors = comp?.competitors || [];
    const home =
      competitors.find((c) => c.homeAway === "home") || g?.homeTeam || {};
    const away =
      competitors.find((c) => c.homeAway === "away") || g?.awayTeam || {};
    const homeName =
      home?.team?.displayName || home?.displayName || home?.name || "Home";
    const awayName =
      away?.team?.displayName || away?.displayName || away?.name || "Away";
    const homeScore = readScore(home);
    const awayScore = readScore(away);
    const statusName =
      g?.status?.type?.name ||
      comp?.status?.type?.name ||
      g?.status ||
      (comp?.status?.type?.state === "in" ? "inprogress" : "scheduled");
    const start = g?.date || comp?.date || g?.startDate || g?.startTime || null;
    return {
      id:
        g?.id || g?.uid || `${homeName}-${awayName}-${start || Math.random()}`,
      homeName,
      homeScore,
      awayName,
      awayScore,
      status: String(statusName || "").toLowerCase(),
      start,
    };
  });
}

// ---- rate limit helpers ----
const S_CACHE_KEY = "nfl:leaders:v1"; // bump version when you change shape
const S_CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchWithRetry(
  url,
  options = {},
  { retries = 3, baseDelay = 600 } = {}
) {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, options);
    if (res.ok) return res;
    const status = res.status;

    // Backoff on 429/5xx
    if (
      (status === 429 || (status >= 500 && status < 600)) &&
      attempt < retries
    ) {
      // server may return a Retry-After header (seconds)
      const ra = res.headers.get("Retry-After");
      const serverDelay = ra ? Number(ra) * 1000 : 0;
      const jitter = Math.floor(Math.random() * 300);
      const backoff = serverDelay || baseDelay * Math.pow(2, attempt) + jitter;
      await sleep(backoff);
      continue;
    }

    // Other statuses: throw
    const text = await res.text().catch(() => "");
    const err = new Error(`HTTP ${status} for ${url} ${text?.slice(0, 120)}`);
    err.status = status;
    throw err;
  }
}

// Simple concurrency pool
async function runWithPool(items, limit, worker) {
  const results = new Array(items.length);
  let i = 0;
  const workers = new Array(Math.min(limit, items.length))
    .fill(0)
    .map(async () => {
      while (i < items.length) {
        const cur = i++;
        results[cur] = await worker(items[cur], cur).catch(() => ({}));
        // tiny gap to be extra polite
        await sleep(150);
      }
    });
  await Promise.all(workers);
  return results;
}

// Session cache helpers
function readSessionCache() {
  try {
    const raw = sessionStorage.getItem(S_CACHE_KEY);
    if (!raw) return null;
    const { at, data } = JSON.parse(raw);
    if (!at || Date.now() - at > S_CACHE_TTL_MS) return null;
    return data;
  } catch {
    return null;
  }
}
function writeSessionCache(data) {
  try {
    sessionStorage.setItem(
      S_CACHE_KEY,
      JSON.stringify({ at: Date.now(), data })
    );
  } catch {}
}

async function fetchScoreboardWeek(year, type, week) {
  const res = await fetch(
    `${NFL_API}/nfl-scoreboard-week-type?year=${encodeURIComponent(
      year
    )}&type=${encodeURIComponent(type)}&week=${encodeURIComponent(week)}`,
    { headers: RAPID_HEADERS }
  );
  if (!res.ok) return { events: [], meta: { year, type, week } };
  const j = await res.json();
  const events = j?.events || j?.items || j?.games || [];
  return { events, meta: { year, type, week } };
}

async function findLatestWeekWithGames(preferredYear) {
  const now = new Date();
  const combos = [];
  for (let w = 22; w >= 1; w--)
    combos.push({ year: preferredYear, type: 2, week: w });
  for (let w = 5; w >= 1; w--)
    combos.push({ year: preferredYear, type: 3, week: w });
  for (let w = 22; w >= 1; w--)
    combos.push({ year: preferredYear - 1, type: 2, week: w });

  for (const c of combos) {
    const { events, meta } = await fetchScoreboardWeek(c.year, c.type, c.week);
    if (!Array.isArray(events) || !events.length) continue;
    const starts = events
      .map(getEventStart)
      .filter(Boolean)
      .sort((a, b) => a - b);
    if (!starts.length || starts[0] > now) continue; // skip future-only weeks
    // prefer the first with a final; combos are newest first
    if (events.some(isFinal)) return { games: normaliseGames(events), meta };
    // otherwise first started week is fine
    return { games: normaliseGames(events), meta };
  }
  return { games: [], meta: null };
}

/* ========== Leaders parsing (defensive) ========== */
const CATEGORIES = [
  {
    id: "passYds",
    title: "Passing Yards",
    hints: [/pass/i],
    keys: [/pass.*yd/i, /\bpy?ds?\b/i],
  },
  {
    id: "passTd",
    title: "Passing TDs",
    hints: [/pass/i],
    keys: [/pass.*td/i, /\bptds?\b/i, /\btds?\b/i],
  },
  {
    id: "rushYds",
    title: "Rushing Yards",
    hints: [/rush/i],
    keys: [/rush.*yd/i, /\bry?ds?\b/i],
  },
  {
    id: "recvYds",
    title: "Receiving Yards",
    hints: [/receiv|rec\b/i],
    keys: [/rec.*yd/i, /\brec.*yds?\b/i],
  },
  {
    id: "sacks",
    title: "Sacks",
    hints: [/def|sack/i],
    keys: [/^sacks?$/i, /\bsacks?\b/i],
  },
  {
    id: "ints",
    title: "Interceptions",
    hints: [/def|intercept/i],
    keys: [/^interceptions?$/i, /\bints?\b/i],
  },
];

const num = (v) => {
  if (v == null) return null;
  if (typeof v === "object") {
    if (v.value != null) return Number(v.value);
    if (v.displayValue != null) return Number(v.displayValue);
  }
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

function readAthleteInfo(entry) {
  const ath = entry?.athlete || entry?.player || entry?.athl || entry;
  const name =
    ath?.displayName || ath?.fullName || ath?.name || entry?.name || "Unknown";
  const teamName =
    ath?.team?.displayName ||
    ath?.team?.name ||
    entry?.team?.displayName ||
    entry?.team?.name ||
    "";
  const headshot =
    ath?.headshot?.href || ath?.headshot?.url || entry?.headshot || "";
  return { name, teamName, headshot };
}

// Try several common shapes to extract a stat value for a category
function pickStat(entry, cat) {
  const fields = [];
  fields.push({ k: "value", v: entry?.value });
  fields.push({ k: "displayValue", v: entry?.displayValue });

  const arrays = []
    .concat(entry?.stats || [])
    .concat(entry?.statistics || [])
    .concat(entry?.metrics || []);
  for (const st of arrays) {
    fields.push({
      k: String(
        st?.name || st?.displayName || st?.abbreviation || ""
      ).toLowerCase(),
      v: st?.value ?? st?.displayValue,
    });
  }
  for (const [k, v] of Object.entries(entry || {})) {
    if (k === "athlete" || k === "player" || k === "team") continue;
    fields.push({ k: k.toLowerCase(), v });
  }

  let best = null;
  for (const f of fields) {
    if (!f.k) continue;
    for (const rx of cat.keys) {
      if (rx.test(f.k)) {
        const nv = num(f.v);
        if (nv != null && (best == null || nv > best)) best = nv;
      }
    }
  }
  return best;
}

function flattenTeamLeaders(json) {
  const out = {};
  const groups =
    json?.items ||
    json?.leaders ||
    json?.categories ||
    json?.groups ||
    (Array.isArray(json) ? json : []) ||
    [];

  for (const group of groups) {
    const entries =
      group?.leaders ||
      group?.athletes ||
      group?.items ||
      group?.stats ||
      group?.players ||
      [];

    for (const entry of entries) {
      const info = readAthleteInfo(entry);
      for (const cat of CATEGORIES) {
        const val = pickStat(entry, cat);
        if (val == null) continue;
        const rec = { ...info, value: val, cat: cat.id };
        if (!out[cat.id]) out[cat.id] = [];
        out[cat.id].push(rec);
      }
    }
  }
  return out;
}

function mergeLeaderMaps(maps) {
  const out = {};
  for (const m of maps) {
    for (const [cat, arr] of Object.entries(m)) {
      if (!out[cat]) out[cat] = [];
      out[cat] = out[cat].concat(arr);
    }
  }
  return out;
}

function dedupeByPlayerTeam(arr) {
  const best = new Map();
  for (const r of arr) {
    const key = `${r.name}::${r.teamName}`;
    const prev = best.get(key);
    if (!prev || r.value > prev.value) best.set(key, r);
  }
  return Array.from(best.values());
}

/* ========== Page ========== */
export default function NflStats() {
  const [tab, setTab] = useState("stats"); // default to stats
  const [teams, setTeams] = useState([]);
  const [ladderErr, setLadderErr] = useState("");
  const [loadingLadder, setLoadingLadder] = useState(true);

  const [recentGames, setRecentGames] = useState([]);
  const [recentErr, setRecentErr] = useState("");
  const [recentMeta, setRecentMeta] = useState(null);

  const [leaders, setLeaders] = useState({});
  const [leadersErr, setLeadersErr] = useState("");
  const [leadersLoading, setLeadersLoading] = useState(true);

  // Ladder teams
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        setLoadingLadder(true);
        setLadderErr("");
        const res = await fetch("/api/nfl/teams");
        if (!res.ok) throw new Error(`teams HTTP ${res.status}`);
        const data = await res.json();

        const list = Array.isArray(data) ? data : data?.teams || [];
        const filtered = list.filter((t) => !isConferenceEntry(t));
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
        const sorted = normalized.sort((a, b) => a.name.localeCompare(b.name));
        if (alive) setTeams(sorted);
      } catch (e) {
        if (alive) setLadderErr(e.message || "Failed to load NFL teams");
      } finally {
        if (alive) setLoadingLadder(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  // Recent week (same logic as home)
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        setRecentErr("");
        let yearGuess = new Date().getFullYear();
        try {
          const wlRes = await fetch(`${NFL_API}/nfl-whitelist`, {
            headers: RAPID_HEADERS,
          });
          if (wlRes.ok) {
            const wl = await wlRes.json();
            yearGuess =
              Number(wl?.current?.year) ||
              Number(wl?.year) ||
              Number(wl?.seasonYear) ||
              yearGuess;
          }
        } catch {}
        const found = await findLatestWeekWithGames(yearGuess);
        if (!alive) return;
        if (found.games.length === 0) {
          setRecentErr("No games found for the latest week.");
          setRecentGames([]);
          setRecentMeta(null);
        } else {
          setRecentGames(found.games);
          setRecentMeta(found.meta);
        }
      } catch (e) {
        if (alive) setRecentErr(e.message || "Failed to load recent games");
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  // Leaders (league-wide, aggregated from team endpoints)
  useEffect(() => {
    let alive = true;

    async function fetchTeamLeaders(teamId) {
      // Primary + fallback; adjust if your API needs &year=
      const tries = [
        `${NFL_API}/nfl-team-leaders?id=${encodeURIComponent(teamId)}`,
        `${NFL_API}/nfl-team-statistics?id=${encodeURIComponent(teamId)}`,
      ];
      for (const url of tries) {
        const r = await fetchWithRetry(
          url,
          { headers: RAPID_HEADERS },
          { retries: 3, baseDelay: 800 }
        );
        if (r.ok) {
          const j = await r.json();
          const flat = flattenTeamLeaders(j);
          if (Object.keys(flat).length) return flat;
        }
      }
      return {};
    }

    (async () => {
      try {
        setLeadersLoading(true);
        setLeadersErr("");

        // Try cache first
        const cached = readSessionCache();
        if (cached && alive) {
          setLeaders(cached);
          setLeadersLoading(false);
          return;
        }

        // Need team ids (filtered)
        const teamsRes = await fetchWithRetry(
          "/api/nfl/teams",
          {},
          { retries: 2, baseDelay: 500 }
        );
        if (!teamsRes.ok) throw new Error(`teams HTTP ${teamsRes.status}`);
        const data = await teamsRes.json();
        const list = (Array.isArray(data) ? data : data?.teams || [])
          .filter((t) => !isConferenceEntry(t))
          .map((t, i) => ({
            id:
              t.id ??
              t.teamId ??
              t.uid ??
              String(t.slug || t.abbrev || t.name || `team-${i}`),
          }));

        // Concurrency limit to avoid 429 (try 3–4)
        const perTeam = await runWithPool(
          list,
          4,
          async (t) => await fetchTeamLeaders(t.id)
        );

        const merged = mergeLeaderMaps(perTeam);
        const ranked = {};
        for (const cat of CATEGORIES) {
          const arr = dedupeByPlayerTeam(merged[cat.id] || []);
          arr.sort((a, b) => b.value - a.value);
          ranked[cat.id] = arr.slice(0, 10);
        }

        if (!alive) return;
        setLeaders(ranked);
        writeSessionCache(ranked); // cache for 10 minutes
      } catch (e) {
        if (alive) setLeadersErr(e.message || "Failed to load leaders");
      } finally {
        if (alive) setLeadersLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, []);

  return (
    <div style={{ padding: 24 }}>
      {/* Header to match home page, but we only show the Stats tab here */}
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
          Leaders • Season {new Date().getFullYear()}
        </div>
      </div>

      {/* 3-column layout identical to home: [left recent] [center leaders] [right ladder] */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "300px 1fr 320px",
          gap: 16,
        }}
      >
        {/* Left: Recent */}
        <div>
          <Panel title="Recent">
            {recentErr && <div style={{ color: "tomato" }}>{recentErr}</div>}
            {!recentErr && recentGames.length === 0 && (
              <div style={{ opacity: 0.7 }}>
                No games found for the latest week.
              </div>
            )}
            {!recentErr && recentGames.length > 0 && (
              <>
                {recentMeta && (
                  <div style={{ fontSize: 12, opacity: 0.7, marginBottom: 6 }}>
                    Week {recentMeta.week} • Type {recentMeta.type} •{" "}
                    {recentMeta.year}
                  </div>
                )}
                {recentGames.map((g) => (
                  <RecentGameRow key={g.id} g={g} />
                ))}
              </>
            )}
          </Panel>
        </div>

        {/* Center: Leaders (instead of ads) */}
        <div>
          <Panel title="League Leaders">
            {leadersErr && <div style={{ color: "tomato" }}>{leadersErr}</div>}
            {!leadersErr && leadersLoading && (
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
                Loading leaders…
              </div>
            )}
            {!leadersErr && !leadersLoading && (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 16,
                }}
              >
                {CATEGORIES.map((cat) => {
                  const rows = leaders[cat.id] || [];
                  return (
                    <Panel key={cat.id} title={cat.title}>
                      {rows.length === 0 ? (
                        <div style={{ opacity: 0.7 }}>No data.</div>
                      ) : (
                        <div>
                          {rows.map((r, i) => (
                            <div
                              key={`${cat.id}-${r.name}-${r.teamName}`}
                              style={{
                                display: "grid",
                                gridTemplateColumns: "28px 28px 1fr auto",
                                gap: 10,
                                alignItems: "center",
                                padding: "8px 0",
                                borderBottom: "1px solid #222",
                              }}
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
                                {i + 1}
                              </div>
                              {r.headshot ? (
                                <img
                                  src={r.headshot}
                                  alt=""
                                  width={22}
                                  height={22}
                                  style={{
                                    objectFit: "cover",
                                    borderRadius: 6,
                                  }}
                                />
                              ) : (
                                <div
                                  style={{
                                    width: 22,
                                    height: 22,
                                    background: "#222",
                                    borderRadius: 6,
                                  }}
                                />
                              )}
                              <div style={{ overflow: "hidden" }}>
                                <strong
                                  style={{
                                    fontSize: 14,
                                    display: "block",
                                    whiteSpace: "nowrap",
                                    textOverflow: "ellipsis",
                                    overflow: "hidden",
                                  }}
                                  title={r.name}
                                >
                                  {r.name}
                                </strong>
                                <div
                                  style={{
                                    fontSize: 12,
                                    opacity: 0.7,
                                    whiteSpace: "nowrap",
                                    textOverflow: "ellipsis",
                                    overflow: "hidden",
                                  }}
                                  title={r.teamName}
                                >
                                  {r.teamName}
                                </div>
                              </div>
                              <div
                                style={{
                                  fontVariantNumeric: "tabular-nums",
                                  opacity: 0.9,
                                  minWidth: 56,
                                  textAlign: "right",
                                }}
                              >
                                {r.value}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </Panel>
                  );
                })}
              </div>
            )}
          </Panel>
        </div>

        {/* Right: Ladder */}
        <div>
          <Panel title="Leaderboard">
            {ladderErr && <div style={{ color: "tomato" }}>{ladderErr}</div>}
            {!ladderErr && loadingLadder && (
              <div style={{ opacity: 0.7 }}>Loading ladder…</div>
            )}
            {!ladderErr && !loadingLadder && (
              <div>
                {teams.map((t, i) => (
                  <LadderRow
                    key={t.id || `${t.name}-${i}`}
                    idx={i + 1}
                    team={t}
                  />
                ))}
              </div>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}

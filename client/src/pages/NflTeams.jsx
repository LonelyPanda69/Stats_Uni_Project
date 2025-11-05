import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import SegmentedToggle from "../components/SegmentedToggle.jsx";
import CompareTool from "../components/CompareTool.jsx";
import { getApiUrl } from "../lib/api.js";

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

// Small row for Recent games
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
          {g.awayScore !== "" && <span>({g.awayScore})</span>}
        </div>
        <div style={{ width: 18, textAlign: "center" }}>@</div>
        <div style={{ flex: 1 }}>
          <strong>{g.homeName}</strong>{" "}
          {g.homeScore !== "" && <span>({g.homeScore})</span>}
        </div>
      </div>
    </div>
  );
}

/* =======================
   News / Highlights helpers (ESPN-shaped nfl-news)
   ======================= */

function buildEspnUrl(raw) {
  const direct =
    raw?.links?.web?.href ||
    raw?.links?.self?.href ||
    raw?.web?.href ||
    raw?.href ||
    raw?.url;
  if (direct) return direct;

  const idFromNowId =
    typeof raw?.nowId === "string" ? raw.nowId.split("-").pop() : null;
  const idStr = String(raw?.id ?? idFromNowId ?? "").trim();
  const isNumeric = /^\d+$/.test(idStr);

  const t = String(raw?.type || "").toLowerCase();
  if (isNumeric) {
    if (t === "story" || t === "headlinenews" || t === "article") {
      return `https://www.espn.com/nfl/story/_/id/${idStr}`;
    }
    if (t === "media" || t === "video" || t.includes("highlight")) {
      return `https://www.espn.com/video/clip?id=${idStr}`;
    }
    return `https://www.espn.com/nfl/story/_/id/${idStr}`;
  }
  return "https://www.espn.com/nfl/";
}

function parseNewsResponse(json) {
  return Array.isArray(json?.articles) ? json.articles : [];
}

function normaliseEspnItem(raw, idx) {
  const id = String(raw?.id ?? `espn-${idx}`);
  const title = raw?.headline || raw?.title || "Untitled";
  const url = buildEspnUrl(raw);
  const imgs = Array.isArray(raw?.images) ? raw.images : [];
  const header = imgs.find((im) => String(im?.type).toLowerCase() === "header");
  const image = header?.url || imgs[0]?.url || "";
  const src = "ESPN";
  const ts = raw?.published || raw?.lastModified || null;
  const t = String(raw?.type || "").toLowerCase();
  const head = String(raw?.headline || "").toLowerCase();
  const desc = String(raw?.description || "").toLowerCase();
  const kind =
    t === "media" ||
    t === "video" ||
    head.includes("highlight") ||
    desc.includes("highlight")
      ? "highlight"
      : "news";
  return { id, title, url, image, src, ts, kind };
}

function formatRelTime(ts) {
  if (!ts) return "";
  const d = new Date(ts);
  const diff = (Date.now() - d.getTime()) / 1000;
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return d.toLocaleDateString();
}

function NewsCard({ item }) {
  return (
    <a
      href={item.url}
      target="_blank"
      rel="noreferrer"
      style={{
        display: "block",
        padding: 12,
        border: "1px solid #222",
        borderRadius: 10,
        background: "#111",
        textDecoration: "none",
        color: "inherit",
      }}
    >
      {item.image && (
        <img
          src={item.image}
          alt=""
          style={{
            width: "100%",
            height: "auto",
            display: "block",
            borderRadius: 8,
            marginBottom: 8,
          }}
        />
      )}
      <div
        style={{
          display: "flex",
          gap: 8,
          alignItems: "center",
          marginBottom: 6,
        }}
      >
        {item.kind === "highlight" && (
          <span
            style={{
              fontSize: 11,
              padding: "2px 6px",
              borderRadius: 6,
              background: "#1f2937",
              border: "1px solid #334155",
              opacity: 0.9,
            }}
          >
            Highlights
          </span>
        )}
        <span style={{ fontSize: 11, opacity: 0.7 }}>{item.src}</span>
        {item.ts && (
          <span style={{ fontSize: 11, opacity: 0.6, marginLeft: "auto" }}>
            {formatRelTime(item.ts)}
          </span>
        )}
      </div>
      <strong
        style={{ display: "block", fontSize: 15, lineHeight: 1.35 }}
        title={item.title}
      >
        {item.title}
      </strong>
    </a>
  );
}

// =======================
// Page
// =======================
export default function NFLTeams() {
  const [tab, setTab] = useState("home");
  const [teams, setTeams] = useState([]);
  const [teamMap, setTeamMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  // Recent games state
  const [recentGames, setRecentGames] = useState([]);
  const [recentErr, setRecentErr] = useState("");
  const [recentMeta, setRecentMeta] = useState(null); // {year, type, week}

  // News / Highlights state
  const [newsItems, setNewsItems] = useState([]);
  const [newsErr, setNewsErr] = useState("");
  const [newsLoading, setNewsLoading] = useState(true);

  // RapidAPI
  const NFL_API = "https://nfl-api-data.p.rapidapi.com";
  const RAPID_HEADERS = {
    "x-rapidapi-host": "nfl-api-data.p.rapidapi.com",
    "x-rapidapi-key": "dcaf562b23msha2bcc8c31a69e2fp1e57d2jsn984f09ffea81",
  };

  async function fetchScoreboardWeek(year, type, week) {
    const res = await fetch(
      `${NFL_API}/nfl-scoreboard-week-type?year=${encodeURIComponent(
        year
      )}&type=${encodeURIComponent(type)}&week=${encodeURIComponent(week)}`,
      { headers: RAPID_HEADERS }
    );
    if (!res.ok) return { raw: [], meta: { year, type, week } };
    const j = await res.json();
    const events = j?.events || j?.items || j?.games || [];
    return { raw: events, meta: { year, type, week } };
  }

  function getEventStart(ev) {
    const comp = ev?.competitions?.[0] || {};
    const iso =
      ev?.date || comp?.date || ev?.startDate || ev?.startTime || null;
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
      const homeScore = home?.score ?? home?.team?.score ?? "";
      const awayScore = away?.score ?? away?.team?.score ?? "";
      const status =
        g?.status?.type?.name ||
        comp?.status?.type?.name ||
        g?.status ||
        (comp?.status?.type?.state === "in" ? "inprogress" : "scheduled");
      const start =
        g?.date || comp?.date || g?.startDate || g?.startTime || null;

      return {
        id:
          g?.id ||
          g?.uid ||
          `${homeName}-${awayName}-${start || Math.random()}`,
        homeName,
        homeScore: homeScore === undefined ? "" : String(homeScore),
        awayName,
        awayScore: awayScore === undefined ? "" : String(awayScore),
        status: String(status || "").toLowerCase(),
        start,
      };
    });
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

    let bestWithFinal = null;
    let bestStarted = null;

    for (const c of combos) {
      const { raw, meta } = await fetchScoreboardWeek(c.year, c.type, c.week);
      if (!Array.isArray(raw) || raw.length === 0) continue;

      const starts = raw
        .map(getEventStart)
        .filter(Boolean)
        .sort((a, b) => a - b);

      if (starts.length === 0) continue;

      const allFuture = starts[0] > now;
      if (allFuture) continue;

      const hasFinal = raw.some(isFinal);
      if (hasFinal && !bestWithFinal) {
        bestWithFinal = { games: normaliseGames(raw), meta };
        return bestWithFinal;
      }
      if (!bestStarted) bestStarted = { games: normaliseGames(raw), meta };
    }
    return bestWithFinal || bestStarted || { games: [], meta: null };
  }

  // --- Load teams for the right-hand Leaderboard (filtering out conferences)
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        setLoading(true);
        const res = await fetch(getApiUrl("/api/nfl/teams"));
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
          displayName:
            t.displayName || t.name || t.nickname || t.abbrev || "Unknown",
          city: t.location || t.city || "",
          logo: t.logo || t.logos?.[0]?.href || t.logos?.[0]?.url || "",
        }));

        const sorted = normalized.sort((a, b) => a.name.localeCompare(b.name));
        if (alive) {
          setTeams(sorted);
          setTeamMap(Object.fromEntries(sorted.map((t) => [String(t.id), t])));
        }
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

  function StatCard({ label, value, suffix = "" }) {
    return (
      <div
        style={{
          border: "1px solid #222",
          borderRadius: 10,
          padding: 12,
          background: "#0b1220",
        }}
      >
        <div style={{ fontSize: 12, opacity: 0.75 }}>{label}</div>
        <div style={{ fontSize: 20, fontWeight: 700 }}>
          {value == null ? "—" : `${value}${suffix}`}
        </div>
      </div>
    );
  }

  function TeamCell({ teamId }) {
    const t = teamMap[String(teamId)] || {};
    const name =
      t.displayName || t.name || t.nickname || t.abbrev || `Team ${teamId}`;
    return (
      <Link
        to={`/nfl/team/${teamId}`}
        style={{
          color: "inherit",
          textDecoration: "none",
          display: "flex",
          alignItems: "center",
          gap: 8,
          minWidth: 0,
        }}
        title={name}
      >
        {t.logo ? (
          <img
            src={t.logo}
            alt=""
            width={18}
            height={18}
            style={{ objectFit: "contain", borderRadius: 4 }}
          />
        ) : (
          <span style={{ width: 18 }} />
        )}
        <strong
          style={{
            fontSize: 14,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {name}
        </strong>
      </Link>
    );
  }

  function MiniTable({ title, rows, valueKey, suffix = "" }) {
    return (
      <section
        style={{
          border: "1px solid #222",
          borderRadius: 10,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            background: "#0f172a",
            padding: "10px 12px",
            fontWeight: 700,
          }}
        >
          {title}
        </div>
        <div>
          {rows.map((r, i) => {
            const tid = r.id ?? r.teamId;
            return (
              <div
                key={`${title}-${tid}-${i}`}
                style={{
                  display: "grid",
                  gridTemplateColumns: "28px 1fr auto",
                  gap: 10,
                  alignItems: "center",
                  padding: "8px 12px",
                  borderTop: "1px solid #111",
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
                <TeamCell teamId={tid} />
                <div style={{ fontVariantNumeric: "tabular-nums" }}>
                  {r[valueKey] == null ? "—" : `${r[valueKey]}${suffix}`}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  const [league, setLeague] = useState(null);
  useEffect(() => {
    (async () => {
      const r = await fetch(
        getApiUrl(`/api/nfl/league-stats?year=${new Date().getFullYear()}`)
      );
      if (r.ok) setLeague(await r.json());
    })();
  }, []);

  // --- Load "Recent" week’s games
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
          setRecentErr("No recent games found.");
          setRecentGames([]);
          setRecentMeta(null);
        } else {
          setRecentGames(found.games);
          setRecentMeta(found.meta); // {year, type, week}
        }
      } catch (e) {
        if (alive) setRecentErr(e.message || "Failed to load recent games");
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  /* ---------- CompareTool data sources ---------- */
  const loadTeamsForCompare = async () => {
    const res = await fetch(getApiUrl("/api/nfl/teams"));
    if (!res.ok) throw new Error(`teams HTTP ${res.status}`);
    const data = await res.json();
    const list = Array.isArray(data) ? data : data?.teams || [];
    return list.filter((t) => !isConferenceEntry(t));
  };

  const loadTeamStatsForCompare = async (id) => {
    const year = new Date().getFullYear(); // align with team page behaviour
    const res = await fetch(
      getApiUrl(`/api/nfl/team-stats?id=${encodeURIComponent(id)}&year=${year}`)
    );
    if (!res.ok) throw new Error(`stats HTTP ${res.status}`);
    const json = await res.json();
    return json?.index || json?.stats || json?.data || json || {};
  };

  // Nice labels + “lower is better” where appropriate
  const nflMetricMeta = {
    totalPointsPerGame: { label: "Points/Game" },
    yardsPerGame: { label: "Yards/Game" },
    netYardsPerGame: { label: "Net Yards/Game" },
    passYardsPerGame: { label: "Pass Yards/Game" },
    rushYardsPerGame: { label: "Rush Yards/Game" },
    thirdDownConvPct: { label: "3rd Down %" },
    redzoneTouchdownPct: { label: "Red Zone TD %" },
    turnOverDifferential: { label: "Turnover Diff" },
    turnoversPerGame: { label: "Turnovers/Game", invert: true },
    pointsAllowedPerGame: { label: "Points Allowed/Game", invert: true },
    sacksAllowedPerGame: { label: "Sacks Allowed/Game", invert: true },
  };

  // --- Load NFL news/highlights (ESPN feed via /nfl-news)
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        setNewsLoading(true);
        setNewsErr("");

        const res = await fetch(`${NFL_API}/nfl-news`, {
          headers: RAPID_HEADERS,
        });
        if (!res.ok) throw new Error(`news HTTP ${res.status}`);
        const json = await res.json();

        const raw = parseNewsResponse(json);
        const norm = raw.map(normaliseEspnItem);

        const byTime = (a, b) => {
          const ta = a.ts ? new Date(a.ts).getTime() : 0;
          const tb = b.ts ? new Date(b.ts).getTime() : 0;
          return tb - ta;
        };
        const highlights = norm
          .filter((n) => n.kind === "highlight")
          .sort(byTime);
        const news = norm.filter((n) => n.kind !== "highlight").sort(byTime);

        const mixed = [];
        let i = 0,
          j = 0;
        while (mixed.length < 8 && (i < highlights.length || j < news.length)) {
          if (i < highlights.length) mixed.push(highlights[i++]);
          if (mixed.length < 8 && j < news.length) mixed.push(news[j++]);
        }

        if (alive) setNewsItems(mixed);
      } catch (e) {
        if (alive) setNewsErr(e.message || "Failed to load NFL news");
      } finally {
        if (alive) setNewsLoading(false);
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
              { label: "Compare", value: "compare" },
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

        {/* Center: Home / Stats / Compare */}
        <div>
          {tab === "home" ? (
            <Panel title="Advertisement Feed">
              {newsErr && <div style={{ color: "tomato" }}>{newsErr}</div>}
              {!newsErr && newsLoading && (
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
                  Loading latest NFL clips & news…
                </div>
              )}
              {!newsErr && !newsLoading && newsItems.length === 0 && (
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
                  No content found. Try again later.
                </div>
              )}
              {!newsErr && !newsLoading && newsItems.length > 0 && (
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr",
                    gap: 12,
                  }}
                >
                  {newsItems.map((n) => (
                    <NewsCard key={n.id} item={n} />
                  ))}
                </div>
              )}
            </Panel>
          ) : tab === "stats" ? (
            <Panel title="Today's Summary Stats">
              <div style={{ fontSize: 15, lineHeight: 1.8 }}>
                {!league ? (
                  <div style={{ opacity: 0.7 }}>Loading league snapshot…</div>
                ) : (
                  <>
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(5,minmax(0,1fr))",
                        gap: 12,
                        marginBottom: 12,
                      }}
                    >
                      <StatCard
                        label="League PPG"
                        value={league.averages.pointsPerGame}
                      />
                      <StatCard
                        label="League Yards/G"
                        value={league.averages.yardsPerGame}
                      />
                      <StatCard
                        label="3rd Down %"
                        value={league.averages.thirdDownConvPct}
                        suffix="%"
                      />
                      <StatCard
                        label="Red Zone TD %"
                        value={league.averages.redzoneTouchdownPct}
                        suffix="%"
                      />
                      <StatCard
                        label="TO Differential"
                        value={league.averages.turnoverDifferential}
                      />
                    </div>

                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "1fr 1fr",
                        gap: 12,
                      }}
                    >
                      <MiniTable
                        title="Top Offense (PPG)"
                        rows={league.top.offense_ppg}
                        valueKey="pointsPerGame"
                      />
                      <MiniTable
                        title="Best 3rd-Down %"
                        rows={league.top.third_down_pct}
                        valueKey="thirdDownConvPct"
                        suffix="%"
                      />
                      <MiniTable
                        title="Best Red-Zone TD %"
                        rows={league.top.redzone_td_pct}
                        valueKey="redzoneTouchdownPct"
                        suffix="%"
                      />
                      <MiniTable
                        title="Turnover Diff (Best)"
                        rows={league.top.turnover_diff_best}
                        valueKey="turnoverDifferential"
                      />
                      <MiniTable
                        title="Turnover Diff (Worst)"
                        rows={league.top.turnover_diff_worst}
                        valueKey="turnoverDifferential"
                      />
                    </div>
                  </>
                )}
              </div>
            </Panel>
          ) : (
            <Panel title="Compare Teams">
              <CompareTool
                sport="NFL"
                loadTeams={loadTeamsForCompare}
                loadTeamStats={loadTeamStatsForCompare}
                metricMeta={nflMetricMeta}
              />
            </Panel>
          )}
        </div>

        {/* Right: Leaderboard */}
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

import { useEffect, useMemo, useState } from "react";
import { useParams, Link } from "react-router-dom";
import SegmentedToggle from "../components/SegmentedToggle.jsx";

/* =======================
   Shared UI (matches NFL home)
   ======================= */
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

function LadderRow({ idx, team, active }) {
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
          transition: "background 120ms ease, box-shadow 120ms ease",
          background: active ? "#1f2937" : "transparent",
          boxShadow: active ? "inset 0 0 0 1px #334155" : "none",
          borderRadius: active ? 8 : 0,
        }}
        onMouseEnter={(e) =>
          (e.currentTarget.style.background = active ? "#1f2937" : "#1b1b1b")
        }
        onMouseLeave={(e) =>
          (e.currentTarget.style.background = active
            ? "#1f2937"
            : "transparent")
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
      </div>
    </Link>
  );
}

function RecentGameRow({ g, emphasiseTeam }) {
  const when =
    g.status === "scheduled"
      ? new Date(g.start).toLocaleString()
      : (g.status || "").toUpperCase();

  const emph = (name) => (
    <strong style={{ color: name === emphasiseTeam ? "#8ab4f8" : "inherit" }}>
      {name}
    </strong>
  );

  return (
    <div
      key={g.id}
      style={{ padding: "8px 0", borderBottom: "1px solid #222" }}
    >
      <div style={{ fontSize: 12, opacity: 0.7, marginBottom: 4 }}>{when}</div>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
        <div style={{ flex: 1, textAlign: "right" }}>
          {emph(g.awayName)}{" "}
          {g.awayScore !== "" && <span>({g.awayScore})</span>}
        </div>
        <div style={{ width: 18, textAlign: "center" }}>@</div>
        <div style={{ flex: 1 }}>
          {emph(g.homeName)}{" "}
          {g.homeScore !== "" && <span>({g.homeScore})</span>}
        </div>
      </div>
    </div>
  );
}

/* =======================
   News / Highlights helpers (ESPN-shaped)
   ======================= */

function escapeRegex(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildTeamTerms(team) {
  const parts = new Set();

  const disp = team?.displayName; // "New York Giants"
  const name = team?.name; // "Giants" or "49ers"
  const nick = team?.nickname; // often same as name
  const city = team?.location || team?.city; // "New York"
  const abbr = team?.abbrev || team?.abbreviation; // "NYG"

  if (disp) parts.add(disp);
  if (name) parts.add(name);
  if (nick) parts.add(nick);
  if (city) parts.add(city);
  if (abbr) parts.add(abbr);

  // Concats like "New York Giants"
  if (city && name) parts.add(`${city} ${name}`);
  if (city && nick && nick !== name) parts.add(`${city} ${nick}`);

  // Lowercase variants of short abbreviations sometimes appear as “NYG”
  if (abbr && abbr.length <= 4) parts.add(abbr.toUpperCase());

  // Deduplicate and keep non-empty
  return Array.from(parts).filter(Boolean);
}

function relevanceScoreForArticle(article, teamTerms) {
  const fields = [];

  // Title / description
  fields.push(article?.headline || article?.title || "");
  fields.push(article?.description || "");

  // Byline sometimes includes team
  fields.push(article?.byline || "");

  // Images captions/names/alt often include player/team
  if (Array.isArray(article?.images)) {
    for (const im of article.images) {
      fields.push(im?.caption || "");
      fields.push(im?.name || "");
      fields.push(im?.alt || "");
    }
  }

  const full = fields.join(" • ");
  if (!full.trim()) return 0;

  // Score: sum of matches, with heavier weight in headline
  let score = 0;

  const headline = (article?.headline || "").toString();
  for (const termRaw of teamTerms) {
    const term = termRaw.toString().trim();
    if (!term) continue;

    // \bTERM\b (word boundaries); also allow apostrophes/plurals after
    const rx = new RegExp(`\\b${escapeRegex(term)}(?![\\w-])`, "i");

    // Headline hit = 3 points
    if (rx.test(headline)) score += 3;

    // Body/captions hit = 1 point per distinct field
    for (const f of fields) {
      if (f && rx.test(f)) score += 1;
    }
  }

  return score;
}

function buildEspnUrl(raw) {
  // 1) Prefer explicit links from the feed
  const direct =
    raw?.links?.web?.href ||
    raw?.links?.self?.href ||
    raw?.web?.href ||
    raw?.href ||
    raw?.url;
  if (direct) return direct;

  // 2) Derive from ESPN numeric id when possible
  const idFromNowId =
    typeof raw?.nowId === "string" ? raw.nowId.split("-").pop() : null;
  const idStr = String(raw?.id ?? idFromNowId ?? "").trim();
  const isNumeric = /^\d+$/.test(idStr);

  const t = String(raw?.type || "").toLowerCase();
  if (isNumeric) {
    // ESPN article
    if (t === "story" || t === "headlinenews" || t === "article") {
      return `https://www.espn.com/nfl/story/_/id/${idStr}`;
    }
    // ESPN video/highlight
    if (t === "media" || t === "video" || t.includes("highlight")) {
      return `https://www.espn.com/video/clip?id=${idStr}`;
    }
    // generic article fallback
    return `https://www.espn.com/nfl/story/_/id/${idStr}`;
  }

  // 3) Last resort fallback
  return "https://www.espn.com/nfl/";
}

function parseNewsResponse(json) {
  return Array.isArray(json?.articles) ? json.articles : [];
}

function pickEspnImage(it) {
  const imgs = Array.isArray(it?.images) ? it.images : [];
  const header = imgs.find((im) => String(im?.type).toLowerCase() === "header");
  return header?.url || imgs[0]?.url || "";
}

function isEspnHighlight(it) {
  const t = String(it?.type || "").toLowerCase();
  const head = String(it?.headline || "").toLowerCase();
  const desc = String(it?.description || "").toLowerCase();
  return (
    t === "media" || head.includes("highlight") || desc.includes("highlight")
  );
}

function normaliseEspnItem(raw, idx) {
  const id = String(raw?.id ?? `espn-${idx}`);
  const title = raw?.headline || raw?.title || "Untitled";
  const url = buildEspnUrl(raw); // <- use the helper above

  // pick header image if present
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
        style={{
          display: "block",
          fontSize: 15,
          lineHeight: 1.35,
        }}
        title={item.title}
      >
        {item.title}
      </strong>
    </a>
  );
}

/* =======================
   Team Page
   ======================= */
export default function NFLTeamDetails() {
  const { teamId } = useParams();

  // Page chrome
  const [tab, setTab] = useState("home");

  // Team info
  const [team, setTeam] = useState(null);
  const [teamErr, setTeamErr] = useState("");
  const [loadingTeam, setLoadingTeam] = useState(true);

  // Ladder (all teams)
  const [teams, setTeams] = useState([]);
  const [ladderErr, setLadderErr] = useState("");
  const [loadingLadder, setLoadingLadder] = useState(true);

  // Team games (recent + upcoming)
  const [games, setGames] = useState([]);
  const [gamesErr, setGamesErr] = useState("");
  const [gamesMeta, setGamesMeta] = useState(null);

  // Team news
  const [newsItems, setNewsItems] = useState([]);
  const [newsErr, setNewsErr] = useState("");
  const [newsLoading, setNewsLoading] = useState(true);

  // RapidAPI
  const NFL_API = "https://nfl-api-data.p.rapidapi.com";
  const RAPID_HEADERS = {
    "x-rapidapi-host": "nfl-api-data.p.rapidapi.com",
    "x-rapidapi-key": "dcaf562b23msha2bcc8c31a69e2fp1e57d2jsn984f09ffea81",
  };

  /* ---------- helpers shared with NFL home ---------- */
  function isConferenceEntry(t) {
    const name = String(t.displayName || t.name || t.nickname || "")
      .trim()
      .toUpperCase();
    const abbr = String(t.abbrev || t.abbreviation || "")
      .trim()
      .toUpperCase();
    const type = String(
      t.type || t.groupType || t.category || ""
    ).toLowerCase();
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

  function normaliseGames(raw) {
    // Unwrap score from several shapes (string/number OR {value, displayValue} OR nested)
    const unwrap = (v) => {
      if (v == null) return null;
      if (typeof v === "object") {
        if ("value" in v && v.value != null) return String(v.value);
        if ("displayValue" in v && v.displayValue != null)
          return String(v.displayValue);
        // some feeds do { score: { home: 27, away: 20 } } (rare)
        const maybeNum = Number(v);
        if (!Number.isNaN(maybeNum)) return String(maybeNum);
        return null;
      }
      return String(v);
    };

    const readScore = (comp) => {
      if (!comp) return "";
      // common shapes
      let s =
        unwrap(comp.score) ??
        unwrap(comp.team?.score) ??
        unwrap(comp.points) ??
        unwrap(comp.total);

      // sum linescores if present
      if (
        (s == null || s === "") &&
        Array.isArray(comp.linescores) &&
        comp.linescores.length
      ) {
        const sum = comp.linescores.reduce((acc, ls) => {
          const v =
            unwrap(ls?.value) ?? unwrap(ls?.displayValue) ?? unwrap(ls?.score);
          const n = Number(v);
          return acc + (Number.isFinite(n) ? n : 0);
        }, 0);
        s = String(sum);
      }

      // some competitors use statistics array
      if ((s == null || s === "") && (comp.statistics || comp.stats)) {
        const stats = comp.statistics || comp.stats || [];
        const pts = stats.find((st) => {
          const nm = String(st?.name || st?.displayName || "").toLowerCase();
          const ab = String(st?.abbreviation || "").toUpperCase();
          return nm.includes("point") || ab === "PTS";
        });
        if (pts) s = unwrap(pts.value);
      }

      // Final fallback: treat missing as empty string
      return s ?? "";
    };

    return raw.map((g) => {
      const comp = g?.competitions?.[0] || {};
      const competitors = comp?.competitors || [];
      const home =
        competitors.find((c) => c.homeAway === "home") || g?.homeTeam || {};
      const away =
        competitors.find((c) => c.homeAway === "away") || g?.awayTeam || {};

      // Names/IDs
      const homeName =
        home?.team?.displayName || home?.displayName || home?.name || "Home";
      const awayName =
        away?.team?.displayName || away?.displayName || away?.name || "Away";
      const homeId = home?.team?.id || home?.id || null;
      const awayId = away?.team?.id || away?.id || null;

      // Scores (defensively unwrapped)
      const homeScore = readScore(home);
      const awayScore = readScore(away);

      // Status & start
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
        homeId,
        awayId,
        homeName,
        awayName,
        homeScore,
        awayScore,
        status: String(status || "").toLowerCase(), // "final", "inprogress", "scheduled"
        start,
      };
    });
  }

  const teamNameTerms = useMemo(() => {
    const nameParts = [];
    if (team?.displayName) nameParts.push(team.displayName);
    if (team?.name && team?.name !== team?.displayName)
      nameParts.push(team.name);
    if (team?.nickname) nameParts.push(team.nickname);
    if (team?.abbrev) nameParts.push(team.abbrev);
    if (team?.location) nameParts.push(team.location);
    return nameParts.filter(Boolean);
  }, [team]);

  /* ---------- fetch team core info ---------- */
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        setLoadingTeam(true);
        setTeamErr("");
        const r = await fetch(`${NFL_API}/nfl-team-info/v1/data?id=${teamId}`, {
          headers: RAPID_HEADERS,
        });
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const json = await r.json();
        if (!alive) return;
        setTeam(json?.team || null);
      } catch (e) {
        if (alive) setTeamErr(e.message || "Failed to fetch team");
      } finally {
        if (alive) setLoadingTeam(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [teamId]);

  /* ---------- fetch ladder (all teams) and highlight current ---------- */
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
        if (alive) setLadderErr(e.message || "Failed to load teams");
      } finally {
        if (alive) setLoadingLadder(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  /* ---------- fetch team games (recent + upcoming) ---------- */
  useEffect(() => {
    let alive = true;

    async function fetchTeamSchedule() {
      const url = `${NFL_API}/nfl-team-schedule?id=${encodeURIComponent(
        teamId
      )}`;
      const r = await fetch(url, { headers: RAPID_HEADERS });
      if (!r.ok) return { arr: [], meta: {} };
      const j = await r.json();
      // typical shapes: { items: [...] } or { events: [...] } or array
      const arr =
        j?.items ||
        j?.events ||
        j?.games ||
        j?.schedule ||
        (Array.isArray(j) ? j : []);
      return { arr, meta: {} };
    }

    (async () => {
      try {
        setGamesErr("");
        setGames([]);
        setGamesMeta(null);

        const out = await fetchTeamSchedule();
        if (!alive) return;

        const all = normaliseGames(out.arr);

        // Filter by team (if API ever returns extras)
        const matchesTeam = (g) => {
          if (g.homeId && String(g.homeId) === String(teamId)) return true;
          if (g.awayId && String(g.awayId) === String(teamId)) return true;
          // name fallback if ids missing
          if (team) {
            const terms = [
              team.displayName,
              team.name,
              team.nickname,
              team.abbrev,
              team.location,
            ]
              .filter(Boolean)
              .map((s) => String(s).toLowerCase());
            const h = g.homeName.toLowerCase();
            const a = g.awayName.toLowerCase();
            return terms.some((t) => h.includes(t) || a.includes(t));
          }
          return false;
        };

        const scoped = all.filter(matchesTeam).sort((a, b) => {
          const ta = a.start ? new Date(a.start).getTime() : 0;
          const tb = b.start ? new Date(b.start).getTime() : 0;
          return tb - ta; // newest first
        });

        setGames(scoped);
        setGamesMeta(out.meta);
      } catch (e) {
        if (alive) setGamesErr(e.message || "Failed to load team games");
      }
    })();

    return () => {
      alive = false;
    };
  }, [teamId, team]);

  /* ---------- fetch team-specific news ---------- */
  useEffect(() => {
    let alive = true;

    async function loadTeamNews() {
      try {
        setNewsLoading(true);
        setNewsErr("");

        const terms = buildTeamTerms(team);

        // 1) Preferred: team-specific endpoint
        let items = [];
        try {
          const res = await fetch(
            `${NFL_API}/nfl-team-news?id=${encodeURIComponent(teamId)}`,
            { headers: RAPID_HEADERS }
          );
          if (res.ok) {
            const json = await res.json();
            items = parseNewsResponse(json).map(normaliseEspnItem);
          }
        } catch {
          /* ignore and fall back */
        }

        // 2) Fallback: global news → filter + score
        if (!items.length) {
          const r2 = await fetch(`${NFL_API}/nfl-news`, {
            headers: RAPID_HEADERS,
          });
          if (r2.ok) {
            const j2 = await r2.json();
            const all = parseNewsResponse(j2).map(normaliseEspnItem);

            // Score by relevance; drop weak matches
            const scored = all
              .map((it) => ({
                it,
                score: relevanceScoreForArticle(it, terms),
                ts: it.ts ? new Date(it.ts).getTime() : 0,
              }))
              .filter((x) => x.score >= 3) // threshold to avoid league-wide noise
              .sort((a, b) => {
                if (b.score !== a.score) return b.score - a.score;
                return b.ts - a.ts;
              })
              .map((x) => x.it);

            items = scored;
          }
        }

        // Final sort by time (stable)
        const byTime = (a, b) => {
          const ta = a.ts ? new Date(a.ts).getTime() : 0;
          const tb = b.ts ? new Date(b.ts).getTime() : 0;
          return tb - ta;
        };
        items.sort(byTime);

        // Cap list (tweak as you like)
        const finalList = items.slice(0, 8);

        if (alive) setNewsItems(finalList);
      } catch (e) {
        if (alive) setNewsErr(e.message || "Failed to load team news");
      } finally {
        if (alive) setNewsLoading(false);
      }
    }

    // Avoid firing before team is loaded
    if (team) loadTeamNews();

    return () => {
      alive = false;
    };
  }, [teamId, team]);

  /* ---------- render ---------- */
  if (loadingTeam) return <div style={{ padding: 24 }}>Loading team…</div>;
  if (teamErr)
    return <div style={{ padding: 24, color: "tomato" }}>Error: {teamErr}</div>;
  if (!team) return <div style={{ padding: 24 }}>Team not found.</div>;

  const title = team.displayName || team.name || team.abbrev || "NFL Team";
  const logo = team.logo;
  const conf = team.conference || "—";
  const div = team.division || "—";
  const record = team.recordSummary || "—";
  const season = team.seasonSummary || `Season ${new Date().getFullYear()}`;
  const city = team.location || team.city || "";

  return (
    <div style={{ padding: 24 }}>
      {/* Header & Controls (match NFL home) */}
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

      {/* 3-column layout (exactly like home) */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "300px 1fr 320px",
          gap: 16,
        }}
      >
        {/* Left: Recent (team-scoped) */}
        <div>
          <Panel title="Recent">
            {gamesErr && <div style={{ color: "tomato" }}>{gamesErr}</div>}
            {!gamesErr && games.length === 0 && (
              <div style={{ opacity: 0.7 }}>No games found.</div>
            )}
            {!gamesErr && games.length > 0 && (
              <>
                {gamesMeta && (
                  <div style={{ fontSize: 12, opacity: 0.7, marginBottom: 6 }}>
                    {gamesMeta.year}
                  </div>
                )}
                {games.map((g) => (
                  <RecentGameRow key={g.id} g={g} emphasiseTeam={title} />
                ))}
              </>
            )}
          </Panel>
        </div>

        {/* Center: Home / Stats */}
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
                  Loading latest {title} clips & news…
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
          ) : (
            <Panel title="Team Stats">
              <div style={{ opacity: 0.7 }}>
                Detailed NFL stats coming soon.
              </div>
              <div style={{ marginTop: 12 }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    padding: "6px 0",
                    borderBottom: "1px solid #222",
                  }}
                >
                  <span style={{ opacity: 0.8 }}>Record</span>
                  <strong>{record ?? "—"}</strong>
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    padding: "6px 0",
                    borderBottom: "1px solid #222",
                  }}
                >
                  <span style={{ opacity: 0.8 }}>Conference</span>
                  <strong>{conf ?? "—"}</strong>
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    padding: "6px 0",
                  }}
                >
                  <span style={{ opacity: 0.8 }}>Division</span>
                  <strong>{div ?? "—"}</strong>
                </div>
              </div>
            </Panel>
          )}
        </div>

        {/* Right: Leaderboard (highlight current team) */}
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
                    active={String(t.id) === String(teamId)}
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

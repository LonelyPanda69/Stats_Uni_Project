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

export default function NFLTeams() {
  const [tab, setTab] = useState("home");
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  // Recent games state
  const [recentGames, setRecentGames] = useState([]);
  const [recentErr, setRecentErr] = useState("");
  const [recentMeta, setRecentMeta] = useState(null); // {year, type, week}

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

    // current year regular (type=2) then postseason (type=3)
    for (let w = 22; w >= 1; w--)
      combos.push({ year: preferredYear, type: 2, week: w });
    for (let w = 5; w >= 1; w--)
      combos.push({ year: preferredYear, type: 3, week: w });

    // previous year regular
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

      const allFuture = starts[0] > now; // earliest start is still in the future
      if (allFuture) continue; // skip future-only weeks

      const hasFinal = raw.some(isFinal);
      if (hasFinal && !bestWithFinal) {
        bestWithFinal = { games: normaliseGames(raw), meta };
        // keep looking in case there is a *later* week with finals; since combos
        // are in descending week order already, the first match is the latest.
        return bestWithFinal;
      }

      // otherwise: week has started (≤ now) but no finals — keep the first such week
      if (!bestStarted) {
        bestStarted = { games: normaliseGames(raw), meta };
        // don't return yet; keep looping to see if a later week has finals
      }
    }

    return bestWithFinal || bestStarted || { games: [], meta: null };
  }
  // --- Load teams for the right-hand Leaderboard (filtering out conferences)
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        setLoading(true);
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
        if (alive) setErr(e.message || "Failed to load NFL teams");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  // --- Load "Recent" week’s games using /nfl-whitelist + /nfl-scoreboard-week-type
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        setRecentErr("");

        // Try whitelist for a good year; fall back to current year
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
        } catch {
          /* ignore — we’ll use the fallback year Guess */
        }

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
        {/* Left: Recent (now wired) */}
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

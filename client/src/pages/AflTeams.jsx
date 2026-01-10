import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import SegmentedToggle from "../components/SegmentedToggle";
import { getApiUrl } from "../lib/api.js";
import { getAflStandings, getUpcomingFixtures, getAflUpcomingGames, getAflNews } from "../adapters/aflAdapter.js";
import CompareTool from "../components/CompareTool.jsx";

function Panel({ title, children }) {
  return (
    <section style={{ border: "1px solid #2a2a2a", borderRadius: 12, padding: 16, background: "#151515" }}>
      {title ? <h3 style={{ marginTop: 0 }}>{title}</h3> : null}
      {children}
    </section>
  );
}

function LadderRow({ idx, team }) {
  // squiggle returns logo path without domain
  const logoSrc = getAflLogoSrc(team);
  return (
    <Link to={`/afl/team/${team.id}`} style={{ textDecoration: "none", color: "inherit" }}>
      <div
        style={{
          display: "flex", alignItems: "center", gap: 10, padding: "8px 10px",
          borderBottom: "1px solid #222", transition: "background 120ms ease"
        }}
        onMouseEnter={(e) => (e.currentTarget.style.background = "#1b1b1b")}
        onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
      >
        <div style={{ width: 22, height: 22, borderRadius: 6, background: "#222",
                      display: "grid", placeItems: "center", fontSize: 12 }}>{idx}</div>
        {logoSrc ? (
          <img src={logoSrc} alt="" width={22} height={22} style={{ objectFit: "contain" }} />
        ) : (
          <div style={{ width: 22, height: 22, borderRadius: 4, background: "#222" }} />
        )}
        <div style={{ minWidth: 0 }}>
          <strong style={{ fontSize: 14, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {team.name}
          </strong>
        </div>
      </div>
    </Link>
  );
}

function getAflLogoSrc(team) {
  if (!team?.logo) return null;

  if (team.logo.startsWith("http")) return team.logo;

  return `https://squiggle.com.au${team.logo}`;
}


export default function AFL() {
  const [tab, setTab] = useState("home");
  const [teams, setTeams] = useState([]);
  const [standings, setStandings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  const [fixtures, setFixtures] = useState([]);
  const [fixtureErr, setFixtureErr] = useState("");

  const [news, setNews] = useState([]);
  const [newsErr, setNewsErr] = useState("");

  const [ladder, setLadder] = useState([]);
  const [teamMap, setTeamMap] = useState({});
  const [ladderErr, setLadderErr] = useState("");

  const CURRENT_YEAR = new Date().getFullYear();
  const [seasonYear, setSeasonYear] = useState(CURRENT_YEAR);


  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        setLadderErr("");
        const year = new Date().getFullYear();

        const [rTeams, rLadder] = await Promise.all([
          fetch(getApiUrl("/api/afl/teams")),
          fetch(getApiUrl(`/api/afl/ladder?year=${year}`)),
        ]);

        if (!rTeams.ok) throw new Error(`teams HTTP ${rTeams.status}`);
        if (!rLadder.ok) throw new Error(`ladder HTTP ${rLadder.status}`);

        const teamsJson = await rTeams.json();
        const ladderJson = await rLadder.json();

        const teams = Array.isArray(teamsJson?.teams) ? teamsJson.teams : (Array.isArray(teamsJson) ? teamsJson : []);
        const ladderRows = Array.isArray(ladderJson?.ladder) ? ladderJson.ladder : (Array.isArray(ladderJson) ? ladderJson : []);

        const map = Object.fromEntries(teams.map(t => [String(t.id), t]));

        const withTeams = ladderRows.map(r => ({
          ...r,
          _team: map[String(r.teamId ?? r.id ?? r.team_id)] || null,
        }));

        if (!alive) return;
        setTeamMap(map);
        setLadder(withTeams);
      } catch (e) {
        if (alive) setLadderErr(e.message || "Failed to load AFL ladder");
      }
    })();
    return () => { alive = false; };
  }, []);


  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        setLoading(true);
        const res = await fetch(getApiUrl("/api/afl/teams"));
        if (!res.ok) throw new Error(`AFL teams HTTP ${res.status}`);
        const data = await res.json(); 
        if (!alive) return;

        const list = Array.isArray(data?.teams) ? data.teams : data;
        const alphSorted = [...list].sort((a, b) => a.name.localeCompare(b.name));
        setTeams(alphSorted);
      } catch (e) {
        if (alive) setErr(e.message || "Failed to load AFL teams");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const list = await getAflStandings(seasonYear);
        if (alive) setStandings(list);
      } catch (e) {
        console.error("Failed to load AFL standings:", e);
      }
    })();
    return () => {
      alive = false;
    };
  }, [seasonYear]);

  const ladderTeams = useMemo(() => {
    if (!teams.length || !standings.length) return teams;

    const teamByName = Object.fromEntries(
      teams.map((t) => [t.name.toLowerCase(), t])
    );

    return [...standings]
      .sort((a, b) => a.rank - b.rank)
      .map((s) => {
        const t = teamByName[s.team.toLowerCase()];
        if (!t) return null;
        return {
          ...t,
          ladder: s,
        };
      })
      .filter(Boolean);
  }, [teams, standings]);

  const league = useMemo(() => {
    const rows = Array.isArray(ladderTeams) ? ladderTeams : [];
    if (rows.length === 0) return null;

    const num = (v) => Number(v ?? 0) || 0;
    const sum = (a) => a.reduce((s, x) => s + x, 0);

    const totalPointsFor = sum(
      rows.map(t => num(t.ladder?.points_for))
    );

    const totalPointsAgainst = sum(
      rows.map(t => num(t.ladder?.points_against))
    );

    const totalGames = sum(
      rows.map(t => num(t.ladder?.played))
    ) / 2;

    const teamPFPerGame = rows.map(t => {
      const played = num(t.ladder?.played);
      return played > 0 ? num(t.ladder?.points_for) / played : 0;
    });

    const teamPAPerGame = rows.map(t => {
      const played = num(t.ladder?.played);
      return played > 0 ? num(t.ladder?.points_against) / played : 0;
    });

    const avgPF = sum(teamPFPerGame) / rows.length;
    const avgPA = sum(teamPAPerGame) / rows.length;

    const teamMarginsPerGame = rows.map(t => {
      const played = num(t.ladder?.played);
      if (played === 0) return 0;

      const marginTotal =
        Math.abs(
          num(t.ladder?.points_for) -
          num(t.ladder?.points_against)
        );

      return marginTotal / played;
    });

    const avgMargin = sum(teamMarginsPerGame) / rows.length;

    const bestOffense = [...rows]
      .filter(t => num(t.ladder?.played) > 0)
      .sort(
        (a, b) =>
          num(b.ladder?.points_for) / num(b.ladder?.played) -
          num(a.ladder?.points_for) / num(a.ladder?.played)
      )
      .slice(0, 5)
      .map(t => ({
        team: t,
        value: num(t.ladder?.points_for) / num(t.ladder?.played),
      }));

    const bestDefense = [...rows]
      .filter(t => num(t.ladder?.played) > 0)
      .sort(
        (a, b) =>
          num(a.ladder?.points_against) / num(a.ladder?.played) -
          num(b.ladder?.points_against) / num(b.ladder?.played)
      )
      .slice(0, 5)
      .map(t => ({
        team: t,
        value: num(t.ladder?.points_against) / num(t.ladder?.played),
      }));

    const bestPct = [...rows]
      .sort(
        (a, b) =>
          num(b.ladder?.percentage) -
          num(a.ladder?.percentage)
      )
      .slice(0, 5)
      .map(t => ({
        team: t,
        value: num(t.ladder?.percentage),
      }));

    return {
      avgPF,
      avgPA,
      avgMargin,
      bestOffense,
      bestDefense,
      bestPct,
    };
  }, [ladderTeams]);


  useEffect(() => {
    let alive = true;

    (async () => {
      try {
        setFixtureErr("");
        const list = await getAflUpcomingGames(5); // league-wide
        if (alive) setFixtures(list || []);
      } catch (e) {
        if (alive) setFixtureErr(e.message || "Failed to load upcoming games");
      }
    })();

    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;

    (async () => {
      try {
        setNewsErr("");
        const items = await getAflNews(6);

        if (!alive) return;

        const mapped = items.map((a) => ({
          title: a.title || "",
          url: a.url || "#",
          image: a.image || "",
          description: a.description || "",
          src: a.source || "AFL",
          ts: a.publishedAt || null,
        }));

        setNews(mapped);
      } catch (e) {
        if (alive) setNewsErr("Failed to load AFL news");
      }
    })();

    return () => {
      alive = false;
    };
  }, []);

  function formatRelTime(ts) {
    if (!ts) return "";
    const d = new Date(ts);
    if (isNaN(d.getTime())) return "";
    const diff = (Date.now() - d.getTime()) / 1000;
    if (diff < 60) return "just now";
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return d.toLocaleDateString();
  }

  function AFLNewsCard({ item }) {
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
          marginBottom: 12,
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

        <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 6 }}>
          <span style={{ fontSize: 12, opacity: 0.7 }}>{item.src}</span>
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

        {item.description && (
          <p
            style={{
              margin: "6px 0 0 0",
              fontSize: 13,
              opacity: 0.8,
              lineHeight: 1.45,
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
            }}
          >
            {item.description}
          </p>
        )}
      </a>
    );
  }

  function StatCard({ label, value, suffix = "", sub }) {
    return (
      <div
        style={{
          border: "1px solid #222",
          borderRadius: 10,
          padding: 12,
          background: "#0b1220",
          minWidth: 140,
        }}
      >
        <div style={{ fontSize: 12, opacity: 0.75 }}>{label}</div>
        <div style={{ fontSize: 20, fontWeight: 700 }}>
          {value == null ? "—" : `${value}${suffix}`}
        </div>
        {sub ? <div style={{ fontSize: 12, opacity: 0.7, marginTop: 4 }}>{sub}</div> : null}
      </div>
    );
  }

  function TeamCell({ team, linkBase = "/afl/team" }) {
    const logoSrc = getAflLogoSrc(team);
    if (!team) return <span>—</span>;
    return (
      <Link
        to={`${linkBase}/${team.id}`}
        style={{ color: "inherit", textDecoration: "none", display: "flex", alignItems: "center", gap: 8 }}
        title={team.name}
      >
        {logoSrc ? (
          <img
            src={logoSrc}
            alt={team.name}
            width={18}
            height={18}
            style={{ objectFit: "contain", borderRadius: 4 }}
          />
        ) : (
          <span style={{ width: 18 }} />
        )}
        <strong style={{ fontSize: 14, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          {team.name}
        </strong>
      </Link>
    );
  }

  function MiniTable({ title, rows, valueKey, suffix = "", valueFmt }) {
    return (
      <section style={{ border: "1px solid #222", borderRadius: 10, overflow: "hidden" }}>
        <div style={{ background: "#0f172a", padding: "10px 12px", fontWeight: 700 }}>{title}</div>
        <div>
          {rows.map((r, i) => (
            <div
              key={`${title}-${r?.team?.id ?? i}`}
              style={{
                display: "grid",
                gridTemplateColumns: "28px 1fr auto",
                gap: 10,
                alignItems: "center",
                padding: "8px 12px",
                borderTop: "1px solid #111",
              }}
            >
              <div style={{ width: 22, height: 22, borderRadius: 6, background: "#222", display: "grid", placeItems: "center", fontSize: 12 }}>
                {i + 1}
              </div>
              <TeamCell team={r.team} />
              <div style={{ fontVariantNumeric: "tabular-nums" }}>
                {r.value == null
                  ? "—"
                  : valueFmt
                  ? valueFmt(r.value)
                  : r.value}
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  //Comparison helpers:
  const loadTeamsForCompare = async () => {
    const res = await fetch(getApiUrl("/api/afl/teams"));
    if (!res.ok) throw new Error(`teams HTTP ${res.status}`);
    const data = await res.json();
    const list = Array.isArray(data) ? data : data?.teams || [];
    return list.map((t) => ({
      id: t.id,
      name: t.name,
      displayName: t.name,
      logo: t.logo
        ? t.logo.startsWith("http")
          ? t.logo
          : `https://squiggle.com.au${t.logo}`
        : null,
    }));
  };

  const loadTeamStatsForCompare = async (id) => {
    const year = seasonYear;

    // Load standings (already works elsewhere)
    const standings = await getAflStandings(year);

    if (!Array.isArray(standings) || standings.length === 0) {
      throw new Error("No standings data available");
    }

    // Find the team name for this ID
    const team = teams.find((t) => String(t.id) === String(id));

    if (!team) {
      throw new Error("Team not found in teams list");
    }

    const teamName = team.name.toLowerCase();

    // Match standings row by TEAM NAME
    const row = standings.find(
      (r) => String(r.team).toLowerCase() === teamName
    );

    if (!row) {
      console.error("Standings:", standings);
      console.error("Looking for team:", teamName);
      throw new Error("Team not found in standings");
    }

    // Derive stats
    const played = Number(row.played) || 0;
    const pf = Number(row.points_for) || 0;
    const pa = Number(row.points_against) || 0;

    return {
      wins: Number(row.wins) || 0,
      losses: Number(row.losses) || 0,
      pointsFor: pf,
      pointsAgainst: pa,
      percentage: Number(row.percentage) || 0,
      ladderPosition: Number(row.rank) || 0,
      avgScore: played > 0 ? pf / played : 0,
      avgConceded: played > 0 ? pa / played : 0,
    };
  };


  const aflMetricMeta = {
    wins: { label: "Wins" },
    losses: { label: "Losses", invert: true },
    pointsFor: { label: "Points For" },
    pointsAgainst: { label: "Points Against", invert: true },
    percentage: { label: "Percentage" },
    avgScore: { label: "Avg Score" },
    avgConceded: { label: "Avg Conceded", invert: true },
    ladderPosition: { label: "Ladder Position", invert: true },
  };


  // simple stats for the Stats tab
  const totalTeams = teams.length;
  const withLogo = useMemo(() => teams.filter(t => !!t.logo).length, [teams]);
  const logoCoverage = totalTeams ? Math.round((withLogo / totalTeams) * 100) : 0;

  if (loading) return <div style={{ padding: 24 }}>Loading…</div>;
  if (err) return <div style={{ padding: 24, color: "tomato" }}>Error: {err}</div>;

  return (
    <div style={{ padding: 24 }}>
      {/* centered header*/}
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", marginBottom: 24 }}>
        <h1 style={{ margin: 0, fontSize: 36, letterSpacing: 1, textTransform: "uppercase" }}>AFL</h1>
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

      {/* season selector */}
      <div style={{ textAlign: "center", marginBottom: 16, opacity: 0.85 }}>
        <label style={{ fontSize: 14 }}>
          Season:&nbsp;
          <select
            value={seasonYear}
            onChange={(e) => setSeasonYear(Number(e.target.value))}
            style={{
              background: "#111",
              color: "#fff",
              border: "1px solid #333",
              borderRadius: 6,
              padding: "4px 8px",
            }}
          >
            <option value={CURRENT_YEAR}>Current ({CURRENT_YEAR})</option>
            <option value={CURRENT_YEAR - 1}>Last season ({CURRENT_YEAR - 1})</option>
            <option value={CURRENT_YEAR - 2}>{CURRENT_YEAR - 2}</option>
          </select>
        </label>
      </div>

      {/* same 3-col grid*/}
      <div style={{ display: "grid", gridTemplateColumns: "300px 1fr 320px", gap: 16 }}>
        {/* LEFT: Recent*/}
        <Panel title="Upcoming Games">
          {fixtureErr && <div style={{ color: "tomato" }}>{fixtureErr}</div>}

          {!fixtureErr && fixtures.length === 0 && (
            <div style={{ opacity: 0.7 }}>No upcoming games found.</div>
          )}

          {!fixtureErr && fixtures.length > 0 && (
            <div>
              {fixtures.map((g, i) => (
                <div
                  key={`${g.date}-${i}`}
                  style={{
                    padding: "8px 0",
                    borderBottom: "1px solid #222",
                  }}
                >
                  <div style={{ fontSize: 12, opacity: 0.7 }}>
                    Round {g.round} • {new Date(g.date).toLocaleDateString()}
                  </div>

                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: 8,
                      marginTop: 4,
                    }}
                  >
                    <div style={{ flex: 1, textAlign: "right" }}>
                      <strong>{g.ateam}</strong>
                    </div>
                    <div style={{ width: 18, textAlign: "center" }}>vs</div>
                    <div style={{ flex: 1 }}>
                      <strong>{g.hteam}</strong>
                    </div>
                  </div>

                  <div style={{ fontSize: 12, opacity: 0.6, marginTop: 2 }}>
                    {g.venue}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>


        {/* CENTER*/}
        {tab === "home" ? (
          <Panel title="AFL News">
            {newsErr ? (
              <div style={{ color: "tomato" }}>{newsErr}</div>
            ) : news.length === 0 ? (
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
                No AFL news available at the moment
              </div>
            ) : (
              <div style={{ paddingRight: 4 }}>
                {news.map((item, idx) => (
                  <AFLNewsCard key={idx} item={item} />
                ))}
              </div>
            )}
          </Panel>
        ) : tab === "stats" ? (
          <Panel title="League Snapshot">
            {!league ? (
              <div style={{ opacity: 0.7 }}>Loading league stats…</div>
            ) : (
              <>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(2,minmax(0,1fr))",
                    gap: 12,
                    marginBottom: 12,
                  }}
                >
                  <StatCard label="Avg Points For / Against" value={league.avgPF.toFixed(1)} />
                  <StatCard label="Avg Margin" value={league.avgMargin.toFixed(1)} />
                  {/* <StatCard
                    label="Parity Index"
                    value={(league.parity * 100).toFixed(0)}
                    suffix="%"
                    sub="Higher = more even"
                  /> */}
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <MiniTable
                    title="Best Offense (PF/Game)"
                    rows={league.bestOffense}
                    valueFmt={(v) => v.toFixed(1)}
                  />
                  <MiniTable
                    title="Best Defense (PA/Game)"
                    rows={league.bestDefense}
                    valueFmt={(v) => v.toFixed(1)}
                  />
                  <MiniTable
                    title="Best Percentage"
                    rows={league.bestPct}
                    valueFmt={(v) => v.toFixed(1)}
                  />
                </div>
              </>
            )}
          </Panel>
        ) : (
          <Panel title="Compare Teams">
            <CompareTool
              sport="AFL"
              loadTeams={loadTeamsForCompare}
              loadTeamStats={loadTeamStatsForCompare}
              metricMeta={aflMetricMeta}
            />
          </Panel>
        )}

        {/* RIGHT: Leaderboard */}
        <Panel title="Leaderboard">
          <div style={{ paddingRight: 4 }}>
            {ladderTeams.map((t) => (
              <LadderRow
                key={t.id}
                idx={t.ladder?.rank}
                team={t}
              />
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}

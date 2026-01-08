import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import SegmentedToggle from "../components/SegmentedToggle";
import { getApiUrl } from "../lib/api.js";
import { getAflStandings, getUpcomingFixtures, getAflUpcomingGames, getAflNews } from "../adapters/aflAdapter.js";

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
  const logoSrc = team.logo ? `https://squiggle.com.au${team.logo}` : null;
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
        const list = await getAflStandings();
        if (alive) setStandings(list);
      } catch (e) {
        console.error("Failed to load AFL standings:", e);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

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
            ]}
          />
        </div>
        <div style={{ marginTop: 6, fontSize: 14, opacity: 0.7 }}>
          Season {new Date().getFullYear()}
        </div>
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


        ) : (
          <Panel title="Today's Summary Stats">
            <div style={{ fontSize: 15, lineHeight: 1.8 }}>
              <div>🏉 Total Teams: <strong>{totalTeams}</strong></div>
              <div>🖼️ Teams with Logos: <strong>{withLogo}</strong> ({logoCoverage}%)</div>
            </div>
            {totalTeams === 0 && (
              <div style={{ opacity: 0.6, marginTop: 12 }}>No teams available.</div>
            )}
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

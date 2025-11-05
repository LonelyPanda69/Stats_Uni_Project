import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import SegmentedToggle from "../components/SegmentedToggle";
import CompareTool from "../components/CompareTool";
import { getApiUrl } from "../lib/api.js";

// Team logo mapping
const TEAM_LOGOS = {
  ferrari: "https://upload.wikimedia.org/wikipedia/fr/c/c0/Scuderia_Ferrari_Logo.svg",
  mclaren: "https://upload.wikimedia.org/wikipedia/en/6/66/McLaren_Racing_logo.svg",
  mercedes: "https://upload.wikimedia.org/wikipedia/commons/2/21/Mercedes-Benz_in_Formula_One_logo.svg",
  red_bull: "https://upload.wikimedia.org/wikipedia/en/4/44/Red_bull_racing.png",
  rb: "https://upload.wikimedia.org/wikipedia/en/2/2b/VCARB_F1_logo.svg",
  williams: "https://upload.wikimedia.org/wikipedia/en/d/d9/Atlassian_Williams_Racing_2025.svg",
  aston_martin: "https://upload.wikimedia.org/wikipedia/en/1/15/Aston_Martin_Aramco_2024_logo.png",
  haas: "https://upload.wikimedia.org/wikipedia/commons/9/92/MoneyGram_Haas_F1_Team_Logo.svg",
  sauber: "https://upload.wikimedia.org/wikipedia/commons/d/de/2023_Stake_F1_Team_Kick_Sauber_logo.png",
  alpine: "https://upload.wikimedia.org/wikipedia/commons/2/24/Logo_of_alpine_f1_team_2022.png",
};

function getTeamLogo(team, meta) {
  const id = String(team?.constructorId || "").toLowerCase();
  if (TEAM_LOGOS[id]) return TEAM_LOGOS[id];
  
  const metaId = String(meta?.id || "").toLowerCase();
  if (TEAM_LOGOS[metaId]) return TEAM_LOGOS[metaId];
  
  const name = String(team?.name || "").toLowerCase();
  for (const [key, logo] of Object.entries(TEAM_LOGOS)) {
    const keywords = key.replace(/_/g, " ");
    if (name.includes(keywords) || keywords.includes(name)) {
      return logo;
    }
  }
  
  if (name.includes("racing bulls") || name.includes("vcarb") || name.includes("rb f1")) {
    return TEAM_LOGOS.rb;
  }
  if (name.includes("kick") || name.includes("stake")) {
    return TEAM_LOGOS.sauber;
  }
  
  return null;
}

function Panel({ title, children }) {
  return (
    <section style={{ border: "1px solid #2a2a2a", borderRadius: 12, padding: 16, background: "#151515" }}>
      {title ? <h3 style={{ marginTop: 0 }}>{title}</h3> : null}
      {children}
    </section>
  );
}

function LadderRow({ idx, team }) {
  const logo = getTeamLogo(team, team);
  const teamColor = team.team_colour || "2a2a2a";
  
  return (
    <Link to={`/f1/team/${team.id}`} style={{ textDecoration: "none", color: "inherit" }}>
      <div
        style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 10px", borderBottom: "1px solid #222",
                 transition: "background 120ms ease" }}
        onMouseEnter={(e) => (e.currentTarget.style.background = "#1b1b1b")}
        onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
      >
        <div style={{ width: 22, height: 22, borderRadius: 6, background: "#222",
                      display: "grid", placeItems: "center", fontSize: 12 }}>{idx}</div>
        
        {logo ? (
          <div style={{ 
            width: 48, 
            height: 36, 
            display: "flex", 
            alignItems: "center", 
            justifyContent: "center",
            background: `linear-gradient(135deg, #${teamColor}15 0%, #${teamColor}25 100%)`,
            border: `1px solid #${teamColor}40`,
            borderRadius: "6px",
            padding: "4px"
          }}>
            <img
              src={logo}
              alt={team.name}
              style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }}
            />
          </div>
        ) : (
          <div style={{ width: 22, height: 22, borderRadius: 11, background: `#${teamColor}` }} />
        )}
        
        <div style={{ minWidth: 0, flex: 1, textAlign: "center" }}>
          <strong style={{ fontSize: 14, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {team.name}
          </strong>
          <div style={{ fontSize: 12, opacity: 0.7 }}>
            {team.drivers?.map(d => d.acronym).join(", ")}
          </div>
        </div>
      </div>
    </Link>
  );
}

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

function F1NewsCard({ item }) {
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

export default function F1() {
  const [tab, setTab] = useState("home");
  const [standings, setStandings] = useState([]);
  const [teamsMeta, setTeamsMeta] = useState([]);
  const [races, setRaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [news, setNews] = useState([]);
  const [newsLoading, setNewsLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        setLoading(true);
        const [rStand, rMeta, rRaces] = await Promise.all([
          fetch(getApiUrl(`/api/f1/constructor-standings?season=current`)),
          fetch(getApiUrl(`/api/f1/teams`)),
          fetch(getApiUrl(`/api/f1/races?season=current`)),
        ]);
        if (!rStand.ok) throw new Error(`standings HTTP ${rStand.status}`);
        if (!rMeta.ok) throw new Error(`teams HTTP ${rMeta.status}`);
        if (!rRaces.ok) throw new Error(`races HTTP ${rRaces.status}`);
        const [jsonStand, jsonMeta, jsonRaces] = await Promise.all([rStand.json(), rMeta.json(), rRaces.json()]);
        if (!alive) return;
        const arr = Array.isArray(jsonStand.standings) ? jsonStand.standings : [];
        const metaTeams = Array.isArray(jsonMeta?.teams) ? jsonMeta.teams : [];
        const raceList = Array.isArray(jsonRaces?.races) ? jsonRaces.races : [];
        setStandings(arr.sort((a, b) => a.position - b.position));
        setTeamsMeta(metaTeams);
        setRaces(raceList);
      } catch (e) {
        if (alive) setErr(e.message || "Failed to load constructor standings");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, []);

  // F1-only news from backend RapidAPI proxy
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        setNewsLoading(true);
        const res = await fetch(getApiUrl(`/api/news/f1`));
        if (!res.ok) throw new Error(`f1 news HTTP ${res.status}`);
        const data = await res.json();
        if (!alive) return;
        const articles = Array.isArray(data?.articles) ? data.articles : [];
        // Map to compact card structure similar to NFL
        const mapped = articles.map((a) => ({
          title: a.title || "",
          url: a.url || a.link || "#",
          image: a.image || a.urlToImage || "",
          description: a.description || "",
          src: typeof a.source === 'string' ? a.source : (a.source?.name || 'F1'),
          ts: a.publishedAt || a.published || null,
        }));
        setNews(mapped.slice(0, 10));
      } catch (e) {
        console.error('F1 news load error:', e);
      } finally {
        if (alive) setNewsLoading(false);
      }
    })();
    return () => { alive = false; };
  }, []);

  const totalTeams = standings.length;
  const totalPoints = useMemo(() => standings.reduce((s, t) => s + (t.points || 0), 0), [standings]);
  const avgPoints = totalTeams ? (totalPoints / totalTeams).toFixed(1) : 0;

  // Compact stat tile
  function StatCard({ label, value, sub, tooltip }) {
    return (
      <div title={tooltip || undefined} style={{
        border: "1px solid #2a2a2a",
        borderRadius: 12,
        padding: 12,
        background: "#141414",
        minWidth: 140
      }}>
        <div style={{ fontSize: 12, opacity: 0.7 }}>{label}</div>
        <div style={{ fontSize: 22, fontWeight: 700, marginTop: 2 }}>{value}</div>
        {sub ? <div style={{ fontSize: 12, opacity: 0.7, marginTop: 2 }}>{sub}</div> : null}
      </div>
    );
  }

  function SmallBarList({ title, items, maxValue, valueFmt = (v)=>String(v), colorFor }) {
    const max = maxValue || Math.max(1, ...items.map(i => i.value || 0));
    return (
      <section style={{ border: "1px solid #2a2a2a", borderRadius: 12, padding: 12, background: "#151515" }}>
        <div style={{ fontWeight: 700, marginBottom: 8 }}>{title}</div>
        <div style={{ display: 'grid', gap: 8 }}>
          {items.map((it, idx) => (
            <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ width: 10, height: 10, borderRadius: 3, background: colorFor?.(it) || '#444' }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{it.label}</div>
                  <div style={{ fontSize: 12, opacity: 0.7, marginLeft: 'auto' }}>{valueFmt(it.value)}</div>
                </div>
                <div style={{ height: 6, background: '#222', borderRadius: 4, overflow: 'hidden', marginTop: 4 }}>
                  <div style={{ height: '100%', width: `${Math.max(0, Math.min(100, (it.value || 0) / max * 100)).toFixed(1)}%`, background: colorFor?.(it) || '#555' }} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  const stats = useMemo(() => {
    const now = Date.now();
    const racesCompleted = (Array.isArray(races) ? races : []).filter(r => {
      const d = new Date(`${r.date}${r.time ? 'T' + r.time : 'T00:00:00Z'}`);
      return !isNaN(d.getTime()) && d.getTime() <= now;
    }).length;
    const pts = standings.map(t => Number(t.points) || 0);
    const n = pts.length || 1;
    const total = pts.reduce((a,b)=>a+b,0);
    const mean = total / n;
    const variance = n > 0 ? pts.reduce((s,x)=>s + Math.pow(x - mean, 2), 0) / n : 0;
    const std = Math.sqrt(variance);
    const cv = mean > 0 ? std / mean : 0;
    const shares = total > 0 ? pts.map(p => p/total) : pts.map(()=>0);
    const hhi = shares.reduce((s,x)=>s + x*x, 0);
    const normHHI = n > 1 ? (hhi - 1/n) / (1 - 1/n) : 1; // 0=perfect parity, 1=monopoly
    const parity = 1 - Math.max(0, Math.min(1, normHHI));

    const sorted = [...standings].sort((a,b) => (b.points||0) - (a.points||0));
    const top1 = sorted[0];
    const top2 = sorted[1];
    const top3 = sorted[2];
    const sTop1 = top1 ? (top1.points || 0) / (total || 1) : 0;
    const sTop2 = (top1?.points||0 + (top2?.points||0)) / (total || 1);
    const sTop3 = (top1?.points||0 + (top2?.points||0) + (top3?.points||0)) / (total || 1);
    const p1p2Gap = (top1?.points || 0) - (top2?.points || 0);
    const p2p3Gap = (top2?.points || 0) - (top3?.points || 0);

    const totalWins = standings.reduce((s,t)=> s + (t.wins||0), 0);
    const topWinsShare = totalWins > 0 ? (top1?.wins || 0) / totalWins : 0;

    const ppr = racesCompleted > 0 ? sorted.map(t => ({ team: t, value: (t.points || 0) / racesCompleted })) : sorted.map(t => ({ team: t, value: 0 }));
    const pprTop5 = ppr.slice(0,5);

    const winsList = [...standings].sort((a,b)=> (b.wins||0) - (a.wins||0)).map(t => ({ team: t, value: t.wins || 0 }));

    return {
      racesCompleted,
      totalPoints: total,
      meanPoints: mean,
      stdPoints: std,
      cv,
      parity,
      hhi,
      sTop1,
      sTop2,
      sTop3,
      p1p2Gap,
      p2p3Gap,
      top1,
      top2,
      top3,
      totalWins,
      topWinsShare,
      pprTop5,
      winsList,
    };
  }, [standings, races]);


  const loadTeamsForCompare = async () => {
    const res = await fetch(getApiUrl("/api/f1/teams"));
    if (!res.ok) throw new Error(`teams HTTP ${res.status}`);
    const data = await res.json();
    const teams = Array.isArray(data?.teams) ? data.teams : [];
    return teams.map(t => ({
      id: t.id,
      name: t.name,
      logo: getTeamLogo({ name: t.name, constructorId: t.id }, t) || t.logo,
      displayName: t.name,
      color: t.team_colour ? `#${t.team_colour}` : null,
    }));
  };

  const loadTeamStatsForCompare = async (teamId) => {
    // Load team details which includes drivers
    const teamRes = await fetch(getApiUrl(`/api/f1/teams/${encodeURIComponent(teamId)}`));
    if (!teamRes.ok) throw new Error(`team HTTP ${teamRes.status}`);
    const teamData = await teamRes.json();
    const team = teamData?.team || {};
    
    // Get constructor standings to get points, wins, position
    const standRes = await fetch(getApiUrl(`/api/f1/constructor-standings?season=current`));
    if (!standRes.ok) throw new Error(`standings HTTP ${standRes.status}`);
    const standData = await standRes.json();
    const standings = Array.isArray(standData.standings) ? standData.standings : [];
    
    // Match team to standing - need to handle name variations
    const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    const teamName = norm(team.name || teamId.replace(/_/g, " "));
    
    const teamStanding = standings.find(s => {
      const cid = norm(s.constructorId);
      const cname = norm(s.name);
      return cid.includes(teamName) || teamName.includes(cid) || 
             cname.includes(teamName) || teamName.includes(cname);
    });
    
    // Get races to calculate points per race
    const racesRes = await fetch(getApiUrl(`/api/f1/races?season=current`));
    const racesData = racesRes.ok ? await racesRes.json() : { races: [] };
    const races = Array.isArray(racesData.races) ? racesData.races : [];
    const now = Date.now();
    const racesCompleted = races.filter(r => {
      const d = new Date(`${r.date}${r.time ? 'T' + r.time : 'T00:00:00Z'}`);
      return !isNaN(d.getTime()) && d.getTime() <= now;
    }).length;
    
    const points = teamStanding?.points || 0;
    const wins = teamStanding?.wins || 0;
    const position = teamStanding?.position || 0;
    const pointsPerRace = racesCompleted > 0 ? points / racesCompleted : 0;
    
    // Combine the data into comparable metrics
    return {
      position,
      points,
      wins,
      pointsPerRace,
    };
  };

  const f1MetricMeta = {
    position: { label: "Championship Position", invert: true },
    points: { label: "Championship Points" },
    wins: { label: "Race Wins (Season)" },
    pointsPerRace: { label: "Points per Race" },
  };

  if (loading) return <div style={{ padding: 24 }}>Loading…</div>;
  if (err) return <div style={{ padding: 24, color: "tomato" }}>Error: {err}</div>;

  return (
    <div style={{ padding: 24 }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", marginBottom: 24 }}>
        <h1 style={{ margin: 0, fontSize: 36, letterSpacing: 1, textTransform: "uppercase" }}>F1</h1>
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
        <div style={{ marginTop: 6, fontSize: 14, opacity: 0.7 }}>Season {new Date().getFullYear()}</div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "300px 1fr 320px", gap: 16 }}>
        <Panel>
          <RecentRaces races={races} />
        </Panel>

        {tab === "home" ? (
          <Panel title="F1 News & Highlights">
            {newsLoading ? (
              <div style={{ padding: 20, textAlign: "center", opacity: 0.7 }}>Loading F1 news…</div>
            ) : news.length === 0 ? (
              <div style={{ height: 220, display: "grid", placeItems: "center", border: "1px dashed #333", borderRadius: 10, color: "#999" }}>
                No F1 news available at the moment
              </div>
            ) : (
              <div style={{ paddingRight: 4 }}>
                {news.map((item, idx) => (
                  <F1NewsCard key={idx} item={item} />
                ))}
              </div>
            )}
          </Panel>
        ) : tab === "stats" ? (
          <Panel title="This Season's Constructor Championship Summary">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0,1fr))', gap: 12 }}>
              <StatCard label="Races completed" value={stats.racesCompleted} sub={`of ${races.length}`} />
              <StatCard label="Points Spread Index" value={stats.cv ? stats.cv.toFixed(2) : '0.00'} sub="StdDev / Mean" tooltip="Coefficient of Variation of team points. Higher = more spread; lower = more even field." />
              <StatCard label="Championship Gap (Pts)" value={`${stats.p1p2Gap} pts`} sub={`${stats.top1?.name || ''} vs ${stats.top2?.name || ''}`} />

              {/* Field Distribution: combined Top1/Top2/Top3 shares */}
              <div style={{ gridColumn: '1 / -1', border: '1px solid #2a2a2a', borderRadius: 12, padding: 12, background: '#141414' }}>
                <div style={{ fontSize: 12, opacity: 0.7, marginBottom: 6 }}>Field Distribution: Top 1 / Top 2 / Top 3 (%)</div>
                <div style={{ display: 'grid', gap: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <strong style={{ minWidth: 56 }}>Top 1</strong>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center' }}>
                        <div style={{ fontSize: 13 }}>{stats.top1?.name || '—'}</div>
                        <div style={{ marginLeft: 'auto', fontSize: 13 }}>{Math.round(stats.sTop1 * 100)}%</div>
                      </div>
                      <div style={{ height: 6, background: '#222', borderRadius: 4, overflow: 'hidden', marginTop: 4 }}>
                        <div style={{ height: '100%', width: `${Math.max(0, Math.min(100, stats.sTop1*100)).toFixed(1)}%`, background: `#${matchTeamMeta(stats.top1 || {}, teamsMeta)?.team_colour || '666'}` }} />
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <strong style={{ minWidth: 56 }}>Top 2</strong>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center' }}>
                        <div style={{ fontSize: 13 }}>{[stats.top1?.name, stats.top2?.name].filter(Boolean).join(' + ') || '—'}</div>
                        <div style={{ marginLeft: 'auto', fontSize: 13 }}>{Math.round(stats.sTop2 * 100)}%</div>
                      </div>
                      <div style={{ height: 6, background: '#222', borderRadius: 4, overflow: 'hidden', marginTop: 4 }}>
                        <div style={{ height: '100%', width: `${Math.max(0, Math.min(100, stats.sTop2*100)).toFixed(1)}%`, background: '#5a87fa' }} />
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <strong style={{ minWidth: 56 }}>Top 3</strong>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center' }}>
                        <div style={{ fontSize: 13 }}>{[stats.top1?.name, stats.top2?.name, stats.top3?.name].filter(Boolean).join(', ') || '—'}</div>
                        <div style={{ marginLeft: 'auto', fontSize: 13 }}>{Math.round(stats.sTop3 * 100)}%</div>
                      </div>
                      <div style={{ height: 6, background: '#222', borderRadius: 4, overflow: 'hidden', marginTop: 4 }}>
                        <div style={{ height: '100%', width: `${Math.max(0, Math.min(100, stats.sTop3*100)).toFixed(1)}%`, background: '#9b59b6' }} />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 12 }}>
              <SmallBarList
                title="Points per race — Top 5"
                items={stats.pprTop5.map(({ team, value }) => ({
                  label: team.name,
                  value,
                  meta: matchTeamMeta(team, teamsMeta)
                }))}
                valueFmt={(v)=>v.toFixed(2)}
                colorFor={(it)=> `#${it.meta?.team_colour || '666'}`}
              />
              <SmallBarList
                title="Wins by team"
                items={stats.winsList.map(({ team, value }) => ({
                  label: `${team.name}`,
                  value,
                  meta: matchTeamMeta(team, teamsMeta)
                }))}
                valueFmt={(v)=>`${v}`}
                colorFor={(it)=> `#${it.meta?.team_colour || '666'}`}
              />
            </div>
          </Panel>
        ) : (
          <Panel title="Compare Teams">
            <CompareTool
              sport="F1"
              loadTeams={loadTeamsForCompare}
              loadTeamStats={loadTeamStatsForCompare}
              metricMeta={f1MetricMeta}
              theme="dark"
              showTeamColorBackground={true}
            />
          </Panel>
        )}

        <Panel title="Leaderboard">
          <div style={{ paddingRight: 4 }}>
            {standings.map((t) => (
              <ConstructorRow key={t.constructorId} team={t} meta={matchTeamMeta(t, teamsMeta)} />
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}

function RecentRaces({ races }) {
  if (!Array.isArray(races) || races.length === 0) {
    return <div style={{ opacity: 0.7 }}>No races found for this season.</div>;
  }

  const now = new Date();
  const withDate = races
    .map((r) => ({
      ...r,
      start: new Date(`${r.date}${r.time ? 'T' + r.time : 'T00:00:00Z'}`),
    }))
    .sort((a, b) => a.start - b.start);

  const past = withDate.filter((r) => r.start <= now);
  const upcoming = withDate.filter((r) => r.start > now);
  const lastFive = past.slice(-5).reverse(); 
  const nextOne = upcoming[0];

  return (
    <div>
      {/* Next Races */}
      <div style={{ fontWeight: 700, marginBottom: 6 }}>Next Race</div>
      {nextOne ? (
        <div style={{ marginBottom: 12 }}>
          <RaceItem r={nextOne} />
        </div>
      ) : (
        <div style={{ opacity: 0.7, marginBottom: 12 }}>—</div>
      )}

      {/* Recent Races */}
      <div style={{ fontWeight: 700, marginBottom: 6 }}>Recent Races</div>
      {lastFive.length === 0 ? (
        <div style={{ opacity: 0.7 }}>—</div>
      ) : (
        <div style={{ display: 'grid', gap: 12 }}>
          {lastFive.map((r) => (
            <RaceItem key={`${r.round}-${r.date}`} r={r} />
          ))}
        </div>
      )}
    </div>
  );
}

function RaceItem({ r }) {
  const dateStr = new Date(`${r.date}${r.time ? 'T' + r.time : ''}`).toLocaleString(undefined, {
    year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
  });
  return (
    <div
      style={{
        border: "1px solid #2a2a2a",
        borderRadius: 10,
        padding: 10,
        background: "#141414",
        transition: "background 120ms ease",
      }}
      onMouseEnter={(e) => (e.currentTarget.style.background = "#1b1b1b")}
      onMouseLeave={(e) => (e.currentTarget.style.background = "#141414")}
    >
      <div style={{ fontWeight: 600 }}>{r.raceName}</div>
      <div style={{ fontSize: 13, opacity: 0.8 }}>
        {r.circuit?.name} · {r.circuit?.locality}, {r.circuit?.country}
      </div>
      <div style={{ fontSize: 12, opacity: 0.7, marginTop: 4 }}>{dateStr}</div>
      {r.url && (
        <a href={r.url} target="_blank" rel="noreferrer noopener" style={{ fontSize: 12, color: "#8ab4f8" }}>
          Wikipedia
        </a>
      )}
    </div>
  );
}

function ConstructorRow({ team, meta }) {
  const logo = getTeamLogo(team, meta);
  const teamColor = meta?.team_colour || "2a2a2a";
  
  const RowInner = (
    <div
      style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 10px", borderBottom: "1px solid #222",
               transition: "background 120ms ease" }}
      onMouseEnter={(e) => (e.currentTarget.style.background = "#1b1b1b")}
      onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
    >
      <div style={{ width: 22, height: 22, borderRadius: 6, background: "#222",
                    display: "grid", placeItems: "center", fontSize: 12 }}>{team.position}</div>
      
      {logo ? (
        <div style={{ 
          width: 48, 
          height: 36, 
          display: "flex", 
          alignItems: "center", 
          justifyContent: "center",
          background: `linear-gradient(135deg, #${teamColor}15 0%, #${teamColor}25 100%)`,
          border: `1px solid #${teamColor}40`,
          borderRadius: "6px",
          padding: "4px"
        }}>
          <img
            src={logo}
            alt={team.name}
            style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }}
          />
        </div>
      ) : (
        <div style={{ width: 22, height: 22, borderRadius: 11, background: `#${teamColor}` }} />
      )}
      
      <div style={{ minWidth: 0, flex: 1, textAlign: "center" }}>
        <strong style={{ fontSize: 14, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          {team.name}
        </strong>
        <div style={{ fontSize: 12, opacity: 0.7 }}>Points: {team.points} · Wins: {team.wins}</div>
      </div>
    </div>
  );

  return meta?.id ? (
    <Link to={`/f1/team/${meta.id}`} style={{ textDecoration: "none", color: "inherit" }}>
      {RowInner}
    </Link>
  ) : RowInner;
}

function matchTeamMeta(standing, teams) {
  if (!standing || !Array.isArray(teams)) return null;
  const id = String(standing.constructorId || "").toLowerCase();
  const name = String(standing.name || "").toLowerCase();

  const keywords = {
    mercedes: ["mercedes"],
    red_bull: ["red bull"],
    ferrari: ["ferrari"],
    mclaren: ["mclaren"],
    aston_martin: ["aston martin"],
    alpine: ["alpine"],
    rb: [
      "racing bulls",
      "rb f1",
      "rb f1 team",
      "visa cash app rb",
      "vcarb",
      "rb",
    ],
    williams: ["williams"],
    // fix sauber to stake / kick
    sauber: ["sauber", "stake", "kick sauber", "kick"],
    haas: ["haas"],
  };

  const pats = keywords[id] || [name];

  const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const hay = teams.map((t) => ({ ...t, _n: norm(t.name || "") }));

  if (id) {
    const byId = teams.find((t) => {
      const tid = String(t.id || "").toLowerCase();
      if (id === "rb") {
        if (tid.includes("red_bull")) return false;
        return tid.startsWith("rb") || tid.includes("racing_bulls") || tid.includes("rb_f1");
      }
      return tid === id || tid.includes(id);
    });
    if (byId) return byId;
  }

  for (const k of pats) {
    const kn = norm(k);
    const hit = hay.find((t) => {
      if (id === "rb" && t._n.includes("red bull")) return false;
      return t._n.includes(kn) || kn.includes(t._n);
    });
    if (hit) return hit;
  }

  const nn = norm(name);
  const byName = hay.find((t) => t._n.includes(nn) || nn.includes(t._n));
  if (byName) return byName;

  return null;
}
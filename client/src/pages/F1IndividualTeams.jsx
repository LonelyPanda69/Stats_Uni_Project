import { useEffect, useMemo, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { getApiUrl } from "../lib/api.js";

export default function IndividualF1Teams() {
  const { id } = useParams();
  const [team, setTeam] = useState(null);
  const [drivers, setDrivers] = useState([]);
  const [standings, setStandings] = useState([]);
  const [races, setRaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function fetchTeamDetails() {
      try {
        // fetch drivers from the latest session
        const response = await fetch("https://api.openf1.org/v1/drivers?session_key=latest");
        
        if (!response.ok) throw new Error("Failed to fetch team information");

        const driversData = await response.json();
        
        // find team by matching the ID format
        const teamName = id.replace(/_/g, ' ');
        const teamDrivers = driversData.filter(driver => 
          driver.team_name && 
          driver.team_name.toLowerCase().replace(/\s+/g, '_') === id
        );

        if (teamDrivers.length === 0) {
          throw new Error("Team not found");
        }

        // get team information from best available driver row (prefer with team_colour)
        const bestTeamRow = teamDrivers.find(d => d.team_colour) || teamDrivers[0];
        const teamInfo = {
          id: id,
          name: bestTeamRow.team_name,
          team_colour: bestTeamRow.team_colour,
        };

        // de-duplicate drivers by driver_number, prefer rows with country_code/headshot
        const grouped = new Map();
        const score = (d) => (d?.country_code ? 2 : 0) + (d?.headshot_url ? 1 : 0) + (d?.broadcast_name ? 0.5 : 0);
        for (const d of teamDrivers) {
          const key = d.driver_number ?? d.name_acronym ?? d.full_name;
          const prev = grouped.get(key);
          if (!prev || score(d) > score(prev)) grouped.set(key, d);
        }
        const uniqueDrivers = Array.from(grouped.values());

        // get detailed driver information
        const detailedDrivers = uniqueDrivers.map(driver => ({
          number: driver.driver_number,
          full_name: driver.full_name,
          first_name: driver.first_name,
          last_name: driver.last_name,
          name_acronym: driver.name_acronym,
          country_code: driver.country_code,
          headshot_url: driver.headshot_url,
          broadcast_name: driver.broadcast_name // half these dont work -- investigate later
        }));

        setTeam(teamInfo);
        setDrivers(detailedDrivers);
        setLoading(false);
      } catch (err) {
        console.error("Error:", err);
        setError(err.message);
        setLoading(false);
      }
    }

    fetchTeamDetails();
  }, [id]);

  // fetch standings and races for stats
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [rStand, rRaces] = await Promise.all([
          fetch(getApiUrl(`/api/f1/constructor-standings?season=current`)),
          fetch(getApiUrl(`/api/f1/races?season=current`)),
        ]);
        if (!rStand.ok) throw new Error(`standings HTTP ${rStand.status}`);
        if (!rRaces.ok) throw new Error(`races HTTP ${rRaces.status}`);
        const [jsonStand, jsonRaces] = await Promise.all([rStand.json(), rRaces.json()]);
        if (!alive) return;
        setStandings(Array.isArray(jsonStand?.standings) ? jsonStand.standings : []);
        setRaces(Array.isArray(jsonRaces?.races) ? jsonRaces.races : []);
      } catch (e) {
        console.error("F1 team page stats load error:", e);
      }
    })();
    return () => { alive = false; };
  }, []);

  // helpers for matching and stats
  const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const teamSlugNorm = norm(id.replace(/_/g, " "));

  function matchStandingForTeam() {
    if (!team && !id) return null;
    const candidates = standings || [];
    const nameFromTeam = team?.name ? norm(team.name) : teamSlugNorm;

    // handle special cases
    const isRB = /\brb\b|racing\s*bulls|visa\s*cash\s*app\s*rb|vcarb/.test(nameFromTeam);
    const isSauber = /sauber|stake|kick/.test(nameFromTeam);

    // try by constructorId first
    const byId = candidates.find(c => {
      const cid = norm(c.constructorId);
      if (isRB) return cid === "rb" || /rb/.test(cid);
      if (isSauber) return cid.includes("sauber") || cid.includes("stake") || cid.includes("kick");
      return cid && (nameFromTeam.includes(cid) || cid.includes(nameFromTeam));
    });
    if (byId) return byId;

    // then by name contains
    const byName = candidates.find(c => {
      const nm = norm(c.name);
      if (isRB) return /\brb\b|racing\s*bulls/.test(nm) && !/red\s*bull/.test(nm);
      if (isSauber) return /sauber|stake|kick/.test(nm);
      return nm && (nm.includes(nameFromTeam) || nameFromTeam.includes(nm));
    });
    return byName || null;
  }

  const stats = useMemo(() => {
    const standing = matchStandingForTeam();
    const sorted = [...(standings || [])].sort((a,b)=> (a.position||99) - (b.position||99));
    const totalPoints = sorted.reduce((s,t)=> s + (t.points||0), 0);
    const leader = sorted[0];
    const now = Date.now();
    const racesCompleted = (Array.isArray(races) ? races : []).filter(r => {
      const d = new Date(`${r.date}${r.time ? 'T' + r.time : 'T00:00:00Z'}`);
      return !isNaN(d.getTime()) && d.getTime() <= now;
    }).length;

    const pos = standing?.position ?? null;
    const pts = standing?.points ?? 0;
    const wins = standing?.wins ?? 0;
    const share = totalPoints > 0 ? pts / totalPoints : 0;
    const gapToLeader = leader ? (leader.points || 0) - (pts || 0) : null;
    const idx = sorted.findIndex(s => s === standing);
    const gapToAhead = idx > 0 ? (sorted[idx-1].points || 0) - (pts || 0) : null;
    const ppr = racesCompleted > 0 ? pts / racesCompleted : 0;

    const pprList = racesCompleted > 0
      ? sorted.map(t => ({
          label: t.name,
          value: (t.points || 0) / racesCompleted,
          isTeam: t === standing,
        }))
      : sorted.map(t => ({ label: t.name, value: 0, isTeam: t === standing }));
    const pprTop5 = pprList.sort((a,b)=> b.value - a.value).slice(0,5);

    // neighbors around the team by points
    const neighbors = (() => {
      const arr = [...sorted].sort((a,b)=> (b.points||0) - (a.points||0));
      const i = arr.findIndex(s => s === standing);
      if (i === -1) return [];
      const start = Math.max(0, i - 2);
      const end = Math.min(arr.length, i + 3);
      return arr.slice(start, end).map(x => ({
        name: x.name,
        points: x.points || 0,
        gap: (x.points || 0) - (pts || 0),
        isTeam: x === standing,
      }));
    })();

    return {
      standing,
      pos, pts, wins, share, gapToLeader, gapToAhead, ppr, racesCompleted,
      pprTop5,
      neighbors,
    };
  }, [standings, races, team, id]);

  if (loading) return <p>Loading team info...</p>;
  if (error) return <p style={{ color: "red" }}>{error}</p>;
  if (!team) return <p>No team data found.</p>;

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <Link
        to="/f1"
        className="inline-block mb-4 text-blue-600 hover:underline"
      >
        ← Back to F1 Teams
      </Link>

  <div className="bg-transparent rounded-lg shadow-lg overflow-hidden">
        {/* team header with color */}
        <div 
          className="h-24 flex items-center justify-center text-white text-3xl font-bold"
          style={{ backgroundColor: `#${team.team_colour}` }}
        >
          {team.name}
        </div>

        <div className="p-6 space-y-8">
          <h2 className="text-xl font-semibold mb-4 text-center">Team Drivers</h2>
          
          <div className="grid md:grid-cols-2 gap-6">
            {drivers.map((driver) => (
              <Link
                to={`/f1/driver/${driver.number}`}
                state={{ fromTeamId: id }}
                key={driver.number}
                className="relative group border border-neutral-800 rounded-xl p-4 bg-neutral-900/40 transition-all hover:shadow-lg hover:-translate-y-0.5 cursor-pointer focus-within:ring-2 focus-within:ring-blue-500"
                tabIndex={0}
                aria-label={`Open ${driver.full_name} details`}
                style={{ textDecoration: 'none', color: 'inherit' }}
              >
                <div className="absolute inset-x-0 top-0 h-1" style={{ backgroundColor: `#${team.team_colour || '666666'}` }} />
                <div className="flex items-center gap-4">
                  {driver.headshot_url ? (
                    <img
                      src={driver.headshot_url}
                      alt={driver.full_name}
                      className="w-20 h-20 rounded-full object-cover border-2 transition-transform duration-200 group-hover:scale-105"
                      style={{ borderColor: `#${team.team_colour || '666666'}` }}
                    />
                  ) : (
                    <div className="w-20 h-20 rounded-full bg-neutral-800 grid place-items-center text-neutral-400 border-2" style={{ borderColor: `#${team.team_colour || '666666'}` }}>
                      {driver.name_acronym || 'DR'}
                    </div>
                  )}

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span
                        className="text-white px-2 py-0.5 rounded text-xs font-bold tracking-wide shadow"
                        style={{ backgroundColor: `#${team.team_colour || '666666'}` }}
                      >
                        #{driver.number}
                      </span>
                      <span className="text-sm text-neutral-400">{driver.name_acronym}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-lg truncate">{driver.full_name}</h3>
                      <span className="ml-auto text-sm text-neutral-400 group-hover:text-neutral-200 transition-colors">View</span>
                      <span className="text-neutral-500 group-hover:text-neutral-200 transition-transform duration-200 group-hover:translate-x-0.5">→</span>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>

          {/* Team Stats */}
          <section>
            <h2 className="text-xl font-semibold mb-4 text-center">Team Stats</h2>
            <div className="grid md:grid-cols-3 gap-4">
              <StatCard label="Constructor Position" value={stats.pos ? `P${stats.pos}` : '—'} sub={stats.standing?.name || ''} />
              <StatCard label="Points (Wins)" value={`${stats.pts} (${stats.wins})`} sub="Wins in brackets" />
              <StatCard label="Championship Gap" value={stats.gapToLeader != null ? `${stats.gapToLeader} pts` : '—'} sub={stats.pos === 1 ? 'Leader' : 'to P1'} />

              <StatCard label="Points per Race" value={stats.ppr ? stats.ppr.toFixed(2) : '—'} sub={`Across ${stats.racesCompleted} races`} />
              <StatCard label="Points Share" value={`${Math.round((stats.share || 0) * 100)}%`} sub="Of field total" />
              <StatCard label="Gap to Team Ahead" value={stats.gapToAhead != null ? `${stats.gapToAhead} pts` : '—'} sub={stats.pos === 1 ? '—' : 'to next team'} />
            </div>

            {/* Points per race — Top 5 */}
            <div className="mt-6 grid md:grid-cols-2 gap-6">
              <BarList
                title="Points per Race — Top 5"
                items={stats.pprTop5}
                highlight={(it) => it.isTeam}
                valueFmt={(v)=> v.toFixed(2)}
              />

              <Neighbors title="Nearby Battle (by points)" items={stats.neighbors} />
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, sub }) {
  return (
    <div className="border border-neutral-800 rounded-xl p-4 bg-neutral-900/40">
      <div className="text-xs text-neutral-400">{label}</div>
      <div className="text-2xl font-bold mt-1">{value}</div>
      {sub ? <div className="text-xs text-neutral-400 mt-1">{sub}</div> : null}
    </div>
  );
}

function BarList({ title, items, valueFmt = (v)=>String(v), highlight }) {
  const max = Math.max(1, ...items.map(i => i.value || 0));
  return (
    <div className="border border-neutral-800 rounded-xl p-4">
      <div className="font-semibold mb-2">{title}</div>
      <div className="space-y-2">
        {items.map((it, idx) => (
          <div key={idx} className="flex items-center gap-2">
            <div className={`flex-1 min-w-0`}>
              <div className="flex items-center gap-2">
                <div className={`text-sm truncate ${highlight?.(it) ? 'font-semibold' : ''}`}>{it.label}</div>
                <div className="text-xs text-neutral-400 ml-auto">{valueFmt(it.value)}</div>
              </div>
              <div className="h-1.5 bg-neutral-800 rounded mt-1 overflow-hidden">
                <div className={`${highlight?.(it) ? 'bg-blue-500' : 'bg-neutral-600'}`} style={{ width: `${Math.max(0, Math.min(100, (it.value || 0) / max * 100)).toFixed(1)}%`, height: '100%' }} />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Neighbors({ title, items }) {
  return (
    <div className="border border-neutral-800 rounded-xl p-4">
      <div className="font-semibold mb-2">{title}</div>
      <div className="space-y-2">
        {items.length === 0 ? (
          <div className="text-sm text-neutral-400">—</div>
        ) : items.map((n, idx) => (
          <div key={idx} className={`flex items-center gap-2 ${n.isTeam ? 'font-semibold' : ''}`}>
            <div className="truncate">{n.name}</div>
            <div className="text-xs text-neutral-400 ml-auto">{n.points} pts</div>
            <div className={`text-xs ${n.gap === 0 ? 'text-neutral-400' : n.gap > 0 ? 'text-green-400' : 'text-red-400'}`}>
              {n.gap > 0 ? `+${n.gap}` : n.gap}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

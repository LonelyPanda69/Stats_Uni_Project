import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { db } from "../lib/firebase.js";
import { doc, getDoc } from "firebase/firestore";
import { getAflLastResult, getAflStandings, getUpcomingFixtures } from "../adapters/aflAdapter.js";
import { Link, useNavigate } from "react-router-dom";
import Autocomplete from "../components/Autocomplete.jsx";

function HomePage() {
  const { user, prefSport, prefTeamId, prefTeamName } = useAuth();
  const [profile, setProfile] = useState(null);
  const [lastResults, setLastResults] = useState([]);
  const [team, setTeam] = useState(null)
  const [standings, setStandings] = useState([]);
  const [fixture, setFixture] = useState([]);
  const [q, setQ] = useState("");
  const [searchOptions, setSearchOptions] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const navigate = useNavigate();

  //Used to update based on user.
  //Add if statements for each sport that will call to it's API
  //Look at aflAdapter and make the outputs match
  //  \-> This will mean we don't have to change the HTML.
  useEffect(() => {
    async function fetchData() {
      if (prefSport === "afl" && prefTeamId) {
        const results = await getAflLastResult(prefTeamId);
        const standingsResults = await getAflStandings();
        const fixtureResults = await getUpcomingFixtures(prefTeamId);
        setLastResults(results || []);
        setStandings(standingsResults || []);
        setFixture(fixtureResults || []);
      }
    }
    fetchData();
  }, [prefSport]);

  useEffect(() => {
    if (!user?.uid) return;
    const ref = doc(db, "users", user.uid);
    getDoc(ref).then((snap) => {
      if (snap.exists()) setProfile(snap.data());
    });
  }, [user]);

  useEffect(() => {
    fetch(`/api/afl/teams/${prefTeamId}`)
      .then((res) => {
        if (!res.ok) throw new Error("Failed to fetch pref afl team");
        return res.json();
      })
      .then((data) => {
        setTeam(data);
      })
      .catch((err) => {
        console.error("Error: ", err);
      });
  }, [prefTeamId]);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        setSearchLoading(true);
        const tasks = [
          fetch("/api/afl/teams").then(async (r) => {
            if (!r.ok) throw new Error("afl");
            const arr = await r.json();
            return (arr || []).map((t) => ({
              sport: "AFL",
              id: String(t.id ?? t.teamId ?? ""),
              label: `${t.name || t.team || "Unknown"} · AFL`,
              value: `/afl/team/${t.id ?? t.teamId}`,
            }));
          }).catch(() => []),
          fetch("/api/nfl/teams").then(async (r) => {
            if (!r.ok) throw new Error("nfl");
            const arr = await r.json();
            return (arr || []).map((t) => ({
              sport: "NFL",
              id: String(t.id),
              label: `${t.displayName || t.name || "Unknown"} · NFL`,
              value: `/nfl/team/${t.id}`,
            }));
          }).catch(() => []),
          fetch("/api/nba/teams").then(async (r) => {
            if (!r.ok) throw new Error("nba");
            const obj = await r.json();
            const teams = obj?.teams || [];
            return teams.map((t) => ({
              sport: "NBA",
              id: String(t.id),
              label: `${t.name || "Unknown"} · NBA`,
              value: `/nba/${t.id}`,
            }));
          }).catch(() => []),
          fetch("/api/f1/teams").then(async (r) => {
            if (!r.ok) throw new Error("f1");
            const obj = await r.json();
            const teams = obj?.teams || [];
            return teams.map((t) => ({
              sport: "F1",
              id: String(t.id),
              label: `${t.name || "Unknown"} · F1`,
              value: `/f1/team/${t.id}`,
            }));
          }).catch(() => []),
        ];

        const settled = await Promise.allSettled(tasks);
        if (!alive) return;
        const all = settled.flatMap((s) => (s.status === "fulfilled" ? s.value : []));
        all.sort((a, b) => a.label.localeCompare(b.label));
        setSearchOptions(all);
      } catch (_) {
        if (alive) setSearchOptions([]);
      } finally {
        if (alive) setSearchLoading(false);
      }
    })();
    return () => { alive = false; };
  }, []);

  if (!user) return <p>Please Log in for a personalised homepage.</p>;
  if (!profile) return <p>Loading your homepage...</p>;

  return (
    <div className="flex flex-col md:flex-row gap-6">
      <div className="flex-1">
        <h1 className="text-2xl font-bold mb-4">Welcome, {user.displayName || user.email}</h1>

        {/* Searchbar */}
        <div className="mb-6">
          <div className="max-w-xl mx-auto">
            <Autocomplete
              value={q}
              onChange={setQ}
              options={searchOptions}
              onSelect={(opt) => {
                navigate(opt.value);
                setQ("");
              }}
              placeholder={searchLoading ? "Loading teams…" : "Search teams across AFL, NFL, NBA, F1…"}
              ariaLabel="Global team search"
              disabled={searchLoading}
            />
          </div>
        </div>

        {/* Favourite Team Info */}
        <p className="flex items-center gap-3 justify-center mb-4">
          {team && team.logo && (
            <img
              src={`https://squiggle.com.au${team.logo}`}
              alt={team.name}
              className="w-16 h-16 object-contain mt-2"
            />
          )}
          Your favourite team is {prefTeamName || "Not set"} (
          {prefSport ? prefSport.toUpperCase() : "N/A"})
        </p>
        {/* Recent Results */}
        <div className="mt-5">
          <h2 className="text-xl font-semibold mb-2">Most Recent Games:</h2>
          {lastResults.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {lastResults.map((g, i) => (
                <div
                  key={i}
                  className="bg-gray-500 rounded shadow p-4 flex flex-col items-start"
                >
                  <span className="text-lg font-semibold">
                    Round {g.round}, Played on: {new Date(g.date).toLocaleDateString()}
                  </span>
                  <span className="text-gray-700">Score: {g.score}</span>
                  <span
                    className={
                      g.outcome === "Win"
                        ? "text-green-600 font-bold"
                        : g.outcome === "Loss"
                          ? "text-red-600 font-bold"
                          : "text-yellow-600 font-bold"
                    }
                  >
                    {g.outcome}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p>No completed Games Yet</p>
          )}
        </div>
        {/* Upcoming Fixtures */}
        <div className="mt-5">
          <h2 className="text-xl font-semibold mb-2">Upcoming Games:</h2>
          {fixture && fixture.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {fixture.map((g, i) => (
                <div
                  key={i}
                  className="bg-gray-500 rounded shadow p-4 flex flex-col items-start"
                >
                  <span className="text-lg font-semibold">
                    Round {g.round}, - {new Date(g.date).toLocaleDateString()}
                  </span>
                  <span className="text-gray-600">
                    vs {g.opponent}
                  </span>
                  <span className="text-gray-500 text-sm">
                    Venue: {g.venue}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p>No Upcoming Matches</p>
          )}
        </div>
        <div className="pt-5">
          <Link to={`/${prefSport}/team/${prefTeamId}`}>
            <button className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition">Explore more {prefTeamName} stats here!</button>
          </Link>
        </div>
      </div>
      {/* Ladder */}
      <aside className="w-full md:w-72 bg-gray-100 dark:bg-gray-800 rounded-lg shadow p-4 h-fit md:sticky md:top-6">
        <h2 className="text-xl font-bold mb-3 text-center">{prefSport} Ladder</h2>
        {standings.length > 0 ? (
          <ul className="divide-y divide-gray-300 dark:divide-gray-700">
            {standings.map((t, i) => (
              <li
                key={i}
                className={`flex justify-evenly py-1 px-2 rounded ${t.team === prefTeamName
                    ? "border border-white font-semibold"
                    : ""
                  }`}
              >
                <span>{t.rank}.</span>
                <span className="truncate w-24 text-right">{t.team}</span>
                <span>{t.points}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-center text-gray-500">Loading Ladder...</p>
        )}
      </aside>
    </div>
  );
}

export default HomePage;

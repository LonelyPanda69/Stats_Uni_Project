import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { db } from "../lib/firebase.js";
import { doc, getDoc } from "firebase/firestore";
import { getAflLastResult } from "../adapters/aflAdapter.js";

function HomePage() {
  const { user, prefSport, prefTeamId, prefTeamName } = useAuth();
  const [profile, setProfile] = useState(null);
  const [lastResults, setLastResults] = useState([]);
  const [team, setTeam] = useState(null);

  //Used to update based on user.
  //Add if statements for each sport that will call to it's API
  useEffect(() => {
    async function fetchData() {
      if (prefSport === "afl" && prefTeamId) {
        const results = await getAflLastResult(prefTeamId);
        setLastResults(results || []);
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

  if (!user) return <p>Please Log in for a personalised homepage.</p>;
  if (!profile) return <p>Loading your homepage...</p>;

  return (
    <div>
      <h1>Welcome, {user.displayName || user.email}</h1>
      
      <p className="flex items-center gap-3 justify-center">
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
      <div className="mt-5">
        <h2>Most Recent Games:</h2>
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
      <div className="pt-5">
        <button>Explore more Sydney Swans stats here!</button>
      </div>
    </div>
  );
}

export default HomePage;

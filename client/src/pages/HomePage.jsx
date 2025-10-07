import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { db } from "../lib/firebase.js";
import { doc, getDoc } from "firebase/firestore";
import { getAflLastResult } from "../adapters/aflAdapter.js";

function HomePage() {
  const { user, prefSport, prefTeamId, prefTeamName } = useAuth();
  const [profile, setProfile] = useState(null);
  const [lastResults, setLastResults] = useState(null);

  useEffect(() => {
    async function fetchData() {
      if (prefSport === "afl" && prefTeamId) {
        const results = await getAflLastResult(prefTeamId);
        setLastResults(results || []);
      }
    }
    fetchData();
  }, [prefSport, prefTeamId]);

  useEffect(() => {
    if (!user?.uid) return;
    const ref = doc(db, "users", user.uid);
    getDoc(ref).then((snap) => {
      if (snap.exists()) setProfile(snap.data());
    });
  }, [user]);

  if (!user) return <p>Please Log in for a personalised homepage.</p>;
  if (!profile) return <p>Loading your homepage...</p>;

  return (
    <div>
      <h1>Welcome, {user.displayName || user.email}!</h1>
      <p>
        Your favourite team: {prefTeamName || "Not set"} (
        {prefSport ? prefSport.toUpperCase() : "N/A"})
      </p>
      <div>
        <h2>Most Recent Game:</h2>
        {lastResults.length > 0 ? (
          lastResults.map((g, i) => (
            <p key={i}>
              {new Date(g.date).toLocaleDateString()} - {g.score} ({g.outcome})
            </p>
          ))
        ) : (
          <p>No completed Games Yet</p>
        )}
      </div>
    </div>
  );
}

export default HomePage;

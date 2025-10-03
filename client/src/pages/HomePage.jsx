//HomePage
import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { db } from "../lib/firebase.js";
import { doc, getDoc } from "firebase/firestore";
import { getAflLastResult } from "../adapters/aflAdapter.js";

function HomePage() {
    const { user, prefSport, prefTeamId, prefTeamName } = useAuth();
    const [profile, setProfile] = useState(null);
    const [lastResult, setLastResult] = useState(null);

    //Update this useEffect to call seperate API's to update results.
    useEffect(() => {
        console.log("useEffect triggered:", { prefSport, prefTeamId });
        async function fetchData() {
            if(prefSport === "afl" && prefTeamId) {
                const result = await getAflLastResult(prefTeamId);
                setLastResult(result);
            }
        }
        fetchData();
    }, [prefSport, prefTeamId])

    useEffect(() => {
        if (!user?.uid) return;
        const ref = doc(db, "users", user.uid);
        getDoc(ref).then((snap) => {
            if (snap.exists()) setProfile(snap.data());
        })
    }, [user]);

    if (!user) return <p>Please Log in for a personalised homepage.</p>
    if(!profile) return <p>Loading your homepage...</p>

    return (
        <div>
      <h1>Welcome, {user.displayName || user.email}!</h1>
      <p>Your favourite team: {prefTeamName} ({prefSport.toUpperCase()})</p>
      <div>
        <h2>Most Recent Game:</h2>
        {lastResult ? (
          <p>
            {new Date(lastResult.date).toLocaleDateString()} - {lastResult.score} ({lastResult.outcome})
          </p>
        ) : (
          <p>No completed games yet.</p>
        )}
      </div>
    </div>
    )
}
export default HomePage;
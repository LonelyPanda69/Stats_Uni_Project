//HomePage
import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { db } from "../lib/firebase.js";
import { doc, getDoc } from "firebase/firestore";

function HomePage() {
    const { user } = useAuth();
    const [profile, setProfile] = useState(null);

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
            <h1>Welcome, {profile.displayName || user.email}!</h1>
            <p>Your favourite Team: {profile.prefTeam}</p>
        </div>
    )
}
export default HomePage;
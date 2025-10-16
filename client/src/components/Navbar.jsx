import { useEffect, useState } from "react";
import { auth } from "../lib/firebase.js";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { Link } from "react-router-dom";

export default function Navbar() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    return () => unsubscribe();
  }, []);

  const handleSignOut = async () => {
    try {
      await signOut(auth);
    } catch (err) {
      console.error("Error signing out:", err);
    }
  };

  return (
    <nav className="nav">
      <div className="nav-left">
        <Link to="/" className="brand">
          StatNerds
        </Link>
        <Link to="/HomePage" className="brand">
          Home
        </Link>
        <Link to="/afl">AFL Teams</Link>
        <Link to="/nfl" className="hover:underline">
          NFL
        </Link>
        <Link to="/nba" className="hover:underline">
          NBA
        </Link>
        <Link to="/f1" className="hover:underline">
          F1 Teams
        </Link>
      </div>

      <div className="links">
        {user ? (
          <>
            <span className="who">{user.email}</span>
            <button onClick={handleSignOut}>Sign out</button>
          </>
        ) : (
          <>
            <Link to="/login">Log in</Link>
            <Link to="/signup">Sign up</Link>
          </>
        )}
        <p>Search</p>
      </div>
    </nav>
  );
}

import { useEffect, useState } from "react";
import { auth } from "../lib/firebase.js";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { Link, useNavigate } from "react-router-dom";
import Autocomplete from "./Autocomplete.jsx";
import useGlobalSearchOptions from "../hooks/useGlobalSearchOptions.js";

export default function Navbar() {
  const [user, setUser] = useState(null);
  const [openSearch, setOpenSearch] = useState(false);
  const [q, setQ] = useState("");
  const { options, loading } = useGlobalSearchOptions();
  const navigate = useNavigate();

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

      <div className="links" style={{ gap: 8, flexWrap: "nowrap" }}>
        {/* Searchbar */}
        <div className={`nav-search ${openSearch ? "open" : ""}`} style={{ display: "flex", alignItems: "center", gap: 8, transition: "width 500ms ease" }}> 
          {/* need to fix animation */}
          <button
            aria-label="Toggle search"
            className="nav-search-btn"
            onClick={() => setOpenSearch(s => !s)}
          >
            Search
          </button>
          {openSearch && (
            <div style={{ width: 300, maxWidth: "40vw" }}>
              <Autocomplete
                value={q}
                onChange={setQ}
                options={options}
                onSelect={(opt) => {
                  navigate(opt.value);
                  setQ("");
                  setOpenSearch(false);
                }}
                placeholder={loading ? "Loading teams…" : "Search teams…"}
                ariaLabel="Global team search"
                disabled={loading}
              />
            </div>
          )}
        </div>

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
      </div>
    </nav>
  );
}

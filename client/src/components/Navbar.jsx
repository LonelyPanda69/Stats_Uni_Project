import { useEffect, useState } from "react";
import { auth } from "../lib/firebase.js";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { Link, useNavigate, useLocation } from "react-router-dom";
import Autocomplete from "./Autocomplete.jsx";
import useGlobalSearchOptions from "../hooks/useGlobalSearchOptions.js";

export default function Navbar() {
  const [user, setUser] = useState(null);
  const [q, setQ] = useState("");
  const [scrolled, setScrolled] = useState(false);
  const { options, loading } = useGlobalSearchOptions();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleSignOut = async () => {
    try {
      await signOut(auth);
    } catch (err) {
      console.error("Error signing out:", err);
    }
  };

  const isActive = (path) => location.pathname === path;

  return (
    <nav className={`navbar-modern ${scrolled ? "navbar-scrolled" : ""}`}>
      <div className="navbar-container">
        <div className="navbar-left">
          <Link to="/" className="navbar-brand">
            <img
              src="statnerdsnav.png"
              alt="StatNerds"
              className="navbar-logo"
            />
          </Link>
          <div className="navbar-divider"></div>
          <div className="navbar-links">
            <Link
              to="/afl"
              className={`navbar-link ${
                isActive("/afl") ? "navbar-link-active" : ""
              }`}
            >
              AFL
            </Link>
            <Link
              to="/nfl"
              className={`navbar-link ${
                isActive("/nfl") ? "navbar-link-active" : ""
              }`}
            >
              NFL
            </Link>
            <Link
              to="/nba"
              className={`navbar-link ${
                isActive("/nba") ? "navbar-link-active" : ""
              }`}
            >
              NBA
            </Link>
            <Link
              to="/f1"
              className={`navbar-link ${
                isActive("/f1") ? "navbar-link-active" : ""
              }`}
            >
              F1
            </Link>
          </div>
        </div>

        <div className="navbar-right">
          {/* Searchbar */}
          <div className="navbar-search" aria-label="Global search">
            <div className="navbar-search-field">
              <Autocomplete
                value={q}
                onChange={setQ}
                options={options}
                onSelect={(opt) => {
                  navigate(opt.value);
                  setQ("");
                }}
                placeholder={
                  loading ? "Loading..." : "Search teams, players..."
                }
                disabled={loading}
              />
            </div>
          </div>

          {user ? (
            <div className="navbar-user">
              <div className="navbar-user-info">
                <div className="navbar-user-avatar">
                  {user.email?.[0]?.toUpperCase() || "U"}
                </div>
                <span className="navbar-user-email">{user.email}</span>
              </div>
              <button
                className="navbar-button navbar-button-outline"
                onClick={handleSignOut}
              >
                Sign out
              </button>
            </div>
          ) : (
            <div className="navbar-auth">
              <Link to="/login" className="navbar-button navbar-button-ghost">
                Log in
              </Link>
              <Link
                to="/signup"
                className="navbar-button navbar-button-primary"
              >
                Sign up
              </Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}

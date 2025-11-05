import { Routes, Route, Link } from "react-router-dom";
import { signOut } from "firebase/auth";
import { auth } from "./lib/firebase.js";
import useAuthUser from "./hooks/useAuthUser.js";
import Landing from "./pages/Landing.jsx";
import Login from "./pages/Login.jsx";
import Signup from "./pages/Signup.jsx";
import TeamPage from "./pages/TeamPage.jsx";
import PickTeam from "./pages/PickTeam.jsx";
import NotFound from "./pages/NotFound.jsx";
// import HomePage from "./pages/HomePage.jsx";
import Navbar from "./components/Navbar.jsx";
import AflTeams from "./pages/AflTeams.jsx";
import NFLTeams from "./pages/NflTeams.jsx";
import IndividualAflTeams from "./pages/InidividualAflTeams.jsx";
import NFLTeamDetails from "./pages/NflTeamDetails";
import NBA from "./pages/nba.jsx";
import NBATeam from "./pages/NBATeam.jsx";
import F1Teams from "./pages/F1Teams.jsx";
import IndividualF1Teams from "./pages/F1IndividualTeams.jsx";
import F1Driver from "./pages/F1Driver.jsx";
import NflStats from "./pages/NflStats.jsx";
import "./App.css";

import ProtectedRoute from "./components/ProtectedRoute.jsx";

export default function App() {
  const { user, loading } = useAuthUser();

  const handleSignOut = async () => {
    try {
      await signOut(auth);
    } catch (e) {
      console.error("Sign out failed:", e);
    }
  };

  return (
    <>
      <header className="header">
        <Navbar />
      </header>

      {loading ? (
        <div className="page">Loading…</div>
      ) : (
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          {/* <Route path="/homepage" element={<HomePage />} /> */}
          <Route path="/afl" element={<AflTeams />} />
          <Route path="/afl/team/:id" element={<IndividualAflTeams />} />
          <Route path="/nfl" element={<NFLTeams />} />
          <Route path="/nfl/team/:teamId" element={<NFLTeamDetails />} />
          <Route path="/nflstats" element={<NflStats />} />
          <Route path="/nba" element={<NBA />} />
          <Route path="/nba/:id" element={<NBATeam />} />
          <Route path="/f1" element={<F1Teams />} />
          <Route path="/f1/team/:id" element={<IndividualF1Teams />} />
          <Route path="/f1/driver/:number" element={<F1Driver />} />
          <Route
            path="/pick-team"
            element={
              <ProtectedRoute>
                <PickTeam />
              </ProtectedRoute>
            }
          />
          <Route
            path="/team/:teamId"
            element={
              <ProtectedRoute>
                <TeamPage />
              </ProtectedRoute>
            }
          />

          {/* 404 */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      )}
    </>
  );
}

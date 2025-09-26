import { Routes, Route, Link } from 'react-router-dom'
import { signOut } from 'firebase/auth'
import { auth } from './lib/firebase.js'
import useAuthUser from './hooks/useAuthUser.js'
import Landing from './pages/Landing.jsx'
import Login from './pages/Login.jsx'
import Signup from './pages/Signup.jsx'
import TeamPage from './pages/TeamPage.jsx'
import PickTeam from './pages/PickTeam.jsx'
import NotFound from './pages/NotFound.jsx'

import ProtectedRoute from './components/ProtectedRoute.jsx'

export default function App() {
  const { user, loading } = useAuthUser()

  const handleSignOut = async () => {
    try {
      await signOut(auth)
    } catch (e) {
      console.error('Sign out failed:', e)
    }
  }

  return (
    <>
      <header className="header">
        <nav className="nav">
          <Link to="/" className="brand">StatNerds</Link>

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
          </div>
        </nav>
      </header>

      {loading ? (
        <div className="page">Loading…</div>
      ) : (
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />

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
  )
}

/**
 * This is the public home page that is shown to everyone 
 */
import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

export default function Landing() {
  const { user, prefTeam } = useAuth()
  
  if (user && prefTeam) return <Navigate to={`/team/${encodeURIComponent(prefTeam)}`} replace />

  return (
    <div className="app">
      <header className="header hero">
        <h1>Stat Nerds</h1>
        <p>Your personalised sports stats, all in one place.</p>
      </header>

      <main className="main">
        <section className="intro">
          <h2>Welcome!</h2>
          <p>Sign in to follow your favourite teams, view live stats, and customise your dashboard.</p>
          <div className="cta">
            <Link to="/login"><button>Sign in</button></Link>
            <Link to="/signup"><button>Sign up</button></Link>
          </div>
        </section>
      </main>
    </div>
  )
}

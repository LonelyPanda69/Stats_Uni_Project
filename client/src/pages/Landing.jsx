/**
 * Landing
 * 
 */
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

export default function Landing() {
  const { user, prefTeam } = useAuth()

  return (
    <div className="app">
      <header className="header hero">
        <h1>Stat Nerds</h1>
        <p>Your personalised sports stats, all in one place.</p>
      </header>

      <main className="main">
        <section className="intro">
          <h2>Welcome!</h2>
          {user ? (
            <>
              <p>You’re signed in. Manage your favourites or jump to your favourite teams.</p>
              <p>Go to <Link to="/HomePage">Home</Link> to see your personalised HomePage</p>
              <div className="cta" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {prefTeam && (
                  <Link to={`/team/${encodeURIComponent(prefTeam)}`}><button>View my teams</button></Link>
                )}
                <Link to="/pick-team"><button>Manage favourites</button></Link>
              </div>
            </>
          ) : (
            <>
              <p>Sign in to follow your favourite teams, view live stats, and customise your dashboard.</p>
              <div className="cta">
                <Link to="/login"><button>Sign in</button></Link>
                <Link to="/signup"><button>Sign up</button></Link>
              </div>
            </>
          )}
        </section>
      </main>
    </div>
  )
}

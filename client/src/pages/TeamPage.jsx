/**
 * This shows their user's favorite teams stat. Will have to place the API to show the 
 * statistics.
 */

import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

export default function TeamPage() {
  const { teamId } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()

  return (
    <div className="page container">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
        <button type="button" onClick={() => navigate('/')}>← Back</button>
      </div>
      <h1>{decodeURIComponent(teamId)}</h1>
      <p>Welcome {user?.displayName || user?.email}! Here you’ll see fixtures, live stats, standings, etc.</p>
      <div className="card" style={{ marginTop: 16 }}>
        <p><em>Stub content:</em> This si where we should place our API code <strong>{decodeURIComponent(teamId)}</strong>.</p>
      </div>
    </div>
  )
}

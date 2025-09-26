/**
 * This step is where they should be able to choose another team if they wanted to after
 * their initial sign up. However did not do much as I still needed to check with the 
 * team this is what we wanted.
 */

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

export default function PickTeam() {
  const [team, setTeam] = useState('')
  const { setPrefTeam } = useAuth()
  const navigate = useNavigate()

  const onSubmit = (e) => {
    e.preventDefault()
    if (!team.trim()) return
    setPrefTeam(team.trim())
    navigate(`/team/${encodeURIComponent(team.trim())}`, { replace: true })
  }

  return (
    <div className="auth">
      <section className="card">
        <h1>Select your team</h1>
        <form className="form" onSubmit={onSubmit}>
          <label>
            Favourite team (e.g. "Boston Celtics", "Arsenal", "Sydney FC")
            <input value={team} onChange={(e)=>setTeam(e.target.value)} placeholder="Type a team name" />
          </label>
          <button type="submit">Save & continue</button>
        </form>
      </section>
    </div>
  )
}

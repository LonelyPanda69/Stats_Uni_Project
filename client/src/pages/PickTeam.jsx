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
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState('')
  const { setPrefTeam } = useAuth()
  const navigate = useNavigate()

  const onSubmit = async (e) => {
    e.preventDefault(); setErr('')
    const t = team.trim()
    if (!t) return
    try {
      setSaving(true)
      await setPrefTeam(t)
      navigate(`/team/${encodeURIComponent(t)}`, { replace: true })
    } catch (e) {
      setErr('Failed to save your team. Please try again.')
    } finally {
      setSaving(false)
    }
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
          {err && <p className="msg err">{err}</p>}
          <button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save & continue'}</button>
        </form>
      </section>
    </div>
  )
}

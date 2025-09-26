/**
 * This step is where they should be able to choose another team if they wanted to after
 * their initial sign up. However did not do much as I still needed to check with the 
 * team this is what we wanted.
 */

import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import Autocomplete from '../components/Autocomplete.jsx'
import { SPORTS } from '../lib/sports.js'

export default function PickTeam() {
  const [sportKey, setSportKey] = useState('')
  const [sportText, setSportText] = useState('')
  const [team, setTeam] = useState('')
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState('')
  const { setPrefTeam } = useAuth()
  const navigate = useNavigate()

  const sportsList = useMemo(() => Object.entries(SPORTS).map(([key, v]) => ({ key, label: v.label })), [])
  const teamsForSport = useMemo(() => (sportKey ? (SPORTS[sportKey]?.teams || []) : []), [sportKey])

  const onSubmit = async (e) => {
    e.preventDefault(); setErr('')
    const t = team.trim()
  if (!sportKey) { setErr('Please select a sport from suggestions.'); return }
    if (!t) { setErr('Please select a team.'); return }
    const valid = teamsForSport.includes(t)
    if (!valid) { setErr('Please choose a team from the list.'); return }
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
            Select Sport
            <Autocomplete
              value={sportText}
              onChange={(text) => {
                setSportText(text)
                setErr('')
                if (sportKey) setSportKey('')
                if (team) setTeam('')
              }}
              options={sportsList.map((s) => ({ value: s.key, label: s.label }))}
              onSelect={(opt) => {
                setSportKey(opt.value)
                setSportText(opt.label)
                setTeam('')
              }}
              placeholder="Search sports… (e.g. F1)"
              ariaLabel="Select sport"
            />
          </label>

          <label>
            Select Favourite Team {sportKey ? `(${SPORTS[sportKey].label})` : ''}
            <Autocomplete
              value={team}
              onChange={(text) => { setTeam(text); setErr('') }}
              options={teamsForSport.map((t) => ({ value: t, label: t }))}
              onSelect={(opt) => setTeam(opt.label)}
              placeholder={sportKey ? 'Search teams…' : 'Pick a sport first'}
              disabled={!sportKey}
              ariaLabel="Select favourite team"
            />
          </label>
          {err && <p className="msg err">{err}</p>}
          <button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save & continue'}</button>
        </form>
      </section>
    </div>
  )
}

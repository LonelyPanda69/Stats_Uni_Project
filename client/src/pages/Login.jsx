/**
 * This is the login page form and when completed and submitted will be redirected to 
 * /TeamPage.
 */

import { useState } from 'react'
import { useLocation, useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { db } from '../lib/firebase.js'
import { doc, getDoc } from 'firebase/firestore'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [err, setErr] = useState('')
  const [info, setInfo] = useState('')
  const { login, resetPassword, asFriendlyError, prefTeam } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const fromPath = location.state?.from?.pathname

  const onSubmit = async (e) => {
    e.preventDefault(); setErr(''); setInfo('')
    try {
      const u = await login({ email, password })
      if (fromPath) {
        navigate(fromPath, { replace: true })
        return
      }
      let team = prefTeam
      if (!team && u?.uid) {
        try {
          const snap = await getDoc(doc(db, 'users', u.uid))
          team = snap.exists() ? (snap.data()?.prefTeam || '') : ''
        } catch {}
      }
      navigate(team ? `/team/${encodeURIComponent(team)}` : '/pick-team', { replace: true })
    } catch (e) {
      setErr(asFriendlyError(e))
    }
  }

  const onReset = async () => {
    setErr(''); setInfo('')
    if (!email) return setErr('Enter your email above first.')
    try { await resetPassword(email); setInfo('Password reset email sent.') }
    catch (e) { setErr(asFriendlyError(e)) }
  }

  return (
    <div className="auth">
      <section className="card">
        <h1>Log in</h1>
        <form className="form" onSubmit={onSubmit}>
          <label>Email
            <input type="email" value={email} onChange={(e)=>setEmail(e.target.value)} required />
          </label>
          <label>Password
            <input type="password" value={password} onChange={(e)=>setPassword(e.target.value)} required />
          </label>
        {err && <p className="msg err">{err}</p>}
        {info && <p className="msg ok">{info}</p>}
          <div className="actions">
            <button type="submit">Log in</button>
            <button type="button" onClick={onReset}>Forgot password?</button>
          </div>
        </form>
        <p className="helper" style={{ marginTop: 12 }}>
          No account? <Link to="/signup">Sign up</Link>
        </p>
      </section>
    </div>
  )
}

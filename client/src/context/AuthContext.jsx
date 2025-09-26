import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import {
  onAuthStateChanged, createUserWithEmailAndPassword,
  signInWithEmailAndPassword, signOut, updateProfile, sendPasswordResetEmail
} from 'firebase/auth'
import { auth, db } from '../lib/firebase.js'
import { doc, getDoc, setDoc } from 'firebase/firestore'

const AuthContext = createContext(null)

const friendly = (code, msg) => ({
  'auth/invalid-email': 'That email looks invalid.',
  'auth/missing-password': 'Please enter your password.',
  'auth/weak-password': 'Password should be at least 6 characters.',
  'auth/email-already-in-use': 'That email is already in use.',
  'auth/invalid-credential': 'Incorrect email or password.',
  'auth/too-many-requests': 'Too many attempts. Try again later.',
}[code] || msg || 'Something went wrong.')

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [prefTeam, setPrefTeamState] = useState(() => localStorage.getItem('prefTeam') || '')

  const userDocRef = (uid) => doc(db, 'users', uid)

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u)
      if (u) {
        try {
          const snap = await getDoc(userDocRef(u.uid))
          const team = snap.exists() ? (snap.data()?.prefTeam || '') : ''
          setPrefTeamState(team)
        } catch (e) {
          console.error('Failed loading user profile:', e)
        }
      } else {
        setPrefTeamState('')
      }
      setLoading(false)
    })
    return unsub
  }, [])

  useEffect(() => {
    if (prefTeam) localStorage.setItem('prefTeam', prefTeam)
    else localStorage.removeItem('prefTeam')
  }, [prefTeam])

  const value = useMemo(() => ({
    user,
    prefTeam,
    async setPrefTeam(team) {
      setPrefTeamState(team)
      if (!user) return
      const ref = userDocRef(user.uid)
      try {
        await setDoc(ref, { prefTeam: team }, { merge: true })
      } catch (e) {
        console.error('Failed saving preferred team:', e)
        throw e
      }
    },
    async signup({ email, password, displayName }) {
      const cred = await createUserWithEmailAndPassword(auth, email, password)
      if (displayName) await updateProfile(cred.user, { displayName })
      try { await setDoc(userDocRef(cred.user.uid), { prefTeam: '' }, { merge: true }) } catch {}
      return cred.user
    },
    async login({ email, password }) {
      const cred = await signInWithEmailAndPassword(auth, email, password)
      return cred.user
    },
    async logout() { await signOut(auth) },
    async resetPassword(email) { await sendPasswordResetEmail(auth, email) },
    asFriendlyError: (e) => friendly(e?.code, e?.message),
  }), [user, prefTeam])

  if (loading) return <div style={{ padding: 24 }}>Loading…</div>
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() { return useContext(AuthContext) }

/**
 * This part is AuthUser, where it subscribes to the Firebase Auth state, which will]
 * return the current user and unsubscribe when logged out. Will also be automticallyy 
 * unsubscribed when the user is first load the site.
 */

import { useEffect, useState } from 'react'
import { onAuthStateChanged } from 'firebase/auth'
import { auth } from '../lib/firebase'

export default function useAuthUser() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u)
      setLoading(false)
    })
    return () => unsub()
  }, [])

  return { user, loading }
}


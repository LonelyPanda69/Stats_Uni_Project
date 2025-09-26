/**
 * This part is AuthUser, where it subscribes to the Firebase Auth state, which will]
 * return the current user and unsubscribe when logged out. Will also be automticallyy 
 * unsubscribed when the user is first load the site.
 */

import { useEffect, useState } from 'react'
import { onAuthStateChanged } from 'firebase/auth'
import { auth } from '../lib/firebase.js'

export default function useAuthUser() {
  const [user, setUser] = useState(null)
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, setUser)
    return () => unsub()
  }, [])
  return user
}
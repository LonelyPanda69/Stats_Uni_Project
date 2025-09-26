import { useEffect, useState } from 'react'
import { auth } from '../lib/firebase.js'
import { onAuthStateChanged, signOut } from 'firebase/auth'
import { Link } from 'react-router-dom'

export default function Navbar() {
  const [user, setUser] = useState(null)

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser)
    })
    return () => unsubscribe()
  }, [])

  const handleSignOut = async () => {
    try {
      await signOut(auth)
    } catch (err) {
      console.error('Error signing out:', err)
    }
  }

  return (
    <header className="header">
      <Link to="/" className="logo">
        StatNerds
      </Link>
      <nav>
        {user ? (
          <button onClick={handleSignOut}>Sign out</button>
        ) : (
          <>
            <Link to="/login">Log in</Link>
            <Link to="/signup">Sign up</Link>
          </>
        )}
      </nav>
    </header>
  )
}
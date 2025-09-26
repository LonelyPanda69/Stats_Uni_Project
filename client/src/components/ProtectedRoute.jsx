/**
 * ProtectedRoute
 * This will protect a route so that only authorised users will be able to access it and
 * if the user is not logged in then they will be redirected to /login page.
 */

import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

export default function ProtectedRoute({ children }) {
  const { user } = useAuth()
  const location = useLocation()
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />
  return children
}

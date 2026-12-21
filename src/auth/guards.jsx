import { Navigate, Outlet, useLocation, useParams } from 'react-router-dom'
import { useAuth } from './AuthContext.jsx'
import { loginPath } from './navigation.js'
import { getDataset } from '../data/clubDatasets.js'
import AccessDenied from '../components/AccessDenied.jsx'

// NOTE: these guards decide what the screen shows. They are a convenience, NOT security.
// Real protection is enforced by the database (Row Level Security) once the backend is connected.

// Signed-out visitors are sent to log in, and brought back to where they were going.
export function RequireAuth({ children }) {
  const { isSignedIn, authLoading } = useAuth()
  const location = useLocation()
  // Wait for the saved session to be checked, so a refresh never bounces a signed-in person to the login page.
  if (authLoading) return <div className="auth-loading" role="status" aria-live="polite"><i className="spinner" aria-hidden="true" />Checking your session…</div>
  if (!isSignedIn) return <Navigate to={loginPath(location.pathname + location.search)} replace />
  return children ?? <Outlet />
}
// Club workspaces: members and leads of THIS club only. Roles never carry over between clubs.
export function ClubGate({ leadOnly = false, children }) {
  const { clubId } = useParams()
  const { isMemberOf, isLeadOf } = useAuth()
  if (!getDataset(clubId) || !isMemberOf(clubId)) return <AccessDenied reason="club" />
  if (leadOnly && !isLeadOf(clubId)) return <AccessDenied reason="lead" />
  return children ?? <Outlet />
}
export function RequirePlatformAdmin({ children }) {
  const { isPlatformAdmin } = useAuth()
  if (!isPlatformAdmin) return <AccessDenied reason="admin" />
  return children ?? <Outlet />
}

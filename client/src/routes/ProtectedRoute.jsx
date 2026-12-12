import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import LoadingSpinner from '../components/common/LoadingSpinner'
import Alert from '../components/common/Alert'
import { canAccessRole, getDashboardPath } from '../utils/authNavigation'

export default function ProtectedRoute({ allowedRoles, children }) {
  const { user, loading, restoreError } = useAuth()
  const location = useLocation()

  if (loading) return <LoadingSpinner label="Restoring your session" />
  if (restoreError) return <main className="auth-error"><Alert>{restoreError}</Alert><button type="button" className="button button--secondary" onClick={() => window.location.reload()}>Try again</button></main>
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />
  if (!canAccessRole(user, allowedRoles)) return <Navigate to={getDashboardPath(user)} replace />
  return children
}

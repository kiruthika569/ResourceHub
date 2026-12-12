import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import AppShell from './components/layout/AppShell'
import LoadingSpinner from './components/common/LoadingSpinner'
import ProtectedRoute from './routes/ProtectedRoute'
import { useAuth } from './context/useAuth'
import { getDashboardPath } from './utils/authNavigation'

const LandingPage = lazy(() => import('./pages/public/LandingPage'))
const LoginPage = lazy(() => import('./pages/auth/LoginPage'))
const RegisterPage = lazy(() => import('./pages/auth/RegisterPage'))
const DashboardPage = lazy(() => import('./pages/user/DashboardPage'))
const ResourcesPage = lazy(() => import('./pages/user/ResourcesPage'))
const ResourceDetailsPage = lazy(() => import('./pages/user/ResourceDetailsPage'))
const BookingsPage = lazy(() => import('./pages/user/BookingsPage'))
const BookingDetailsPage = lazy(() => import('./pages/user/BookingDetailsPage'))
const ProfilePage = lazy(() => import('./pages/user/ProfilePage'))
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage'))
const ResourcesAdminPage = lazy(() => import('./pages/admin/ResourcesAdminPage'))
const BookingsAdminPage = lazy(() => import('./pages/admin/BookingsAdminPage'))

function LandingRoute() {
  const { user, loading } = useAuth()
  if (!loading && user) return <Navigate to={getDashboardPath(user)} replace />
  return <LandingPage />
}

function App() {
  return (
    <Suspense fallback={<LoadingSpinner label="Loading ResourceHub" />}>
      <Routes>
        <Route path="/" element={<LandingRoute />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route element={<ProtectedRoute allowedRoles={['student', 'faculty']}><AppShell /></ProtectedRoute>}>
          <Route path="/app/dashboard" element={<DashboardPage />} />
          <Route path="/app/resources" element={<ResourcesPage />} />
          <Route path="/app/resources/:id" element={<ResourceDetailsPage />} />
          <Route path="/app/bookings" element={<BookingsPage />} />
          <Route path="/app/bookings/:id" element={<BookingDetailsPage />} />
          <Route path="/app/profile" element={<ProfilePage />} />
        </Route>
        <Route element={<ProtectedRoute allowedRoles={['admin']}><AppShell /></ProtectedRoute>}>
          <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
          <Route path="/admin/resources" element={<ResourcesAdminPage />} />
          <Route path="/admin/bookings" element={<BookingsAdminPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  )
}

export default App
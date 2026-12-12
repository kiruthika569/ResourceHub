import { useState } from 'react'
import { Eye, EyeOff, KeyRound } from 'lucide-react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/useAuth'
import { getErrorMessage } from '../../api/http'
import Alert from '../../components/common/Alert'
import Button from '../../components/common/Button'
import FormField from '../../components/common/FormField'
import LoadingSpinner from '../../components/common/LoadingSpinner'
import { getDashboardPath } from '../../utils/authNavigation'

export default function LoginPage() {
  const { user, loading: restoring, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [values, setValues] = useState({ email: '', password: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  if (restoring) return <LoadingSpinner label="Restoring your session" />
  if (user) return <Navigate to={getDashboardPath(user)} replace />

  function update(event) {
    setValues((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const signedInUser = await login(values)
      const intendedPath = location.state?.from?.pathname
      navigate(intendedPath || getDashboardPath(signedInUser), { replace: true })
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Unable to sign in. Please try again.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="auth-page">
      <Link to="/" className="auth-brand"><span className="brand-mark"><KeyRound size={19} /></span> ResourceHub</Link>
      <section className="auth-card">
        <div className="auth-card__heading"><span className="eyebrow">WELCOME BACK</span><h1>Sign in to your account</h1><p>Manage your campus bookings and requests.</p></div>
        {error && <Alert>{error}</Alert>}
        <form className="auth-form" onSubmit={handleSubmit}>
          <FormField id="email" name="email" type="email" label="Email address" autoComplete="email" value={values.email} onChange={update} required />
          <FormField id="password" name="password" label="Password" autoComplete="current-password" value={values.password} onChange={update} required>
            <span className="password-field">
              <input id="password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" value={values.password} onChange={update} required aria-label="Password" />
              <button type="button" className="password-toggle" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button>
            </span>
          </FormField>
          <Button type="submit" className="auth-submit" loading={submitting}>Sign in</Button>
        </form>
        <p className="auth-card__foot">New to ResourceHub? <Link to="/register">Create an account</Link></p>
      </section>
      <p className="auth-page__note">Campus resource booking, all in one place.</p>
    </main>
  )
}

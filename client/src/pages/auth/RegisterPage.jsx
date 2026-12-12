import { useState } from 'react'
import { Eye, EyeOff, UserPlus } from 'lucide-react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/useAuth'
import { getErrorMessage } from '../../api/http'
import Alert from '../../components/common/Alert'
import Button from '../../components/common/Button'
import FormField from '../../components/common/FormField'
import LoadingSpinner from '../../components/common/LoadingSpinner'
import { getDashboardPath } from '../../utils/authNavigation'

export default function RegisterPage() {
  const { user, loading: restoring, register } = useAuth()
  const navigate = useNavigate()
  const [values, setValues] = useState({
    name: '',
    email: '',
    department: '',
    role: 'student',
    password: '',
    confirmPassword: '',
  })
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
    if (values.password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    if (values.password !== values.confirmPassword) {
      setError('Passwords do not match.')
      return
    }
    setSubmitting(true)
    const details = {
      name: values.name,
      email: values.email,
      department: values.department,
      role: values.role,
      password: values.password,
    }
    try {
      const newUser = await register(details)
      navigate(getDashboardPath(newUser), { replace: true })
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Unable to create your account. Please try again.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="auth-page auth-page--register">
      <Link to="/" className="auth-brand"><span className="brand-mark"><UserPlus size={19} /></span> ResourceHub</Link>
      <section className="auth-card">
        <div className="auth-card__heading"><span className="eyebrow">JOIN YOUR CAMPUS</span><h1>Create your account</h1><p>Get started with simple, transparent resource booking.</p></div>
        {error && <Alert>{error}</Alert>}
        <form className="auth-form" onSubmit={handleSubmit}>
          <FormField id="name" name="name" label="Full name" autoComplete="name" value={values.name} onChange={update} required />
          <FormField id="register-email" name="email" type="email" label="Email address" autoComplete="email" value={values.email} onChange={update} required />
          <div className="auth-form__row">
            <FormField id="department" name="department" label="Department" autoComplete="organization" value={values.department} onChange={update} required />
            <FormField id="role" name="role" label="I am a">
              <select id="role" name="role" value={values.role} onChange={update}>
                <option value="student">Student</option>
                <option value="faculty">Faculty</option>
              </select>
            </FormField>
          </div>
          <FormField id="register-password" name="password" label="Password" autoComplete="new-password" value={values.password} onChange={update} required>
            <span className="password-field">
              <input id="register-password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" minLength={8} value={values.password} onChange={update} required aria-label="Password" />
              <button type="button" className="password-toggle" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button>
            </span>
          </FormField>
          <FormField id="confirm-password" name="confirmPassword" label="Confirm password" autoComplete="new-password" value={values.confirmPassword} onChange={update} required>
            <input id="confirm-password" name="confirmPassword" type={showPassword ? 'text' : 'password'} autoComplete="new-password" value={values.confirmPassword} onChange={update} required />
          </FormField>
          <Button type="submit" className="auth-submit" loading={submitting}>Create account</Button>
        </form>
        <p className="auth-card__foot">Already have an account? <Link to="/login">Sign in</Link></p>
      </section>
      <p className="auth-page__note">Administrator accounts are managed by your campus.</p>
    </main>
  )
}

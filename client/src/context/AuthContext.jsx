import { useCallback, useEffect, useMemo, useState } from 'react'
import { authApi } from '../api/auth'
import { getErrorMessage, TOKEN_KEY } from '../api/http'
import { AuthContext } from './AuthContext.js'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)))
  const [restoreError, setRestoreError] = useState('')

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY)
    setUser(null)
    setRestoreError('')
  }, [])

  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY)
    if (!token) return undefined
    let active = true
    authApi.me()
      .then(({ data }) => {
        if (active) setUser(data.user)
      }).catch((error) => {
        if (!active) return
        if (error.response?.status === 401) clearSession()
        else setRestoreError(getErrorMessage(error))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [clearSession])

  useEffect(() => {
    window.addEventListener('resourcehub:unauthorized', clearSession)
    return () => window.removeEventListener('resourcehub:unauthorized', clearSession)
  }, [clearSession])

  const establishSession = useCallback(({ data }) => {
    localStorage.setItem(TOKEN_KEY, data.token)
    setUser(data.user)
    setRestoreError('')
    return data.user
  }, [])

  const login = useCallback(async (credentials) => {
    const response = await authApi.login(credentials)
    return establishSession(response)
  }, [establishSession])

  const register = useCallback(async (details) => {
    const response = await authApi.register(details)
    return establishSession(response)
  }, [establishSession])

  const value = useMemo(() => ({
    user,
    loading,
    restoreError,
    login,
    register,
    logout: clearSession,
  }), [user, loading, restoreError, login, register, clearSession])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

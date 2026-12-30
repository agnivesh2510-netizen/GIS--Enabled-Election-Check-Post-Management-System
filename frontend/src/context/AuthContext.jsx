import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api } from '../api/client'

const AuthContext = createContext(null)

export const ROLE_LABELS = {
  SUPER_ADMIN: 'Super Admin',
  SENIOR_OFFICER: 'Senior Officer',
  SUPERVISORY_OFFICER: 'Supervisory Officer',
  CHECKPOST_OFFICER: 'Check Post Officer',
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem('ecp_user')
    return raw ? JSON.parse(raw) : null
  })
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('ecp_token')))

  useEffect(() => {
    const token = localStorage.getItem('ecp_token')
    if (!token) {
      setLoading(false)
      return
    }
    api
      .get('/auth/me')
      .then((res) => {
        setUser(res.data)
        localStorage.setItem('ecp_user', JSON.stringify(res.data))
      })
      .catch(() => {
        localStorage.removeItem('ecp_token')
        localStorage.removeItem('ecp_user')
        setUser(null)
      })
      .finally(() => setLoading(false))
  }, [])

  const login = useCallback(async (email, password) => {
    const res = await api.post('/auth/login', { email, password })
    localStorage.setItem('ecp_token', res.data.access_token)
    localStorage.setItem('ecp_user', JSON.stringify(res.data.user))
    setUser(res.data.user)
    return res.data.user
  }, [])

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout-all')
    } catch {
      /* the local session is cleared regardless */
    }
    localStorage.removeItem('ecp_token')
    localStorage.removeItem('ecp_user')
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({
      user,
      loading,
      login,
      logout,
      token: localStorage.getItem('ecp_token'),
      roleLabel: user ? ROLE_LABELS[user.role] || user.role : '',
      isCommand: user ? ['SUPER_ADMIN', 'SENIOR_OFFICER', 'SUPERVISORY_OFFICER'].includes(user.role) : false,
      isAdmin: user?.role === 'SUPER_ADMIN',
    }),
    [user, loading, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}

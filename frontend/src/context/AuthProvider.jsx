import { useCallback, useEffect, useState } from 'react'
import AuthContext from './AuthContext.jsx'
import { authErrorMessage, loadSession, signOut } from '../services/authService.js'

export default function AuthProvider({ children }) {
  const [session, setSession] = useState({ status: 'loading', user: null, error: '' })

  const refreshSession = useCallback(async () => {
    try {
      const user = await loadSession()
      setSession({ status: user ? 'authenticated' : 'unauthenticated', user, error: '' })
    } catch (error) {
      setSession({ status: 'error', user: null, error: authErrorMessage(error) })
    }
  }, [])

  useEffect(() => {
    let active = true
    loadSession()
      .then((user) => {
        if (active) setSession({ status: user ? 'authenticated' : 'unauthenticated', user, error: '' })
      })
      .catch((error) => {
        if (active) setSession({ status: 'error', user: null, error: authErrorMessage(error) })
      })
    return () => { active = false }
  }, [])

  async function logout() {
    await signOut()
    setSession({ status: 'unauthenticated', user: null, error: '' })
  }

  return (
    <AuthContext.Provider value={{ ...session, refreshSession, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

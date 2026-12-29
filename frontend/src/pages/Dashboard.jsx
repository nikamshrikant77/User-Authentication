import { useContext, useEffect, useState } from 'react'
import AuthContext from '../context/AuthContext.jsx'
import { getCurrentUserProfile } from '../services/apiService.js'
import { authErrorMessage } from '../services/authService.js'

export default function Dashboard() {
  const { user, logout } = useContext(AuthContext)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [profile, setProfile] = useState({ status: 'loading', user: null, error: '' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    getCurrentUserProfile(controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setProfile({ status: 'success', user: result, error: '' })
      })
      .catch((profileError) => {
        if (!controller.signal.aborted && profileError.name !== 'AbortError') {
          setProfile({ status: 'error', user: null, error: profileError.message })
        }
      })
    return () => controller.abort()
  }, [attempt])

  function retryProfile() {
    setProfile({ status: 'loading', user: null, error: '' })
    setAttempt((current) => current + 1)
  }

  async function handleLogout() {
    setBusy(true)
    setError('')
    try {
      await logout()
    } catch (logoutError) {
      setError(authErrorMessage(logoutError))
      setBusy(false)
    }
  }

  return (
    <section aria-labelledby="dashboard-title">
      <p className="mb-3 text-sm font-semibold text-indigo-700">YOUR ACCOUNT</p>
      <h2 id="dashboard-title" className="text-3xl font-bold tracking-tight">Welcome to your dashboard</h2>
      <p className="mt-4 text-sm leading-6 text-slate-600">Signed in as <span className="font-semibold text-slate-900">{user.email}</span>.</p>
      <div className="mt-6 rounded-xl border border-slate-200 bg-white p-4 text-sm">
        {profile.status === 'loading' && <p role="status" className="text-slate-600">Loading your protected profile...</p>}
        {profile.status === 'success' && (
          <div>
            <p className="font-semibold text-emerald-700">Verified by the backend</p>
            <p className="mt-2 break-all text-slate-600">User ID: {profile.user.sub}</p>
          </div>
        )}
        {profile.status === 'error' && (
          <div role="alert" className="text-red-700">
            <p>{profile.error}</p>
            <button type="button" onClick={retryProfile} className="mt-3 font-semibold text-indigo-700 underline">Try again</button>
          </div>
        )}
      </div>
      <button type="button" onClick={handleLogout} disabled={busy} className="mt-8 w-full rounded-xl bg-indigo-700 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-800 disabled:opacity-60">
        {busy ? 'Signing out...' : 'Sign out'}
      </button>
      {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
    </section>
  )
}

import { useContext, useState } from 'react'
import AuthForm from './components/AuthForm.jsx'
import AuthContext from './context/AuthContext.jsx'
import Dashboard from './pages/Dashboard.jsx'

function App() {
  const [view, setView] = useState('login')
  const [email, setEmail] = useState('')
  const [notice, setNotice] = useState('')
  const { status, error, refreshSession } = useContext(AuthContext)

  function navigate(nextView, nextEmail = '', nextNotice = '') {
    setEmail(nextEmail)
    setNotice(nextNotice)
    setView(nextView)
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 lg:grid lg:grid-cols-2">
      <aside className="relative overflow-hidden bg-indigo-950 px-6 py-8 text-white sm:px-12 lg:flex lg:min-h-screen lg:flex-col lg:justify-between lg:px-16 lg:py-12">
        <div className="pointer-events-none absolute -right-36 -top-32 h-96 w-96 rounded-full bg-indigo-500/25 blur-3xl" />
        <div className="relative flex items-center gap-3 text-lg font-bold tracking-tight">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-500">
            <svg aria-hidden="true" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 3 4.5 6v5.3c0 4.5 3.2 7.7 7.5 9.7 4.3-2 7.5-5.2 7.5-9.7V6L12 3Z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="m9 12 2 2 4-4" />
            </svg>
          </span>
          Auth Starter
        </div>
        <div className="relative max-w-lg py-12 lg:py-20">
          <p className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-indigo-300">A better place to begin</p>
          <h1 className="text-3xl font-semibold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
            Your account, all in one place.
          </h1>
          <p className="mt-5 max-w-md text-base leading-7 text-indigo-100/80">
            A simple foundation for your next application. Sign in, create an account, or recover your password.
          </p>
        </div>
        <p className="relative hidden text-sm text-indigo-200/70 lg:block">Built with React and Tailwind CSS</p>
      </aside>

      <section className="flex items-center justify-center px-6 py-12 sm:px-10 lg:px-16">
        <div className="w-full max-w-md">
          {status === 'loading' && <p role="status" className="text-sm text-slate-600">Checking your session...</p>}
          {status === 'error' && (
            <div role="alert" className="text-sm text-red-700">
              <p>Could not restore your session. {error}</p>
              <button type="button" onClick={refreshSession} className="mt-4 font-semibold text-indigo-700 underline">Try again</button>
            </div>
          )}
          {status === 'unauthenticated' && <AuthForm key={view} view={view} initialEmail={email} initialNotice={notice} onNavigate={navigate} />}
          {status === 'authenticated' && <Dashboard />}
        </div>
      </section>
    </main>
  )
}

export default App

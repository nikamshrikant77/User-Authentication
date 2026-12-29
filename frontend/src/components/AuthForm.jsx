import { useContext, useState } from 'react'
import AuthContext from '../context/AuthContext.jsx'
import {
  authErrorMessage,
  confirmResetPassword,
  confirmSignUp,
  resendSignUpCode,
  resetPassword,
  signIn,
  signUp,
} from '../services/authService.js'

const headings = {
  login: { title: 'Welcome back', description: 'Enter your details to sign in to your account.', action: 'Sign in' },
  register: { title: 'Create an account', description: 'Enter your details to get started.', action: 'Create account' },
  confirm: { title: 'Verify your email', description: 'Enter the verification code sent to your email, or request a new one.', action: 'Verify account' },
  forgot: { title: 'Forgot your password?', description: 'Enter your email address to request a reset code.', action: 'Send reset code' },
  reset: { title: 'Reset your password', description: 'Enter your email, reset code, and a new password.', action: 'Reset password' },
}

const inputClass = 'mt-2 block w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100'
const linkClass = 'font-semibold text-indigo-700 hover:text-indigo-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:opacity-60'
const passwordHint = 'At least 8 characters, including uppercase, lowercase, a number, and a symbol. No spaces.'

function Field({ id, label, error, hint, ...inputProps }) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold text-slate-700">{label}</label>
      <input id={id} name={id} {...inputProps} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined} className={inputClass} />
      {error ? <p id={`${id}-error`} role="alert" className="mt-2 text-sm text-red-700">{error}</p> : hint && <p id={`${id}-hint`} className="mt-2 text-xs text-slate-500">{hint}</p>}
    </div>
  )
}

export default function AuthForm({ view, initialEmail, initialNotice, onNavigate }) {
  const { refreshSession } = useContext(AuthContext)
  const [values, setValues] = useState({ email: initialEmail, password: '', confirmPassword: '', code: '' })
  const [errors, setErrors] = useState({})
  const [notice, setNotice] = useState(initialNotice)
  const [requestError, setRequestError] = useState('')
  const [busy, setBusy] = useState(false)
  const isNewPassword = view === 'register' || view === 'reset'
  const hasPassword = view === 'login' || isNewPassword
  const hasCode = view === 'confirm' || view === 'reset'
  const heading = headings[view]

  function updateField(event) {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: '' }))
    setRequestError('')
    setNotice('')
  }

  function validate() {
    const nextErrors = {}
    const email = values.email.trim()
    if (!email) nextErrors.email = 'Enter your email address.'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) nextErrors.email = 'Enter a valid email address.'
    if (hasCode && !values.code.trim()) nextErrors.code = 'Enter the code.'
    if (hasPassword && !values.password) nextErrors.password = 'Enter your password.'
    else if (isNewPassword && (values.password.length < 8 || !/[A-Z]/.test(values.password) || !/[a-z]/.test(values.password) || !/[0-9]/.test(values.password) || !/[^A-Za-z0-9\s]/.test(values.password) || /\s/.test(values.password))) nextErrors.password = passwordHint
    if (isNewPassword && !values.confirmPassword) nextErrors.confirmPassword = 'Confirm your password.'
    else if (isNewPassword && values.confirmPassword !== values.password) nextErrors.confirmPassword = 'Passwords do not match.'
    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!validate()) return
    const username = values.email.trim()
    setBusy(true)
    setNotice('')
    setRequestError('')
    try {
      if (view === 'login') {
        const result = await signIn({ username, password: values.password })
        if (result.isSignedIn && result.nextStep.signInStep === 'DONE') {
          onNavigate('login', username)
          await refreshSession()
        }
        else if (result.nextStep.signInStep === 'CONFIRM_SIGN_UP') onNavigate('confirm', username)
        else if (result.nextStep.signInStep === 'RESET_PASSWORD') onNavigate('forgot', username, 'Your password must be reset before signing in.')
        else setRequestError(`This account requires an unsupported sign-in step: ${result.nextStep.signInStep}.`)
      } else if (view === 'register') {
        const result = await signUp({ username, password: values.password, options: { userAttributes: { email: username } } })
        if (result.nextStep.signUpStep === 'CONFIRM_SIGN_UP') onNavigate('confirm', username)
        else if (result.nextStep.signUpStep === 'DONE') onNavigate('login', username, 'Account created. You can now sign in.')
        else setRequestError(`This account requires an unsupported sign-up step: ${result.nextStep.signUpStep}.`)
      } else if (view === 'confirm') {
        const result = await confirmSignUp({ username, confirmationCode: values.code.trim() })
        if (result.nextStep.signUpStep === 'DONE') onNavigate('login', username, 'Email verified. You can now sign in.')
        else setRequestError(`This account requires an unsupported sign-up step: ${result.nextStep.signUpStep}.`)
      } else if (view === 'forgot') {
        const result = await resetPassword({ username })
        if (result.nextStep.resetPasswordStep === 'CONFIRM_RESET_PASSWORD_WITH_CODE') onNavigate('reset', username, 'If the account is eligible, a reset code has been sent.')
        else if (result.nextStep.resetPasswordStep === 'DONE') onNavigate('login', username, 'Password reset complete. You can now sign in.')
        else setRequestError(`This account requires an unsupported password reset step: ${result.nextStep.resetPasswordStep}.`)
      } else if (view === 'reset') {
        await confirmResetPassword({ username, confirmationCode: values.code.trim(), newPassword: values.password })
        onNavigate('login', username, 'Password reset complete. You can now sign in.')
      }
    } catch (error) {
      setRequestError(authErrorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  async function resendCode() {
    const username = values.email.trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(username)) {
      setErrors((current) => ({ ...current, email: 'Enter a valid email address.' }))
      return
    }
    setBusy(true)
    setRequestError('')
    setNotice('')
    try {
      await resendSignUpCode({ username })
      setNotice('If the account is eligible, a verification code has been sent.')
    } catch (error) {
      setRequestError(authErrorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  function goTo(nextView) {
    onNavigate(nextView, values.email.trim())
  }

  return (
    <>
      <div>
        <p className="mb-3 text-sm font-semibold text-indigo-700">YOUR ACCOUNT</p>
        <h2 className="text-3xl font-bold tracking-tight text-slate-900">{heading.title}</h2>
        <p className="mt-3 text-sm leading-6 text-slate-600">{heading.description}</p>
      </div>

      <form className="mt-8 space-y-5" noValidate onSubmit={handleSubmit}>
        <Field id="email" label="Email address" type="email" autoComplete="email" placeholder="you@example.com" value={values.email} onChange={updateField} error={errors.email} disabled={busy} />
        {hasCode && <Field id="code" label="Verification code" type="text" inputMode="numeric" autoComplete="one-time-code" placeholder="Enter your code" value={values.code} onChange={updateField} error={errors.code} disabled={busy} />}
        {hasPassword && <Field id="password" label={isNewPassword ? 'New password' : 'Password'} type="password" autoComplete={isNewPassword ? 'new-password' : 'current-password'} placeholder="Enter your password" value={values.password} onChange={updateField} error={errors.password} hint={isNewPassword ? passwordHint : undefined} disabled={busy} />}
        {isNewPassword && <Field id="confirmPassword" label="Confirm password" type="password" autoComplete="new-password" placeholder="Confirm your password" value={values.confirmPassword} onChange={updateField} error={errors.confirmPassword} disabled={busy} />}
        {view === 'login' && <div className="text-right"><button type="button" disabled={busy} className={`${linkClass} text-sm`} onClick={() => goTo('forgot')}>Forgot password?</button></div>}
        <button type="submit" disabled={busy} className="w-full rounded-xl bg-indigo-700 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700 disabled:opacity-60">
          {busy ? 'Please wait...' : heading.action}
        </button>
        {notice && <p role="status" className="rounded-xl border border-indigo-200 bg-indigo-50 p-4 text-sm leading-6 text-indigo-900">{notice}</p>}
        {requestError && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm leading-6 text-red-800">{requestError}</p>}
      </form>

      <div className="mt-8 space-y-3 border-t border-slate-200 pt-6 text-center text-sm text-slate-600">
        {view === 'login' ? (
          <>
            <p>New here? <button type="button" disabled={busy} className={linkClass} onClick={() => goTo('register')}>Create an account</button></p>
            <p>Already have a verification code? <button type="button" disabled={busy} className={linkClass} onClick={() => goTo('confirm')}>Verify your account</button></p>
          </>
        ) : (
          <p>Already have an account? <button type="button" disabled={busy} className={linkClass} onClick={() => goTo('login')}>Sign in</button></p>
        )}
        {view === 'confirm' && <p><button type="button" disabled={busy} className={linkClass} onClick={resendCode}>Resend verification code</button></p>}
        {view === 'forgot' && <p>Already have a reset code? <button type="button" disabled={busy} className={linkClass} onClick={() => goTo('reset')}>Enter reset code</button></p>}
        {view === 'reset' && <p><button type="button" disabled={busy} className={linkClass} onClick={() => goTo('forgot')}>Request another reset code</button></p>}
      </div>
    </>
  )
}

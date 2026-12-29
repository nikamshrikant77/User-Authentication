import { Amplify } from 'aws-amplify'
import {
  confirmResetPassword,
  confirmSignUp,
  fetchAuthSession,
  getCurrentUser,
  resendSignUpCode,
  resetPassword,
  signIn,
  signOut,
  signUp,
} from 'aws-amplify/auth'

export function configureAuth() {
  const userPoolId = import.meta.env.VITE_COGNITO_USER_POOL_ID
  const userPoolClientId = import.meta.env.VITE_COGNITO_CLIENT_ID

  if (!userPoolId || !userPoolClientId || userPoolId.endsWith('_example') || userPoolClientId === 'your_public_app_client_id') {
    return 'Set VITE_COGNITO_USER_POOL_ID and VITE_COGNITO_CLIENT_ID in frontend/.env.local, then restart the development server.'
  }

  Amplify.configure({
    Auth: { Cognito: { userPoolId, userPoolClientId } },
  })
  return null
}

export {
  confirmResetPassword,
  confirmSignUp,
  resendSignUpCode,
  resetPassword,
  signIn,
  signOut,
  signUp,
}

// Amplify refreshes expired sessions when it can; tokens stay out of React state.
export async function getAccessToken() {
  const { tokens } = await fetchAuthSession()
  if (!tokens?.accessToken) {
    throw new Error('Your session has ended. Please sign in again.')
  }
  return tokens.accessToken.toString()
}

export async function loadSession() {
  const { tokens } = await fetchAuthSession()
  if (!tokens?.accessToken) return null

  const user = await getCurrentUser()
  return {
    username: user.username,
    email: tokens.idToken?.payload.email || user.signInDetails?.loginId || user.username,
  }
}

export function authErrorMessage(error) {
  const messages = {
    NotAuthorizedException: 'Incorrect email or password, or this account cannot sign in.',
    UserNotFoundException: 'Incorrect email or password, or this account cannot sign in.',
    UsernameExistsException: 'An account with this email already exists. Try signing in or verifying it.',
    CodeMismatchException: 'The code is incorrect. Check it and try again.',
    ExpiredCodeException: 'The code has expired. Request a new code and try again.',
    LimitExceededException: 'Too many attempts. Please wait and try again.',
    TooManyRequestsException: 'Too many requests. Please wait and try again.',
    InvalidPasswordException: 'The password does not meet the password requirements.',
    UserAlreadyAuthenticatedException: 'A session is already active. Refresh the page to continue.',
  }
  return messages[error?.name] || `Authentication failed (${error?.name || 'unknown error'}). Please try again.`
}

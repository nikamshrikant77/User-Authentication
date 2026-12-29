import { getAccessToken } from './authService.js'

export async function getCurrentUserProfile(signal) {
  const apiOrigin = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:3001'
  let url
  try {
    url = new URL(apiOrigin)
  } catch {
    throw new Error('VITE_API_BASE_URL must be an HTTP(S) origin.')
  }
  if (!['http:', 'https:'].includes(url.protocol) || url.origin !== apiOrigin) {
    throw new Error('VITE_API_BASE_URL must be an HTTP(S) origin without a path.')
  }

  const token = await getAccessToken()
  let response
  try {
    response = await fetch(`${apiOrigin}/api/users/me`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
      signal,
    })
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new Error('Could not reach the backend API. Check that it is running and its CORS origin matches this page.', { cause: error })
  }
  if (response.status === 401) throw new Error('Your session was rejected. Sign out and sign in again.')
  if (response.status === 503) throw new Error('The authentication service is temporarily unavailable. Try again.')
  if (!response.ok) throw new Error(`The backend request failed (HTTP ${response.status}).`)

  let data
  try {
    data = await response.json()
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new Error('The backend returned an invalid response.', { cause: error })
  }
  if (typeof data?.user?.sub !== 'string' || !data.user.sub) {
    throw new Error('The backend returned an invalid user profile.')
  }
  return data.user
}

import { CognitoJwtVerifier } from 'aws-jwt-verify'

export function readConfig(env) {
  const region = env.AWS_REGION?.trim()
  const userPoolId = env.COGNITO_USER_POOL_ID?.trim()
  const clientId = env.COGNITO_CLIENT_ID?.trim()
  const port = Number(env.PORT ?? 3001)
  const frontendOrigin = env.FRONTEND_ORIGIN || 'http://localhost:5173'

  if (!region || !userPoolId || !clientId) {
    throw new Error('AWS_REGION, COGNITO_USER_POOL_ID, and COGNITO_CLIENT_ID are required.')
  }
  if (!userPoolId.startsWith(`${region}_`) || userPoolId.endsWith('_example') || !/^[\w-]+_[A-Za-z0-9]+$/.test(userPoolId)) {
    throw new Error('COGNITO_USER_POOL_ID must be valid and match AWS_REGION.')
  }
  if (!/^[A-Za-z0-9]+$/.test(clientId)) {
    throw new Error('COGNITO_CLIENT_ID must be a valid public app client ID.')
  }
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535.')
  }

  let url
  try {
    url = new URL(frontendOrigin)
  } catch {
    throw new Error('FRONTEND_ORIGIN must be an HTTP(S) origin, such as http://localhost:5173.')
  }
  if (!['http:', 'https:'].includes(url.protocol) || url.origin !== frontendOrigin) {
    throw new Error('FRONTEND_ORIGIN must be an HTTP(S) origin without a path.')
  }

  return { userPoolId, clientId, port, frontendOrigin }
}

export function createVerifier({ userPoolId, clientId }) {
  // The verifier fetches and caches public keys from this pool's Cognito JWKS.
  return CognitoJwtVerifier.create({ userPoolId, clientId, tokenUse: 'access' })
}

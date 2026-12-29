import {
  FetchError,
  JwkInvalidKtyError,
  JwkInvalidUseError,
  JwkValidationError,
  JwksValidationError,
  JwtInvalidClaimError,
  JwtInvalidSignatureAlgorithmError,
  JwtInvalidSignatureError,
  JwtParseError,
  JwtWithoutValidKidError,
  KidNotFoundInJwksError,
  ParameterValidationError,
  WaitPeriodNotYetEndedJwkError,
} from 'aws-jwt-verify/error'

function unauthorized(res) {
  return res.set('WWW-Authenticate', 'Bearer').status(401).json({ error: 'Invalid or missing access token.' })
}

export function requireAuth(verifier) {
  return async (req, res, next) => {
    const match = /^Bearer[ \t]+(\S+)$/i.exec(req.get('Authorization') || '')
    if (!match) return unauthorized(res)

    try {
      const payload = await verifier.verify(match[1])
      // Cognito access tokens must have an expiration and a user subject.
      if (!Number.isFinite(payload.exp) || typeof payload.sub !== 'string' || !payload.sub.trim()) {
        return unauthorized(res)
      }
      req.auth = payload
      return next()
    } catch (error) {
      if (error instanceof JwtParseError || error instanceof JwtInvalidClaimError ||
          error instanceof JwtInvalidSignatureError || error instanceof JwtInvalidSignatureAlgorithmError ||
          error instanceof JwtWithoutValidKidError || error instanceof KidNotFoundInJwksError ||
          error instanceof WaitPeriodNotYetEndedJwkError ||
          (error instanceof ParameterValidationError &&
            (error.message === 'issuer must be provided' || error.message.startsWith('issuer not configured:')))) {
        return unauthorized(res)
      }
      if (error instanceof FetchError || error instanceof JwksValidationError ||
          error instanceof JwkValidationError || error instanceof JwkInvalidKtyError ||
          error instanceof JwkInvalidUseError) {
        console.error('Cognito signing keys are unavailable:', error.constructor.name)
        return res.status(503).json({ error: 'Authentication service temporarily unavailable.' })
      }
      return next(error)
    }
  }
}

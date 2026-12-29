import assert from 'node:assert/strict'
import { generateKeyPairSync, sign } from 'node:crypto'
import { after, before, test } from 'node:test'
import { FetchError } from 'aws-jwt-verify/error'
import { createApp } from '../app.js'
import { createVerifier, readConfig } from '../config/cognito.js'

const userPoolId = 'us-east-1_Example123'
const clientId = 'testclient123'
const frontendOrigin = 'http://localhost:5173'
const issuer = `https://cognito-idp.us-east-1.amazonaws.com/${userPoolId}`
const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
const otherKey = generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey
const verifier = createVerifier({ userPoolId, clientId })
verifier.cacheJwks({ keys: [{ ...publicKey.export({ format: 'jwk' }), kid: 'test-key', use: 'sig', alg: 'RS256' }] })

function makeToken(overrides = {}, omitted = [], signingKey = privateKey) {
  const header = { alg: 'RS256', kid: 'test-key', typ: 'JWT' }
  const payload = {
    iss: issuer,
    sub: 'test-user',
    username: 'test-user',
    token_use: 'access',
    client_id: clientId,
    exp: Math.floor(Date.now() / 1000) + 300,
    ...overrides,
  }
  for (const key of omitted) delete payload[key]
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url')
  const content = `${encode(header)}.${encode(payload)}`
  return `${content}.${sign('RSA-SHA256', Buffer.from(content), signingKey).toString('base64url')}`
}

let server
let baseUrl

before(async () => {
  const app = createApp({ verifier, frontendOrigin })
  server = await new Promise((resolve, reject) => {
    const listener = app.listen(0, '127.0.0.1', () => resolve(listener))
    listener.on('error', reject)
  })
  baseUrl = `http://127.0.0.1:${server.address().port}`
})

after(async () => {
  if (server) await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()))
})

test('health is public and the protected route accepts a valid access token', async () => {
  const health = await fetch(`${baseUrl}/health`)
  assert.equal(health.status, 200)
  assert.deepEqual(await health.json(), { status: 'ok' })

  const response = await fetch(`${baseUrl}/api/users/me`, {
    headers: { Authorization: `Bearer ${makeToken()}`, Origin: frontendOrigin },
  })
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('access-control-allow-origin'), frontendOrigin)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.deepEqual(await response.json(), { user: { sub: 'test-user', username: 'test-user' } })
})

test('protected route rejects invalid credentials', async (t) => {
  const cases = [
    ['missing header', null],
    ['wrong scheme', 'Basic abc'],
    ['malformed token', 'Bearer invalid'],
    ['ID token', `Bearer ${makeToken({ token_use: 'id', aud: clientId })}`],
    ['expired token', `Bearer ${makeToken({ exp: Math.floor(Date.now() / 1000) - 60 })}`],
    ['wrong client', `Bearer ${makeToken({ client_id: 'otherclient' })}`],
    ['wrong issuer', `Bearer ${makeToken({ iss: 'https://example.invalid' })}`],
    ['missing issuer', `Bearer ${makeToken({}, ['iss'])}`],
    ['wrong signature', `Bearer ${makeToken({}, [], otherKey)}`],
    ['missing expiry', `Bearer ${makeToken({}, ['exp'])}`],
    ['missing subject', `Bearer ${makeToken({}, ['sub'])}`],
  ]

  for (const [name, authorization] of cases) {
    await t.test(name, async () => {
      const headers = authorization ? { Authorization: authorization } : {}
      const response = await fetch(`${baseUrl}/api/users/me`, { headers })
      assert.equal(response.status, 401)
      assert.equal(response.headers.get('www-authenticate'), 'Bearer')
      assert.deepEqual(await response.json(), { error: 'Invalid or missing access token.' })
    })
  }
})

test('preflight permits the configured origin without authenticating', async () => {
  const response = await fetch(`${baseUrl}/api/users/me`, {
    method: 'OPTIONS',
    headers: {
      Origin: frontendOrigin,
      'Access-Control-Request-Method': 'GET',
      'Access-Control-Request-Headers': 'authorization',
    },
  })
  assert.equal(response.status, 204)
  assert.equal(response.headers.get('access-control-allow-origin'), frontendOrigin)
  assert.match(response.headers.get('access-control-allow-headers'), /authorization/i)
  const other = await fetch(`${baseUrl}/api/users/me`, { headers: { Origin: 'https://example.invalid' } })
  assert.notEqual(other.headers.get('access-control-allow-origin'), 'https://example.invalid')
})

test('key retrieval failure returns 503 rather than rejecting credentials', async () => {
  const unavailable = createApp({
    frontendOrigin,
    verifier: { verify: async () => { throw new FetchError('https://example.invalid', 'unavailable') } },
  })
  const listener = await new Promise((resolve, reject) => {
    const instance = unavailable.listen(0, '127.0.0.1', () => resolve(instance))
    instance.on('error', reject)
  })
  try {
    const response = await fetch(`http://127.0.0.1:${listener.address().port}/api/users/me`, {
      headers: { Authorization: 'Bearer test-token' },
    })
    assert.equal(response.status, 503)
    assert.deepEqual(await response.json(), { error: 'Authentication service temporarily unavailable.' })
  } finally {
    await new Promise((resolve, reject) => listener.close((error) => error ? reject(error) : resolve()))
  }
})

test('backend configuration rejects missing, mismatched, or malformed settings', () => {
  const valid = { AWS_REGION: 'us-east-1', COGNITO_USER_POOL_ID: userPoolId, COGNITO_CLIENT_ID: clientId }
  assert.equal(readConfig(valid).port, 3001)
  assert.throws(() => readConfig({ ...valid, COGNITO_CLIENT_ID: '' }), /required/)
  assert.throws(() => readConfig({ ...valid, AWS_REGION: 'ap-south-1' }), /match AWS_REGION/)
  assert.throws(() => readConfig({ ...valid, PORT: '0' }), /PORT/)
  assert.throws(() => readConfig({ ...valid, FRONTEND_ORIGIN: 'https://example.com/path' }), /FRONTEND_ORIGIN/)
})

import cors from 'cors'
import express from 'express'
import { createUserRoutes } from './routes/userRoutes.js'

export function createApp({ verifier, frontendOrigin }) {
  const app = express()
  app.disable('x-powered-by')
  app.use((req, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
  })
  app.use(cors({ origin: frontendOrigin, methods: ['GET'] }))
  app.get('/health', (req, res) => res.json({ status: 'ok' }))
  app.use('/api/users', createUserRoutes(verifier))
  app.use((req, res) => res.status(404).json({ error: 'Not found.' }))
  app.use((error, req, res, next) => {
    console.error('Unexpected API error:', error.constructor.name)
    if (res.headersSent) return next(error)
    return res.status(500).json({ error: 'Internal server error.' })
  })
  return app
}

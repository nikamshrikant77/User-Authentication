import { Router } from 'express'
import { getCurrentUser } from '../controllers/userController.js'
import { requireAuth } from '../middleware/authMiddleware.js'

export function createUserRoutes(verifier) {
  const router = Router()
  router.get('/me', requireAuth(verifier), getCurrentUser)
  return router
}

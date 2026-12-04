import type { NextFunction, Request, Response } from 'express'
import { authService } from '../services/auth.service'
import type { ErrorResponse } from '../models/error.response'

// Membaca header "Authorization: Bearer <token>" dan mengisi res.locals.userId
export function authenticate(req: Request, res: Response, next: NextFunction) {
  const header = req.header('authorization') ?? ''
  const [scheme, token] = header.split(' ')
  if (scheme !== 'Bearer' || !token) {
    res.status(401).json({ error: 'Unauthorized' } satisfies ErrorResponse)
    return
  }

  const userId = authService.verifyToken(token)
  if (!userId) {
    res.status(401).json({ error: 'Unauthorized' } satisfies ErrorResponse)
    return
  }
  res.locals.userId = userId
  next()
}

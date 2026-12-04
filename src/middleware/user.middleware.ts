import type { NextFunction, Request, Response } from 'express'
import { z } from 'zod'
import type { ErrorResponse } from '../models/error.response'

const userIdHeader = z.uuid()

// Sementara: userId dibaca dari header X-User-Id.
// Ganti dengan middleware authenticate (JWT) setelah login tersedia; controller tidak perlu diubah.
export function requireUserId(req: Request, res: Response, next: NextFunction) {
  const parsed = userIdHeader.safeParse(req.header('x-user-id'))
  if (!parsed.success) {
    res.status(401).json({ error: 'Unauthorized' } satisfies ErrorResponse)
    return
  }
  res.locals.userId = parsed.data
  next()
}

import type { NextFunction, Request, Response } from 'express'
import { authService, EmailTakenError, InvalidKabkotaError } from '../services/auth.service'
import { loginBody, registerBody } from '../validations/auth.validation'
import type { ErrorResponse } from '../models/error.response'

export async function register(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = registerBody.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid request body' } satisfies ErrorResponse)
      return
    }
    const user = await authService.register(parsed.data)
    res.status(201).json(user)
  } catch (error) {
    if (error instanceof EmailTakenError) {
      res.status(409).json({ error: 'Email already registered' } satisfies ErrorResponse)
      return
    }
    if (error instanceof InvalidKabkotaError) {
      res.status(400).json({ error: 'Unknown kabkota' } satisfies ErrorResponse)
      return
    }
    next(error)
  }
}

export async function login(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = loginBody.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid request body' } satisfies ErrorResponse)
      return
    }
    const result = await authService.login(parsed.data)
    if (!result) {
      res.status(401).json({ error: 'Invalid email or password' } satisfies ErrorResponse)
      return
    }
    res.status(200).json(result)
  } catch (error) {
    next(error)
  }
}

export async function getMe(_req: Request, res: Response, next: NextFunction) {
  try {
    const userId = res.locals.userId as string
    const user = await authService.me(userId)
    if (!user) {
      res.status(401).json({ error: 'Unauthorized' } satisfies ErrorResponse)
      return
    }
    res.status(200).json(user)
  } catch (error) {
    next(error)
  }
}

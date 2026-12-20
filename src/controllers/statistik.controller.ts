import type { NextFunction, Request, Response } from 'express'
import { statistikService } from '../services/statistik.service'
import { estimasiVsAktualQuery, perBahanQuery } from '../validations/statistik.validation'
import type { ErrorResponse } from '../models/error.response'

export async function getEstimasiVsAktual(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = estimasiVsAktualQuery.safeParse(req.query)
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid query parameters' } satisfies ErrorResponse)
      return
    }
    const userId = res.locals.userId as string
    res.status(200).json(await statistikService.estimasiVsAktual(userId, parsed.data))
  } catch (error) {
    next(error)
  }
}

export async function getPerBahan(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = perBahanQuery.safeParse(req.query)
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid query parameters' } satisfies ErrorResponse)
      return
    }
    const userId = res.locals.userId as string
    res.status(200).json(await statistikService.perBahan(userId, parsed.data))
  } catch (error) {
    next(error)
  }
}

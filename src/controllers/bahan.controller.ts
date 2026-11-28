import type { NextFunction, Request, Response } from 'express'
import { bahanService } from '../services/bahan.service'
import { bahanQuery } from '../validations/bahan.validation'
import type { ErrorResponse } from '../models/error.response'

export async function getBahan(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = bahanQuery.safeParse(req.query)
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid query parameters' } satisfies ErrorResponse)
      return
    }
    res.status(200).json(await bahanService.list(parsed.data.q))
  } catch (error) {
    next(error)
  }
}
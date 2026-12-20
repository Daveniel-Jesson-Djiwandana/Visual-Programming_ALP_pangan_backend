import type { NextFunction, Request, Response } from 'express'
import { prediksiService } from '../services/prediksi.service'
import { prediksiQuery } from '../validations/prediksi.validation'
import type { ErrorResponse } from '../models/error.response'

export async function getPrediksi(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = prediksiQuery.safeParse(req.query)
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid query parameters' } satisfies ErrorResponse)
      return
    }
    res.status(200).json(await prediksiService.harga(parsed.data.kabkota, parsed.data.bahan_id, parsed.data.hari))
  } catch (error) {
    next(error)
  }
}

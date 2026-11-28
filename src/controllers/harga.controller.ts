import type { NextFunction, Request, Response } from 'express'
import { hargaService } from '../services/harga.service'
import { hargaQuery } from '../validations/harga.validation'
import type { ErrorResponse } from '../models/error.response'

export async function getHarga(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = hargaQuery.safeParse(req.query)
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid query parameters' } satisfies ErrorResponse)
      return
    }
    const { kabkota, bahan_id } = parsed.data
    const result = bahan_id
      ? await hargaService.series(kabkota, bahan_id)
      : await hargaService.latest(kabkota)
    res.status(200).json(result)
  } catch (error) {
    next(error)
  }
}
import type { NextFunction, Request, Response } from 'express'
import { sorotanService } from '../services/sorotan.service'
import { sorotanQuery } from '../validations/sorotan.validation'
import type { ErrorResponse } from '../models/error.response'

export async function getSorotan(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = sorotanQuery.safeParse(req.query)
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid query parameters' } satisfies ErrorResponse)
      return
    }
    res.status(200).json(await sorotanService.list(parsed.data.kabkota))
  } catch (error) {
    next(error)
  }
}

export async function getSorotanHarian(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = sorotanQuery.safeParse(req.query)
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid query parameters' } satisfies ErrorResponse)
      return
    }
    res.status(200).json(await sorotanService.harian(parsed.data.kabkota))
  } catch (error) {
    next(error)
  }
}

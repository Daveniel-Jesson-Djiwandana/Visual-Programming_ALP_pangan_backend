import type { NextFunction, Request, Response } from 'express'
import { riwayatService } from '../services/riwayat.service'
import { riwayatIdParam, riwayatListQuery } from '../validations/riwayat.validation'
import type { ErrorResponse } from '../models/error.response'

export async function getRiwayatList(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = riwayatListQuery.safeParse(req.query)
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid query parameters' } satisfies ErrorResponse)
      return
    }
    const userId = res.locals.userId as string
    res.status(200).json(await riwayatService.list(userId))
  } catch (error) {
    next(error)
  }
}

export async function getRiwayatDetail(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = riwayatIdParam.safeParse(req.params)
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid riwayat id' } satisfies ErrorResponse)
      return
    }
    const userId = res.locals.userId as string
    const riwayat = await riwayatService.detail(userId, parsed.data.id)
    if (!riwayat) {
      res.status(404).json({ error: 'Not found' } satisfies ErrorResponse)
      return
    }
    res.status(200).json(riwayat)
  } catch (error) {
    next(error)
  }
}

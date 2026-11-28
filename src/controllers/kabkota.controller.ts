import type { NextFunction, Request, Response } from 'express'
import { kabkotaService } from '../services/kabkota.service'

export async function getKabkota(_req: Request, res: Response, next: NextFunction) {
  try {
    res.status(200).json(await kabkotaService.list())
  } catch (error) {
    next(error)
  }
}
import { Router } from 'express'
import { getKabkota } from '../controllers/kabkota.controller'

export const kabkotaRouter = Router()
kabkotaRouter.get('/', getKabkota)
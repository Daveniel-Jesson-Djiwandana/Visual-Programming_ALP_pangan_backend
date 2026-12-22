import { Router } from 'express'
import { getSorotan, getSorotanHarian } from '../controllers/sorotan.controller'

export const sorotanRouter = Router()
sorotanRouter.get('/', getSorotan)
sorotanRouter.get('/harian', getSorotanHarian)

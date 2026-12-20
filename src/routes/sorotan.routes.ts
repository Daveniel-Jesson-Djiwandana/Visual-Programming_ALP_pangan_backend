import { Router } from 'express'
import { getSorotan } from '../controllers/sorotan.controller'

export const sorotanRouter = Router()
sorotanRouter.get('/', getSorotan)

import { Router } from 'express'
import { getBahan } from '../controllers/bahan.controller'

export const bahanRouter = Router()
bahanRouter.get('/', getBahan)
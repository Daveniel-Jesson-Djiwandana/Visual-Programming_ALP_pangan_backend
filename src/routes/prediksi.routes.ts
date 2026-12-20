import { Router } from 'express'
import { getPrediksi } from '../controllers/prediksi.controller'

export const prediksiRouter = Router()
prediksiRouter.get('/', getPrediksi)

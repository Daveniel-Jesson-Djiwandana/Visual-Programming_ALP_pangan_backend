import { Router } from 'express'
import { getHarga } from '../controllers/harga.controller'

export const hargaRouter = Router()
hargaRouter.get('/', getHarga)
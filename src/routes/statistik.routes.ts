import { Router } from 'express'
import { getEstimasiVsAktual, getPerBahan } from '../controllers/statistik.controller'
import { authenticate } from '../middleware/auth.middleware'

// Statistik dihitung dari riwayat milik user yang login
export const statistikRouter = Router()
statistikRouter.use(authenticate)
statistikRouter.get('/estimasi-vs-aktual', getEstimasiVsAktual)
statistikRouter.get('/per-bahan', getPerBahan)

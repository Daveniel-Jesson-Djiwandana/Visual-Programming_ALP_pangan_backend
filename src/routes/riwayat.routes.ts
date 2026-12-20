import { Router } from 'express'
import { getRiwayatDetail, getRiwayatList } from '../controllers/riwayat.controller'
import { authenticate } from '../middleware/auth.middleware'

// Riwayat hanya bisa dibaca lewat API. Pembuatan terjadi di endpoint Selesai belanja.
export const riwayatRouter = Router()
riwayatRouter.use(authenticate)
riwayatRouter.get('/', getRiwayatList)
riwayatRouter.get('/:id', getRiwayatDetail)

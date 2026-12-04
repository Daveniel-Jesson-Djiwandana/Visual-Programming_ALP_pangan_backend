import { Router } from 'express'
import { getRiwayatDetail, getRiwayatList } from '../controllers/riwayat.controller'
import { requireUserId } from '../middleware/user.middleware'

// Riwayat hanya bisa dibaca lewat API. Pembuatan terjadi di endpoint Selesai belanja.
export const riwayatRouter = Router()
riwayatRouter.use(requireUserId)
riwayatRouter.get('/', getRiwayatList)
riwayatRouter.get('/:id', getRiwayatDetail)

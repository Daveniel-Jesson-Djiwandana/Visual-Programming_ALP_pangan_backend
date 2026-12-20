import { Router } from 'express'
import {
  addItem,
  deleteItem,
  deleteKeranjang,
  getKeranjang,
  selesaiBelanja,
  ulangiKeranjangTerakhir,
  updateItem,
  updateKeranjang,
} from '../controllers/keranjang.controller'
import { authenticate } from '../middleware/auth.middleware'

// Semua operasi hanya untuk keranjang draft milik user yang login
export const keranjangRouter = Router()
keranjangRouter.use(authenticate)
keranjangRouter.get('/', getKeranjang)
keranjangRouter.patch('/', updateKeranjang)
keranjangRouter.delete('/', deleteKeranjang)
keranjangRouter.post('/items', addItem)
keranjangRouter.patch('/items/:itemId', updateItem)
keranjangRouter.delete('/items/:itemId', deleteItem)
keranjangRouter.post('/selesai', selesaiBelanja)
keranjangRouter.post('/ulangi', ulangiKeranjangTerakhir)

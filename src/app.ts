import cors from 'cors'
import express from 'express'
import type { NextFunction, Request, Response } from 'express'
import { bahanRouter } from './routes/bahan.routes'
import { kabkotaRouter } from './routes/kabkota.routes'
import { hargaRouter } from './routes/harga.routes'
import { riwayatRouter } from './routes/riwayat.routes'
import { authRouter } from './routes/auth.routes'
import { keranjangRouter } from './routes/keranjang.routes'
import type { ErrorResponse } from './models/error.response'

export const app = express()
app.use(cors())
app.use(express.json())
app.use('/api/auth', authRouter)
app.use('/api/bahan', bahanRouter)
app.use('/api/kabkota', kabkotaRouter)
app.use('/api/harga', hargaRouter)
app.use('/api/riwayat', riwayatRouter)
app.use('/api/keranjang', keranjangRouter)
app.use(function notFound(_req: Request, res: Response) {
  res.status(404).json({ error: 'Not found' } satisfies ErrorResponse)
})
app.use(function errorHandler(error: unknown, _req: Request, res: Response, _next: NextFunction) {
  console.error(error)
  res.status(500).json({ error: 'Internal server error' } satisfies ErrorResponse)
})
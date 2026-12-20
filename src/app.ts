import cors from 'cors'
import express from 'express'
import type { NextFunction, Request, Response } from 'express'
import { docsRouter } from './routes/docs.routes'
import { bahanRouter } from './routes/bahan.routes'
import { kabkotaRouter } from './routes/kabkota.routes'
import { hargaRouter } from './routes/harga.routes'
import { riwayatRouter } from './routes/riwayat.routes'
import { authRouter } from './routes/auth.routes'
import { keranjangRouter } from './routes/keranjang.routes'
import { sorotanRouter } from './routes/sorotan.routes'
import { statistikRouter } from './routes/statistik.routes'
import { prediksiRouter } from './routes/prediksi.routes'
import type { ErrorResponse } from './models/error.response'

export const app = express()
app.use(cors())
app.use(express.json())
app.use('/docs', docsRouter)
app.use('/api/auth', authRouter)
app.use('/api/bahan', bahanRouter)
app.use('/api/kabkota', kabkotaRouter)
app.use('/api/harga', hargaRouter)
app.use('/api/riwayat', riwayatRouter)
app.use('/api/keranjang', keranjangRouter)
app.use('/api/sorotan', sorotanRouter)
app.use('/api/statistik', statistikRouter)
app.use('/api/prediksi', prediksiRouter)
app.use(function notFound(_req: Request, res: Response) {
  res.status(404).json({ error: 'Not found' } satisfies ErrorResponse)
})
app.use(function errorHandler(error: unknown, _req: Request, res: Response, _next: NextFunction) {
  // Body bukan JSON yang sah (dilempar oleh express.json)
  if (error instanceof SyntaxError && 'body' in error) {
    res.status(400).json({ error: 'Invalid request body' } satisfies ErrorResponse)
    return
  }
  console.error(error)
  res.status(500).json({ error: 'Internal server error' } satisfies ErrorResponse)
})
import type { NextFunction, Request, Response } from 'express'
import { InvalidKeranjangInputError, keranjangService } from '../services/keranjang.service'
import { InvalidRiwayatInputError } from '../services/riwayat.service'
import {
  addItemBody,
  itemIdParam,
  keranjangQuery,
  selesaiBody,
  updateItemBody,
  updateKeranjangBody,
} from '../validations/keranjang.validation'
import type { ErrorResponse } from '../models/error.response'

function handleInputError(error: unknown, res: Response, next: NextFunction) {
  if (error instanceof InvalidKeranjangInputError || error instanceof InvalidRiwayatInputError) {
    res.status(400).json({ error: error.message } satisfies ErrorResponse)
    return
  }
  next(error)
}

export async function getKeranjang(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = keranjangQuery.safeParse(req.query)
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid query parameters' } satisfies ErrorResponse)
      return
    }
    const userId = res.locals.userId as string
    const keranjang = await keranjangService.getDraft(userId)
    if (!keranjang) {
      res.status(404).json({ error: 'Not found' } satisfies ErrorResponse)
      return
    }
    res.status(200).json(keranjang)
  } catch (error) {
    next(error)
  }
}

export async function addItem(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = addItemBody.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid request body' } satisfies ErrorResponse)
      return
    }
    const userId = res.locals.userId as string
    res.status(200).json(await keranjangService.addItem(userId, parsed.data))
  } catch (error) {
    handleInputError(error, res, next)
  }
}

export async function ulangiKeranjangTerakhir(_req: Request, res: Response, next: NextFunction) {
  try {
    const userId = res.locals.userId as string
    const keranjang = await keranjangService.ulangiTerakhir(userId)
    if (!keranjang) {
      res.status(404).json({ error: 'Not found' } satisfies ErrorResponse)
      return
    }
    res.status(200).json(keranjang)
  } catch (error) {
    handleInputError(error, res, next)
  }
}

export async function updateKeranjang(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = updateKeranjangBody.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid request body' } satisfies ErrorResponse)
      return
    }
    const userId = res.locals.userId as string
    const keranjang = await keranjangService.updateKabkota(userId, parsed.data.kabkota)
    if (!keranjang) {
      res.status(404).json({ error: 'Not found' } satisfies ErrorResponse)
      return
    }
    res.status(200).json(keranjang)
  } catch (error) {
    handleInputError(error, res, next)
  }
}

export async function updateItem(req: Request, res: Response, next: NextFunction) {
  try {
    const params = itemIdParam.safeParse(req.params)
    if (!params.success) {
      res.status(400).json({ error: 'Invalid item id' } satisfies ErrorResponse)
      return
    }
    const body = updateItemBody.safeParse(req.body)
    if (!body.success) {
      res.status(400).json({ error: 'Invalid request body' } satisfies ErrorResponse)
      return
    }
    const userId = res.locals.userId as string
    const keranjang = await keranjangService.updateItem(userId, params.data.itemId, body.data.jumlah)
    if (!keranjang) {
      res.status(404).json({ error: 'Not found' } satisfies ErrorResponse)
      return
    }
    res.status(200).json(keranjang)
  } catch (error) {
    handleInputError(error, res, next)
  }
}

export async function deleteItem(req: Request, res: Response, next: NextFunction) {
  try {
    const params = itemIdParam.safeParse(req.params)
    if (!params.success) {
      res.status(400).json({ error: 'Invalid item id' } satisfies ErrorResponse)
      return
    }
    const userId = res.locals.userId as string
    const keranjang = await keranjangService.deleteItem(userId, params.data.itemId)
    if (!keranjang) {
      res.status(404).json({ error: 'Not found' } satisfies ErrorResponse)
      return
    }
    res.status(200).json(keranjang)
  } catch (error) {
    next(error)
  }
}

export async function deleteKeranjang(_req: Request, res: Response, next: NextFunction) {
  try {
    const userId = res.locals.userId as string
    const deleted = await keranjangService.deleteDraft(userId)
    if (!deleted) {
      res.status(404).json({ error: 'Not found' } satisfies ErrorResponse)
      return
    }
    res.status(204).end()
  } catch (error) {
    next(error)
  }
}

export async function selesaiBelanja(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = selesaiBody.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid request body' } satisfies ErrorResponse)
      return
    }
    const userId = res.locals.userId as string
    const riwayat = await keranjangService.selesai(userId, parsed.data)
    if (!riwayat) {
      res.status(404).json({ error: 'Not found' } satisfies ErrorResponse)
      return
    }
    res.status(201).json(riwayat)
  } catch (error) {
    handleInputError(error, res, next)
  }
}

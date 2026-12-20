import { z } from 'zod'
import { MAKS_INT } from './riwayat.validation'

export const keranjangQuery = z.object({}).strict()

export const addItemBody = z
  .object({
    bahanId: z.uuid(),
    jumlah: z.number().positive(),
    // Hanya dipakai saat keranjang draft belum ada
    kabkota: z.string().trim().min(1).optional(),
  })
  .strict()

export const updateKeranjangBody = z
  .object({
    kabkota: z.string().trim().min(1),
  })
  .strict()

export const updateItemBody = z
  .object({
    jumlah: z.number().positive(),
  })
  .strict()

export const itemIdParam = z.object({ itemId: z.uuid() }).strict()

const itemSelesai = z
  .object({
    bahanId: z.uuid(),
    // Harga per satuan yang benar-benar dibayar
    hargaSebenarnya: z.number().int().positive().max(MAKS_INT),
  })
  .strict()

export const selesaiBody = z
  .object({
    items: z
      .array(itemSelesai)
      .min(1)
      .refine(
        function bahanTidakDobel(items) {
          return new Set(items.map(function toBahanId(item) {
            return item.bahanId
          })).size === items.length
        },
        { message: 'Duplicate bahanId in items' },
      ),
    // Bahan di keranjang yang tidak jadi dibeli, tidak ikut masuk riwayat
    tidakDibeli: z.array(z.uuid()).default([]),
  })
  .strict()

export type AddItemInput = z.infer<typeof addItemBody>
export type SelesaiInput = z.infer<typeof selesaiBody>

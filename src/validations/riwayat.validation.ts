import { z } from 'zod'

export const riwayatListQuery = z.object({}).strict()

export const riwayatIdParam = z.object({ id: z.uuid() }).strict()

const itemRiwayatInput = z
  .object({
    bahanId: z.uuid(),
    jumlah: z.number().positive(),
    // 0 berarti harga belum tersedia di daerah itu saat keranjang disusun
    hargaEstimasi: z.number().int().nonnegative(),
    hargaSebenarnya: z.number().int().positive(),
  })
  .strict()

export const buatRiwayatInput = z
  .object({
    kabkota: z.string().trim().min(1),
    items: z
      .array(itemRiwayatInput)
      .min(1)
      .refine(
        function bahanTidakDobel(items) {
          return new Set(items.map(function toBahanId(item) {
            return item.bahanId
          })).size === items.length
        },
        { message: 'Duplicate bahanId in items' },
      ),
  })
  .strict()

export type BuatRiwayatInput = z.infer<typeof buatRiwayatInput>

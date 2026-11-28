import { z } from 'zod'

export const hargaQuery = z
  .object({
    kabkota: z.string().trim().min(1),
    bahan_id: z.uuid().optional(),
  })
  .strict()
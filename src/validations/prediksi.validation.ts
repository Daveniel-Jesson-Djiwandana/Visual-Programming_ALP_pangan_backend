import { z } from 'zod'

export const prediksiQuery = z
  .object({
    kabkota: z.string().trim().min(1),
    bahan_id: z.uuid(),
    hari: z.coerce.number().int().min(1).max(14).default(7),
  })
  .strict()

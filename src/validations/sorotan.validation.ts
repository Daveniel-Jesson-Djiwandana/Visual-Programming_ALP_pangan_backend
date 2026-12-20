import { z } from 'zod'

export const sorotanQuery = z.object({ kabkota: z.string().trim().min(1) }).strict()

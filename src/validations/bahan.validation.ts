import { z } from 'zod'

export const bahanQuery = z.object({ q: z.string().trim().optional() }).strict()
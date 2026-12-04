import { z } from 'zod'

const email = z.string().trim().toLowerCase().pipe(z.email())

export const registerBody = z
  .object({
    nama: z.string().trim().min(1).max(100),
    email,
    // bcrypt hanya membaca 72 byte pertama
    password: z.string().min(8).max(72),
    kabkotaDefault: z.string().trim().min(1).optional(),
  })
  .strict()

export const loginBody = z
  .object({
    email,
    password: z.string().min(1),
  })
  .strict()

export type RegisterInput = z.infer<typeof registerBody>
export type LoginInput = z.infer<typeof loginBody>

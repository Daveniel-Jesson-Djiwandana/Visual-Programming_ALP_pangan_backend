import { z } from 'zod'

export const estimasiVsAktualQuery = z
  .object({
    dari: z.iso.date().optional(),
    sampai: z.iso.date().optional(),
  })
  .strict()

// periode dalam hari
export const perBahanQuery = z.object({ periode: z.enum(['30', '90', 'semua']).default('30') }).strict()

export type EstimasiVsAktualQuery = z.infer<typeof estimasiVsAktualQuery>
export type PerBahanQuery = z.infer<typeof perBahanQuery>

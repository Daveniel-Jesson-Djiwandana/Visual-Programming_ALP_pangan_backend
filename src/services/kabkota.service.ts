import { prisma } from '../prisma'

export const kabkotaService = {
  list() {
    return prisma.kabkota.findMany({
      orderBy: { urutan: 'asc' },
      select: { kode: true, nama: true },
    })
  },
}
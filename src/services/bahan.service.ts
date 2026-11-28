import { prisma } from '../prisma'

export const bahanService = {
  list(q?: string) {
    return prisma.bahan.findMany({
      where: q ? { nama: { contains: q, mode: 'insensitive' } } : {},
      orderBy: { nama: 'asc' },
      select: { id: true, nama: true, satuan: true, kategori: true },
    })
  },
}
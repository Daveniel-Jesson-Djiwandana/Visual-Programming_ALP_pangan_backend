import { prisma } from '../prisma'

const SUMBER = 'SISKAPERBAPO Disperindag Jawa Timur'

export const hargaService = {
  async latest(kabkota: string) {
    const newest = await prisma.hargaBahan.findFirst({
      where: { kabkota },
      orderBy: { tanggal: 'desc' },
      select: { tanggal: true },
    })
    if (!newest) {
      return { kabkota, tanggal: null, sumber: SUMBER, data: [] }
    }
    const rows = await prisma.hargaBahan.findMany({
      where: { kabkota, tanggal: newest.tanggal },
      include: { bahan: true },
      orderBy: { bahan: { nama: 'asc' } },
    })
    return {
      kabkota,
      tanggal: newest.tanggal.toISOString().slice(0, 10),
      sumber: SUMBER,
      data: rows.map(function toItem(row) {
        return {
          bahanId: row.bahanId,
          nama: row.bahan.nama,
          satuan: row.bahan.satuan,
          kategori: row.bahan.kategori,
          harga: row.harga,
        }
      }),
    }
  },

  async series(kabkota: string, bahanId: string) {
    const rows = await prisma.hargaBahan.findMany({
      where: { kabkota, bahanId },
      orderBy: { tanggal: 'asc' },
    })
    return {
      kabkota,
      bahanId,
      sumber: SUMBER,
      data: rows.map(function toPoint(row) {
        return { tanggal: row.tanggal.toISOString().slice(0, 10), harga: row.harga }
      }),
    }
  },
}
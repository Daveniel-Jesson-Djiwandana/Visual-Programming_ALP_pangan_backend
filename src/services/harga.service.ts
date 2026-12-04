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
    const [bahanList, rows] = await Promise.all([
      prisma.bahan.findMany({
        orderBy: { nama: 'asc' },
        select: { id: true, nama: true, satuan: true, kategori: true },
      }),
      prisma.hargaBahan.findMany({
        where: { kabkota, tanggal: newest.tanggal },
        select: { bahanId: true, harga: true },
      }),
    ])
    const hargaPerBahan = new Map<string, number>()
    for (const row of rows) {
      hargaPerBahan.set(row.bahanId, row.harga)
    }
    // Bahan tanpa harga di tanggal itu tetap dikirim dengan harga null ("Harga belum tersedia").
    return {
      kabkota,
      tanggal: newest.tanggal.toISOString().slice(0, 10),
      sumber: SUMBER,
      data: bahanList.map(function toItem(bahan) {
        return {
          bahanId: bahan.id,
          nama: bahan.nama,
          satuan: bahan.satuan,
          kategori: bahan.kategori,
          harga: hargaPerBahan.get(bahan.id) ?? null,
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
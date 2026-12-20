import type { Prisma } from '@prisma/client'
import { prisma } from '../prisma'
import { geserHari } from './siskaperbapo.service'

const SUMBER = 'SISKAPERBAPO Disperindag Jawa Timur'
const HARI_TOLERANSI = 3

// Harga terakhir tiap bahan di satu daerah. Bahan yang belum masuk di tanggal terbaru (misalnya
// ambil data harian masih berjalan) memakai harganya sampai 3 hari sebelumnya. null = belum ada data.
export async function hargaTerbaru(tx: Prisma.TransactionClient, kabkota: string, sampai?: string) {
  const newest = await tx.hargaBahan.findFirst({
    where: { kabkota, tanggal: sampai ? { lte: new Date(sampai) } : undefined },
    orderBy: { tanggal: 'desc' },
    select: { tanggal: true },
  })
  if (!newest) {
    return null
  }
  const tanggal = newest.tanggal.toISOString().slice(0, 10)
  const rows = await tx.hargaBahan.findMany({
    where: { kabkota, tanggal: { gte: new Date(geserHari(tanggal, -HARI_TOLERANSI)), lte: newest.tanggal } },
    orderBy: { tanggal: 'asc' },
    select: { bahanId: true, harga: true },
  })
  // Urut tanggal naik, jadi harga yang lebih baru menimpa yang lama
  const perBahan = new Map<string, number>()
  for (const row of rows) {
    perBahan.set(row.bahanId, row.harga)
  }
  return { tanggal, perBahan }
}

export const hargaService = {
  async latest(kabkota: string) {
    const [terbaru, bahanList] = await Promise.all([
      hargaTerbaru(prisma, kabkota),
      prisma.bahan.findMany({
        orderBy: { nama: 'asc' },
        select: { id: true, nama: true, satuan: true, kategori: true },
      }),
    ])
    if (!terbaru) {
      return { kabkota, tanggal: null, sumber: SUMBER, data: [] }
    }
    // Bahan tanpa harga tetap dikirim dengan harga null ("Harga belum tersedia").
    return {
      kabkota,
      tanggal: terbaru.tanggal,
      sumber: SUMBER,
      data: bahanList.map(function toItem(bahan) {
        return {
          bahanId: bahan.id,
          nama: bahan.nama,
          satuan: bahan.satuan,
          kategori: bahan.kategori,
          harga: terbaru.perBahan.get(bahan.id) ?? null,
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
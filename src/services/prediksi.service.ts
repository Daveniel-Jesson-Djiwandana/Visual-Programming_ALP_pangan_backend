import { prisma } from '../prisma'
import { prediksiHarga } from '../utils/arima'
import { geserHari } from './siskaperbapo.service'

// Cukup untuk melihat pola mingguan tanpa terpengaruh harga yang terlalu lama
const HARI_LATIH = 120

// Tanggal yang kosong diisi harga hari sebelumnya, karena ARIMA butuh jarak antar titik yang sama.
function isiTanggalKosong(rows: { tanggal: Date; harga: number }[]): number[] {
  const deret: number[] = []
  for (let i = 0; i < rows.length; i++) {
    if (i > 0) {
      const jarak = Math.round((rows[i].tanggal.getTime() - rows[i - 1].tanggal.getTime()) / 86_400_000)
      for (let k = 1; k < jarak; k++) {
        deret.push(rows[i - 1].harga)
      }
    }
    deret.push(rows[i].harga)
  }
  return deret
}

export const prediksiService = {
  async harga(kabkota: string, bahanId: string, hari: number) {
    const rows = await prisma.hargaBahan.findMany({
      where: { kabkota, bahanId },
      orderBy: { tanggal: 'desc' },
      take: HARI_LATIH,
      select: { tanggal: true, harga: true },
    })
    rows.reverse()
    const deret = isiTanggalKosong(rows)
    const tanggalTerakhir = rows.length > 0 ? rows[rows.length - 1].tanggal.toISOString().slice(0, 10) : null
    const hasil = prediksiHarga(deret, hari)
    return {
      kabkota,
      bahanId,
      metode: hasil?.metode ?? null,
      jumlahDataLatih: deret.length,
      mape: hasil?.mape ?? null,
      tanggalTerakhir,
      data: (hasil?.titik ?? []).map(function toPoint(titik, i) {
        return { tanggal: geserHari(tanggalTerakhir!, i + 1), ...titik }
      }),
    }
  },
}

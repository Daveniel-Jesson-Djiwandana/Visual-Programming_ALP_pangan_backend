import { prisma } from '../prisma'
import type { EstimasiVsAktualQuery, PerBahanQuery } from '../validations/statistik.validation'
import { geserHari, hariIniWib } from './siskaperbapo.service'

// Awal hari di WIB, karena tanggal_selesai disimpan dalam UTC
function awalHariWib(iso: string): Date {
  return new Date(`${iso}T00:00:00.000+07:00`)
}

export const statistikService = {
  // dari dan sampai ikut dihitung (inklusif)
  async estimasiVsAktual(userId: string, { dari, sampai }: EstimasiVsAktualQuery) {
    const rows = await prisma.riwayat.findMany({
      where: {
        userId,
        tanggalSelesai: {
          gte: dari ? awalHariWib(dari) : undefined,
          lt: sampai ? awalHariWib(geserHari(sampai, 1)) : undefined,
        },
      },
      orderBy: { tanggalSelesai: 'asc' },
      include: { kabkotaRef: { select: { nama: true } } },
    })
    return {
      data: rows.map(function toPoint(row) {
        return {
          riwayatId: row.id,
          tanggalSelesai: row.tanggalSelesai.toISOString(),
          namaKabkota: row.kabkotaRef.nama,
          totalEstimasi: row.totalEstimasi,
          totalSebenarnya: row.totalSebenarnya,
          selisih: row.totalSebenarnya - row.totalEstimasi,
        }
      }),
    }
  },

  // Kontribusi = (harga sebenarnya - harga estimasi) x jumlah, dijumlah per bahan
  async perBahan(userId: string, { periode }: PerBahanQuery) {
    const sejak = periode === 'semua' ? undefined : awalHariWib(geserHari(hariIniWib(), 1 - Number(periode)))
    const items = await prisma.itemRiwayat.findMany({
      where: {
        riwayat: { userId, tanggalSelesai: { gte: sejak } },
        // Tanpa estimasi (0 = harga belum tersedia) selisihnya tidak bermakna
        hargaEstimasi: { gt: 0 },
      },
      orderBy: { riwayat: { tanggalSelesai: 'asc' } },
    })

    const perBahan = new Map<
      string,
      { bahanId: string; namaBahan: string; satuan: string; kontribusi: number; jumlahBelanja: number }
    >()
    for (const item of items) {
      const lama = perBahan.get(item.bahanId)
      perBahan.set(item.bahanId, {
        bahanId: item.bahanId,
        namaBahan: item.namaBahan,
        satuan: item.satuan,
        kontribusi: (lama?.kontribusi ?? 0) + (item.hargaSebenarnya - item.hargaEstimasi) * item.jumlah,
        jumlahBelanja: (lama?.jumlahBelanja ?? 0) + 1,
      })
    }
    return {
      periode,
      data: [...perBahan.values()]
        .map(function bulatkan(row) {
          return { ...row, kontribusi: Math.round(row.kontribusi) }
        })
        .sort(function palingNaikDulu(a, b) {
          return b.kontribusi - a.kontribusi
        }),
    }
  },
}

import { prisma } from '../prisma'
import { hargaTerbaru } from './harga.service'
import { geserHari } from './siskaperbapo.service'

const HARI_PEMBANDING = 7
const AMBANG_PERSEN = 5

// Kalau harga tidak berubah berhari-hari, dicari mundur paling jauh 14 hari
const HARI_CARI_HARIAN = 14

type TitikHarga = { bahanId: string; tanggal: string; harga: number }

// Perubahan persen terbesar dalam satu hari, di tanggal terbaru yang harganya berubah.
// Hanya membandingkan dengan tepat satu hari sebelumnya, jadi tanggal yang bolong dilewati.
export function perubahanHarianTerbesar(rows: TitikHarga[]) {
  const harga = new Map<string, number>()
  for (const row of rows) {
    harga.set(`${row.bahanId} ${row.tanggal}`, row.harga)
  }
  let terbesar = null
  for (const row of rows) {
    const tanggalPembanding = geserHari(row.tanggal, -1)
    const lama = harga.get(`${row.bahanId} ${tanggalPembanding}`)
    if (!lama || lama === row.harga) {
      continue
    }
    const persen = ((row.harga - lama) / lama) * 100
    if (
      !terbesar ||
      row.tanggal > terbesar.tanggal ||
      (row.tanggal === terbesar.tanggal && Math.abs(persen) > Math.abs(terbesar.persen))
    ) {
      terbesar = { ...row, tanggalPembanding, hargaPembanding: lama, persen }
    }
  }
  return terbesar
}

export const sorotanService = {
  // Bahan dengan perubahan harga terbesar dalam sehari, untuk berita utama di Beranda
  async harian(kabkota: string) {
    const terbaru = await prisma.hargaBahan.findFirst({
      where: { kabkota },
      orderBy: { tanggal: 'desc' },
      select: { tanggal: true },
    })
    const kosong = { kabkota, tanggal: null, tanggalPembanding: null, item: null }
    if (!terbaru) {
      return kosong
    }
    const akhir = terbaru.tanggal.toISOString().slice(0, 10)
    const rows = await prisma.hargaBahan.findMany({
      where: { kabkota, tanggal: { gte: new Date(geserHari(akhir, -HARI_CARI_HARIAN)) } },
      select: { bahanId: true, tanggal: true, harga: true },
    })
    const terbesar = perubahanHarianTerbesar(
      rows.map(function toTitik(row) {
        return { ...row, tanggal: row.tanggal.toISOString().slice(0, 10) }
      }),
    )
    if (!terbesar) {
      return kosong
    }
    const bahan = await prisma.bahan.findUniqueOrThrow({
      where: { id: terbesar.bahanId },
      select: { nama: true, satuan: true },
    })
    return {
      kabkota,
      tanggal: terbesar.tanggal,
      tanggalPembanding: terbesar.tanggalPembanding,
      item: {
        bahanId: terbesar.bahanId,
        nama: bahan.nama,
        satuan: bahan.satuan,
        hargaTerbaru: terbesar.harga,
        hargaPembanding: terbesar.hargaPembanding,
        persen: Math.round(terbesar.persen * 100) / 100,
      },
    }
  },

  // Harga terbaru dibanding 7 hari sebelumnya (atau tanggal terdekat sebelum itu kalau kosong)
  async list(kabkota: string) {
    const terbaru = await hargaTerbaru(prisma, kabkota)
    const pembanding = terbaru
      ? await hargaTerbaru(prisma, kabkota, geserHari(terbaru.tanggal, -HARI_PEMBANDING))
      : null
    const tanggal = {
      kabkota,
      tanggalTerbaru: terbaru?.tanggal ?? null,
      tanggalPembanding: pembanding?.tanggal ?? null,
    }
    if (!terbaru || !pembanding) {
      return { ...tanggal, naik: [], turun: [] }
    }
    const bahanList = await prisma.bahan.findMany({ select: { id: true, nama: true, satuan: true } })

    const berubah = []
    for (const bahan of bahanList) {
      const baru = terbaru.perBahan.get(bahan.id)
      const lama = pembanding.perBahan.get(bahan.id)
      if (!baru || !lama) {
        continue
      }
      const persen = ((baru - lama) / lama) * 100
      if (Math.abs(persen) >= AMBANG_PERSEN) {
        berubah.push({
          bahanId: bahan.id,
          nama: bahan.nama,
          satuan: bahan.satuan,
          hargaTerbaru: baru,
          hargaPembanding: lama,
          persen: Math.round(persen * 100) / 100,
        })
      }
    }
    berubah.sort(function terbesarDulu(a, b) {
      return b.persen - a.persen
    })
    return {
      ...tanggal,
      naik: berubah.filter(function naik(item) {
        return item.persen > 0
      }),
      turun: berubah
        .filter(function turun(item) {
          return item.persen < 0
        })
        .reverse(),
    }
  },
}

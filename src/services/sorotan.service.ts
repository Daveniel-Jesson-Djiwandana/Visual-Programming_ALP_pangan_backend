import { prisma } from '../prisma'
import { hargaTerbaru } from './harga.service'
import { geserHari } from './siskaperbapo.service'

const HARI_PEMBANDING = 7
const AMBANG_PERSEN = 5

export const sorotanService = {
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

import cron from 'node-cron'
import { prisma } from '../prisma'
import { ambilHargaHarian, geserHari, hariIniWib, keDate } from '../services/siskaperbapo.service'

// Jam 12.00 WIB untuk harga hari itu, lalu 00.00 WIB untuk melengkapi hari yang baru selesai.
// Jam 00.00 harga hari baru masih kosong di sumber, jadi tercatat gagal di log. Itu normal.
const JADWAL = '0 0,12 * * *'
// Mundur 30 hari supaya hari yang terlewat (server mati) ikut terisi. Hari lama yang sudah ada dilewati.
const HARI_MUNDUR = 30

let sedangJalan = false

async function jalankan(): Promise<void> {
  if (sedangJalan) {
    return
  }
  sedangJalan = true
  try {
    const hasil = await ambilHargaHarian(HARI_MUNDUR)
    console.log(`[cron harga] berhasil ${hasil.berhasil}, gagal ${hasil.gagal}`)
  } catch (error) {
    console.error('[cron harga] gagal', error)
  } finally {
    sedangJalan = false
  }
}

// Kalau server mati saat jadwal kemarin, data dikejar begitu server menyala.
async function kejarKalauTertinggal(): Promise<void> {
  try {
    const kemarin = keDate(geserHari(hariIniWib(), -1))
    const jumlahBahan = await prisma.bahan.count()
    const tersimpan = await prisma.hargaJatimHarian.count({ where: { tanggal: kemarin } })
    if (jumlahBahan === 0 || tersimpan < jumlahBahan) {
      await jalankan()
    }
  } catch (error) {
    console.error('[cron harga] gagal mengecek data terbaru', error)
  }
}

export function mulaiCronHarga(): void {
  cron.schedule(JADWAL, jalankan, { timezone: 'Asia/Jakarta' })
  console.log(`[cron harga] terjadwal "${JADWAL}" WIB`)
  void kejarKalauTertinggal()
}

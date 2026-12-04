import 'dotenv/config'
import { prisma } from '../src/prisma'
import { hargaService } from '../src/services/harga.service'
import { riwayatService } from '../src/services/riwayat.service'

// Data contoh untuk menguji GET /api/riwayat sebelum endpoint Selesai belanja tersedia.
const EMAIL_DEMO = 'demo@contoh.local'
const KABKOTA = 'surabayakota'

async function main(): Promise<void> {
  // Setelah migrasi auth (passwordHash) masuk, tambahkan passwordHash di create.
  const user = await prisma.user.upsert({
    where: { email: EMAIL_DEMO },
    update: {},
    create: { nama: 'Pengguna Demo', email: EMAIL_DEMO, kabkotaDefault: KABKOTA },
  })

  const sudahAda = await prisma.riwayat.count({ where: { userId: user.id } })
  if (sudahAda > 0) {
    console.log(`User demo sudah punya ${sudahAda} riwayat, tidak menambah lagi.`)
    console.log(`X-User-Id: ${user.id}`)
    return
  }

  const harga = await hargaService.latest(KABKOTA)
  const tersedia = harga.data.filter(function punyaHarga(item) {
    return item.harga !== null
  })
  if (tersedia.length < 4) {
    throw new Error(`Harga ${KABKOTA} belum cukup. Jalankan pnpm seed dulu.`)
  }

  await riwayatService.create(user.id, {
    kabkota: KABKOTA,
    items: [
      { bahanId: tersedia[0].bahanId, jumlah: 2, hargaEstimasi: tersedia[0].harga!, hargaSebenarnya: tersedia[0].harga! + 1000 },
      { bahanId: tersedia[1].bahanId, jumlah: 1.5, hargaEstimasi: tersedia[1].harga!, hargaSebenarnya: tersedia[1].harga! - 500 },
    ],
  })
  await riwayatService.create(user.id, {
    kabkota: KABKOTA,
    items: [
      { bahanId: tersedia[2].bahanId, jumlah: 1, hargaEstimasi: tersedia[2].harga!, hargaSebenarnya: tersedia[2].harga! },
      { bahanId: tersedia[3].bahanId, jumlah: 3, hargaEstimasi: tersedia[3].harga!, hargaSebenarnya: tersedia[3].harga! + 2000 },
    ],
  })

  console.log('2 riwayat contoh dibuat.')
  console.log(`X-User-Id: ${user.id}`)
}

main()
  .catch(function onError(err) {
    console.error(err)
    process.exitCode = 1
  })
  .finally(async function onFinish() {
    await prisma.$disconnect()
  })

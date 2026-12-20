import 'dotenv/config'
import { prisma } from '../src/prisma'
import { ambilHargaHarian } from '../src/services/siskaperbapo.service'

// 45 hari, karena prediksi butuh minimal 30 data
ambilHargaHarian(Number(process.env.JUMLAH_HARI ?? 45))
  .catch(function onError(err) {
    console.error(err)
    process.exitCode = 1
  })
  .finally(async function onFinish() {
    await prisma.$disconnect()
  })

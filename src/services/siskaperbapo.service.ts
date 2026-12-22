import { prisma } from '../prisma'

const BASE_URL = 'https://siskaperbapo.jatimprov.go.id/home2/getDataMap'
const USER_AGENT = 'HargaPanganKelompok9/1.0 (tugas kuliah Visual Programming)'
const JEDA_MS = 2000
const MAKS_COBA = 3
const JUMLAH_DAERAH = 38

type Komoditas = { kode: number; nama: string; satuan: string; kategori: string }

type DaerahApi = { no: number; code: string; nama: string; hrg: number | null }

type ResponApi = {
  tanggal: string
  komoditas_id: number
  avg: number
  data: Record<string, DaerahApi>
}

const KOMODITAS: Komoditas[] = [
  { kode: 2, nama: 'Beras Premium', satuan: 'kg', kategori: 'Beras' },
  { kode: 4, nama: 'Beras Medium', satuan: 'kg', kategori: 'Beras' },
  { kode: 7, nama: 'Gula Kristal Putih', satuan: 'kg', kategori: 'Gula' },
  { kode: 10, nama: 'Minyak Goreng Curah', satuan: 'kg', kategori: 'Minyak Goreng' },
  { kode: 12, nama: 'Daging Sapi Paha Belakang', satuan: 'kg', kategori: 'Daging' },
  { kode: 13, nama: 'Daging Ayam Ras', satuan: 'kg', kategori: 'Daging' },
  { kode: 14, nama: 'Daging Ayam Kampung', satuan: 'ekor', kategori: 'Daging' },
  { kode: 16, nama: 'Telur Ayam Ras', satuan: 'kg', kategori: 'Telur' },
  { kode: 17, nama: 'Telur Ayam Kampung', satuan: 'kg', kategori: 'Telur' },
  { kode: 20, nama: 'Susu Kental Manis Bendera 370 gr', satuan: 'kaleng', kategori: 'Susu' },
  { kode: 21, nama: 'Susu Kental Manis Indomilk 370 gr', satuan: 'kaleng', kategori: 'Susu' },
  { kode: 23, nama: 'Susu Bubuk Bendera 400 gr', satuan: 'dos', kategori: 'Susu' },
  { kode: 24, nama: 'Susu Bubuk Indomilk 400 gr', satuan: 'dos', kategori: 'Susu' },
  { kode: 25, nama: 'Jagung Pipilan Kering', satuan: 'kg', kategori: 'Serealia' },
  { kode: 27, nama: 'Garam Beryodium Bata', satuan: 'buah', kategori: 'Garam' },
  { kode: 28, nama: 'Garam Beryodium Halus', satuan: 'kg', kategori: 'Garam' },
  { kode: 30, nama: 'Tepung Terigu', satuan: 'kg', kategori: 'Tepung' },
  { kode: 32, nama: 'Kacang Kedelai Impor', satuan: 'kg', kategori: 'Kacang-kacangan' },
  { kode: 33, nama: 'Kacang Kedelai Lokal', satuan: 'kg', kategori: 'Kacang-kacangan' },
  { kode: 35, nama: 'Indomie Rasa Kari Ayam', satuan: 'bungkus', kategori: 'Mi Instan' },
  { kode: 37, nama: 'Cabe Merah Keriting', satuan: 'kg', kategori: 'Bumbu' },
  { kode: 38, nama: 'Cabe Merah Besar', satuan: 'kg', kategori: 'Bumbu' },
  { kode: 39, nama: 'Bawang Merah', satuan: 'kg', kategori: 'Bumbu' },
  { kode: 40, nama: 'Ikan Asin Teri', satuan: 'kg', kategori: 'Ikan' },
  { kode: 41, nama: 'Kacang Hijau', satuan: 'kg', kategori: 'Kacang-kacangan' },
  { kode: 42, nama: 'Kacang Tanah', satuan: 'kg', kategori: 'Kacang-kacangan' },
  { kode: 43, nama: 'Ketela Pohon', satuan: 'kg', kategori: 'Umbi' },
  { kode: 44, nama: 'Kol/Kubis', satuan: 'kg', kategori: 'Sayuran' },
  { kode: 45, nama: 'Kentang', satuan: 'kg', kategori: 'Sayuran' },
  { kode: 46, nama: 'Tomat', satuan: 'kg', kategori: 'Sayuran' },
  { kode: 47, nama: 'Wortel', satuan: 'kg', kategori: 'Sayuran' },
  { kode: 48, nama: 'Buncis', satuan: 'kg', kategori: 'Sayuran' },
  { kode: 49, nama: 'Bawang Putih', satuan: 'kg', kategori: 'Bumbu' },
  { kode: 50, nama: 'Cabe Rawit Merah', satuan: 'kg', kategori: 'Bumbu' },
  { kode: 58, nama: 'Ikan Bandeng', satuan: 'kg', kategori: 'Ikan' },
  { kode: 59, nama: 'Ikan Kembung', satuan: 'kg', kategori: 'Ikan' },
  { kode: 60, nama: 'Ikan Tongkol', satuan: 'kg', kategori: 'Ikan' },
  { kode: 61, nama: 'Ikan Tuna', satuan: 'kg', kategori: 'Ikan' },
  { kode: 62, nama: 'Ikan Cakalang', satuan: 'kg', kategori: 'Ikan' },
]

const NAMA_BULAN = [
  'januari', 'februari', 'maret', 'april', 'mei', 'juni',
  'juli', 'agustus', 'september', 'oktober', 'november', 'desember',
]

function tidur(ms: number): Promise<void> {
  return new Promise(function (selesai) {
    setTimeout(selesai, ms)
  })
}

// Tanggal hari ini di WIB, format YYYY-MM-DD
export function hariIniWib(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' })
}

export function geserHari(iso: string, selisih: number): string {
  const d = new Date(`${iso}T00:00:00.000Z`)
  d.setUTCDate(d.getUTCDate() + selisih)
  return d.toISOString().slice(0, 10)
}

export function keDate(iso: string): Date {
  return new Date(`${iso}T00:00:00.000Z`)
}

// Sumber pernah mengirim "2026-11-28 14:15:33", sekarang "Hari Selasa, Tanggal 22 Desember 2026".
export function tanggalCocok(teks: string, iso: string): boolean {
  if (teks.startsWith(iso)) {
    return true
  }
  const [tahun, bulan, hari] = iso.split('-').map(Number)
  const cocok = teks.match(/(\d{1,2}) ([a-z]+) (\d{4})$/i)
  if (!cocok) {
    return false
  }
  // Sumber menulis November sebagai "Nopember".
  const namaBulan = cocok[2].toLowerCase().replace('nopember', 'november')
  return Number(cocok[1]) === hari && namaBulan === NAMA_BULAN[bulan - 1] && Number(cocok[3]) === tahun
}

async function ambilData(tanggal: string, kode: number): Promise<ResponApi> {
  const url = `${BASE_URL}?tanggal=${tanggal}&komoditas=${kode}`
  let galatTerakhir: unknown = null

  for (let percobaan = 1; percobaan <= MAKS_COBA; percobaan++) {
    try {
      const res = await fetch(url, {
        headers: {
          Accept: 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
          Referer: 'https://siskaperbapo.jatimprov.go.id/',
          'User-Agent': USER_AGENT,
        },
      })
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`)
      }
      const json = (await res.json()) as ResponApi
      if (!json.data || Object.keys(json.data).length === 0) {
        throw new Error('data kosong')
      }
      return json
    } catch (err) {
      galatTerakhir = err
      if (percobaan < MAKS_COBA) {
        await tidur(JEDA_MS * percobaan * 2)
      }
    }
  }
  throw galatTerakhir
}

async function isiKabkota(daerah: DaerahApi[]): Promise<void> {
  for (const d of daerah) {
    await prisma.kabkota.upsert({
      where: { kode: d.code },
      update: { nama: d.nama, urutan: d.no },
      create: { kode: d.code, nama: d.nama, urutan: d.no },
    })
  }
  console.log(`Kabkota: ${daerah.length} daerah tersimpan`)
}

async function isiBahan(): Promise<Map<number, string>> {
  const peta = new Map<number, string>()
  for (const k of KOMODITAS) {
    const bahan = await prisma.bahan.upsert({
      where: { kodeKomoditas: k.kode },
      update: { nama: k.nama, satuan: k.satuan, kategori: k.kategori },
      create: { kodeKomoditas: k.kode, nama: k.nama, satuan: k.satuan, kategori: k.kategori },
    })
    peta.set(k.kode, bahan.id)
  }
  console.log(`Bahan: ${KOMODITAS.length} komoditas tersimpan`)
  return peta
}

async function simpanHari(bahanId: string, tanggal: string, json: ResponApi): Promise<void> {
  const tgl = keDate(tanggal)
  const daftar = Object.values(json.data).filter(function (d) {
    return typeof d.hrg === 'number' && d.hrg > 0
  })
  if (daftar.length === 0) {
    throw new Error('semua harga kosong')
  }

  const semuaHarga = daftar.map(function (d) {
    return Math.round(d.hrg as number)
  })
  const min = Math.min(...semuaHarga)
  const max = Math.max(...semuaHarga)
  const rata = semuaHarga.reduce(function (a, b) {
    return a + b
  }, 0) / semuaHarga.length
  const avg = typeof json.avg === 'number' && json.avg > 0 ? json.avg : rata

  await prisma.$transaction([
    ...daftar.map(function (d) {
      const harga = Math.round(d.hrg as number)
      return prisma.hargaBahan.upsert({
        where: { bahanId_kabkota_tanggal: { bahanId, kabkota: d.code, tanggal: tgl } },
        update: { harga },
        create: { bahanId, kabkota: d.code, tanggal: tgl, harga },
      })
    }),
    prisma.hargaJatimHarian.upsert({
      where: { bahanId_tanggal: { bahanId, tanggal: tgl } },
      update: { avg, min, max },
      create: { bahanId, tanggal: tgl, avg, min, max },
    }),
  ])
}

async function sudahAda(bahanId: string, tanggal: string): Promise<boolean> {
  const baris = await prisma.hargaJatimHarian.findUnique({
    where: { bahanId_tanggal: { bahanId, tanggal: keDate(tanggal) } },
  })
  return baris !== null
}

// jumlahHari termasuk hari ini. 30 = hari ini + 29 hari ke belakang.
export async function ambilHargaHarian(jumlahHari: number): Promise<{ berhasil: number; gagal: number }> {
  const hariIni = hariIniWib()
  console.log(`Mulai ambil data: ${jumlahHari} hari, dari ${hariIni} mundur`)

  // Lewat tengah malam data hari ini bisa belum ada, jadi daftar daerah diambil dari kemarin.
  const awal = await ambilData(hariIni, 4).catch(function pakaiKemarin() {
    return ambilData(geserHari(hariIni, -1), 4)
  })
  const daerah = Object.values(awal.data)
  if (daerah.length !== JUMLAH_DAERAH) {
    console.warn(`PERINGATAN: daerah ${daerah.length}, bukan ${JUMLAH_DAERAH}`)
  }
  await isiKabkota(daerah)
  const bahanIdPerKode = await isiBahan()

  let berhasil = 0
  let dilewati = 0
  const gagal: string[] = []

  for (let i = 0; i < jumlahHari; i++) {
    const tanggal = geserHari(hariIni, -i)

    for (let n = 0; n < KOMODITAS.length; n++) {
      const k = KOMODITAS[n]
      const bahanId = bahanIdPerKode.get(k.kode) as string
      const label = `[hari ${i + 1}/${jumlahHari} ${tanggal}] ${n + 1}/${KOMODITAS.length} ${k.nama}`

      // 3 hari terakhir diambil ulang karena sumber masih bisa melengkapi atau mengubahnya.
      // Hari yang lebih lama dilewati kalau sudah tersimpan.
      if (i > 2 && (await sudahAda(bahanId, tanggal))) {
        dilewati++
        continue
      }

      try {
        const json = await ambilData(tanggal, k.kode)
        if (json.komoditas_id !== k.kode) {
          throw new Error(`id komoditas tidak cocok (${json.komoditas_id})`)
        }
        if (!tanggalCocok(String(json.tanggal), tanggal)) {
          throw new Error(`tanggal respons berbeda (${json.tanggal})`)
        }
        await simpanHari(bahanId, tanggal, json)
        berhasil++
        console.log(`${label} ok`)
      } catch (err) {
        const pesan = err instanceof Error ? err.message : String(err)
        gagal.push(`${tanggal} ${k.nama}: ${pesan}`)
        console.error(`${label} GAGAL: ${pesan}`)
      }

      await tidur(JEDA_MS)
    }
  }

  console.log('--- Selesai ---')
  console.log(`Berhasil: ${berhasil}, dilewati: ${dilewati}, gagal: ${gagal.length}`)
  if (gagal.length > 0) {
    console.log('Yang gagal (jalankan ulang skrip untuk mencoba lagi):')
    for (const g of gagal) {
      console.log(`- ${g}`)
    }
  }
  return { berhasil, gagal: gagal.length }
}

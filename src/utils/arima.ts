import ARIMA from 'arima'

// [p, d, q, P, D, Q, s]. s = 7 berarti pola mingguan (SARIMA), s = 0 berarti ARIMA biasa.
type Spek = [number, number, number, number, number, number, number]

const KANDIDAT: Spek[] = [
  [0, 1, 0, 0, 0, 0, 0],
  [0, 1, 1, 0, 0, 0, 0],
  [1, 1, 0, 0, 0, 0, 0],
  [1, 1, 1, 0, 0, 0, 0],
  [0, 1, 1, 0, 0, 1, 7],
  [1, 1, 0, 1, 0, 0, 7],
  [0, 1, 1, 0, 1, 1, 7],
]

export const MIN_DATA = 30
// Titik awal uji mundur, dihitung dari akhir deret
const MUNDUR_UJI = [7, 10, 13, 16]
// Nilai z untuk rentang 95%
const Z_95 = 1.96

type Ramalan = { nilai: number[]; simpangan: number[] }

export type HasilPrediksi = {
  metode: string
  mape: number
  titik: { prediksi: number; bawah: number; atas: number }[]
}

export function namaModel([p, d, q, P, D, Q, s]: Spek): string {
  return s === 0 ? `ARIMA(${p},${d},${q})` : `SARIMA(${p},${d},${q})(${P},${D},${Q})${s}`
}

// ARIMA(0,1,0) = random walk: ramalannya harga terakhir, simpangan membesar sebanding akar hari.
// Dihitung sendiri karena library mengembalikan angka salah untuk p = q = 0.
function randomWalk(deret: number[], hari: number): Ramalan {
  let jumlahKuadrat = 0
  for (let i = 1; i < deret.length; i++) {
    jumlahKuadrat += (deret[i] - deret[i - 1]) ** 2
  }
  const sigma = Math.sqrt(jumlahKuadrat / (deret.length - 1))
  const nilai: number[] = []
  const simpangan: number[] = []
  for (let h = 1; h <= hari; h++) {
    nilai.push(deret[deret.length - 1])
    simpangan.push(sigma * Math.sqrt(h))
  }
  return { nilai, simpangan }
}

// null kalau model gagal dilatih atau hasilnya tidak masuk akal (lebih dari 2x atau kurang dari setengah harga terakhir)
function ramal(deret: number[], spek: Spek, hari: number): Ramalan | null {
  const [p, d, q, P, D, Q, s] = spek
  if (p === 0 && q === 0) {
    return randomWalk(deret, hari)
  }
  const model = new ARIMA({ p, d, q, P, D, Q, s, verbose: false })
  try {
    const [nilai, varians] = model.train(deret).predict(hari)
    const terakhir = deret[deret.length - 1]
    const wajar = nilai.every(function dalamBatas(n, i) {
      return n > terakhir / 2 && n < terakhir * 2 && varians[i] >= 0
    })
    return wajar ? { nilai, simpangan: varians.map(Math.sqrt) } : null
  } catch {
    return null
  } finally {
    model.destroy()
  }
}

// Rata-rata persen meleset kalau model dipakai meramal hari-hari yang jawabannya sudah diketahui
function ujiMundur(deret: number[], spek: Spek): number | null {
  let total = 0
  let jumlah = 0
  for (const mundur of MUNDUR_UJI) {
    const latih = deret.slice(0, deret.length - mundur)
    const asli = deret.slice(deret.length - mundur, deret.length - mundur + 7)
    const hasil = ramal(latih, spek, asli.length)
    if (!hasil) {
      return null
    }
    for (let i = 0; i < asli.length; i++) {
      total += Math.abs(hasil.nilai[i] - asli[i]) / asli[i]
      jumlah++
    }
  }
  return (total / jumlah) * 100
}

// Semua kandidat diuji mundur, lalu yang paling kecil melesetnya dipakai untuk meramal ke depan.
export function prediksiHarga(deret: number[], hari: number): HasilPrediksi | null {
  if (deret.length < MIN_DATA) {
    return null
  }
  let terbaik: { spek: Spek; mape: number; ramalan: Ramalan } | null = null
  for (const spek of KANDIDAT) {
    // Sudah tepat (harga tidak pernah berubah), tidak perlu mencoba model lain
    if (terbaik?.mape === 0) {
      break
    }
    const mape = ujiMundur(deret, spek)
    if (mape === null || (terbaik && mape >= terbaik.mape)) {
      continue
    }
    const ramalan = ramal(deret, spek, hari)
    if (ramalan) {
      terbaik = { spek, mape, ramalan }
    }
  }
  if (!terbaik) {
    return null
  }
  const { nilai, simpangan } = terbaik.ramalan
  return {
    metode: namaModel(terbaik.spek),
    mape: Math.round(terbaik.mape * 100) / 100,
    titik: nilai.map(function toTitik(n, i) {
      return {
        prediksi: Math.round(n),
        bawah: Math.max(0, Math.round(n - Z_95 * simpangan[i])),
        atas: Math.round(n + Z_95 * simpangan[i]),
      }
    }),
  }
}

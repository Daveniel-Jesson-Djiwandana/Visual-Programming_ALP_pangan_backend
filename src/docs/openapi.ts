import { z } from 'zod'
import { loginBody, registerBody } from '../validations/auth.validation'
import { bahanQuery } from '../validations/bahan.validation'
import { hargaQuery } from '../validations/harga.validation'
import {
  addItemBody,
  itemIdParam,
  selesaiBody,
  updateItemBody,
  updateKeranjangBody,
} from '../validations/keranjang.validation'
import { prediksiQuery } from '../validations/prediksi.validation'
import { riwayatIdParam } from '../validations/riwayat.validation'
import { sorotanQuery } from '../validations/sorotan.validation'
import { estimasiVsAktualQuery, perBahanQuery } from '../validations/statistik.validation'

// Isi halaman /docs. Aturan parameter dan body diambil dari skema Zod yang dipakai controller,
// jadi batasnya selalu sama dengan validasi yang sebenarnya.

type Skema = { properties?: Record<string, object>; required?: string[] }

function keSkema(skema: z.ZodType): Skema {
  const { $schema, ...hasil } = z.toJSONSchema(skema, { target: 'openapi-3.0' })
  // Field yang punya nilai default tidak wajib dikirim, jadi daftar wajib diambil dari sisi input.
  const { required } = z.toJSONSchema(skema, { target: 'openapi-3.0', io: 'input', unrepresentable: 'any' })
  return { ...hasil, required } as Skema
}

function keParameter(tempat: 'query' | 'path', skema: z.ZodType, keterangan: Record<string, string>) {
  const { properties = {}, required = [] } = keSkema(skema)
  return Object.entries(properties).map(function toParameter([name, schema]) {
    return { name, in: tempat, required: required.includes(name), description: keterangan[name], schema }
  })
}

function isiJson(schema: object, example?: unknown) {
  return { 'application/json': { schema, example } }
}

function sukses(description: string, example: unknown) {
  return { description, content: isiJson({ type: Array.isArray(example) ? 'array' : 'object' }, example) }
}

function gagal(description: string, error: string) {
  return { description, content: isiJson({ $ref: '#/components/schemas/Error' }, { error }) }
}

function body(skema: z.ZodType, example: unknown) {
  return { required: true, content: isiJson(keSkema(skema), example) }
}

const ID_BAHAN = 'f5ad3488-e3cc-40c1-ad32-797ea6993135'
const ID_RIWAYAT = '5c1c7a52-0d1b-4b43-8f58-5d8f0f5f9a10'
const SUMBER = 'SISKAPERBAPO Disperindag Jawa Timur'
const KET_KABKOTA = 'kode dari GET /kabkota, contoh: surabayakota'
const KET_BAHAN = 'id dari GET /bahan'

const butuhLogin = [{ bearerAuth: [] }]
const queryTidakValid = gagal('Parameter tidak valid', 'Invalid query parameters')
const belumLogin = gagal('Belum login, atau token salah atau kedaluwarsa', 'Unauthorized')
const belumAdaDraft = gagal('Belum ada keranjang draft', 'Not found')

const contohUser = {
  id: '0b0f6c0e-58a4-4d0c-9a53-0f3f3b0a7c11',
  nama: 'Budi',
  email: 'budi@contoh.local',
  kabkotaDefault: 'surabayakota',
}

const contohKeranjang = {
  id: 'e1a0a4b7-6a3a-4a39-9d0e-2c1f1f6d7b20',
  kabkota: 'surabayakota',
  namaKabkota: 'Kota Surabaya',
  status: 'draft',
  tanggalRencana: '2026-12-20',
  totalEstimasi: 25290,
  items: [
    {
      id: '9b7d9c2e-3f0f-4a55-8a3e-6f0f3f1f2d30',
      bahanId: ID_BAHAN,
      namaBahan: 'Beras Medium',
      satuan: 'kg',
      jumlah: 2,
      hargaEstimasi: 12645,
      subtotal: 25290,
    },
  ],
}

const ringkasanRiwayat = {
  id: ID_RIWAYAT,
  tanggalSelesai: '2026-12-20T09:15:00.000Z',
  kabkota: 'surabayakota',
  namaKabkota: 'Kota Surabaya',
  totalEstimasi: 25290,
  totalSebenarnya: 26000,
  selisih: 710,
}

const contohRiwayat = {
  ...ringkasanRiwayat,
  items: [
    {
      id: 'c3f0b7de-7f0c-4a0e-b1c6-1f0e5a4d3c40',
      bahanId: ID_BAHAN,
      namaBahan: 'Beras Medium',
      satuan: 'kg',
      jumlah: 2,
      hargaEstimasi: 12645,
      hargaSebenarnya: 13000,
    },
  ],
}

export const openapi = {
  openapi: '3.0.3',
  info: {
    title: 'Pangan Jatim API',
    version: '1.0.0',
    description: [
      'Harga bahan pokok Jawa Timur, prediksi harga, keranjang, dan riwayat belanja.',
      '',
      '**Cara mencoba endpoint yang butuh login:** jalankan `POST /auth/login`, salin `accessToken`, lalu klik **Authorize**. Token berlaku 7 hari.',
      '',
      'Harga dalam rupiah. Semua error berbentuk `{ "error": "pesan" }`. Status `500` bisa muncul di semua endpoint.',
      '',
      'Data harga diambil otomatis dari SISKAPERBAPO setiap hari pukul 12.00 dan 00.00 WIB selama server menyala.',
    ].join('\n'),
  },
  servers: [{ url: '/api' }],
  tags: [
    { name: 'Auth' },
    { name: 'Harga', description: 'Daerah, bahan, harga, dan sorotan. Tidak butuh login.' },
    {
      name: 'Prediksi',
      description:
        'Tujuh model ARIMA dan SARIMA diuji mundur pada data yang sudah ada. Model dengan MAPE terkecil dipakai untuk meramal.',
    },
    { name: 'Keranjang', description: 'Tiap user punya satu keranjang draft.' },
    { name: 'Riwayat', description: 'Hanya bisa dibaca. Dibuat lewat POST /keranjang/selesai.' },
    { name: 'Statistik', description: 'Dihitung dari riwayat belanja user yang login.' },
  ],
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
    schemas: {
      Error: { type: 'object', required: ['error'], properties: { error: { type: 'string' } } },
    },
  },
  paths: {
    '/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Membuat akun',
        description: 'Tidak mengembalikan token, jadi lanjutkan dengan login.',
        requestBody: body(registerBody, {
          nama: 'Budi',
          email: 'budi@contoh.local',
          password: 'minimal 8 karakter',
          kabkotaDefault: 'surabayakota',
        }),
        responses: {
          201: sukses('Akun dibuat', contohUser),
          400: gagal('Body tidak valid, atau `Unknown kabkota`', 'Invalid request body'),
          409: gagal('Email sudah dipakai', 'Email already registered'),
        },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Login dan mendapat token',
        requestBody: body(loginBody, { email: 'budi@contoh.local', password: 'minimal 8 karakter' }),
        responses: {
          200: sukses('Login berhasil', { accessToken: '<token JWT>' }),
          400: gagal('Body tidak valid', 'Invalid request body'),
          401: gagal('Email atau password salah', 'Invalid email or password'),
        },
      },
    },
    '/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Data user yang login',
        security: butuhLogin,
        responses: { 200: sukses('Data user', contohUser), 401: belumLogin },
      },
    },
    '/kabkota': {
      get: {
        tags: ['Harga'],
        summary: 'Daftar kabupaten dan kota',
        responses: { 200: sukses('Daftar daerah', [{ kode: 'surabayakota', nama: 'Kota Surabaya' }]) },
      },
    },
    '/bahan': {
      get: {
        tags: ['Harga'],
        summary: 'Daftar bahan',
        parameters: keParameter('query', bahanQuery, { q: 'Potongan nama bahan, contoh: beras' }),
        responses: {
          200: sukses('Daftar bahan, urut nama', [
            { id: ID_BAHAN, nama: 'Beras Medium', satuan: 'kg', kategori: 'Beras' },
          ]),
          400: queryTidakValid,
        },
      },
    },
    '/harga': {
      get: {
        tags: ['Harga'],
        summary: 'Harga di satu daerah',
        description: [
          '**Tanpa `bahan_id`:** harga terbaru semua bahan. Bahan yang belum masuk di tanggal terbaru memakai harganya sampai 3 hari sebelumnya. Kalau tetap tidak ada, `harga` bernilai `null`.',
          '',
          '**Dengan `bahan_id`:** semua harga satu bahan dari tanggal terlama, untuk grafik.',
        ].join('\n'),
        parameters: keParameter('query', hargaQuery, { kabkota: KET_KABKOTA, bahan_id: KET_BAHAN }),
        responses: {
          200: {
            description: 'Daerah atau bahan yang tidak dikenal menghasilkan `data` kosong',
            content: {
              'application/json': {
                schema: { type: 'object' },
                examples: {
                  semuaBahan: {
                    summary: 'Tanpa bahan_id',
                    value: {
                      kabkota: 'surabayakota',
                      tanggal: '2026-12-20',
                      sumber: SUMBER,
                      data: [
                        { bahanId: ID_BAHAN, nama: 'Beras Medium', satuan: 'kg', kategori: 'Beras', harga: 12645 },
                      ],
                    },
                  },
                  satuBahan: {
                    summary: 'Dengan bahan_id',
                    value: {
                      kabkota: 'surabayakota',
                      bahanId: ID_BAHAN,
                      sumber: SUMBER,
                      data: [{ tanggal: '2026-12-20', harga: 12645 }],
                    },
                  },
                },
              },
            },
          },
          400: queryTidakValid,
        },
      },
    },
    '/sorotan': {
      get: {
        tags: ['Harga'],
        summary: 'Bahan yang naik atau turun minimal 5% dalam 7 hari',
        description:
          'Kalau data 7 hari sebelumnya tidak ada, dipakai tanggal terdekat sebelum itu. Lihat `tanggalPembanding`.',
        parameters: keParameter('query', sorotanQuery, { kabkota: KET_KABKOTA }),
        responses: {
          200: sukses('Urut dari perubahan terbesar', {
            kabkota: 'surabayakota',
            tanggalTerbaru: '2026-12-20',
            tanggalPembanding: '2026-12-13',
            naik: [
              {
                bahanId: ID_BAHAN,
                nama: 'Tomat',
                satuan: 'kg',
                hargaTerbaru: 15500,
                hargaPembanding: 14000,
                persen: 10.71,
              },
            ],
            turun: [],
          }),
          400: queryTidakValid,
        },
      },
    },
    '/sorotan/harian': {
      get: {
        tags: ['Harga'],
        summary: 'Bahan dengan perubahan harga terbesar dalam sehari',
        description:
          'Diambil dari tanggal terbaru yang harganya berubah, paling jauh 14 hari ke belakang. `item` null kalau tidak ada.',
        parameters: keParameter('query', sorotanQuery, { kabkota: KET_KABKOTA }),
        responses: {
          200: sukses('Satu bahan', {
            kabkota: 'surabayakota',
            tanggal: '2026-12-20',
            tanggalPembanding: '2026-12-19',
            item: {
              bahanId: ID_BAHAN,
              nama: 'Buncis',
              satuan: 'kg',
              hargaTerbaru: 17166,
              hargaPembanding: 18333,
              persen: -6.37,
            },
          }),
          400: queryTidakValid,
        },
      },
    },
    '/prediksi': {
      get: {
        tags: ['Prediksi'],
        summary: 'Prediksi harga satu bahan di satu daerah',
        description: [
          '- `metode`: model yang terpilih. ARIMA(0,1,0) menghasilkan garis datar.',
          '- `mape`: rata-rata persen meleset saat diuji.',
          '- `bawah` dan `atas`: rentang 95%.',
          '',
          'Kalau data kurang dari 30 hari, `metode` dan `mape` bernilai `null` dan `data` kosong.',
        ].join('\n'),
        parameters: keParameter('query', prediksiQuery, {
          kabkota: KET_KABKOTA,
          bahan_id: KET_BAHAN,
          hari: 'Jumlah hari yang diramal',
        }),
        responses: {
          200: sukses('Hasil prediksi', {
            kabkota: 'surabayakota',
            bahanId: ID_BAHAN,
            metode: 'ARIMA(0,1,0)',
            jumlahDataLatih: 52,
            mape: 0.36,
            tanggalTerakhir: '2026-12-20',
            data: [{ tanggal: '2026-12-21', prediksi: 12645, bawah: 12393, atas: 12897 }],
          }),
          400: queryTidakValid,
        },
      },
    },
    '/keranjang': {
      get: {
        tags: ['Keranjang'],
        summary: 'Keranjang draft saat ini',
        security: butuhLogin,
        responses: {
          200: sukses('Isi keranjang. `hargaEstimasi` 0 berarti harga belum tersedia', contohKeranjang),
          400: queryTidakValid,
          401: belumLogin,
          404: belumAdaDraft,
        },
      },
      patch: {
        tags: ['Keranjang'],
        summary: 'Ganti daerah',
        description: 'Harga estimasi semua item diambil ulang untuk daerah baru.',
        security: butuhLogin,
        requestBody: body(updateKeranjangBody, { kabkota: 'malangkota' }),
        responses: {
          200: sukses('Keranjang terbaru', contohKeranjang),
          400: gagal('Body tidak valid, `Unknown kabkota`, atau `Total is too large`', 'Unknown kabkota'),
          401: belumLogin,
          404: belumAdaDraft,
        },
      },
      delete: {
        tags: ['Keranjang'],
        summary: 'Kosongkan keranjang',
        security: butuhLogin,
        responses: { 204: { description: 'Keranjang dihapus' }, 401: belumLogin, 404: belumAdaDraft },
      },
    },
    '/keranjang/items': {
      post: {
        tags: ['Keranjang'],
        summary: 'Tambah bahan',
        description: [
          'Draft dibuat otomatis kalau belum ada. `kabkota` hanya dipakai saat itu, dan kalau kosong memakai `kabkotaDefault` user.',
          '',
          'Bahan yang sudah ada di keranjang ditambah jumlahnya.',
        ].join('\n'),
        security: butuhLogin,
        requestBody: body(addItemBody, { bahanId: ID_BAHAN, jumlah: 2, kabkota: 'surabayakota' }),
        responses: {
          200: sukses('Keranjang terbaru', contohKeranjang),
          400: gagal(
            'Body tidak valid, `Unknown bahanId`, `Unknown kabkota`, `kabkota is required`, `kabkota differs from current keranjang`, atau `Total is too large`',
            'Unknown bahanId',
          ),
          401: belumLogin,
        },
      },
    },
    '/keranjang/items/{itemId}': {
      patch: {
        tags: ['Keranjang'],
        summary: 'Ganti jumlah satu item',
        security: butuhLogin,
        parameters: keParameter('path', itemIdParam, { itemId: 'items[].id di keranjang, bukan bahanId' }),
        requestBody: body(updateItemBody, { jumlah: 3 }),
        responses: {
          200: sukses('Keranjang terbaru', contohKeranjang),
          400: gagal('`Invalid item id`, body tidak valid, atau `Total is too large`', 'Invalid item id'),
          401: belumLogin,
          404: gagal('Item tidak ada di keranjang', 'Not found'),
        },
      },
      delete: {
        tags: ['Keranjang'],
        summary: 'Hapus satu item',
        security: butuhLogin,
        parameters: keParameter('path', itemIdParam, { itemId: 'items[].id di keranjang, bukan bahanId' }),
        responses: {
          200: sukses('Keranjang terbaru', { ...contohKeranjang, totalEstimasi: 0, items: [] }),
          400: gagal('Id bukan UUID', 'Invalid item id'),
          401: belumLogin,
          404: gagal('Item tidak ada di keranjang', 'Not found'),
        },
      },
    },
    '/keranjang/selesai': {
      post: {
        tags: ['Keranjang'],
        summary: 'Selesai belanja dan simpan ke riwayat',
        description:
          'Setiap bahan di keranjang harus muncul tepat sekali, di `items` atau di `tidakDibeli`. `hargaSebenarnya` adalah harga per satuan. Riwayat tidak bisa diubah atau dihapus.',
        security: butuhLogin,
        requestBody: body(selesaiBody, {
          items: [{ bahanId: ID_BAHAN, hargaSebenarnya: 13000 }],
          tidakDibeli: [],
        }),
        responses: {
          201: sukses('Riwayat tersimpan', contohRiwayat),
          400: gagal(
            'Body tidak valid, `Keranjang is empty`, `items must match keranjang items`, atau `Total is too large`',
            'items must match keranjang items',
          ),
          401: belumLogin,
          404: belumAdaDraft,
        },
      },
    },
    '/keranjang/ulangi': {
      post: {
        tags: ['Keranjang'],
        summary: 'Isi keranjang dari belanja terakhir',
        description:
          'Bahan, jumlah, dan daerah diambil dari riwayat terbaru. Harga estimasi memakai harga terbaru. Keranjang harus kosong.',
        security: butuhLogin,
        responses: {
          200: sukses('Keranjang terbaru', contohKeranjang),
          400: gagal('Keranjang masih berisi, atau `Total is too large`', 'Keranjang is not empty'),
          401: belumLogin,
          404: gagal('Belum punya riwayat belanja', 'Not found'),
        },
      },
    },
    '/riwayat': {
      get: {
        tags: ['Riwayat'],
        summary: 'Daftar belanja, dari yang terbaru',
        security: butuhLogin,
        responses: {
          200: sukses('Daftar riwayat', [{ ...ringkasanRiwayat, jumlahItem: 1 }]),
          400: queryTidakValid,
          401: belumLogin,
        },
      },
    },
    '/riwayat/{id}': {
      get: {
        tags: ['Riwayat'],
        summary: 'Detail satu belanja',
        security: butuhLogin,
        parameters: keParameter('path', riwayatIdParam, { id: 'id dari GET /riwayat' }),
        responses: {
          200: sukses('Detail riwayat', contohRiwayat),
          400: gagal('Id bukan UUID', 'Invalid riwayat id'),
          401: belumLogin,
          404: gagal('Tidak ada, atau milik user lain', 'Not found'),
        },
      },
    },
    '/statistik/estimasi-vs-aktual': {
      get: {
        tags: ['Statistik'],
        summary: 'Total estimasi dan total sebenarnya tiap belanja',
        description: '`selisih` positif berarti belanja lebih mahal dari estimasi.',
        security: butuhLogin,
        parameters: keParameter('query', estimasiVsAktualQuery, {
          dari: 'Tanggal awal WIB, ikut dihitung',
          sampai: 'Tanggal akhir WIB, ikut dihitung',
        }),
        responses: {
          200: sukses('Urut dari belanja terlama', {
            data: [
              {
                riwayatId: ID_RIWAYAT,
                tanggalSelesai: '2026-12-20T09:15:00.000Z',
                namaKabkota: 'Kota Surabaya',
                totalEstimasi: 25290,
                totalSebenarnya: 26000,
                selisih: 710,
              },
            ],
          }),
          400: queryTidakValid,
          401: belumLogin,
        },
      },
    },
    '/statistik/per-bahan': {
      get: {
        tags: ['Statistik'],
        summary: 'Pengaruh tiap bahan ke selisih belanja',
        description:
          '`kontribusi` = jumlah dari (harga sebenarnya - harga estimasi) x jumlah barang. Item tanpa harga estimasi tidak dihitung.',
        security: butuhLogin,
        parameters: keParameter('query', perBahanQuery, { periode: 'Jumlah hari terakhir, atau semua' }),
        responses: {
          200: sukses('Urut dari kontribusi terbesar', {
            periode: '30',
            data: [
              { bahanId: ID_BAHAN, namaBahan: 'Beras Medium', satuan: 'kg', kontribusi: 710, jumlahBelanja: 1 },
            ],
          }),
          400: queryTidakValid,
          401: belumLogin,
        },
      },
    },
  },
}

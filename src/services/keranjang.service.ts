import type { Prisma } from '@prisma/client'
import { prisma } from '../prisma'
import { hargaTerbaru } from './harga.service'
import { riwayatService } from './riwayat.service'
import { hariIniWib, keDate } from './siskaperbapo.service'
import type { AddItemInput, SelesaiInput } from '../validations/keranjang.validation'
import { MAKS_INT } from '../validations/riwayat.validation'

export class InvalidKeranjangInputError extends Error {}

const STATUS_DRAFT = 'draft'
const STATUS_SELESAI = 'selesai'

type KeranjangWithItems = Prisma.KeranjangGetPayload<{
  include: {
    item: { include: { bahan: { select: { nama: true; satuan: true } } } }
    kabkotaRef: { select: { nama: true } }
  }
}>

function toDetail(keranjang: KeranjangWithItems) {
  return {
    id: keranjang.id,
    kabkota: keranjang.kabkota,
    namaKabkota: keranjang.kabkotaRef.nama,
    status: keranjang.status,
    tanggalRencana: keranjang.tanggalRencana.toISOString().slice(0, 10),
    totalEstimasi: keranjang.totalEstimasi,
    items: keranjang.item.map(function toItem(item) {
      return {
        id: item.id,
        bahanId: item.bahanId,
        namaBahan: item.bahan.nama,
        satuan: item.bahan.satuan,
        jumlah: item.jumlah,
        hargaEstimasi: item.hargaEstimasi,
        subtotal: Math.round(item.jumlah * item.hargaEstimasi),
      }
    }),
  }
}

async function pastikanKabkotaAda(tx: Prisma.TransactionClient, kabkota: string) {
  const row = await tx.kabkota.findUnique({ where: { kode: kabkota } })
  if (!row) {
    throw new InvalidKeranjangInputError('Unknown kabkota')
  }
}

async function hitungUlangTotal(tx: Prisma.TransactionClient, keranjangId: string) {
  const items = await tx.itemKeranjang.findMany({
    where: { keranjangId },
    select: { jumlah: true, hargaEstimasi: true },
  })
  let total = 0
  for (const item of items) {
    total += item.jumlah * item.hargaEstimasi
  }
  if (total > MAKS_INT) {
    throw new InvalidKeranjangInputError('Total is too large')
  }
  await tx.keranjang.update({
    where: { id: keranjangId },
    data: { totalEstimasi: Math.round(total) },
  })
}

// Permintaan keranjang dari user yang sama dikerjakan bergantian,
// supaya ketukan dobel tidak membuat dua draft atau dua riwayat.
async function kunciUser(tx: Prisma.TransactionClient, userId: string) {
  await tx.$queryRaw`SELECT id FROM "user" WHERE id = ${userId}::uuid FOR UPDATE`
}

function findDraft(tx: Prisma.TransactionClient, userId: string) {
  return tx.keranjang.findFirst({ where: { userId, status: STATUS_DRAFT } })
}

async function loadDetail(tx: Prisma.TransactionClient, keranjangId: string) {
  const keranjang = await tx.keranjang.findUniqueOrThrow({
    where: { id: keranjangId },
    include: {
      item: {
        include: { bahan: { select: { nama: true, satuan: true } } },
        orderBy: { bahan: { nama: 'asc' } },
      },
      kabkotaRef: { select: { nama: true } },
    },
  })
  return toDetail(keranjang)
}

export const keranjangService = {
  async getDraft(userId: string) {
    const draft = await findDraft(prisma, userId)
    if (!draft) {
      return null
    }
    return loadDetail(prisma, draft.id)
  },

  // Membuat draft kalau belum ada. Bahan yang sudah ada di keranjang digabung jumlahnya.
  async addItem(userId: string, input: AddItemInput) {
    return prisma.$transaction(async function addItemTx(tx) {
      await kunciUser(tx, userId)
      const bahan = await tx.bahan.findUnique({ where: { id: input.bahanId } })
      if (!bahan) {
        throw new InvalidKeranjangInputError('Unknown bahanId')
      }

      let draft = await findDraft(tx, userId)
      if (draft && input.kabkota && input.kabkota !== draft.kabkota) {
        throw new InvalidKeranjangInputError('kabkota differs from current keranjang')
      }
      if (!draft) {
        const user = await tx.user.findUnique({ where: { id: userId } })
        const kabkota = input.kabkota ?? user?.kabkotaDefault
        if (!kabkota) {
          throw new InvalidKeranjangInputError('kabkota is required')
        }
        await pastikanKabkotaAda(tx, kabkota)
        draft = await tx.keranjang.create({ data: { userId, kabkota, tanggalRencana: keDate(hariIniWib()) } })
      }

      const existing = await tx.itemKeranjang.findUnique({
        where: { keranjangId_bahanId: { keranjangId: draft.id, bahanId: input.bahanId } },
      })
      if (existing) {
        await tx.itemKeranjang.update({
          where: { id: existing.id },
          data: { jumlah: existing.jumlah + input.jumlah },
        })
      } else {
        const harga = await hargaTerbaru(tx, draft.kabkota)
        await tx.itemKeranjang.create({
          data: {
            keranjangId: draft.id,
            bahanId: input.bahanId,
            jumlah: input.jumlah,
            hargaEstimasi: harga?.perBahan.get(input.bahanId) ?? 0,
          },
        })
      }

      await hitungUlangTotal(tx, draft.id)
      return loadDetail(tx, draft.id)
    })
  },

  // Isi keranjang kosong dengan bahan, jumlah, dan daerah dari belanja terakhir. Harganya harga terbaru.
  async ulangiTerakhir(userId: string) {
    return prisma.$transaction(async function ulangiTerakhirTx(tx) {
      await kunciUser(tx, userId)
      const terakhir = await tx.riwayat.findFirst({
        where: { userId },
        orderBy: { tanggalSelesai: 'desc' },
        include: { item: true },
      })
      if (!terakhir) {
        return null
      }
      const draft = await findDraft(tx, userId)
      if (draft && (await tx.itemKeranjang.count({ where: { keranjangId: draft.id } })) > 0) {
        throw new InvalidKeranjangInputError('Keranjang is not empty')
      }
      if (draft) {
        await tx.keranjang.delete({ where: { id: draft.id } })
      }

      const harga = await hargaTerbaru(tx, terakhir.kabkota)
      const baru = await tx.keranjang.create({
        data: {
          userId,
          kabkota: terakhir.kabkota,
          tanggalRencana: keDate(hariIniWib()),
          item: {
            create: terakhir.item.map(function toItemKeranjang(item) {
              return {
                bahanId: item.bahanId,
                jumlah: item.jumlah,
                hargaEstimasi: harga?.perBahan.get(item.bahanId) ?? 0,
              }
            }),
          },
        },
      })
      await hitungUlangTotal(tx, baru.id)
      return loadDetail(tx, baru.id)
    })
  },

  // Ganti daerah lalu ambil ulang harga estimasi semua item
  async updateKabkota(userId: string, kabkota: string) {
    return prisma.$transaction(async function updateKabkotaTx(tx) {
      await kunciUser(tx, userId)
      const draft = await findDraft(tx, userId)
      if (!draft) {
        return null
      }
      await pastikanKabkotaAda(tx, kabkota)
      await tx.keranjang.update({ where: { id: draft.id }, data: { kabkota } })

      const items = await tx.itemKeranjang.findMany({ where: { keranjangId: draft.id } })
      const harga = await hargaTerbaru(tx, kabkota)
      for (const item of items) {
        await tx.itemKeranjang.update({
          where: { id: item.id },
          data: { hargaEstimasi: harga?.perBahan.get(item.bahanId) ?? 0 },
        })
      }

      await hitungUlangTotal(tx, draft.id)
      return loadDetail(tx, draft.id)
    })
  },

  async updateItem(userId: string, itemId: string, jumlah: number) {
    return prisma.$transaction(async function updateItemTx(tx) {
      await kunciUser(tx, userId)
      const item = await tx.itemKeranjang.findFirst({
        where: { id: itemId, keranjang: { userId, status: STATUS_DRAFT } },
      })
      if (!item) {
        return null
      }
      await tx.itemKeranjang.update({ where: { id: item.id }, data: { jumlah } })
      await hitungUlangTotal(tx, item.keranjangId)
      return loadDetail(tx, item.keranjangId)
    })
  },

  async deleteItem(userId: string, itemId: string) {
    return prisma.$transaction(async function deleteItemTx(tx) {
      await kunciUser(tx, userId)
      const item = await tx.itemKeranjang.findFirst({
        where: { id: itemId, keranjang: { userId, status: STATUS_DRAFT } },
      })
      if (!item) {
        return null
      }
      await tx.itemKeranjang.delete({ where: { id: item.id } })
      await hitungUlangTotal(tx, item.keranjangId)
      return loadDetail(tx, item.keranjangId)
    })
  },

  // Selesai belanja: simpan riwayat dan tutup keranjang dalam satu transaksi.
  // Setiap item wajib punya hargaSebenarnya, atau disebut di tidakDibeli.
  async selesai(userId: string, input: SelesaiInput) {
    return prisma.$transaction(async function selesaiTx(tx) {
      await kunciUser(tx, userId)
      const draft = await findDraft(tx, userId)
      if (!draft) {
        return null
      }
      const items = await tx.itemKeranjang.findMany({ where: { keranjangId: draft.id } })
      if (items.length === 0) {
        throw new InvalidKeranjangInputError('Keranjang is empty')
      }

      const hargaPerBahan = new Map<string, number>()
      for (const item of input.items) {
        hargaPerBahan.set(item.bahanId, item.hargaSebenarnya)
      }
      // Setiap bahan di keranjang harus tepat sekali: dibeli (items) atau tidak jadi dibeli (tidakDibeli)
      const tidakDibeli = new Set(input.tidakDibeli)
      const cocok = items.every(function tepatSekali(item) {
        return hargaPerBahan.has(item.bahanId) !== tidakDibeli.has(item.bahanId)
      })
      if (!cocok || hargaPerBahan.size + tidakDibeli.size !== items.length) {
        throw new InvalidKeranjangInputError('items must match keranjang items')
      }
      const dibeli = items.filter(function adaHarga(item) {
        return hargaPerBahan.has(item.bahanId)
      })

      const riwayat = await riwayatService.create(
        userId,
        {
          kabkota: draft.kabkota,
          items: dibeli.map(function toRiwayatItem(item) {
            return {
              bahanId: item.bahanId,
              jumlah: item.jumlah,
              hargaEstimasi: item.hargaEstimasi,
              hargaSebenarnya: hargaPerBahan.get(item.bahanId)!,
            }
          }),
        },
        tx,
      )
      await tx.keranjang.update({ where: { id: draft.id }, data: { status: STATUS_SELESAI } })
      return riwayat
    })
  },

  // Hanya keranjang draft yang boleh dihapus. Item ikut terhapus (onDelete: Cascade).
  async deleteDraft(userId: string) {
    const result = await prisma.keranjang.deleteMany({ where: { userId, status: STATUS_DRAFT } })
    return result.count > 0
  },
}

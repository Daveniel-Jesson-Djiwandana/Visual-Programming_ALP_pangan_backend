import type { Prisma } from '@prisma/client'
import { prisma } from '../prisma'
import { riwayatService } from './riwayat.service'
import type { AddItemInput, SelesaiInput } from '../validations/keranjang.validation'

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

// Harga di tanggal terbaru daerah itu (sama dengan GET /api/harga). 0 = belum tersedia.
async function hargaTerbaru(tx: Prisma.TransactionClient, kabkota: string, bahanIds: string[]) {
  const hasil = new Map<string, number>()
  const newest = await tx.hargaBahan.findFirst({
    where: { kabkota },
    orderBy: { tanggal: 'desc' },
    select: { tanggal: true },
  })
  if (newest) {
    const rows = await tx.hargaBahan.findMany({
      where: { kabkota, tanggal: newest.tanggal, bahanId: { in: bahanIds } },
      select: { bahanId: true, harga: true },
    })
    for (const row of rows) {
      hasil.set(row.bahanId, row.harga)
    }
  }
  return hasil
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
  await tx.keranjang.update({
    where: { id: keranjangId },
    data: { totalEstimasi: Math.round(total) },
  })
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
        draft = await tx.keranjang.create({ data: { userId, kabkota } })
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
        const harga = await hargaTerbaru(tx, draft.kabkota, [input.bahanId])
        await tx.itemKeranjang.create({
          data: {
            keranjangId: draft.id,
            bahanId: input.bahanId,
            jumlah: input.jumlah,
            hargaEstimasi: harga.get(input.bahanId) ?? 0,
          },
        })
      }

      await hitungUlangTotal(tx, draft.id)
      return loadDetail(tx, draft.id)
    })
  },

  // Ganti daerah lalu ambil ulang harga estimasi semua item
  async updateKabkota(userId: string, kabkota: string) {
    return prisma.$transaction(async function updateKabkotaTx(tx) {
      const draft = await findDraft(tx, userId)
      if (!draft) {
        return null
      }
      await pastikanKabkotaAda(tx, kabkota)
      await tx.keranjang.update({ where: { id: draft.id }, data: { kabkota } })

      const items = await tx.itemKeranjang.findMany({ where: { keranjangId: draft.id } })
      const harga = await hargaTerbaru(
        tx,
        kabkota,
        items.map(function toBahanId(item) {
          return item.bahanId
        }),
      )
      for (const item of items) {
        await tx.itemKeranjang.update({
          where: { id: item.id },
          data: { hargaEstimasi: harga.get(item.bahanId) ?? 0 },
        })
      }

      await hitungUlangTotal(tx, draft.id)
      return loadDetail(tx, draft.id)
    })
  },

  async updateItem(userId: string, itemId: string, jumlah: number) {
    return prisma.$transaction(async function updateItemTx(tx) {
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
  // Setiap item di keranjang wajib punya hargaSebenarnya.
  async selesai(userId: string, input: SelesaiInput) {
    return prisma.$transaction(async function selesaiTx(tx) {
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
      if (hargaPerBahan.size !== items.length) {
        throw new InvalidKeranjangInputError('items must match keranjang items')
      }
      for (const item of items) {
        if (!hargaPerBahan.has(item.bahanId)) {
          throw new InvalidKeranjangInputError('items must match keranjang items')
        }
      }

      const riwayat = await riwayatService.create(
        userId,
        {
          kabkota: draft.kabkota,
          items: items.map(function toRiwayatItem(item) {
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

import type { Prisma } from '@prisma/client'
import { prisma } from '../prisma'
import { MAKS_INT, buatRiwayatInput } from '../validations/riwayat.validation'

export class InvalidRiwayatInputError extends Error {}

type RiwayatWithItems = Prisma.RiwayatGetPayload<{
  include: { item: true; kabkotaRef: { select: { nama: true } } }
}>

function toDetail(riwayat: RiwayatWithItems) {
  return {
    id: riwayat.id,
    tanggalSelesai: riwayat.tanggalSelesai.toISOString(),
    kabkota: riwayat.kabkota,
    namaKabkota: riwayat.kabkotaRef.nama,
    totalEstimasi: riwayat.totalEstimasi,
    totalSebenarnya: riwayat.totalSebenarnya,
    selisih: riwayat.totalSebenarnya - riwayat.totalEstimasi,
    items: riwayat.item.map(function toItem(item) {
      return {
        id: item.id,
        bahanId: item.bahanId,
        namaBahan: item.namaBahan,
        satuan: item.satuan,
        jumlah: item.jumlah,
        hargaEstimasi: item.hargaEstimasi,
        hargaSebenarnya: item.hargaSebenarnya,
      }
    }),
  }
}

export const riwayatService = {
  // Dipanggil oleh endpoint Selesai belanja (B). Kirim `tx` dari prisma.$transaction
  // supaya riwayat dan perubahan status keranjang tersimpan dalam satu transaksi.
  async create(userId: string, input: unknown, tx: Prisma.TransactionClient = prisma) {
    const parsed = buatRiwayatInput.safeParse(input)
    if (!parsed.success) {
      throw new InvalidRiwayatInputError('Invalid riwayat input')
    }
    const { kabkota, items } = parsed.data

    const kabkotaRow = await tx.kabkota.findUnique({ where: { kode: kabkota } })
    if (!kabkotaRow) {
      throw new InvalidRiwayatInputError('Unknown kabkota')
    }

    const bahanList = await tx.bahan.findMany({
      where: {
        id: {
          in: items.map(function toBahanId(item) {
            return item.bahanId
          }),
        },
      },
      select: { id: true, nama: true, satuan: true },
    })
    const bahanPerId = new Map(
      bahanList.map(function toEntry(bahan) {
        return [bahan.id, bahan] as const
      }),
    )
    if (bahanPerId.size !== items.length) {
      throw new InvalidRiwayatInputError('Unknown bahanId')
    }

    let totalEstimasi = 0
    let totalSebenarnya = 0
    for (const item of items) {
      totalEstimasi += item.jumlah * item.hargaEstimasi
      totalSebenarnya += item.jumlah * item.hargaSebenarnya
    }

    if (Math.max(totalEstimasi, totalSebenarnya) > MAKS_INT) {
      throw new InvalidRiwayatInputError('Total is too large')
    }

    const riwayat = await tx.riwayat.create({
      data: {
        userId,
        kabkota,
        totalEstimasi: Math.round(totalEstimasi),
        totalSebenarnya: Math.round(totalSebenarnya),
        item: {
          create: items.map(function toItemRow(item) {
            const bahan = bahanPerId.get(item.bahanId)!
            return {
              bahanId: item.bahanId,
              namaBahan: bahan.nama,
              satuan: bahan.satuan,
              jumlah: item.jumlah,
              hargaEstimasi: item.hargaEstimasi,
              hargaSebenarnya: item.hargaSebenarnya,
            }
          }),
        },
      },
      include: { item: { orderBy: { namaBahan: 'asc' } }, kabkotaRef: { select: { nama: true } } },
    })
    return toDetail(riwayat)
  },

  async list(userId: string) {
    const rows = await prisma.riwayat.findMany({
      where: { userId },
      orderBy: { tanggalSelesai: 'desc' },
      include: { kabkotaRef: { select: { nama: true } }, _count: { select: { item: true } } },
    })
    return rows.map(function toSummary(row) {
      return {
        id: row.id,
        tanggalSelesai: row.tanggalSelesai.toISOString(),
        kabkota: row.kabkota,
        namaKabkota: row.kabkotaRef.nama,
        totalEstimasi: row.totalEstimasi,
        totalSebenarnya: row.totalSebenarnya,
        selisih: row.totalSebenarnya - row.totalEstimasi,
        jumlahItem: row._count.item,
      }
    })
  },

  async detail(userId: string, id: string) {
    const riwayat = await prisma.riwayat.findFirst({
      where: { id, userId },
      include: { item: { orderBy: { namaBahan: 'asc' } }, kabkotaRef: { select: { nama: true } } },
    })
    if (!riwayat) {
      return null
    }
    return toDetail(riwayat)
  },
}

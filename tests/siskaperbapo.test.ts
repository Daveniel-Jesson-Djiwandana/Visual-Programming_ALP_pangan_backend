import assert from 'node:assert/strict'
import { test } from 'node:test'
import { tanggalCocok } from '../src/services/siskaperbapo.service'

test('tanggal dari sumber cocok dalam format lama dan baru, selain itu ditolak', function () {
  assert.equal(tanggalCocok('2026-11-28 14:15:33', '2026-11-28'), true)
  assert.equal(tanggalCocok('Hari Selasa, Tanggal 22 Desember 2026', '2026-12-22'), true)
  assert.equal(tanggalCocok('Hari Senin, Tanggal 5 Januari 2026', '2026-01-05'), true)
  assert.equal(tanggalCocok('Hari Senin, Tanggal 23 Nopember 2026', '2026-11-23'), true)

  assert.equal(tanggalCocok('2026-11-27', '2026-11-28'), false)
  assert.equal(tanggalCocok('Hari Senin, Tanggal 21 Desember 2026', '2026-12-22'), false)
  assert.equal(tanggalCocok('Hari Selasa, Tanggal 22 Desember 2025', '2026-12-22'), false)
  assert.equal(tanggalCocok('Hari Sabtu, Tanggal 12 Desember 2026', '2026-12-02'), false)
  assert.equal(tanggalCocok('', '2026-12-22'), false)
})

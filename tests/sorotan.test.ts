import assert from 'node:assert/strict'
import { test } from 'node:test'
import { perubahanHarianTerbesar } from '../src/services/sorotan.service'

function titik(bahanId: string, tanggal: string, harga: number) {
  return { bahanId, tanggal, harga }
}

test('memilih perubahan terbesar di hari terbaru, naik atau turun', function () {
  const hasil = perubahanHarianTerbesar([
    titik('cabe', '2026-12-18', 100),
    titik('cabe', '2026-12-19', 200),
    titik('cabe', '2026-12-20', 210),
    titik('tomat', '2026-12-19', 100),
    titik('tomat', '2026-12-20', 80),
  ])
  assert.equal(hasil?.bahanId, 'tomat')
  assert.equal(hasil?.tanggal, '2026-12-20')
  assert.equal(hasil?.persen, -20)
})

test('mundur ke hari terakhir yang harganya berubah', function () {
  const hasil = perubahanHarianTerbesar([
    titik('cabe', '2026-12-18', 100),
    titik('cabe', '2026-12-19', 110),
    titik('cabe', '2026-12-20', 110),
  ])
  assert.equal(hasil?.tanggal, '2026-12-19')
  assert.equal(hasil?.tanggalPembanding, '2026-12-18')
})

test('tanggal yang bolong tidak dihitung sebagai perubahan sehari', function () {
  assert.equal(perubahanHarianTerbesar([titik('cabe', '2026-12-17', 100), titik('cabe', '2026-12-20', 150)]), null)
})

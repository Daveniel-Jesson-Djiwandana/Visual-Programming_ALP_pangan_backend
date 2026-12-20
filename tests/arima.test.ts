import assert from 'node:assert/strict'
import { test } from 'node:test'
import { MIN_DATA, prediksiHarga } from '../src/utils/arima'

test('data kurang dari minimum tidak diprediksi', function () {
  assert.equal(prediksiHarga(Array(MIN_DATA - 1).fill(5000), 7), null)
})

test('harga yang selalu sama diprediksi tetap sama', function () {
  const hasil = prediksiHarga(Array(40).fill(5000), 7)!
  assert.equal(hasil.mape, 0)
  assert.deepEqual(hasil.titik, Array(7).fill({ prediksi: 5000, bawah: 5000, atas: 5000 }))
})

test('pola mingguan dikenali SARIMA', function () {
  const pola = [0, 800, 1500, 2500, 1800, 900, 200]
  const harga = function (i: number) {
    return 30000 + pola[i % 7] + ((i * 7919) % 13) * 20
  }
  const hasil = prediksiHarga(Array.from({ length: 60 }, (_, i) => harga(i)), 7)!
  assert.match(hasil.metode, /^SARIMA/)
  hasil.titik.forEach(function (titik, i) {
    assert.ok(Math.abs(titik.prediksi - harga(60 + i)) < 600, `hari ${i + 1}: ${titik.prediksi}`)
    assert.ok(titik.bawah <= titik.prediksi && titik.prediksi <= titik.atas)
  })
})

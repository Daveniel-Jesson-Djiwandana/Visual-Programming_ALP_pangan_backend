import 'dotenv/config'
import { app } from './app'
import { mulaiCronHarga } from './jobs/harga.cron'

const port = Number(process.env.PORT ?? 3000)
app.listen(port, function onListen() {
  console.log(`API running on http://localhost:${port}`)
  if (process.env.CRON_AKTIF !== 'false') {
    mulaiCronHarga()
  }
})

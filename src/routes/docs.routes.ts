import { Router } from 'express'
import { openapi } from '../docs/openapi'

// Swagger UI dimuat dari CDN, jadi halaman ini butuh internet.
// integrity membuat browser menolak file yang isinya berubah.
const CDN = 'https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.36.0'
const HALAMAN = `<!doctype html>
<html lang="id">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Pangan Jatim API</title>
    <link rel="stylesheet" href="${CDN}/swagger-ui.css" integrity="sha384-z/AtSaOHGn5MJ5auAHXUypohywlIWLBZo1jeGmhdpVIbCnFhxAH92cwdV41oyINc" crossorigin="anonymous" />
  </head>
  <body>
    <div id="swagger"></div>
    <script src="${CDN}/swagger-ui-bundle.js" integrity="sha384-fUpRgC19yPykTqzdrUbdAg8NTiu16NEKf9U12J+IJWCg8/1mEI8f2+PEIz60Wyd+" crossorigin="anonymous"></script>
    <script>SwaggerUIBundle({ url: '/docs/openapi.json', dom_id: '#swagger' })</script>
  </body>
</html>`

export const docsRouter = Router()
docsRouter.get('/', function getDocs(_req, res) {
  res.type('html').send(HALAMAN)
})
docsRouter.get('/openapi.json', function getOpenapi(_req, res) {
  res.json(openapi)
})

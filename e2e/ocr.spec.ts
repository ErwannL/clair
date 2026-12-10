/**
 * OCR RÉEL (tesseract.js, aucun mock) sur des courriers FICTIFS générés à la volée :
 *  - image PNG, PDF scanné (image seule, sans couche texte), PDF scanné de 6 pages ;
 *  - aucune requête hors de l'application (zéro CDN) pendant l'OCR.
 *
 * Sélecteurs (volontairement peu liés au design, à garder lors de la refonte UI) :
 *  - `input[type=file]` : le champ de fichier (il peut être masqué visuellement) ;
 *  - label « Collez le texte de votre courrier » : le textarea qui reçoit le texte reconnu ;
 *  - data-testid `disclaimer-resultat` : présent quand un résultat d'analyse est affiché ;
 *  - data-testid `notice-import` : avertissement non bloquant (PDF tronqué à 5 pages).
 */
import { expect, test, type BrowserContext, type Page } from '@playwright/test'

// L'OCR (chargement du moteur WASM + reconnaissance) peut prendre 10 à 30 s en CI.
test.setTimeout(180_000)
const OCR_TIMEOUT = 120_000

const LETTRE_HTML = `<!doctype html><html lang="fr"><body style="margin:0;background:#fff;color:#000;
  font-family:Arial,Helvetica,sans-serif;font-size:34px;line-height:1.5;width:1100px;padding:60px;box-sizing:border-box">
  <p style="font-size:42px"><b>AVIS DE CONTRAVENTION</b></p>
  <p>Courrier fictif de démonstration.</p>
  <p>Vous êtes redevable d'une amende forfaitaire de 135 euros.</p>
  <p>Ce montant doit être payé avant le 15 janvier 2099.</p>
  <p>Sans paiement, l'amende sera majorée.</p>
</body></html>`

/** Ne laisse passer que localhost / blob / data ; consigne tout le reste (et le bloque). */
async function guardNetwork(context: BrowserContext): Promise<string[]> {
  const outside: string[] = []
  await context.route('**/*', (route) => {
    const url = route.request().url()
    const { protocol, hostname } = new URL(url)
    if (['blob:', 'data:', 'about:'].includes(protocol) || hostname === 'localhost' || hostname === '127.0.0.1') {
      return route.continue()
    }
    outside.push(url)
    return route.abort()
  })
  // Filet de sécurité : toute requête observée (y compris celles des workers).
  context.on('request', (req) => {
    const { protocol, hostname } = new URL(req.url())
    if (!['blob:', 'data:', 'about:'].includes(protocol) && hostname !== 'localhost' && hostname !== '127.0.0.1') {
      if (!outside.includes(req.url())) outside.push(req.url())
    }
  })
  return outside
}

async function lettrePng(page: Page): Promise<Buffer> {
  await page.setViewportSize({ width: 1100, height: 700 })
  await page.setContent(LETTRE_HTML)
  return page.screenshot({ fullPage: true, type: 'png' })
}

/** PDF « scanné » : uniquement l'image du courrier, aucune couche texte. */
async function pdfScanne(page: Page, png: Buffer, pages: number): Promise<Buffer> {
  const src = `data:image/png;base64,${png.toString('base64')}`
  const body = Array.from(
    { length: pages },
    (_, i) =>
      `<div style="${i < pages - 1 ? 'page-break-after:always;' : ''}"><img src="${src}" style="width:100%;display:block"></div>`,
  ).join('')
  await page.setContent(`<!doctype html><body style="margin:0">${body}</body>`)
  return page.pdf({ width: '210mm', height: '297mm', printBackground: true })
}

async function importer(page: Page, file: { name: string; mimeType: string; buffer: Buffer }) {
  await page.goto('/')
  await page.locator('input[type=file]').setInputFiles(file)
}

async function expectLettreReconnue(page: Page) {
  const zone = page.getByLabel('Collez le texte de votre courrier')
  await expect(zone).toHaveValue(/amende/i, { timeout: OCR_TIMEOUT })
  await expect(zone).toHaveValue(/15\s+janvier\s+2099/i)
  await expect(page.getByTestId('disclaimer-resultat')).toBeVisible()
}

test('image PNG : OCR réel, texte reconnu, résultat affiché, aucune requête hors localhost', async ({ page, context }) => {
  const outside = await guardNetwork(context)
  const png = await lettrePng(page)
  await importer(page, { name: 'amende-fictive.png', mimeType: 'image/png', buffer: png })
  await expectLettreReconnue(page)
  expect(outside, `requêtes hors application : ${outside.join(', ')}`).toEqual([])
})

test('PDF scanné (sans couche texte) : rendu des pages puis OCR réel', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'page.pdf() (génération du PDF de test) n’existe que sous Chromium')
  const outside = await guardNetwork(context)
  const png = await lettrePng(page)
  const pdf = await pdfScanne(page, png, 1)
  await importer(page, { name: 'scan-fictif.pdf', mimeType: 'application/pdf', buffer: pdf })
  await expectLettreReconnue(page)
  await expect(page.getByTestId('notice-import')).toHaveCount(0)
  expect(outside, `requêtes hors application : ${outside.join(', ')}`).toEqual([])
})

test('PDF scanné de 6 pages : seules les 5 premières sont lues, avec avertissement', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'page.pdf() (génération du PDF de test) n’existe que sous Chromium')
  test.setTimeout(300_000)
  const outside = await guardNetwork(context)
  const png = await lettrePng(page)
  const pdf = await pdfScanne(page, png, 6)
  await importer(page, { name: 'scan-6-pages.pdf', mimeType: 'application/pdf', buffer: pdf })
  await expect(page.getByTestId('notice-import')).toContainText(/6 pages.*5 premières/, { timeout: OCR_TIMEOUT })
  const zone = page.getByLabel('Collez le texte de votre courrier')
  await expect(zone).toHaveValue(/amende/i, { timeout: 240_000 })
  const texte = await zone.inputValue()
  expect(texte.match(/AVIS DE CONTRAVENTION/gi)?.length ?? 0).toBeLessThanOrEqual(5)
  expect(outside, `requêtes hors application : ${outside.join(', ')}`).toEqual([])
})

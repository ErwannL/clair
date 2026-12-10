import { mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test, type Page } from '@playwright/test'

const here = dirname(fileURLToPath(import.meta.url))
const shots = join(here, 'screenshots')
const videoDir = join(here, 'video')
mkdirSync(shots, { recursive: true })
mkdirSync(videoDir, { recursive: true })

const pause = (page: Page, ms = 1200) => page.waitForTimeout(ms)
const shot = (page: Page, name: string, fullPage = true) =>
  page.screenshot({ path: join(shots, `${name}.png`), fullPage })

// Textes FICTIFS (aucune donnée réelle).
const TEXTE_COLLE = `Avis de contravention - ANTAI
Camille Exemple
10 rue de l'Exemple, 00000 Exempleville
N° fiscal 00 00 000 000 000
IBAN FR76 0000 0000 0000 0000 0000 000
Montant de l'amende : 135,00 € à payer avant le 15 janvier 2027.`

// Horloge figée : « Il reste N jours » et la date des lettres sont reproductibles.
const DATE_FIGEE = new Date('2026-12-10T10:00:00')

test('démo bureau : parcours complet', async ({ page }) => {
  await page.clock.install({ time: DATE_FIGEE })
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: 'CLAIR' })).toBeVisible()
  await pause(page, 2000)
  await shot(page, '01-accueil-vide')

  // Texte collé, puis analyse.
  await page.getByLabel('Collez le texte de votre courrier').fill(TEXTE_COLLE)
  await pause(page)
  await shot(page, '02-texte-colle')
  await page.getByRole('button', { name: 'Analyser le courrier' }).click()
  await expect(page.getByTestId('texte-masque')).toContainText('[IBAN MASQUÉ]')
  await pause(page, 2000)
  await shot(page, '03-resultat-texte-colle')

  // Chaque exemple fictif (amende, CAF, impôts, puis les autres).
  const exemples: Array<[string, string]> = [
    ['amende', '04-exemple-amende'],
    ['caf', '05-exemple-caf'],
    ['impots', '06-exemple-impots'],
    ['urssaf', '07-exemple-urssaf'],
    ['assurance', '08-exemple-assurance'],
    ['bail', '09-exemple-bail'],
  ]
  for (const [id, nom] of exemples) {
    await page.getByLabel('Exemple fictif').selectOption(id)
    await pause(page, 600)
    await page.getByRole('button', { name: 'Essayer avec un exemple fictif' }).click()
    await expect(page.getByTestId('carte-date')).toBeVisible()
    await expect(page.getByTestId('disclaimer-resultat')).toBeVisible()
    await page.getByTestId('texte-masque').scrollIntoViewIfNeeded()
    await pause(page, 1800)
    await shot(page, nom)
  }

  // Modèle de réponse (dernier exemple : bail) puis exemple CAF pour la réponse.
  await page.getByLabel('Exemple fictif').selectOption('caf')
  await page.getByRole('button', { name: 'Essayer avec un exemple fictif' }).click()
  const area = page.getByLabel('Votre lettre (modifiable)')
  await expect(area).toHaveValue(/\[Votre nom\]/)
  await area.scrollIntoViewIfNeeded()
  await pause(page)
  await shot(page, '10-reponse-modele')
  await area.click()
  await area.press('Control+Home')
  await area.press('Shift+End')
  await page.keyboard.type('Camille [Votre nom] - ligne modifiée pour la démo', { delay: 40 })
  await pause(page)
  await shot(page, '11-reponse-editee')

  // États d'erreur.
  await page.locator('#fichier').setInputFiles({
    name: 'courrier.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('bonjour'),
  })
  await expect(page.getByRole('alert').first()).toContainText('type de fichier')
  await page.getByRole('alert').first().scrollIntoViewIfNeeded()
  await pause(page, 1800)
  await shot(page, '12-erreur-fichier-non-supporte')

  await page.locator('#fichier').setInputFiles({
    name: 'gros.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.alloc(10 * 1024 * 1024 + 1),
  })
  await expect(page.getByRole('alert').first()).toContainText('10 Mo')
  await pause(page, 1800)
  await shot(page, '13-erreur-fichier-trop-gros')

  // Pages légales.
  const nav = page.getByRole('navigation', { name: 'Informations légales' })
  const legales: Array<[string, RegExp, string]> = [
    ['Mentions légales', /Mentions légales/, '14-page-mentions-legales'],
    ['Confidentialité', /Politique de confidentialité/, '15-page-confidentialite'],
    ['CGU', /Conditions générales/, '16-page-cgu'],
  ]
  for (const [lien, titre, nom] of legales) {
    await nav.getByRole('link', { name: lien }).click()
    await expect(page.getByRole('heading', { level: 1, name: titre })).toBeVisible()
    await pause(page, 1800)
    await shot(page, nom)
    await page.getByRole('link', { name: /Retour à l’accueil/ }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'CLAIR' })).toBeVisible()
  }

  // Effacer tout.
  await page.getByRole('button', { name: 'Effacer tout' }).click()
  await expect(page.getByLabel('Votre lettre (modifiable)')).toHaveCount(0)
  await page.evaluate(() => window.scrollTo(0, 0))
  await pause(page, 2000)
  await shot(page, '17-apres-effacer-tout')

  // Historique avec consentement + rappel .ics (captures numérotées à la suite des mobiles : 20 à 23).
  await page.getByLabel('Garder cette analyse dans l’historique de ce navigateur').check()
  for (const id of ['bail', 'caf', 'amende']) {
    await page.getByLabel('Exemple fictif').selectOption(id)
    await page.getByRole('button', { name: 'Essayer avec un exemple fictif' }).click()
    await expect(page.getByTestId('carte-date')).toBeVisible()
    await pause(page, 600)
  }
  const histo = page.getByTestId('historique')
  await expect(histo.getByTestId('entree-historique')).toHaveCount(3)
  await histo.scrollIntoViewIfNeeded()
  await pause(page, 1800)
  await shot(page, '20-historique')

  await histo.getByRole('button', { name: 'CAF (1)' }).click()
  await expect(histo.getByTestId('entree-historique')).toHaveCount(1)
  await pause(page, 1800)
  await shot(page, '21-historique-filtre-caf')
  await histo.getByRole('button', { name: 'Toutes (3)' }).click()

  const carteDate = page.getByTestId('carte-date')
  await carteDate.scrollIntoViewIfNeeded()
  const [ics] = await Promise.all([
    page.waitForEvent('download'),
    carteDate.getByRole('button', { name: 'Ajouter un rappel à mon agenda (.ics)' }).click(),
  ])
  expect(ics.suggestedFilename()).toMatch(/^rappel-clair-amende-2027-01-20\.ics$/)
  await pause(page, 1800)
  await shot(page, '22-rappel-ics')

  await histo.getByRole('button', { name: /^Supprimer/ }).first().click()
  await expect(histo.getByTestId('entree-historique')).toHaveCount(2)
  await histo.scrollIntoViewIfNeeded()
  await pause(page, 1800)
  await shot(page, '23-historique-apres-suppression')

  // Fermer la page pour finaliser la vidéo, puis la copier.
  const video = page.video()
  await page.close()
  await video?.saveAs(join(videoDir, 'demo.webm'))
})

// Projet « mobile » (iPhone 13, 390×844) : voir demo/playwright.config.ts.
test('démo mobile : accueil et résultat', async ({ page }) => {
  await page.clock.install({ time: DATE_FIGEE })
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: 'CLAIR' })).toBeVisible()
  await shot(page, '18-mobile-accueil')
  await page.getByLabel('Exemple fictif').selectOption('impots')
  await page.getByRole('button', { name: 'Essayer avec un exemple fictif' }).click()
  await expect(page.getByTestId('carte-date')).toBeVisible()
  await page.getByTestId('carte-date').scrollIntoViewIfNeeded()
  await page.waitForTimeout(500)
  await shot(page, '19-mobile-resultat')
})

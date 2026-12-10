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

// Révèle les blocs « au scroll » (IntersectionObserver) puis revient en haut : la capture pleine page est complète
// et l'en-tête collant apparaît en haut de page.
async function revealAll(page: Page) {
  const height = await page.evaluate(() => document.documentElement.scrollHeight)
  const viewport = page.viewportSize()?.height ?? 720
  for (let y = 0; y < height; y += Math.round(viewport * 0.7)) {
    await page.evaluate((top) => window.scrollTo(0, top), y)
    await page.waitForTimeout(50)
  }
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(500)
}
const shot = async (page: Page, name: string, fullPage = true) => {
  if (fullPage) await revealAll(page)
  await page.screenshot({ path: join(shots, `${name}.png`), fullPage })
}
// L'illustration du hero boucle : on attend l'étape finale (surlignages et pastilles visibles) pour la capture.
const sceneReady = (page: Page) => expect(page.getByTestId('scene')).toHaveAttribute('data-stage', '4', { timeout: 15_000 })
const H1 = /Vos courriers administratifs, enfin clairs/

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
  await expect(page.getByRole('heading', { level: 1, name: H1 })).toBeVisible()
  await sceneReady(page)
  await pause(page, 600)
  // 01 : le hero au moment lisible de l'animation (barres noires, surlignages, pastilles), page non défilée.
  await shot(page, '01-accueil-vide', false)
  // 29 : page d'accueil complète, en mouvement réduit (illustration à l'état final, stable pour la capture).
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.reload()
  await expect(page.getByRole('heading', { level: 1, name: H1 })).toBeVisible()
  await shot(page, '29-accueil-page-complete')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.reload()
  await expect(page.getByRole('heading', { level: 1, name: H1 })).toBeVisible()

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
  await pause(page, 1500) // laisse finir le défilement doux et la transition de vue
  await area.scrollIntoViewIfNeeded()
  await pause(page)
  await shot(page, '10-reponse-modele')
  await area.click()
  await area.press('Control+Home')
  await area.press('Shift+End')
  await page.keyboard.type('Camille [Votre nom] - ligne modifiée pour la démo', { delay: 40 })
  await pause(page)
  await shot(page, '11-reponse-editee')

  // Changement de type après édition : dialogue de confirmation accessible (plus de window.confirm).
  await page.getByLabel('Type de réponse').scrollIntoViewIfNeeded()
  await page.getByLabel('Type de réponse').selectOption('delai')
  const dialogType = page.getByRole('dialog', { name: 'Remplacer votre lettre ?' })
  await expect(dialogType).toBeVisible()
  await pause(page, 900)
  await shot(page, '26-dialogue-changement-type', false)
  await dialogType.getByRole('button', { name: 'Garder ma lettre' }).click()
  await expect(dialogType).toBeHidden()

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
    await expect(page.getByRole('heading', { level: 1, name: H1 })).toBeVisible()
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

  // Dialogue avant « Tout supprimer l'historique », puis toast de confirmation d'une action.
  await histo.getByRole('button', { name: 'Tout supprimer l’historique' }).scrollIntoViewIfNeeded()
  await histo.getByRole('button', { name: 'Tout supprimer l’historique' }).click()
  const dialogHisto = page.getByRole('dialog', { name: 'Supprimer tout l’historique ?' })
  await expect(dialogHisto).toBeVisible()
  await pause(page, 900)
  await shot(page, '25-dialogue-supprimer-historique', false)
  await dialogHisto.getByRole('button', { name: 'Annuler' }).click()
  await expect(dialogHisto).toBeHidden()
  await page.getByLabel('Votre lettre (modifiable)').scrollIntoViewIfNeeded()
  await page.getByRole('button', { name: 'Télécharger (.txt)' }).click()
  await expect(page.getByText('Fichier reponse-courrier.txt téléchargé.')).toBeVisible()
  await pause(page, 600)
  await shot(page, '27-toast-telechargement', false)

  // Thème aube : accueil (hero) puis résultat complet.
  await page.getByTestId('theme-toggle').click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dawn')
  await page.evaluate(() => window.scrollTo(0, 0))
  await sceneReady(page)
  await pause(page, 1500)
  await shot(page, '24-theme-aube-accueil', false)
  // 28 : bloc résultat + réponse en thème aube (zone découpée de la page complète, sans le hero animé).
  await revealAll(page)
  const zone = await page.locator('.result-wrap').boundingBox()
  if (!zone) throw new Error('zone résultat introuvable')
  await page.screenshot({
    path: join(shots, '28-theme-aube-resultat.png'),
    fullPage: true,
    clip: { x: 0, y: zone.y + (await page.evaluate(() => window.scrollY)), width: 1280, height: zone.height },
  })

  // Fermer la page pour finaliser la vidéo, puis la copier.
  const video = page.video()
  await page.close()
  await video?.saveAs(join(videoDir, 'demo.webm'))
})

// Projet « mobile » (iPhone 13, 390×844) : voir demo/playwright.config.ts.
test('démo mobile : accueil et résultat', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }) // illustration à l'état final pour une capture stable
  await page.clock.install({ time: DATE_FIGEE })
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: H1 })).toBeVisible()
  await shot(page, '18-mobile-accueil')
  await page.getByLabel('Exemple fictif').selectOption('impots')
  await page.getByRole('button', { name: 'Essayer avec un exemple fictif' }).click()
  await expect(page.getByTestId('carte-date')).toBeVisible()
  await page.getByTestId('carte-date').scrollIntoViewIfNeeded()
  await page.waitForTimeout(500)
  await shot(page, '19-mobile-resultat')
})

import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa']

// Mouvement réduit : l'illustration et les révélations sont dans leur état final (mesures déterministes).
test.use({ reducedMotion: 'reduce' })

// Firefox (Playwright) plante quand axe analyse d'un coup un gros bloc (ex. `.result`) ou plusieurs zones :
// on lance donc une analyse par sous-bloc et on cumule ; la couverture est la même sur les trois moteurs.
const RESULT_PARTS = ['.result .disclaimer', '.result .result-head', '.result .tile']
const RESPONSE_PARTS = ['.response .sheet-tools', '.response .sheet', '.response .hint']
const PAGE_PARTS = [
  '.site-header', '.hero', '.trust', '#comment', '#analyser .stepper', '#analyser .panel',
  ...RESULT_PARTS, ...RESPONSE_PARTS,
  '.history .filters', '.history .history-list', '.history .hint', '.history .section-title', '.history > .container > .btn',
  '.site-footer',
]

async function violations(page: Page, include?: string | string[]) {
  const found: string[] = []
  for (const sel of include === undefined ? [undefined] : [include].flat()) {
    const builder = new AxeBuilder({ page }).withTags(TAGS)
    if (sel) {
      builder.include(sel)
      await page.locator(sel).first().evaluate((el) => el.scrollIntoView({ block: 'nearest' }))
    }
    const { violations: list } = await builder.analyze().catch((e: unknown) => { throw new Error(`axe a échoué sur ${sel ?? 'la page'} : ${String(e)}`) })
    found.push(...list.map((v) => `${v.id} (${v.nodes.length}) : ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(' | ')}`))
  }
  return found
}

async function exemple(page: Page) {
  await page.getByLabel('Exemple fictif').selectOption('caf')
  await page.getByRole('button', { name: 'Essayer avec un exemple fictif' }).click()
  await expect(page.getByTestId('carte-date')).toBeVisible()
  await expect(page.getByLabel('Votre lettre (modifiable)')).toBeVisible()
}

for (const scheme of ['dark', 'light'] as const) {
  test.describe(`axe, thème ${scheme === 'dark' ? 'nuit' : 'aube'}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' })
    })

    test('accueil', async ({ page }) => {
      await page.goto('/')
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      expect(await violations(page)).toEqual([])
    })

    test('résultat d’un exemple', async ({ page }) => {
      await page.goto('/')
      await exemple(page)
      expect(await violations(page, RESULT_PARTS)).toEqual([])
    })

    test('modèle de réponse', async ({ page }) => {
      await page.goto('/')
      await exemple(page)
      expect(await violations(page, RESPONSE_PARTS)).toEqual([])
    })

    test('page légale', async ({ page }) => {
      await page.goto('/#/confidentialite')
      await expect(page.getByRole('heading', { level: 1, name: /Politique de confidentialité/ })).toBeVisible()
      expect(await violations(page)).toEqual([])
    })

    test('page complète après analyse et dialogue ouvert', async ({ page, browserName }) => {
      test.skip(browserName === 'firefox', 'Firefox (Playwright) plante (« Page crashed ») quand axe analyse la page entière après un résultat ; les 4 vues requises sont couvertes sur les 3 moteurs')
      await page.goto('/')
      await page.getByLabel('Garder cette analyse dans l’historique de ce navigateur').check()
      await exemple(page)
      expect(await violations(page, PAGE_PARTS)).toEqual([])
      await page.getByRole('button', { name: 'Tout supprimer l’historique' }).click()
      await expect(page.getByRole('dialog')).toBeVisible()
      expect(await violations(page, 'dialog')).toEqual([])
    })
  })
}

test('bascule de thème : état en mémoire, stockage vide', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/')
  const html = page.locator('html')
  await expect(html).toHaveAttribute('data-theme', 'night')
  await page.getByTestId('theme-toggle').click()
  await expect(html).toHaveAttribute('data-theme', 'dawn')
  await expect(page.getByTestId('theme-toggle')).toHaveAttribute('aria-pressed', 'true')
  const stores = await page.evaluate(() => ({ ls: Object.keys(localStorage), ss: Object.keys(sessionStorage), cookie: document.cookie }))
  expect(stores).toEqual({ ls: [], ss: [], cookie: '' })
})

test('pas de défilement horizontal de 320 à 1920 px', async ({ page }) => {
  for (const width of [320, 360, 768, 1280, 1920]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/')
    await exemple(page)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
    expect(overflow, `largeur ${width}`).toBe(false)
  }
})

test('dialogue : focus piégé, Échap ferme et le focus revient au déclencheur', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Garder cette analyse dans l’historique de ce navigateur').check()
  await exemple(page)
  const trigger = page.getByRole('button', { name: 'Tout supprimer l’historique' })
  await trigger.focus()
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog', { name: 'Supprimer tout l’historique ?' })
  await expect(dialog).toBeVisible()
  for (let i = 0; i < 4; i += 1) {
    await page.keyboard.press('Tab')
    expect(await page.evaluate(() => document.activeElement?.closest('dialog') !== null)).toBe(true)
  }
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(trigger).toBeFocused()
  await expect(page.getByTestId('historique')).toBeVisible()
})

import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa']

// Mouvement réduit : l'illustration et les révélations sont dans leur état final (mesures déterministes).
test.use({ reducedMotion: 'reduce' })

async function violations(page: Page, include?: string) {
  const builder = new AxeBuilder({ page }).withTags(TAGS)
  if (include) builder.include(include)
  const { violations: found } = await builder.analyze()
  return found.map((v) => `${v.id} (${v.nodes.length}) : ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(' | ')}`)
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
      expect(await violations(page, '.result')).toEqual([])
    })

    test('modèle de réponse', async ({ page }) => {
      await page.goto('/')
      await exemple(page)
      expect(await violations(page, '.response')).toEqual([])
    })

    test('page légale', async ({ page }) => {
      await page.goto('/#/confidentialite')
      await expect(page.getByRole('heading', { level: 1, name: /Politique de confidentialité/ })).toBeVisible()
      expect(await violations(page)).toEqual([])
    })

    test('page complète après analyse et dialogue ouvert', async ({ page }) => {
      await page.goto('/')
      await page.getByLabel('Garder cette analyse dans l’historique de ce navigateur').check()
      await exemple(page)
      expect(await violations(page)).toEqual([])
      await page.getByRole('button', { name: 'Tout supprimer l’historique' }).click()
      await expect(page.getByRole('dialog')).toBeVisible()
      expect(await violations(page)).toEqual([])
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

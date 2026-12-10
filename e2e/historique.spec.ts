import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'

const CONSENT = 'Garder cette analyse dans l’historique de ce navigateur'

async function exemple(page: Page, id: string) {
  await page.getByLabel('Exemple fictif').selectOption(id)
  await page.getByRole('button', { name: 'Essayer avec un exemple fictif' }).click()
  await expect(page.getByTestId('carte-date')).toBeVisible()
}

test('sans consentement : localStorage vide, pas d’historique', async ({ page }) => {
  await page.goto('/')
  await exemple(page, 'caf')
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([])
  await expect(page.getByTestId('historique')).toHaveCount(0)
})

test('avec consentement : entrée, filtre, suppression, persistance après rechargement', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel(CONSENT).check()
  await exemple(page, 'caf')
  await exemple(page, 'bail')
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual(['clair.historique.v1'])
  const stored = await page.evaluate(() => localStorage.getItem('clair.historique.v1') ?? '')
  expect(stored).not.toContain('MASQUÉ')

  const histo = page.getByTestId('historique')
  await expect(histo.getByTestId('entree-historique')).toHaveCount(2)
  await histo.getByRole('button', { name: 'Bail (1)' }).click()
  await expect(histo.getByTestId('entree-historique')).toHaveCount(1)
  await histo.getByRole('button', { name: /^Supprimer/ }).click()
  await expect(histo.getByTestId('entree-historique')).toHaveCount(0)
  await histo.getByRole('button', { name: 'Toutes (1)' }).click()

  await page.reload()
  await expect(page.getByTestId('entree-historique')).toHaveCount(1)
  await page.getByRole('button', { name: 'Tout supprimer l’historique' }).click()
  const dialog = page.getByRole('dialog', { name: 'Supprimer tout l’historique ?' })
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: 'Tout supprimer' }).click()
  await expect(page.getByTestId('historique')).toHaveCount(0)
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([])
})

test('téléchargement .ics depuis le résultat et depuis l’historique', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel(CONSENT).check()
  await exemple(page, 'caf')
  const [d1] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Ajouter un rappel à mon agenda (.ics)' }).click(),
  ])
  expect(d1.suggestedFilename()).toBe('rappel-clair-caf-2027-01-15.ics')
  const c1 = await readFile((await d1.path()), 'utf8')
  expect(c1.startsWith('BEGIN:VCALENDAR')).toBe(true)
  expect(c1).toContain('DTSTART;VALUE=DATE:20270115')
  expect(c1).toContain('TRIGGER:-P2DT15H')
  expect(c1).toContain('TRIGGER:-PT15H')

  const [d2] = await Promise.all([
    page.waitForEvent('download'),
    page.getByTestId('historique').getByRole('button', { name: /Exporter le rappel/ }).click(),
  ])
  expect((await readFile(await d2.path(), 'utf8')).startsWith('BEGIN:VCALENDAR')).toBe(true)
})

import { expect, test } from '@playwright/test'

test('exemple -> résultat -> modèle éditable -> téléchargement, sans stockage', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Exemple fictif').selectOption('caf')
  await page.getByRole('button', { name: 'Essayer avec un exemple fictif' }).click()
  await expect(page.getByTestId('carte-date')).toContainText('15 janvier 2027')

  const area = page.getByLabel('Votre lettre (modifiable)')
  await expect(area).toHaveValue(/\[Votre nom\]/)
  await expect(area).toHaveValue(/\[Référence du dossier\]/)
  await area.fill('Lettre modifiée [Votre nom]')

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Télécharger (.txt)' }).click(),
  ])
  expect(download.suggestedFilename()).toBe('reponse-courrier.txt')

  const keys = await page.evaluate(() => ({ ls: Object.keys(localStorage), ss: Object.keys(sessionStorage) }))
  expect(keys.ls).toEqual([])
  expect(keys.ss).toEqual([])
  await page.getByRole('button', { name: 'Effacer tout' }).click()
  await expect(page.getByLabel('Votre lettre (modifiable)')).toHaveCount(0)
})

test('navigation vers les pages légales et retour', async ({ page }) => {
  await page.goto('/')
  const pages: Array<[string, RegExp]> = [
    ['Mentions légales', /Mentions légales/],
    ['Confidentialité', /Politique de confidentialité/],
    ['CGU', /Conditions générales/],
  ]
  for (const [lien, titre] of pages) {
    await page.getByRole('navigation', { name: 'Informations légales' }).getByRole('link', { name: lien }).click()
    await expect(page.getByRole('heading', { level: 1, name: titre })).toBeVisible()
    await page.getByRole('link', { name: /Retour à l’accueil/ }).click()
    await expect(page.getByRole('heading', { level: 1, name: /Vos courriers administratifs, enfin clairs/ })).toBeVisible()
  }
})

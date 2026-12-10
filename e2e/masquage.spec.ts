import { expect, test } from '@playwright/test'

test('parcours : coller un courrier fictif, masquer et expliquer', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr')
  await expect(page.getByRole('heading', { level: 1, name: /Vos courriers administratifs, enfin clairs/ })).toBeVisible()
  await expect(page.getByTestId('disclaimer-pied')).toBeVisible()

  await page
    .getByLabel('Collez le texte de votre courrier')
    .fill(
      'Avis de contravention ANTAI.\nMadame Test, 12 rue de la Paix, 75002 Paris.\nN° fiscal 12 34 567 890 123\nIBAN FR76 3000 6000 0112 3456 7890 189\nMontant de l\'amende : 1 234,56 € à payer avant le 15 janvier 2099.',
    )
  await page.getByRole('button', { name: 'Analyser le courrier' }).click()

  const masque = page.getByTestId('texte-masque')
  await expect(masque).toContainText('[ADRESSE MASQUÉE]')
  await expect(masque).toContainText('[NUMÉRO FISCAL MASQUÉ]')
  await expect(masque).toContainText('[IBAN MASQUÉ]')
  await expect(masque).toContainText('[NOM MASQUÉ]')
  await expect(masque).toContainText('1 234,56 €')
  await expect(masque).not.toContainText('FR76')
  await expect(page.getByTestId('liste-masques').getByRole('listitem')).toHaveCount(4)
  await expect(page.getByTestId('carte-date')).toContainText('15 janvier 2099')
  await expect(page.getByTestId('disclaimer-resultat')).toBeVisible()
})

test('exemple fictif : date limite et avertissement visibles', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Exemple fictif').selectOption('caf')
  await page.getByRole('button', { name: 'Essayer avec un exemple fictif' }).click()
  await expect(page.getByRole('heading', { name: 'Date limite' })).toBeVisible()
  await expect(page.getByTestId('carte-date')).toContainText('15 janvier 2027')
  await expect(page.getByRole('heading', { name: 'Étapes à suivre' })).toBeVisible()
  await expect(page.getByTestId('disclaimer-resultat')).toBeVisible()
  await expect(page.getByTestId('disclaimer-resultat')).toContainText("ce n’est pas un conseil juridique")
})

test('fichier non supporté : message d’erreur', async ({ page }) => {
  await page.goto('/')
  await page.locator('#fichier').setInputFiles({
    name: 'courrier.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('bonjour'),
  })
  await expect(page.getByRole('alert')).toContainText('type de fichier')
})

test('mobile : pas de défilement horizontal', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Essayer avec un exemple fictif' }).click()
  await expect(page.getByTestId('carte-date')).toBeVisible()
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
  expect(overflow).toBe(false)
})

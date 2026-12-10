import { expect, test } from '@playwright/test'

test('parcours : coller un courrier fictif et masquer les données', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr')
  await expect(page.getByRole('heading', { level: 1, name: 'CLAIR' })).toBeVisible()

  await page
    .getByLabel('Collez le texte de votre courrier')
    .fill(
      'Madame Test, 12 rue de la Paix, 75002 Paris.\nN° fiscal 12 34 567 890 123\nIBAN FR76 3000 6000 0112 3456 7890 189\nMontant dû : 1 234,56 €',
    )
  await page.getByRole('button', { name: 'Masquer les données sensibles' }).click()

  const masque = page.getByTestId('texte-masque')
  await expect(masque).toContainText('[ADRESSE MASQUÉE]')
  await expect(masque).toContainText('[NUMÉRO FISCAL MASQUÉ]')
  await expect(masque).toContainText('[IBAN MASQUÉ]')
  await expect(masque).toContainText('1 234,56 €')
  await expect(masque).not.toContainText('FR76')
  await expect(page.getByTestId('liste-masques').getByRole('listitem')).toHaveCount(3)
})

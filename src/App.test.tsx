import { describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from './App'
import { ExtractError, type TextExtractor } from './lib/extract'
import type { Explainer } from './lib/explain'
import { ruleExplainer } from './lib/explain'
import { FIXTURES } from './fixtures'

const NOW = new Date(2026, 11, 10)

describe('App', () => {
  it('parcours : coller, masquer, expliquer, avertissement visible', async () => {
    const user = userEvent.setup()
    render(<App now={NOW} />)
    expect(screen.getByRole('heading', { level: 1, name: /Vos courriers administratifs, enfin clairs/ })).toBeInTheDocument()
    // Avertissement présent avant tout résultat (pied de page)
    expect(screen.getByTestId('disclaimer-pied')).toBeVisible()

    await user.type(
      screen.getByLabelText('Collez le texte de votre courrier'),
      'Avis de contravention ANTAI. IBAN FR7630006000011234567890189. Montant de l’amende forfaitaire : 68 € à payer avant le 20 janvier 2027.',
    )
    await user.click(screen.getByRole('button', { name: 'Analyser le courrier' }))

    expect(await screen.findByRole('heading', { name: 'Date limite' })).toBeInTheDocument()
    expect(screen.getByTestId('texte-masque')).toHaveTextContent('IBAN [IBAN MASQUÉ]')
    expect(screen.getByTestId('liste-masques')).toHaveTextContent('FR7630006000011234567890189')
    expect(screen.getByTestId('carte-date')).toHaveTextContent('20 janvier 2027')
    expect(screen.getByTestId('carte-date')).toHaveTextContent('Il reste 41 jours')
    for (const h of ['Qui vous écrit', 'Ce qu’on vous demande', 'Si vous ne faites rien', 'Étapes à suivre']) {
      expect(screen.getByRole('heading', { name: h })).toBeInTheDocument()
    }
    expect(screen.getAllByRole('listitem').length).toBeGreaterThan(3)
    expect(screen.getByTestId('disclaimer-resultat')).toBeVisible()
    expect(screen.getByTestId('disclaimer-pied')).toBeVisible()
  })

  it('l’explication ne reçoit que le texte masqué', async () => {
    const user = userEvent.setup()
    const explain = vi.fn<Explainer['explain']>((t) => ruleExplainer.explain(t))
    render(<App explainer={{ explain }} now={NOW} />)
    await user.type(screen.getByLabelText('Collez le texte de votre courrier'), 'Mon IBAN FR7630006000011234567890189')
    await user.click(screen.getByRole('button', { name: 'Analyser le courrier' }))
    await waitFor(() => expect(explain).toHaveBeenCalledTimes(1))
    expect(explain.mock.calls[0]?.[0]).toBe('Mon IBAN [IBAN MASQUÉ]')
    expect(explain.mock.calls[0]?.[0]).not.toContain('FR76')
  })

  it("texte non reconnu : confiance basse et conseil", async () => {
    const user = userEvent.setup()
    render(<App now={NOW} />)
    await user.type(screen.getByLabelText('Collez le texte de votre courrier'), 'Bonjour')
    await user.click(screen.getByRole('button', { name: 'Analyser le courrier' }))
    expect(await screen.findByText(/pas sûrs de notre lecture/)).toBeInTheDocument()
    expect(screen.getByText(/Aucune donnée sensible détectée/)).toBeInTheDocument()
  })

  it('exemple fictif : charge la fixture choisie', async () => {
    const user = userEvent.setup()
    render(<App now={NOW} />)
    const select = screen.getByLabelText('Exemple fictif')
    expect(select.querySelectorAll('option')).toHaveLength(FIXTURES.length)
    await user.selectOptions(select, 'urssaf')
    await user.click(screen.getByRole('button', { name: 'Essayer avec un exemple fictif' }))
    expect(await screen.findByTestId('carte-date')).toHaveTextContent('31 janvier 2027')
    expect(screen.getByText(/URSSAF \(cotisations sociales\)/)).toBeInTheDocument()
  })

  it('import de fichier : extraction mockée puis analyse', async () => {
    const user = userEvent.setup()
    const extractor: TextExtractor = { extract: vi.fn().mockResolvedValue(FIXTURES[5]?.texte ?? '') }
    render(<App extractor={extractor} now={NOW} />)
    await user.upload(document.getElementById('fichier') as HTMLInputElement, new File(['x'], 'a.pdf', { type: 'application/pdf' }))
    expect(await screen.findByTestId('carte-date')).toHaveTextContent('20 janvier 2027')
  })

  it('erreur d’import : message accessible role=alert', async () => {
    const user = userEvent.setup({ applyAccept: false })
    const extractor: TextExtractor = { extract: vi.fn().mockRejectedValue(new ExtractError('unsupported-type')) }
    render(<App extractor={extractor} />)
    await user.upload(document.getElementById('fichier') as HTMLInputElement, new File(['x'], 'a.docx'))
    expect(await screen.findByRole('alert')).toHaveTextContent('type de fichier')
    expect(screen.queryByTestId('carte-date')).not.toBeInTheDocument()
  })
})

describe('App : consentement, effacement, pages légales', () => {
  it('case décochée par défaut ; Effacer tout vide texte, résultat et réponse ; rien en localStorage', async () => {
    const user = userEvent.setup()
    localStorage.clear()
    render(<App now={NOW} />)
    expect(screen.getByLabelText('Garder cette analyse dans l’historique de ce navigateur')).not.toBeChecked()
    await user.selectOptions(screen.getByLabelText('Exemple fictif'), 'caf')
    await user.click(screen.getByRole('button', { name: 'Essayer avec un exemple fictif' }))
    expect(await screen.findByLabelText('Votre lettre (modifiable)')).toBeInTheDocument()
    expect(localStorage.length).toBe(0)
    await user.click(screen.getByRole('button', { name: 'Effacer tout' }))
    expect(screen.queryByLabelText('Votre lettre (modifiable)')).not.toBeInTheDocument()
    expect(screen.queryByTestId('carte-date')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Collez le texte de votre courrier')).toHaveValue('')
  })

  it('pages légales via le hash', () => {
    window.location.hash = '#/cgu'
    render(<App />)
    expect(screen.getByRole('heading', { level: 1, name: /Conditions générales/ })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Mentions légales' })).toHaveAttribute('href', '#/mentions-legales')
    window.location.hash = ''
  })
})

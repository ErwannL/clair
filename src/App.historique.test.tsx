import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from './App'
import { HISTORY_KEY } from './lib/storage'

const NOW = new Date(2026, 11, 10)
const CONSENT = 'Garder cette analyse dans l’historique de ce navigateur'

async function analyse(user: ReturnType<typeof userEvent.setup>, id: string) {
  await user.selectOptions(screen.getByLabelText('Exemple fictif'), id)
  await user.click(screen.getByRole('button', { name: 'Essayer avec un exemple fictif' }))
  await screen.findByTestId('carte-date')
}

beforeEach(() => localStorage.clear())

describe('historique', () => {
  it('sans consentement : rien en localStorage et pas de section Historique', async () => {
    const user = userEvent.setup()
    render(<App now={NOW} />)
    await analyse(user, 'caf')
    expect(localStorage.length).toBe(0)
    expect(screen.queryByTestId('historique')).not.toBeInTheDocument()
  })

  it('avec consentement : entrée stockée sans texte du courrier, liste, tri, filtre, suppression', async () => {
    const user = userEvent.setup()
    render(<App now={NOW} />)
    await user.click(screen.getByLabelText(CONSENT))
    await analyse(user, 'bail')
    await analyse(user, 'caf')
    await analyse(user, 'amende')

    expect(Object.keys(localStorage)).toEqual([HISTORY_KEY])
    const raw = localStorage.getItem(HISTORY_KEY) ?? ''
    expect(raw).not.toContain('MASQUÉ')
    expect(raw).not.toContain('Exemple')

    const section = screen.getByTestId('historique')
    const items = within(section).getAllByTestId('entree-historique')
    expect(items).toHaveLength(3)
    // Date limite la plus proche d'abord : bail 08/01, CAF 15/01, amende 20/01.
    expect(items[0]).toHaveTextContent('8 janvier 2027')
    expect(items[1]).toHaveTextContent('15 janvier 2027')
    expect(items[2]).toHaveTextContent('20 janvier 2027')

    await user.click(within(section).getByRole('button', { name: 'CAF (1)' }))
    expect(within(section).getAllByTestId('entree-historique')).toHaveLength(1)
    expect(within(section).getByRole('button', { name: 'CAF (1)' })).toHaveAttribute('aria-pressed', 'true')
    expect(within(section).getByRole('button', { name: 'Bail (1)' })).toBeInTheDocument()
    expect(within(section).getByRole('button', { name: 'Autre (0)' })).toBeInTheDocument()

    await user.click(within(section).getByRole('button', { name: /^Supprimer/ }))
    expect(within(section).queryByTestId('entree-historique')).not.toBeInTheDocument()
    expect(within(section).getByText('Aucune analyse dans cette catégorie.')).toBeInTheDocument()

    await user.click(within(section).getByRole('button', { name: 'Toutes (2)' }))
    await user.click(within(section).getByRole('button', { name: 'Tout supprimer l’historique' }))
    const dialog = screen.getByRole('dialog', { name: 'Supprimer tout l’historique ?' })
    expect(localStorage.getItem(HISTORY_KEY)).not.toBeNull()
    await user.click(within(dialog).getByRole('button', { name: 'Tout supprimer' }))
    expect(screen.queryByTestId('historique')).not.toBeInTheDocument()
    expect(localStorage.getItem(HISTORY_KEY)).toBeNull()
  })

  it('« Effacer tout » ne supprime pas l’historique, et l’interface le dit', async () => {
    const user = userEvent.setup()
    render(<App now={NOW} />)
    await user.click(screen.getByLabelText(CONSENT))
    await analyse(user, 'impots')
    await user.click(screen.getByRole('button', { name: 'Effacer tout' }))
    expect(screen.queryByTestId('carte-date')).not.toBeInTheDocument()
    expect(screen.getByTestId('historique')).toBeInTheDocument()
    expect(screen.getByText(/Il ne supprime pas l’historique/)).toBeInTheDocument()
  })

  it('historique rechargé depuis le stockage au montage', async () => {
    const user = userEvent.setup()
    const first = render(<App now={NOW} />)
    await user.click(screen.getByLabelText(CONSENT))
    await analyse(user, 'urssaf')
    first.unmount()
    render(<App now={NOW} />)
    expect(screen.getAllByTestId('entree-historique')).toHaveLength(1)
  })

  it('badge de catégorie sur le résultat ; export .ics depuis le résultat et l’historique', async () => {
    const user = userEvent.setup()
    const blobs: Blob[] = []
    URL.createObjectURL = vi.fn((b: Blob | MediaSource) => { blobs.push(b as Blob); return 'blob:x' })
    URL.revokeObjectURL = vi.fn()
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined)
    render(<App now={NOW} />)
    await user.click(screen.getByLabelText(CONSENT))
    await analyse(user, 'caf')
    expect(screen.getAllByTestId('badge-categorie')[0]).toHaveAttribute('data-categorie', 'caf')

    await user.click(screen.getByRole('button', { name: 'Ajouter un rappel à mon agenda (.ics)' }))
    await user.click(screen.getByRole('button', { name: /Exporter le rappel/ }))
    expect(blobs).toHaveLength(2)
    for (const b of blobs) {
      const text = await b.text()
      expect(text.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true)
      expect(text).toContain('DTSTART;VALUE=DATE:20270115')
    }
  })

  it('pas de bouton .ics sans date limite', async () => {
    const user = userEvent.setup()
    render(<App now={NOW} />)
    await user.type(screen.getByLabelText('Collez le texte de votre courrier'), 'Bonjour')
    await user.click(screen.getByRole('button', { name: 'Analyser le courrier' }))
    await screen.findByText(/pas sûrs de notre lecture/)
    expect(screen.queryByRole('button', { name: /rappel à mon agenda/ })).not.toBeInTheDocument()
  })
})

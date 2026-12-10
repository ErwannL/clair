import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ResponseEditor } from './ResponseEditor'
import type { Explanation } from '../lib/explain'

const E: Explanation = {
  categorie: 'caf', expediteur: 'CAF', resume: '', demande: '', consequences: '', etapes: [],
  confiance: 'haute', dateLimite: { iso: '2027-01-15', source: '' }, montant: null,
}
const NOW = new Date(2026, 11, 10)

afterEach(() => vi.restoreAllMocks())

describe('ResponseEditor', () => {
  it('édition conservée ; changement de type après édition demande confirmation', async () => {
    const user = userEvent.setup()
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true)
    render(<ResponseEditor explanation={E} now={NOW} />)
    const area = screen.getByLabelText('Votre lettre (modifiable)') as HTMLTextAreaElement
    await user.type(area, ' MODIF')
    expect(area.value).toContain('MODIF')
    const select = screen.getByLabelText('Type de réponse')
    await user.selectOptions(select, 'delai')
    expect(confirm).toHaveBeenCalledTimes(1)
    expect(area.value).toContain('MODIF')
    expect(select).toHaveValue('pieces')
    await user.selectOptions(select, 'delai')
    expect(area.value).not.toContain('MODIF')
    expect(area.value).toContain('délai de paiement')
  })

  it('changement de type sans édition : pas de confirmation', async () => {
    const user = userEvent.setup()
    const confirm = vi.spyOn(window, 'confirm')
    render(<ResponseEditor explanation={E} now={NOW} />)
    await user.selectOptions(screen.getByLabelText('Type de réponse'), 'contestation')
    expect(confirm).not.toHaveBeenCalled()
  })

  it('copie le texte courant et affiche la mention', async () => {
    const user = userEvent.setup()
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
    render(<ResponseEditor explanation={E} now={NOW} />)
    await user.type(screen.getByLabelText('Votre lettre (modifiable)'), 'ZZZ')
    await user.click(screen.getByRole('button', { name: 'Copier' }))
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining('ZZZ'))
    expect(await screen.findByText(/Texte copié/)).toBeInTheDocument()
    expect(screen.getByText(/lettre recommandée avec AR conseillée/)).toBeInTheDocument()
  })
})

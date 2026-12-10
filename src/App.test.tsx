import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from './App'

describe('App', () => {
  it('masque les données sensibles et les liste', async () => {
    const user = userEvent.setup()
    render(<App />)
    expect(screen.getByRole('heading', { level: 1, name: 'CLAIR' })).toBeInTheDocument()
    await user.type(
      screen.getByLabelText('Collez le texte de votre courrier'),
      'Mon IBAN FR7630006000011234567890189 merci',
    )
    await user.click(screen.getByRole('button', { name: 'Masquer les données sensibles' }))
    expect(screen.getByTestId('texte-masque')).toHaveTextContent('Mon IBAN [IBAN MASQUÉ] merci')
    expect(screen.getByTestId('liste-masques')).toHaveTextContent('FR7630006000011234567890189')
  })

  it("indique quand rien n'est détecté", async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.type(screen.getByLabelText('Collez le texte de votre courrier'), 'Bonjour')
    await user.click(screen.getByRole('button', { name: 'Masquer les données sensibles' }))
    expect(screen.getByText(/Aucune donnée sensible détectée/)).toBeInTheDocument()
  })
})

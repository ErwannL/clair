import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Disclaimer } from './Disclaimer'

describe('Disclaimer', () => {
  it('affiche l’avertissement exact et les liens officiels', () => {
    render(<Disclaimer />)
    const note = screen.getByRole('note')
    expect(note).toHaveTextContent(
      'CLAIR donne une information générale, ce n’est pas un conseil juridique. En cas de doute, contactez l’organisme qui vous écrit ou un professionnel (avocat, France Services, point-justice).',
    )
    expect(screen.getByRole('link', { name: 'France Services' })).toHaveAttribute('href', 'https://www.france-services.gouv.fr')
    expect(screen.getByRole('link', { name: 'justice.fr' })).toHaveAttribute('href', 'https://www.justice.fr')
    expect(screen.getByRole('link', { name: 'justice.fr' })).toHaveAttribute('rel', expect.stringContaining('noopener'))
  })
})

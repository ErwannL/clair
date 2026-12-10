interface Props {
  variant?: 'resultat' | 'pied'
}

export function Disclaimer({ variant = 'resultat' }: Props) {
  return (
    <aside
      role="note"
      aria-label={variant === 'pied' ? 'Avertissement (pied de page)' : 'Avertissement'}
      className={`disclaimer disclaimer-${variant}`}
      data-testid={`disclaimer-${variant}`}
    >
      <p>
        <strong>CLAIR donne une information générale, ce n’est pas un conseil juridique.</strong> En cas de
        doute, contactez l’organisme qui vous écrit ou un professionnel (avocat, France Services,
        point-justice).
      </p>
      <p>
        Liens officiels :{' '}
        <a href="https://www.france-services.gouv.fr" target="_blank" rel="noopener noreferrer">
          France Services
        </a>
        {' · '}
        <a href="https://www.justice.fr" target="_blank" rel="noopener noreferrer">
          justice.fr
        </a>
      </p>
    </aside>
  )
}

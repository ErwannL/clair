interface Props {
  variant?: 'resultat' | 'pied'
}

export function Disclaimer({ variant = 'resultat' }: Props) {
  return (
    <aside
      role="note"
      aria-label={variant === 'pied' ? 'Avertissement (pied de page)' : 'Avertissement'}
      className={`disclaimer glass disclaimer-${variant}`}
      data-testid={`disclaimer-${variant}`}
    >
      <svg className="disclaimer-icon" viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 3.5l9 16H3z" />
        <path d="M12 10v4.5M12 17.4v.1" />
      </svg>
      <div>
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
      </div>
    </aside>
  )
}

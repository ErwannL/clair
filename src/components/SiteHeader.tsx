export type Theme = 'night' | 'dawn'

interface Props {
  theme: Theme
  onToggleTheme: () => void
  /** Sur une page légale, on n'affiche que le retour à l'accueil. */
  legal?: boolean
}

export function Logo() {
  return (
    <a className="logo" href="#/" aria-label="CLAIR, accueil">
      <span className="logo-word" aria-hidden="true">CLAIR</span>
      <span className="logo-dot" aria-hidden="true" />
    </a>
  )
}

function ThemeIcon({ theme }: { theme: Theme }) {
  // Nuit : on propose l'aube (soleil) ; aube : on propose la nuit (lune).
  return theme === 'night' ? (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <path d="M5 17a7 7 0 0 1 14 0" />
      <path d="M2.5 17h19M12 4v3M4.6 9.6l2 2M19.4 9.6l-2 2" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
    </svg>
  )
}

export function SiteHeader({ theme, onToggleTheme, legal = false }: Props) {
  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Logo />
        {!legal && (
          <nav aria-label="Sections de la page" className="site-nav">
            <a href="#comment">Comment ça marche</a>
            <a href="#analyser">Analyser</a>
            <a href="#/confidentialite">Confidentialité</a>
          </nav>
        )}
        <div className="site-header-tools">
          <span className="pill pill-mint pill-hide-sm">
            <span className="pill-dot" aria-hidden="true" />
            100 % dans votre navigateur
          </span>
          <button
            type="button"
            className="icon-btn"
            aria-pressed={theme === 'dawn'}
            aria-label="Thème aube (clair)"
            onClick={onToggleTheme}
            data-testid="theme-toggle"
          >
            <ThemeIcon theme={theme} />
          </button>
        </div>
      </div>
    </header>
  )
}

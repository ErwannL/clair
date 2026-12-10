import type { ReactNode } from 'react'

const stroke = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false" {...stroke}>
      {children}
    </svg>
  )
}

export function TrustBand() {
  return (
    <section aria-label="Nos engagements" className="trust">
      <ul className="container trust-list">
        <li className="pill pill-glass">
          <Icon>
            <path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3z" />
            <path d="M9 12.2l2.2 2.2L15.4 10" />
          </Icon>
          Données masquées avant l’analyse
        </li>
        <li className="pill pill-glass">
          <Icon>
            <path d="M4 4l16 16" />
            <path d="M7 17.5h9.5a3.5 3.5 0 0 0 .9-6.9A5.5 5.5 0 0 0 8 8.8 4.4 4.4 0 0 0 7 17.5z" />
          </Icon>
          Rien n’est envoyé, rien n’est gardé
        </li>
        <li className="pill pill-glass">
          <Icon>
            <circle cx="12" cy="12" r="8.5" />
            <path d="M9 9.5c.6-1 1.7-1.5 3-1.5 1.6 0 2.7.8 2.7 2 0 1.6-1.7 1.8-2.7 2.3M12 16.2v.1" />
          </Icon>
          Gratuit, sans compte
        </li>
      </ul>
    </section>
  )
}

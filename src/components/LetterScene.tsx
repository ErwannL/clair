import { useEffect, useState, type CSSProperties } from 'react'
import { prefersReducedMotion } from '../lib/viewTransition'

/** Étapes de la boucle : 0 repos, 1 faisceau, 2 masquage, 3 surlignage, 4 pastilles. */
const TIMELINE: Array<[stage: number, at: number]> = [
  [1, 900],
  [2, 1900],
  [3, 3100],
  [4, 4100],
  [0, 10200],
]
const LOOP_MS = 11600

/**
 * Illustration décorative : un courrier fictif sur lequel passe la lumière d'aube.
 * Les données sensibles se recouvrent de barres noires, les informations clés s'illuminent.
 * Tout est en HTML/CSS ; sous prefers-reduced-motion, l'état final est affiché sans animation.
 */
export function LetterScene() {
  const [stage, setStage] = useState(() => (prefersReducedMotion() || typeof window.matchMedia !== 'function' ? 4 : 0))
  const [still] = useState(() => prefersReducedMotion() || typeof window.matchMedia !== 'function')

  useEffect(() => {
    if (still) return
    const timers: number[] = []
    let stopped = false
    const run = () => {
      if (stopped) return
      for (const [s, at] of TIMELINE) timers.push(window.setTimeout(() => setStage(s), at))
      timers.push(window.setTimeout(run, LOOP_MS))
    }
    run()
    return () => {
      stopped = true
      timers.forEach((t) => window.clearTimeout(t))
    }
  }, [still])

  const cls = [
    'scene',
    still ? 'is-still' : '',
    stage >= 1 ? 'on-beam' : '',
    stage >= 2 ? 'on-bars' : '',
    stage >= 3 ? 'on-marks' : '',
    stage >= 4 ? 'on-chips' : '',
  ].filter(Boolean).join(' ')

  return (
    <div className="scene-wrap">
      <p className="visually-hidden">
        Illustration : sur un courrier fictif, la lumière de l’aube passe ; les données sensibles se recouvrent de barres
        noires, tandis que la date limite et le montant s’illuminent.
      </p>
      <div className={cls} aria-hidden="true" data-testid="scene" data-stage={stage}>
        <div className="scene-card">
          <div className="letter">
            <div className="letter-head">
              <span className="letter-seal" />
              <div>
                <p className="letter-org">Centre de traitement des amendes</p>
                <p className="letter-sub">Avis de contravention forfaitaire</p>
              </div>
            </div>
            <p className="letter-line letter-to">
              <span className="redact" style={{ '--i': 0 } as CSSProperties}>Madame Camille Exemple<i /></span>
            </p>
            <p className="letter-line">
              <span className="redact" style={{ '--i': 1 } as CSSProperties}>10 rue de l’Exemple, 00000 Exempleville<i /></span>
            </p>
            <div className="skeleton" />
            <div className="skeleton short" />
            <p className="letter-line letter-key">
              Montant de l’amende :{' '}
              <span className="mark" style={{ '--i': 0 } as CSSProperties}>135,00 €</span>
            </p>
            <p className="letter-line letter-key">
              À payer avant le{' '}
              <span className="mark" style={{ '--i': 1 } as CSSProperties}>15 janvier 2027</span>
            </p>
            <div className="skeleton" />
            <p className="letter-line letter-small">
              IBAN{' '}
              <span className="redact" style={{ '--i': 2 } as CSSProperties}>FR76 0000 0000 0000 0000<i /></span>
            </p>
          </div>
          <div className="beam" />
        </div>
        <span className="chip-float chip-a" style={{ '--i': 0 } as CSSProperties}>Date limite : 15 janv.</span>
        <span className="chip-float chip-b" style={{ '--i': 1 } as CSSProperties}>135 €</span>
        <span className="chip-float chip-c" style={{ '--i': 2 } as CSSProperties}>3 étapes</span>
      </div>
    </div>
  )
}

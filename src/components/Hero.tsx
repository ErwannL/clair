import { LetterScene } from './LetterScene'

interface Props {
  onExample: () => void
}

export function Hero({ onExample }: Props) {
  return (
    <section className="hero" aria-labelledby="titre-hero">
      <div className="aurora" aria-hidden="true">
        <span className="blob blob-amber" />
        <span className="blob blob-coral" />
        <span className="blob blob-mint" />
        <span className="blob blob-sky" />
      </div>
      <div className="container hero-grid">
        <div className="hero-copy">
          <p className="eyebrow">Courriers administratifs, sans le stress</p>
          <h1 id="titre-hero">
            Vos courriers administratifs, enfin{' '}
            <span className="em-wrap">
              <em>clairs</em>
              <svg className="scribble" viewBox="0 0 240 22" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                <path d="M3 15 C 38 5, 82 19, 126 10 S 205 6, 237 12" pathLength={1} />
              </svg>
            </span>
            .
          </h1>
          <p className="hero-sub">
            CAF, impôts, URSSAF, assurance, bail, amende : on vous les explique simplement. Vos données sensibles sont
            masquées avant l’analyse, et rien n’est envoyé.
          </p>
          <div className="hero-cta">
            <a className="btn btn-primary btn-lg" href="#analyser">Analyser un courrier</a>
            <button type="button" className="btn btn-ghost btn-lg" onClick={onExample}>Voir un exemple</button>
          </div>
        </div>
        <LetterScene />
      </div>
      <div className="horizon" aria-hidden="true" />
    </section>
  )
}

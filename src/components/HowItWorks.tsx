import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { prefersReducedMotion } from '../lib/viewTransition'

/**
 * Révélation au scroll : le contenu est visible sans JS ; seul le JS ajoute `reveal-ready`
 * (jamais sous prefers-reduced-motion ni sans IntersectionObserver).
 */
function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  useEffect(() => {
    const root = ref.current
    if (!root || prefersReducedMotion() || typeof IntersectionObserver === 'undefined') return
    const items = Array.from(root.querySelectorAll<HTMLElement>('[data-reveal]'))
    root.classList.add('reveal-ready')
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible')
            io.unobserve(entry.target)
          }
        }
      },
      { threshold: 0.15, rootMargin: '0px 0px -6% 0px' },
    )
    items.forEach((el) => io.observe(el))
    return () => {
      io.disconnect()
      root.classList.remove('reveal-ready')
      items.forEach((el) => el.classList.remove('is-visible'))
    }
  }, [])
  return ref
}

const draw = { fill: 'none', stroke: 'currentColor', strokeWidth: 2.2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

function Drop() {
  return (
    <svg viewBox="0 0 120 90" className="doodle" aria-hidden="true" focusable="false" {...draw}>
      <path d="M38 8 L78 6 L81 52 L36 55 Z" />
      <path d="M45 20 L72 19 M46 29 L70 28 M47 38 L63 37" strokeWidth="1.8" />
      <path d="M60 62 L60 80 M51 72 L60 81 L69 72" className="doodle-accent" />
      <path d="M18 84 C 40 90, 80 90, 102 83" strokeDasharray="2 7" />
    </svg>
  )
}

function Understand() {
  return (
    <svg viewBox="0 0 120 90" className="doodle" aria-hidden="true" focusable="false" {...draw}>
      <path d="M30 14 L76 12 L79 70 L28 72 Z" />
      <path d="M38 28 L66 27 M38 38 L68 37" strokeWidth="1.8" />
      <path d="M37 50 L69 49" className="doodle-accent" strokeWidth="5" />
      <circle cx="88" cy="26" r="9" className="doodle-accent" />
      <path d="M88 8 V12 M104 26 H100 M99 15 L96 18 M77 15 L80 18" className="doodle-accent" strokeWidth="1.8" />
    </svg>
  )
}

function Reply() {
  return (
    <svg viewBox="0 0 120 90" className="doodle" aria-hidden="true" focusable="false" {...draw}>
      <path d="M22 16 L72 14 L75 72 L20 74 Z" />
      <path d="M30 30 L60 29 M30 40 L62 39 M30 50 L48 49" strokeWidth="1.8" />
      <path d="M62 66 L96 28 L104 34 L70 72 L60 74 Z" className="doodle-accent" />
      <path d="M92 32 L100 38" strokeWidth="1.8" />
    </svg>
  )
}

interface Step {
  n: string
  title: string
  text: string
  art: ReactNode
}

const STEPS: Step[] = [
  { n: '1', title: 'Déposez', text: 'Glissez un PDF, une photo, ou collez le texte. Tout est lu dans votre navigateur.', art: <Drop /> },
  { n: '2', title: 'Comprenez', text: 'Qui écrit, ce qu’on vous demande, avant quand, et ce qui arrive si vous ne faites rien.', art: <Understand /> },
  { n: '3', title: 'Répondez', text: 'Un modèle de lettre adapté, que vous modifiez, copiez ou téléchargez. Un rappel pour l’agenda.', art: <Reply /> },
]

export function HowItWorks() {
  const ref = useReveal<HTMLElement>()
  return (
    <section id="comment" className="section" aria-labelledby="titre-comment" ref={ref}>
      <div className="container">
        <p className="eyebrow">Trois gestes</p>
        <h2 id="titre-comment" className="section-title">Comment ça marche</h2>
        <ol className="steps">
          {STEPS.map((s, i) => (
            <li key={s.n} className="step glass" data-reveal style={{ '--i': i } as CSSProperties}>
              <span className="step-num" aria-hidden="true">{s.n}</span>
              <div className="step-art">{s.art}</div>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

import { flushSync } from 'react-dom'

type WithTransition = Document & { startViewTransition?: (cb: () => void) => unknown }

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * Exécute une mise à jour d'état avec la View Transitions API quand elle existe.
 * Amélioration progressive : sans support, ou avec prefers-reduced-motion, la mise à jour est directe.
 */
export function withViewTransition(update: () => void): void {
  const doc = document as WithTransition
  if (typeof doc.startViewTransition !== 'function' || prefersReducedMotion()) {
    update()
    return
  }
  doc.startViewTransition(() => {
    flushSync(update)
  })
}

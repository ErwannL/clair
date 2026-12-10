import { useEffect, useState } from 'react'
import { withViewTransition } from './viewTransition'

export type Route = '/' | '/mentions-legales' | '/confidentialite' | '/cgu'
const ROUTES: Route[] = ['/', '/mentions-legales', '/confidentialite', '/cgu']

export function parseHash(hash: string): Route {
  const path = hash.replace(/^#/, '') || '/'
  return (ROUTES as string[]).includes(path) ? (path as Route) : '/'
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash))
  useEffect(() => {
    const onChange = () => {
      const next = parseHash(window.location.hash)
      // Les ancres internes (#analyser…) ne changent pas de page : pas de transition.
      if (next === route) return
      withViewTransition(() => setRoute(next))
    }
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [route])
  return route
}

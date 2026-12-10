import { useEffect, useState } from 'react'

export type Route = '/' | '/mentions-legales' | '/confidentialite' | '/cgu'
const ROUTES: Route[] = ['/', '/mentions-legales', '/confidentialite', '/cgu']

export function parseHash(hash: string): Route {
  const path = hash.replace(/^#/, '') || '/'
  return (ROUTES as string[]).includes(path) ? (path as Route) : '/'
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash))
  useEffect(() => {
    const on = () => setRoute(parseHash(window.location.hash))
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return route
}

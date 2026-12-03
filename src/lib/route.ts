import { useEffect, useState } from 'react'

export type Route = { page: 'chord'; symbol: string } | { page: 'identify'; shape: string }

const DEFAULT_CHORD = 'C'

export function parseHash(hash: string): Route {
  const [, page = '', ...rest] = hash.replace(/^#/, '').split('/')
  const arg = decodeURIComponent(rest.join('/'))
  if (page === 'identify') return { page: 'identify', shape: arg }
  if (page === 'chord') return { page: 'chord', symbol: arg }
  return { page: 'chord', symbol: DEFAULT_CHORD }
}

export const chordHref = (symbol: string) => `#/chord/${encodeURIComponent(symbol)}`
export const identifyHref = (shape = '') => `#/identify${shape ? `/${encodeURIComponent(shape)}` : ''}`

/** Update the URL without adding a history entry per keystroke. */
export function replaceHash(href: string) {
  if (window.location.hash !== href) {
    window.history.replaceState(null, '', href)
    window.dispatchEvent(new HashChangeEvent('hashchange'))
  }
}

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parseHash(window.location.hash))
  useEffect(() => {
    const onChange = () => setRoute(parseHash(window.location.hash))
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return route
}

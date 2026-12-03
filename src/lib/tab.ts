import type { Frets } from '../engine'

/** Accepts "x32010", "x 3 2 0 1 0" or "x-10-12-12-12-10". */
export function parseTab(text: string): Frets | null {
  const t = text.trim().toLowerCase()
  if (!t) return null
  const parts = /[\s,-]/.test(t) ? t.split(/[\s,-]+/).filter(Boolean) : t.split('')
  if (parts.length !== 6) return null
  const out: Frets = []
  for (const p of parts) {
    if (p === 'x') out.push(null)
    else if (/^\d{1,2}$/.test(p) && Number(p) <= 24) out.push(Number(p))
    else return null
  }
  return out
}

export const formatTab = (frets: Frets) => {
  const wide = frets.some((f) => (f ?? 0) > 9)
  return frets.map((f) => (f === null ? 'x' : f)).join(wide ? '-' : '')
}

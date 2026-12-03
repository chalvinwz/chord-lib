import { fingerShape, type Barre, type Frets } from './fingering'
import { generateShapes, shapeKey } from './generate'
import { parseChord, type ParsedChord } from './parse'
import { scoreShape } from './score'
import { STANDARD, type Tuning } from './tuning'

export interface Voicing {
  key: string
  frets: Frets
  fingers: (number | null)[]
  barres: Barre[]
  baseFret: number
  notes: (string | null)[]
  intervals: (string | null)[]
  bass: string
  labels: string[]
  score: number
}

export interface ChordResult {
  chord: ParsedChord
  voicings: Voicing[]
}

const cache = new Map<string, ChordResult | null>()

export function getVoicings(symbol: string, tuning: Tuning = STANDARD): ChordResult | null {
  const cacheKey = `${tuning.name}|${symbol}`
  if (cache.has(cacheKey)) return cache.get(cacheKey)!

  const chord = parseChord(symbol)
  if (!chord) {
    cache.set(cacheKey, null)
    return null
  }

  const voicings: Voicing[] = []
  for (const frets of generateShapes(chord, tuning)) {
    const fingering = fingerShape(frets)
    if (!fingering) continue
    const info = scoreShape(frets, fingering, chord, tuning)
    voicings.push({
      key: shapeKey(frets),
      frets,
      fingers: fingering.fingers,
      barres: fingering.barres,
      ...info,
    })
  }
  voicings.sort((a, b) => a.score - b.score || a.baseFret - b.baseFret)

  const result = { chord, voicings }
  cache.set(cacheKey, result)
  return result
}

export { parseChord, normalizeSymbol } from './parse'
export { identify } from './identify'
export { STANDARD } from './tuning'
export type { Frets, Barre } from './fingering'
export type { ParsedChord } from './parse'
export type { Tuning } from './tuning'

import type { Frets } from './fingering'
import type { ParsedChord } from './parse'
import { pitchClass, type Tuning } from './tuning'

/** Number of frets a hand covers without stretching (window p..p+3). */
export const HAND_SPAN = 4
const MIN_SOUNDING = 3
const MAX_INTERIOR_MUTES = 1

export const shapeKey = (frets: Frets) => frets.map((f) => (f === null ? 'x' : f)).join('-')

/**
 * Enumerate every fret shape that plays the chord: for each hand position, each string is
 * muted, open, or fretted on a chord tone within reach. Shapes are filtered for completeness
 * and basic playability; fingering and ranking happen later.
 */
export function generateShapes(chord: ParsedChord, tuning: Tuning): Frets[] {
  const allowed = new Set(chord.tones.map((t) => t.pc))
  if (chord.bassPc !== null) allowed.add(chord.bassPc)
  const required = chord.tones.filter((t) => t.required).map((t) => t.pc)
  if (chord.bassPc !== null && !required.includes(chord.bassPc)) required.push(chord.bassPc)

  const n = tuning.strings.length
  const seen = new Set<string>()
  const results: Frets[] = []

  for (let pos = 1; pos + HAND_SPAN - 1 <= tuning.maxFret; pos++) {
    const options: (number | null)[][] = tuning.strings.map((open) => {
      const opts: (number | null)[] = [null]
      if (allowed.has(pitchClass(open))) opts.push(0)
      for (let f = pos; f < pos + HAND_SPAN; f++) {
        if (allowed.has(pitchClass(open + f))) opts.push(f)
      }
      return opts
    })

    const current: Frets = new Array(n).fill(null)
    const walk = (s: number) => {
      if (s === n) {
        if (isValid(current, tuning, required, chord.bassPc)) {
          const key = shapeKey(current)
          if (!seen.has(key)) {
            seen.add(key)
            results.push([...current])
          }
        }
        return
      }
      for (const o of options[s]) {
        current[s] = o
        walk(s + 1)
      }
    }
    walk(0)
  }
  return results
}

function isValid(frets: Frets, tuning: Tuning, required: number[], bassPc: number | null): boolean {
  let first = -1
  let last = -1
  let sounding = 0
  for (let s = 0; s < frets.length; s++) {
    if (frets[s] !== null) {
      if (first < 0) first = s
      last = s
      sounding++
    }
  }
  if (sounding < MIN_SOUNDING) return false
  if (last - first + 1 - sounding > MAX_INTERIOR_MUTES) return false

  const pcs = new Set<number>()
  for (let s = 0; s < frets.length; s++) {
    const f = frets[s]
    if (f !== null) pcs.add(pitchClass(tuning.strings[s] + f))
  }
  for (const pc of required) if (!pcs.has(pc)) return false

  if (bassPc !== null && pitchClass(tuning.strings[first] + frets[first]!) !== bassPc) return false
  return true
}

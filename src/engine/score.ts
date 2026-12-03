import type { Fingering, Frets } from './fingering'
import type { ParsedChord } from './parse'
import { DEFAULT_SPELLING, pitchClass, type Tuning } from './tuning'

export interface ShapeInfo {
  score: number
  labels: string[]
  /** Spelled note per string (null when muted). */
  notes: (string | null)[]
  /** Interval per string relative to the root, e.g. "R", "3", "b7". */
  intervals: (string | null)[]
  bass: string
  /** First fret shown in the diagram (1 means the nut is visible). */
  baseFret: number
}

const INVERSION_LABEL: Record<string, string> = {
  '3': '1st inversion',
  b3: '1st inversion',
  '4': '1st inversion',
  '2': '1st inversion',
  '5': '2nd inversion',
  b5: '2nd inversion',
  '#5': '2nd inversion',
  '7': '3rd inversion',
  b7: '3rd inversion',
  bb7: '3rd inversion',
  '6': '3rd inversion',
}

/** "3M" → "3", "7m" → "b7", "9A" → "#9", "1P" → "R". */
export function shortInterval(interval: string): string {
  const m = interval.match(/^(\d+)([PMmAd]+)$/)
  if (!m) return interval
  const [, num, q] = m
  if (num === '1' || num === '8') return 'R'
  const perfect = ['4', '5', '11', '12'].includes(num)
  if (q === 'P' || q === 'M') return num
  if (q === 'm') return `b${num}`
  if (q === 'A') return `#${num}`
  if (q === 'd') return perfect ? `b${num}` : `bb${num}`
  if (q === 'dd') return `bb${num}`
  return num
}

/** Lower is easier. Combines hand effort with how complete and conventional the voicing is. */
export function scoreShape(frets: Frets, fingering: Fingering, chord: ParsedChord, tuning: Tuning): ShapeInfo {
  const byPc = new Map(chord.tones.map((t) => [t.pc, t]))
  const pcOf = (s: number) => pitchClass(tuning.strings[s] + frets[s]!)

  const notes = frets.map((f, s) => {
    if (f === null) return null
    const pc = pcOf(s)
    if (pc === chord.bassPc) return chord.bassNote
    return byPc.get(pc)?.note ?? DEFAULT_SPELLING[pc]
  })
  const intervals = frets.map((f, s) => {
    if (f === null) return null
    const tone = byPc.get(pcOf(s))
    return tone ? shortInterval(tone.interval) : '•'
  })

  const sounding = frets.map((f, s) => ({ f, s })).filter((x) => x.f !== null)
  const firstString = sounding[0].s
  const lastString = sounding[sounding.length - 1].s
  const bassPc = pcOf(firstString)
  const fretted = sounding.filter((x) => x.f! > 0).map((x) => x.f!)
  const minFret = fretted.length ? Math.min(...fretted) : 0
  const maxFret = fretted.length ? Math.max(...fretted) : 0
  const opens = sounding.filter((x) => x.f === 0).length
  const interiorMutes = lastString - firstString + 1 - sounding.length
  const present = new Set(sounding.map((x) => pcOf(x.s)))
  const missing = chord.tones.filter((t) => !present.has(t.pc)).length
  const widestBarre = Math.max(0, ...fingering.barres.map((b) => b.toString - b.fromString + 1))

  const trebleMutes = frets.length - 1 - lastString

  let score = 0
  score += fingering.fingerCount * 0.8
  score += fretted.length ? (maxFret - minFret) * 1.2 : 0
  score += widestBarre >= 4 ? 1.5 : widestBarre > 0 ? 0.5 : 0
  score += interiorMutes * 4
  // Leaving the low strings out is normal (x32010); muting the top strings while strumming is not.
  score += trebleMutes * 1.5
  score += minFret * 0.12
  score += missing * 1.5
  score -= sounding.length * 0.5
  // Open strings make true open-position chords easier; mixed with high fretted notes they are awkward.
  score += maxFret <= 4 ? -opens * 0.3 : opens * 1.0
  if (firstString >= 3) score += 1.2

  const labels: string[] = []
  const bassTone = byPc.get(bassPc)
  if (chord.bassPc === null) {
    if (bassPc === chord.rootPc) labels.push('Root position')
    else {
      score += 4
      const name = bassTone ? INVERSION_LABEL[shortInterval(bassTone.interval)] : undefined
      labels.push(name ?? `${shortInterval(bassTone?.interval ?? '')} in bass`)
    }
  }
  if (opens > 0) labels.push(maxFret <= 4 ? 'Open' : 'Open strings')
  if (widestBarre >= 4) labels.push('Barre')
  if (missing > 0) labels.push(`No ${chord.tones.filter((t) => !present.has(t.pc)).map((t) => shortInterval(t.interval)).join(', ')}`)

  const baseFret = maxFret <= 4 ? 1 : minFret
  const bass = notes[firstString]!

  return { score: Math.round(score * 100) / 100, labels, notes, intervals, bass, baseFret }
}

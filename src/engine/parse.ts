import { Chord, Interval, Note } from 'tonal'

export interface ChordTone {
  pc: number
  /** Interval name from the root, e.g. "3M", "7m", "9A". */
  interval: string
  /** Spelled note name, e.g. "Bb". */
  note: string
  required: boolean
}

export interface ParsedChord {
  /** Normalised symbol, e.g. "F#m7b5" or "D/F#". */
  symbol: string
  /** Long name from tonal, e.g. "F# half-diminished". */
  name: string
  root: string
  rootPc: number
  tones: ChordTone[]
  /** Forced bass pitch class for slash chords. */
  bassPc: number | null
  bassNote: string | null
}

/** Turn common typed variants into something tonal understands. */
export function normalizeSymbol(input: string): string {
  let s = input.trim().replace(/\s+/g, '')
  s = s
    .replace(/♯/g, '#')
    .replace(/♭/g, 'b')
    .replace(/[Δ∆]/g, 'maj')
    .replace(/ø/g, 'm7b5')
    .replace(/°/g, 'dim')
  if (s.length > 0) s = s[0].toUpperCase() + s.slice(1)
  // "Cmaj" alone is just C major
  s = s.replace(/^([A-G][#b]?)maj$/, '$1')
  return s
}

const NOTE_RE = /^[A-G][#b]?$/

/** Tones that can be left out of a voicing without changing the chord's identity. */
function isOmittable(interval: string, intervals: string[]): boolean {
  if (intervals.length < 4) return false
  if (interval === '5P') return true
  const has13 = intervals.some((i) => i.startsWith('13'))
  const has11 = intervals.some((i) => i.startsWith('11'))
  // In 11th and 13th chords the natural 9th is commonly dropped; in 13ths the natural 11th too.
  if (interval === '9M' && (has13 || has11) && intervals.length >= 6) return true
  if (interval === '11P' && has13) return true
  return false
}

export function parseChord(input: string): ParsedChord | null {
  const symbol = normalizeSymbol(input)
  if (!symbol) return null

  let main = symbol
  let bassNote: string | null = null
  const slash = symbol.lastIndexOf('/')
  if (slash > 0) {
    const after = symbol.slice(slash + 1)
    if (NOTE_RE.test(after)) {
      main = symbol.slice(0, slash)
      bassNote = after
    }
  }

  const chord = Chord.get(main)
  if (chord.empty || !chord.tonic) return null

  const rootPc = Note.chroma(chord.tonic)!
  const seen = new Set<number>()
  const tones: ChordTone[] = []
  chord.intervals.forEach((interval, i) => {
    const pc = (rootPc + Interval.semitones(interval)! + 120) % 12
    if (seen.has(pc)) return
    seen.add(pc)
    tones.push({
      pc,
      interval,
      note: chord.notes[i],
      required: !isOmittable(interval, chord.intervals),
    })
  })

  const bassPc = bassNote ? Note.chroma(bassNote)! : null

  return {
    symbol,
    name: bassNote ? `${chord.name} over ${bassNote}` : chord.name,
    root: chord.tonic,
    rootPc,
    tones,
    bassPc,
    bassNote,
  }
}

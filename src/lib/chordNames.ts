import { ChordType } from 'tonal'

export interface ChordTypeEntry {
  /** Suffix shown to people, e.g. "", "m7", "maj7#11". */
  suffix: string
  aliases: string[]
  name: string
  size: number
}

const ODD_NUMERIC = /^(2|4|67)$/

/** Pick the alias a guitarist would write: "add9" over "Madd9", "maj7#11" over "maj#4". */
function displayAlias(aliases: string[]): string {
  if (aliases.includes('M')) return ''
  const plain = aliases.filter((a) => !/[\^Δ°ø]/.test(a) && !a.startsWith('-'))
  const pool = plain.length ? plain : aliases
  const cost = (a: string) =>
    (/^M(?!aj)/.test(a) ? 2 : 0) + (ODD_NUMERIC.test(a) ? 3 : 0) + (/[#+]4/.test(a) ? 1 : 0)
  return [...pool].sort((a, b) => cost(a) - cost(b))[0]
}

export const CHORD_TYPES: ChordTypeEntry[] = ChordType.all().map((t) => ({
  suffix: displayAlias(t.aliases),
  aliases: t.aliases,
  name: t.name,
  size: t.intervals.length,
}))

const COMMON = ['', 'm', '7', 'maj7', 'm7', 'sus4', 'sus2', 'add9', '6', '9', 'm9', 'dim', 'aug', 'm7b5', 'dim7', '7sus4', '13', '5']
const commonRank = (suffix: string) => {
  const i = COMMON.indexOf(suffix)
  return i < 0 ? COMMON.length : i
}

export const ROOTS = ['C', 'C#', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B']

/** Split "f#m7" into a root ("F#") and the rest ("m7"). */
export function splitRoot(input: string): { root: string; rest: string } | null {
  const m = input
    .trim()
    .replace(/♯/g, '#')
    .replace(/♭/g, 'b')
    .match(/^([A-Ga-g])([#b]?)(.*)$/)
  if (!m) return null
  return { root: m[1].toUpperCase() + m[2], rest: m[3] }
}

/** Chord symbols that complete what has been typed so far. */
export function suggest(input: string, limit = 12): string[] {
  const parts = splitRoot(input)
  if (!parts) return []
  const { root, rest } = parts
  const slash = rest.indexOf('/')
  if (slash >= 0 && !rest.startsWith('6/9')) return []

  const lower = rest.toLowerCase()
  const matches = CHORD_TYPES.filter((t) => {
    if (rest === '') return COMMON.includes(t.suffix)
    if (t.suffix.startsWith(rest) || t.aliases.some((a) => a.startsWith(rest))) return true
    return lower.length >= 3 && t.name.toLowerCase().includes(lower)
  })

  return matches
    .sort((a, b) => commonRank(a.suffix) - commonRank(b.suffix) || a.size - b.size || a.suffix.length - b.suffix.length)
    .slice(0, limit)
    .map((t) => root + t.suffix)
}

/** Pretty-print accidentals: "F#m7b5" → "F♯m7♭5", "Bb" → "B♭". A "b" before a digit or after a note letter is a flat. */
export function prettySymbol(symbol: string): string {
  return symbol.replace(/#/g, '♯').replace(/b(?=\d)/g, '♭').replace(/([A-G])b/g, '$1♭')
}

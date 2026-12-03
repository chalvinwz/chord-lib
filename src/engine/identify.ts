import { Chord } from 'tonal'
import type { Frets } from './fingering'
import { DEFAULT_SPELLING, STANDARD, pitchClass, type Tuning } from './tuning'

export interface Identification {
  /** Distinct notes from the bass up. */
  notes: string[]
  bass: string | null
  /** Candidate chord symbols, best first. Empty when fewer than two distinct notes. */
  names: string[]
}

/** tonal writes major as "CM"; guitarists write "C". */
const tidy = (name: string) => name.replace(/^([A-G][#b]*)M(\/|$)/, '$1$2')

export function identify(frets: Frets, tuning: Tuning = STANDARD): Identification {
  const pcs: number[] = []
  frets.forEach((f, s) => {
    if (f === null) return
    const pc = pitchClass(tuning.strings[s] + f)
    if (!pcs.includes(pc)) pcs.push(pc)
  })
  const notes = pcs.map((pc) => DEFAULT_SPELLING[pc])
  if (notes.length === 0) return { notes, bass: null, names: [] }
  if (notes.length === 1) return { notes, bass: notes[0], names: [] }

  let names = Chord.detect(notes)
  if (names.length === 0) names = Chord.detect(notes, { assumePerfectFifth: true })
  if (names.length === 0 && notes.length === 2) {
    // Two notes a fifth apart is a power chord.
    const diff = (pcs[1] - pcs[0] + 12) % 12
    if (diff === 7) names = [`${notes[0]}5`]
  }
  return { notes, bass: notes[0], names: names.map(tidy) }
}

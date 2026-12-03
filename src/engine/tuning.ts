export interface Tuning {
  name: string
  /** MIDI note of each open string, lowest string first. */
  strings: number[]
  /** Highest fret the generator will use. */
  maxFret: number
}

export const STANDARD: Tuning = {
  name: 'Standard (EADGBE)',
  strings: [40, 45, 50, 55, 59, 64],
  maxFret: 15,
}

export const pitchClass = (midi: number) => ((midi % 12) + 12) % 12

/** Spelling used when no chord context is available (reverse lookup, fretboard labels). */
export const DEFAULT_SPELLING = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']

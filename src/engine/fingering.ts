export type Frets = (number | null)[]

export interface Barre {
  fret: number
  /** Lowest and highest string index covered (0 = low E). */
  fromString: number
  toString: number
  finger: number
}

export interface Fingering {
  /** Finger per string: 1–4, 0 for open, null for muted. */
  fingers: (number | null)[]
  barres: Barre[]
  fingerCount: number
}

interface Note {
  f: number
  s: number
}

interface Group {
  fret: number
  strings: number[]
}

/** True when every string from a to b is fretted at or above `fret` (needed for a barre). */
function canBarre(frets: Frets, fret: number, a: number, b: number): boolean {
  for (let s = a; s <= b; s++) {
    const f = frets[s]
    if (f === null || f < fret) return false
  }
  return true
}

/** Group fretted notes into fingers. Runs of adjacent same-fret strings of length >= minRun share a finger. */
function groupNotes(fretted: Note[], indexBarre: boolean, minFret: number, minRun: number): Group[] {
  const groups: Group[] = []
  const atMin = fretted.filter((x) => x.f === minFret).map((x) => x.s)
  if (indexBarre) groups.push({ fret: minFret, strings: atMin })
  else for (const s of atMin) groups.push({ fret: minFret, strings: [s] })

  const rest = fretted.filter((x) => x.f !== minFret).sort((a, b) => a.f - b.f || a.s - b.s)
  let i = 0
  while (i < rest.length) {
    let j = i
    while (j + 1 < rest.length && rest[j + 1].f === rest[i].f && rest[j + 1].s === rest[j].s + 1) j++
    const run = rest.slice(i, j + 1)
    if (run.length >= minRun) groups.push({ fret: rest[i].f, strings: run.map((x) => x.s) })
    else for (const x of run) groups.push({ fret: x.f, strings: [x.s] })
    i = j + 1
  }
  return groups
}

/**
 * Work out a fingering for a fret shape, or null if it needs more than four fingers.
 * Tries the most natural option first: an index barre only when the lowest-fret notes
 * are spread across 4+ strings (F, Bm, x35553), mini-barres only for runs of 3+ strings,
 * and falls back to more barring only when that is the only way to fit four fingers.
 */
export function fingerShape(frets: Frets): Fingering | null {
  const fretted: Note[] = frets
    .map((f, s) => ({ f, s }))
    .filter((x): x is Note => x.f !== null && x.f > 0)

  const fingers: (number | null)[] = frets.map((f) => (f === null ? null : 0))
  if (fretted.length === 0) return { fingers, barres: [], fingerCount: 0 }

  const minFret = Math.min(...fretted.map((x) => x.f))
  const atMin = fretted.filter((x) => x.f === minFret).map((x) => x.s)
  const lo = Math.min(...atMin)
  const hi = Math.max(...atMin)
  const barrePossible = atMin.length >= 2 && canBarre(frets, minFret, lo, hi)
  const wideBarre = barrePossible && hi - lo >= 3

  const attempts: [boolean, number][] = [
    [wideBarre, 3],
    [barrePossible, 3],
    [barrePossible, 2],
  ]
  let groups: Group[] | null = null
  for (const [barre, minRun] of attempts) {
    const g = groupNotes(fretted, barre, minFret, minRun)
    if (g.length <= 4) {
      groups = g
      break
    }
  }
  if (!groups) return null

  // Finger numbers: roughly one finger per fret, always increasing, always fitting in four.
  groups.sort((a, b) => a.fret - b.fret || a.strings[0] - b.strings[0])
  const barres: Barre[] = []
  let prev = 0
  groups.forEach((g, i) => {
    const ideal = g.fret - minFret + 1
    const maxAllowed = 4 - (groups.length - 1 - i)
    const finger = Math.min(Math.max(prev + 1, ideal), maxAllowed)
    prev = finger
    for (const s of g.strings) fingers[s] = finger
    if (g.strings.length >= 2) {
      barres.push({ fret: g.fret, fromString: Math.min(...g.strings), toString: Math.max(...g.strings), finger })
    }
  })

  return { fingers, barres, fingerCount: groups.length }
}

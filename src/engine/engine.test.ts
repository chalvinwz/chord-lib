import { ChordType } from 'tonal'
import { describe, expect, it } from 'vitest'
import { fingerShape, type Frets } from './fingering'
import { getVoicings, identify, parseChord } from './index'
import { STANDARD, pitchClass } from './tuning'

/** "x32010" → [null,3,2,0,1,0]; dash-separated form for frets ≥ 10: "x-10-12-12-12-10". */
function f(shape: string): Frets {
  const parts = shape.includes('-') ? shape.split('-') : shape.split('')
  return parts.map((c) => (c === 'x' ? null : Number(c)))
}

const keyOf = (shape: string) => f(shape).map((v) => (v === null ? 'x' : v)).join('-')

function keys(symbol: string) {
  const r = getVoicings(symbol)
  expect(r, `${symbol} should parse`).not.toBeNull()
  return r!.voicings.map((v) => v.key)
}

describe('parseChord', () => {
  it('normalises common spellings', () => {
    expect(parseChord('cmaj7')?.symbol).toBe('Cmaj7')
    expect(parseChord('CΔ7')?.symbol).toBe('Cmaj7')
    expect(parseChord('Bø')?.symbol).toBe('Bm7b5')
    expect(parseChord('C♯m')?.root).toBe('C#')
    expect(parseChord('C6/9')?.bassPc).toBeNull()
    expect(parseChord('nonsense')).toBeNull()
  })

  it('reads slash chords', () => {
    const c = parseChord('D/F#')!
    expect(c.root).toBe('D')
    expect(c.bassNote).toBe('F#')
    expect(c.bassPc).toBe(6)
  })

  it('treats the fifth as optional in seventh chords but not triads', () => {
    expect(parseChord('C')!.tones.every((t) => t.required)).toBe(true)
    expect(parseChord('C7')!.tones.find((t) => t.interval === '5P')!.required).toBe(false)
  })
})

describe('getVoicings: well-known shapes are found', () => {
  const cases: [string, string[]][] = [
    ['C', ['x32010', 'x35553', '8-10-10-9-8-8']],
    ['G', ['320003', '320033', '355433']],
    ['Em', ['022000']],
    ['E', ['022100']],
    ['A', ['x02220']],
    ['Am', ['x02210', '577555']],
    ['D', ['xx0232']],
    ['F', ['133211']],
    ['Bm', ['x24432']],
    ['Cmaj7', ['x32000', 'x35453']],
    ['G7', ['320001']],
    ['Dm7', ['xx0211']],
    ['F#m7b5', ['2x221x']],
    ['C7', ['x32310']],
    ['E5', ['022xxx']],
  ]
  for (const [symbol, shapes] of cases) {
    it(symbol, () => {
      const k = keys(symbol)
      for (const s of shapes) expect(k, `${symbol} ${s}`).toContain(keyOf(s))
    })
  }

  it('ranks the standard open chord first', () => {
    expect(keys('C')[0]).toBe(keyOf('x32010'))
    expect(keys('Em')[0]).toBe(keyOf('022000'))
    expect(keys('Am')[0]).toBe(keyOf('x02210'))
    expect(keys('D')[0]).toBe(keyOf('xx0232'))
  })

  it('puts the forced bass note lowest in slash chords', () => {
    const r = getVoicings('D/F#')!
    expect(r.voicings.length).toBeGreaterThan(0)
    for (const v of r.voicings) expect(v.bass).toBe('F#')
    expect(r.voicings.map((v) => v.key)).toContain(keyOf('2x0232'))
  })

  it('every voicing contains all required tones and fits four fingers', () => {
    for (const symbol of ['C', 'F#m7b5', 'Bb13#11', 'Ebmaj9', 'G7b9', 'Asus4']) {
      const r = getVoicings(symbol)!
      const required = r.chord.tones.filter((t) => t.required).map((t) => t.pc)
      for (const v of r.voicings) {
        const pcs = new Set(v.frets.flatMap((fr, s) => (fr === null ? [] : [pitchClass(STANDARD.strings[s] + fr)])))
        for (const pc of required) expect(pcs.has(pc), `${symbol} ${v.key}`).toBe(true)
        expect(Math.max(0, ...v.fingers.map((x) => x ?? 0))).toBeLessThanOrEqual(4)
      }
    }
  })
})

describe('fingerShape', () => {
  it('barres F but not D or A', () => {
    expect(fingerShape(f('133211'))!.barres[0]).toMatchObject({ fret: 1, fromString: 0, toString: 5, finger: 1 })
    expect(fingerShape(f('xx0232'))!.barres).toHaveLength(0)
    expect(fingerShape(f('x02220'))!.barres).toHaveLength(0)
  })

  it('gives the open C its usual fingers', () => {
    expect(fingerShape(f('x32010'))!.fingers).toEqual([null, 3, 2, 0, 1, 0])
  })

  it('rejects shapes needing five fingers', () => {
    expect(fingerShape(f('21324x'))).toBeNull()
  })
})

describe('identify', () => {
  const cases: [string, string][] = [
    ['x32010', 'C'],
    ['022000', 'Em'],
    ['x02210', 'Am'],
    ['2x0232', 'D/F#'],
    ['320001', 'G7'],
    ['x35453', 'Cmaj7'],
    ['022xxx', 'E5'],
  ]
  for (const [shape, name] of cases) {
    it(`${shape} → ${name}`, () => {
      expect(identify(f(shape)).names).toContain(name)
    })
  }

  it('returns no names for a single note', () => {
    expect(identify(f('xxxxx0')).names).toEqual([])
  })
})

describe('coverage', () => {
  it('every root × chord type gives at least one voicing', () => {
    const roots = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']
    const types = ChordType.all().map((t) => t.aliases[0])
    const empty: string[] = []
    const start = performance.now()
    for (const root of roots) {
      for (const type of types) {
        const r = getVoicings(root + type)
        if (!r || r.voicings.length === 0) empty.push(root + type)
      }
    }
    const ms = performance.now() - start
    console.log(`${roots.length * types.length} chords in ${ms.toFixed(0)} ms; ${empty.length} without voicings`)
    if (empty.length) console.log('No voicings:', [...new Set(empty.map((e) => e.replace(/^[A-G]b?#?/, '')))].join(', '))
    // Some 7-note chords cannot be played complete on six strings; keep that list small and known.
    expect(empty.length / (roots.length * types.length)).toBeLessThan(0.05)
  }, 120_000)
})

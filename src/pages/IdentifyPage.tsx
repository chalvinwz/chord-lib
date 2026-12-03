import { useMemo, useState } from 'react'
import { ChordDiagram } from '../components/ChordDiagram'
import { Fretboard } from '../components/Fretboard'
import { identify, parseChord, type Frets } from '../engine'
import { fingerShape } from '../engine/fingering'
import { DEFAULT_SPELLING, STANDARD, pitchClass } from '../engine/tuning'
import { shortInterval } from '../engine/score'
import { prettySymbol } from '../lib/chordNames'
import { chordHref, identifyHref, replaceHash } from '../lib/route'
import { formatTab, parseTab } from '../lib/tab'

const EMPTY: Frets = [null, null, null, null, null, null]

export function IdentifyPage({ shape }: { shape: string }) {
  const [frets, setFrets] = useState<Frets>(() => parseTab(shape) ?? EMPTY)
  const [tabText, setTabText] = useState(() => (parseTab(shape) ? shape : ''))

  const [seenShape, setSeenShape] = useState(shape)

  // Follow the URL when it changes from outside (a link, back button), not on local edits.
  if (shape !== seenShape) {
    setSeenShape(shape)
    const parsed = parseTab(shape)
    if (parsed && formatTab(parsed) !== formatTab(frets)) {
      setFrets(parsed)
      setTabText(formatTab(parsed))
    }
  }

  const update = (next: Frets) => {
    setFrets(next)
    const tab = formatTab(next)
    setTabText(next.every((f) => f === null) ? '' : tab)
    replaceHash(identifyHref(next.every((f) => f === null) ? '' : tab))
  }

  const onTabInput = (value: string) => {
    setTabText(value)
    const parsed = parseTab(value)
    if (parsed) {
      setFrets(parsed)
      replaceHash(identifyHref(formatTab(parsed)))
    }
  }

  const result = useMemo(() => identify(frets), [frets])
  const best = result.names[0]
  const diagram = useMemo(() => {
    const fingering = fingerShape(frets)
    const sounding = frets.filter((f) => f !== null)
    if (!fingering || sounding.length === 0) return null
    const chord = best ? parseChord(best) : null
    const fretted = frets.filter((f): f is number => f !== null && f > 0)
    const min = fretted.length ? Math.min(...fretted) : 1
    const max = fretted.length ? Math.max(...fretted) : 1
    if (max - min > 4) return null
    const byPc = new Map(chord?.tones.map((t) => [t.pc, shortInterval(t.interval)]))
    const pcs = frets.map((f, s) => (f === null ? null : pitchClass(STANDARD.strings[s] + f)))
    return {
      fingering,
      baseFret: max <= 4 ? 1 : min,
      intervals: pcs.map((pc) => (pc === null ? null : (byPc.get(pc) ?? null))),
      notes: pcs.map((pc) => (pc === null ? null : DEFAULT_SPELLING[pc])),
    }
  }, [frets, best])

  const sounding = frets.filter((f) => f !== null).length

  return (
    <section className="identify">
      <div className="identify-head">
        <h1 className="identify-title">{best ? prettySymbol(best) : sounding ? '?' : 'Name a shape'}</h1>
        <p className="identify-sub" aria-live="polite">
          {sounding === 0 && 'Tap the frets you hold down. Tap the nut column to switch a string between open and muted.'}
          {sounding > 0 && result.notes.length < 2 && 'Add at least one more note to make a chord.'}
          {result.notes.length >= 2 && !best && 'These notes don’t make a chord with a standard name. Try adding or moving a note.'}
          {best && (
            <>
              Notes from the bass up: {result.notes.map(prettySymbol).join(', ')}.{' '}
              <a href={chordHref(best)}>See every shape of {prettySymbol(best)}</a>
            </>
          )}
        </p>
        {result.names.length > 1 && (
          <p className="identify-alts">
            Also read as{' '}
            {result.names.slice(1, 6).map((n, i) => (
              <span key={n}>
                {i > 0 && ', '}
                <a href={chordHref(n)}>{prettySymbol(n)}</a>
              </span>
            ))}
          </p>
        )}
      </div>

      <Fretboard frets={frets} onChange={update} />

      <div className="identify-tools">
        <label className="tab-field">
          <span>Or type the shape, low E to high e</span>
          <input
            value={tabText}
            onChange={(e) => onTabInput(e.target.value)}
            placeholder="x32010"
            spellCheck={false}
            autoComplete="off"
            aria-invalid={tabText !== '' && !parseTab(tabText)}
          />
        </label>
        <button type="button" className="clear" onClick={() => update(EMPTY)} disabled={sounding === 0}>
          Clear
        </button>
        {diagram && (
          <div className="identify-diagram">
            <ChordDiagram
              frets={frets}
              fingers={diagram.fingering.fingers}
              barres={diagram.fingering.barres}
              baseFret={diagram.baseFret}
              intervals={diagram.intervals}
              notes={diagram.notes}
              mode="fingers"
              title={best ?? 'Shape'}
            />
          </div>
        )}
      </div>
    </section>
  )
}

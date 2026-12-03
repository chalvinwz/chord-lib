import type { CSSProperties } from 'react'
import type { Frets } from '../engine'
import { DEFAULT_SPELLING, STANDARD, pitchClass } from '../engine/tuning'

interface Props {
  frets: Frets
  onChange: (frets: Frets) => void
}

const FRETS = STANDARD.maxFret
const SINGLE_DOTS = [3, 5, 7, 9, 15]
const STRING_NAMES = ['E', 'A', 'D', 'G', 'B', 'e']
/** Fret widths shrink up the neck like a real scale length (each fret ≈ 1/17.817 shorter). */
const COLUMNS = ['1.5rem', '2.75rem', ...Array.from({ length: FRETS }, (_, i) => `${(4.6 * Math.pow(0.9439, i)).toFixed(2)}rem`)].join(' ')

/**
 * A horizontal neck in tab orientation (high e on top). Click a fret to place a finger on
 * that string, click it again to mute the string; the nut column toggles open/muted.
 */
export function Fretboard({ frets, onChange }: Props) {
  const set = (s: number, value: number | null) => {
    const next = [...frets]
    next[s] = value
    onChange(next)
  }
  const order = [...frets.keys()].reverse()

  return (
    <div className="neck-scroll">
      <div
        className="neck"
        role="grid"
        aria-label="Fretboard. Choose one fret per string."
        style={{ '--cols': COLUMNS } as CSSProperties}
      >
        <div className="neck-row neck-numbers" aria-hidden="true">
          <span className="neck-name" />
          <span className="neck-nut-cell" />
          {Array.from({ length: FRETS }, (_, i) => (
            <span key={i} className="neck-num">
              {i + 1}
            </span>
          ))}
        </div>

        <div className="neck-wood">
          <div className="neck-inlays" aria-hidden="true">
            <span />
            <span />
            {Array.from({ length: FRETS }, (_, i) => {
              const fret = i + 1
              return (
                <span key={fret} className="neck-inlay-cell">
                  {SINGLE_DOTS.includes(fret) && <i />}
                  {fret === 12 && (
                    <>
                      <i className="up" />
                      <i className="down" />
                    </>
                  )}
                </span>
              )
            })}
          </div>

          {order.map((s) => {
            const open = STANDARD.strings[s]
            const value = frets[s]
            return (
              <div key={s} className="neck-row" role="row">
                <span className="neck-name" aria-hidden="true">
                  {STRING_NAMES[s]}
                </span>
                <button
                  type="button"
                  role="gridcell"
                  className="neck-nut-cell"
                  data-state={value === null ? 'muted' : value === 0 ? 'open' : 'fretted'}
                  aria-label={`${STRING_NAMES[s]} string: ${value === null ? 'muted' : value === 0 ? 'open' : `fret ${value}`}. Toggle open or muted.`}
                  onClick={() => set(s, value === 0 ? null : 0)}
                >
                  {value === null ? '×' : value === 0 ? '○' : ''}
                </button>
                {Array.from({ length: FRETS }, (_, i) => {
                  const fret = i + 1
                  const on = value === fret
                  return (
                    <button
                      key={fret}
                      type="button"
                      role="gridcell"
                      className="neck-cell"
                      aria-pressed={on}
                      aria-label={`${STRING_NAMES[s]} string, fret ${fret}, ${DEFAULT_SPELLING[pitchClass(open + fret)]}`}
                      onClick={() => set(s, on ? null : fret)}
                    >
                      <span className="neck-string" style={{ height: `${1 + (5 - s) * 0.35}px` }} />
                      {on && <span className="neck-dot">{DEFAULT_SPELLING[pitchClass(open + fret)]}</span>}
                    </button>
                  )
                })}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

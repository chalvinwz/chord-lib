import type { Barre, Frets } from '../engine'

export type LabelMode = 'fingers' | 'intervals'

interface Props {
  frets: Frets
  fingers: (number | null)[]
  barres: Barre[]
  baseFret: number
  intervals: (string | null)[]
  notes: (string | null)[]
  mode: LabelMode
  title: string
}

const STRINGS = 6
const ROWS = 5
const LEFT = 26
const GAP_X = 16
const TOP = 26
const GAP_Y = 22
const DOT_R = 7.2
const WIDTH = LEFT + GAP_X * (STRINGS - 1) + 14
const HEIGHT = TOP + GAP_Y * ROWS + 20

const xOf = (s: number) => LEFT + s * GAP_X
const yOf = (fret: number, baseFret: number) => TOP + (fret - baseFret + 0.5) * GAP_Y

/** A vertical chord box: low E on the left, nut (or position number) at the top. */
export function ChordDiagram({ frets, fingers, barres, baseFret, intervals, notes, mode, title }: Props) {
  const isRoot = (s: number) => intervals[s] === 'R'
  const label = (s: number) => (mode === 'fingers' ? (fingers[s] ? String(fingers[s]) : '') : (intervals[s] ?? ''))
  const noteName = (s: number) => notes[s]?.replace('#', '♯').replace(/([A-G])b/, '$1♭') ?? ''
  const tab = frets.map((f) => (f === null ? 'x' : f)).join(' ')

  return (
    <svg
      className="diagram"
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      role="img"
      aria-label={`${title}, strings low to high: ${tab}`}
    >
      {baseFret === 1 ? (
        <rect x={xOf(0) - 1} y={TOP - 4} width={xOf(STRINGS - 1) - xOf(0) + 2} height={4} fill="var(--ink)" />
      ) : (
        <text x={xOf(0) - 9} y={yOf(baseFret, baseFret) + 3.5} className="diagram-pos" textAnchor="end">
          {baseFret}
        </text>
      )}

      {Array.from({ length: ROWS + 1 }, (_, r) => (
        <line
          key={`f${r}`}
          x1={xOf(0)}
          x2={xOf(STRINGS - 1)}
          y1={TOP + r * GAP_Y}
          y2={TOP + r * GAP_Y}
          stroke="var(--nickel)"
          strokeWidth={1.2}
        />
      ))}
      {Array.from({ length: STRINGS }, (_, s) => (
        <line
          key={`s${s}`}
          x1={xOf(s)}
          x2={xOf(s)}
          y1={TOP}
          y2={TOP + ROWS * GAP_Y}
          stroke="var(--ink)"
          strokeWidth={1.6 - s * 0.16}
        />
      ))}

      {frets.map((f, s) => {
        if (f === null) {
          return (
            <path
              key={`m${s}`}
              d={`M${xOf(s) - 4} ${TOP - 16}l8 8m0 -8l-8 8`}
              stroke="var(--ink-soft)"
              strokeWidth={1.5}
              strokeLinecap="round"
            />
          )
        }
        if (f === 0) {
          return (
            <circle
              key={`o${s}`}
              cx={xOf(s)}
              cy={TOP - 12}
              r={4.2}
              fill="none"
              stroke={isRoot(s) ? 'var(--brass)' : 'var(--ink)'}
              strokeWidth={isRoot(s) ? 2.2 : 1.5}
            />
          )
        }
        return null
      })}

      {barres.map((b) => (
        <rect
          key={`b${b.fret}`}
          x={xOf(b.fromString) - DOT_R}
          y={yOf(b.fret, baseFret) - DOT_R}
          width={xOf(b.toString) - xOf(b.fromString) + DOT_R * 2}
          height={DOT_R * 2}
          rx={DOT_R}
          fill="var(--ink)"
        />
      ))}

      {frets.map((f, s) => {
        if (f === null || f === 0) return null
        const text = label(s)
        // On a barre, the finger number is shown once, at the barre's lowest string.
        const hideText =
          mode === 'fingers' && barres.some((b) => b.fret === f && s > b.fromString && s <= b.toString)
        return (
          <g key={`d${s}`}>
            <circle cx={xOf(s)} cy={yOf(f, baseFret)} r={DOT_R} fill={isRoot(s) ? 'var(--brass)' : 'var(--ink)'} />
            {!hideText && text && (
              <text
                x={xOf(s)}
                y={yOf(f, baseFret) + 3.2}
                textAnchor="middle"
                className="diagram-dot-label"
                style={{ fontSize: text.length > 2 ? 6.2 : text.length > 1 ? 7.4 : 9 }}
              >
                {text}
              </text>
            )}
          </g>
        )
      })}

      {frets.map((f, s) =>
        f === null ? null : (
          <text key={`n${s}`} x={xOf(s)} y={HEIGHT - 4} textAnchor="middle" className="diagram-note">
            {noteName(s)}
          </text>
        ),
      )}
    </svg>
  )
}

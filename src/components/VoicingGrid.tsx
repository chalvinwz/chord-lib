import { useState } from 'react'
import type { Voicing } from '../engine'
import { formatTab } from '../lib/tab'
import { ChordDiagram, type LabelMode } from './ChordDiagram'

const PAGE = 24

interface Props {
  voicings: Voicing[]
  title: string
}

export function VoicingGrid({ voicings, title }: Props) {
  const [mode, setMode] = useState<LabelMode>('fingers')
  const [limit, setLimit] = useState(PAGE)
  const shown = voicings.slice(0, limit)

  return (
    <section className="voicings" aria-label={`Voicings of ${title}`}>
      <div className="voicings-bar">
        <p className="voicings-count">
          {voicings.length} {voicings.length === 1 ? 'shape' : 'shapes'}, easiest first
        </p>
        <div className="segmented" role="radiogroup" aria-label="Show on dots">
          {(['fingers', 'intervals'] as const).map((m) => (
            <button key={m} type="button" role="radio" aria-checked={mode === m} onClick={() => setMode(m)}>
              {m === 'fingers' ? 'Fingers' : 'Intervals'}
            </button>
          ))}
        </div>
      </div>

      <ol className="grid">
        {shown.map((v) => (
          <li key={v.key} className="shape">
            <ChordDiagram
              frets={v.frets}
              fingers={v.fingers}
              barres={v.barres}
              baseFret={v.baseFret}
              intervals={v.intervals}
              notes={v.notes}
              mode={mode}
              title={title}
            />
            <p className="shape-tab">{formatTab(v.frets)}</p>
            <p className="shape-tags">{v.labels.join(', ')}</p>
          </li>
        ))}
      </ol>

      {voicings.length > limit && (
        <button type="button" className="more" onClick={() => setLimit(voicings.length)}>
          Show all {voicings.length} shapes
        </button>
      )}
    </section>
  )
}

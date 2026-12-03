import { useMemo, useRef, useState } from 'react'
import { VoicingGrid } from '../components/VoicingGrid'
import { getVoicings } from '../engine'
import { prettySymbol, suggest } from '../lib/chordNames'
import { chordHref, replaceHash } from '../lib/route'

export function SearchPage({ symbol }: { symbol: string }) {
  const [text, setText] = useState(symbol)
  const [seenSymbol, setSeenSymbol] = useState(symbol)
  const inputRef = useRef<HTMLInputElement>(null)

  // Follow the URL when it changes from outside (a suggestion link, back button).
  if (symbol !== seenSymbol) {
    setSeenSymbol(symbol)
    if (text.trim() !== symbol) setText(symbol)
  }

  const result = useMemo(() => (text.trim() ? getVoicings(text) : null), [text])
  const suggestions = useMemo(() => suggest(text).filter((s) => s !== result?.chord.symbol), [text, result])

  const onChange = (value: string) => {
    setText(value)
    replaceHash(chordHref(value.trim()))
  }

  const chord = result?.chord
  const title = chord ? prettySymbol(chord.symbol) : ''

  return (
    <>
      <section className="hero">
        <label htmlFor="chord-input" className="hero-label">
          Type a chord name
        </label>
        <input
          id="chord-input"
          ref={inputRef}
          className="hero-input"
          value={text}
          onChange={(e) => onChange(e.target.value)}
          spellCheck={false}
          autoComplete="off"
          autoCapitalize="off"
          autoFocus
          placeholder="Cmaj7"
          aria-describedby="chord-meta"
        />
        <div id="chord-meta" className="hero-meta" aria-live="polite">
          {chord ? (
            <>
              <span className="chord-name">{chord.name}</span>
              <span className="tones">
                {chord.tones.map((t) => (
                  <span key={t.pc} className={t.interval === '1P' ? 'tone tone-root' : 'tone'} title={t.required ? undefined : 'Can be left out'}>
                    {prettySymbol(t.note)}
                    {!t.required && <sup>opt</sup>}
                  </span>
                ))}
                {chord.bassNote && <span className="tone tone-bass">/{prettySymbol(chord.bassNote)}</span>}
              </span>
            </>
          ) : text.trim() ? (
            <span className="hero-error">
              “{text.trim()}” isn’t a chord name this library knows. Try Cm7, F#7b9, Bbmaj9 or D/F#.
            </span>
          ) : (
            <span className="hero-hint">Start with a note, then add the chord type: Am, G7, Ebmaj7, C/E.</span>
          )}
        </div>

        {suggestions.length > 0 && (
          <ul className="suggestions" aria-label="Related chords">
            {suggestions.map((s) => (
              <li key={s}>
                <a href={chordHref(s)} onClick={() => inputRef.current?.focus()}>
                  {prettySymbol(s)}
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>

      {result && result.voicings.length > 0 && <VoicingGrid key={result.chord.symbol} voicings={result.voicings} title={title} />}
      {result && result.voicings.length === 0 && (
        <p className="empty">
          No shape within a four-fret reach plays every required note of {title}. Try a simpler version, such as
          dropping an extension.
        </p>
      )}
    </>
  )
}

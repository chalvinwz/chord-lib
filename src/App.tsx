import { IdentifyPage } from './pages/IdentifyPage'
import { SearchPage } from './pages/SearchPage'
import { chordHref, identifyHref, useRoute } from './lib/route'
import './App.css'

export default function App() {
  const route = useRoute()

  return (
    <div className="app">
      <header className="masthead">
        <a className="wordmark" href={chordHref('C')}>
          Chord Library
        </a>
        <nav className="tabs" aria-label="Mode">
          <a href={chordHref(route.page === 'chord' ? route.symbol : 'C')} aria-current={route.page === 'chord' ? 'page' : undefined}>
            Find a chord
          </a>
          <a href={identifyHref()} aria-current={route.page === 'identify' ? 'page' : undefined}>
            Name a shape
          </a>
        </nav>
      </header>

      <main>{route.page === 'chord' ? <SearchPage symbol={route.symbol} /> : <IdentifyPage shape={route.shape} />}</main>

      <footer className="colophon">
        Standard tuning, frets 0–15. Shapes are generated from the chord's notes and ranked by how easy they are to
        play.
      </footer>
    </div>
  )
}

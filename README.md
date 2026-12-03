# Chord Library

Search any guitar chord and see every playable shape, ranked easiest first. Tap frets on the fretboard to name a shape.

Shapes are generated, not hand-entered: [tonal](https://github.com/tonaljs/tonal) reads the chord name, then the engine tries every muted, open or fretted string within a four-fret reach at each position up the neck, keeps the ones that contain the chord's required notes and fit four fingers, and ranks them by fingers, stretch, barres and inversion.

## Develop

```bash
npm install
npm run dev
npm test
```

## Layout

- `src/engine/`: chord parsing, shape generation, fingering, ranking and reverse lookup (pure TypeScript, tested)
- `src/components/`: chord diagram (SVG) and clickable fretboard
- `src/pages/`: the search and "name a shape" pages

## Deploy

Pushing to `main` runs `.github/workflows/deploy.yml`, which tests, builds and publishes to GitHub Pages.

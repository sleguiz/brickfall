# Brickfall

A brick breaker for phones. Drag anywhere to move the paddle, tap to launch.
Ten hand-made levels, then endless random ones that keep getting faster.

Power-ups: ×3 multiball, ↔ wide paddle, ≈ slow ball, 🔥 fireball (smashes through anything), ♥ extra life.
Grey steel bricks only break with the fireball. Breaking bricks in a row without touching the paddle raises the points per brick, up to ×8.

## Ante Portas

A second game, opened from the button on Brickfall's title screen or directly at
`https://sleguiz.github.io/brickfall/ante-portas/`. Turn-based strategy: march Hannibal, Pyrrhus or Spartacus on Rome,
giving secret orders on a battle line that bends, against a computer rival that thinks ahead and learns your habits.
Progress is saved on the phone. **Records → Move your save** copies it to or from another copy of the game.

## Install on Android

1. Open `https://sleguiz.github.io/brickfall/` in Chrome.
2. Menu (⋮) → **Add to home screen** → **Install**.
3. It opens full screen like an app and works offline after the first visit.

Best score and furthest level are saved on the phone.

## Files

- `index.html`: the whole game
- `ante-portas/index.html`: Ante Portas, built from `ante-portas/src` with `python3 ante-portas/build.py`
- `sw.js`, `manifest.webmanifest`, `icon-*.png`: offline support and the home-screen icon

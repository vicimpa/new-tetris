# New Tetris

A browser Tetris game built with React, Signals, and Canvas 2D.

[Play New Tetris](https://vicimpa.github.io/new-tetris/) · [Author on GitHub](https://github.com/vicimpa)

## Screenshots

![Marathon with a four-row stack and a vertical piece lined up over the final gap](screen/screen1.png)

*Marathon gameplay with the hold slot, next queue, and ghost piece.*

![A four-line Perfect Clear lights up the geometric background and sends sparks across the field](screen/screen2.png)

*Four-line Perfect Clear with particles and a wave through the animated background.*

<img src="screen/screen3.png" alt="New Tetris on a phone with touch controls below the playfield" width="330">

*Portrait layout with on-screen controls. Landscape play also keeps the controls within reach.*

## Game modes

| Mode | Goal |
| --- | --- |
| **Marathon** | Keep the stack below the ceiling as gravity speeds up every 10 cleared lines. |
| **40-line Sprint** | Clear 40 lines as quickly as possible. |
| **Zen** | Play without automatic gravity or a lock timer. |

Pieces come from a seeded seven-bag, and rotation uses SRS wall kicks. Scoring includes T-spins, combos, back-to-back clears, and Perfect Clears. Use **Retry seed** from the pause menu to play the same piece sequence again.

## Controls

| Action | Default keyboard | Standard gamepad |
| --- | --- | --- |
| Move | ← / → or A / D | D-pad or left stick |
| Rotate clockwise | ↑ or W | A / Cross |
| Rotate counterclockwise | Z or Q | X / Square |
| Soft drop | ↓ or S | D-pad ↓ or left stick ↓ |
| Hard drop | Space or X | D-pad ↑ or Y / Triangle |
| Hold | Enter or C | Either shoulder button |
| Pause / resume | Esc | Start / Options |

On touchscreens, use the on-screen buttons or gesture directly on the field. Drag sideways to move, tap to rotate, drag down slowly to soft drop, flick down to hard drop, and swipe up to hold. Touch the field with two fingers to pause.

**Settings → Input** lets you remap keyboard controls and tune the hold delay (DAS) and repeat interval (ARR) for keyboard, gamepad, and touch buttons.

## Replays, effects, and offline play

- **Replays** can save a run locally, play it back, or import and export it as JSON.
- **Effects** include an animated mesh background, screen shake, particles, and a warning when the stack approaches the ceiling. The game synthesizes audio in the browser, with a separate volume control for danger cues.
- **Settings → Render profiler** shows FPS, frame times, and CPU time for the board, background, effects, and input.
- The production build can be installed and played offline after the first visit finishes caching.

## Run locally

```bash
git clone https://github.com/vicimpa/new-tetris.git
cd new-tetris
bun install
bun run dev
```

Open [localhost:3344](http://localhost:3344). To preview the production build and test offline play, run `bun run build` and then `bun run preview`. Run the game engine and replay tests with `bun test`.

## Project structure

- [`src/core`](src/core) contains gameplay, input controllers, scoring, and replays.
- [`src/ui`](src/ui) contains the React interface and Canvas layers.
- [`src/sound`](src/sound) contains the Web Audio synthesizer and sound cues.
- [`public`](public) contains the install manifest and icons.
- [`tests`](tests) covers the game engine and replay determinism.

## License

MIT.

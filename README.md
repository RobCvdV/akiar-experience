# Akiar Experience

A night sky that becomes music when you touch it. At first there is almost
nothing: a few stars breathing in the dark, a drone with far-away bells. A
star you come near lights up and sings a tone of the harmony; a click plays a
short arpeggio that fades; scrolling or swiping turns the sky about a random
axis. The more you play, the further the music grows: a heartbeat, tuned
ticks, swung brushes and a walking bass, a glass arpeggio, a dreamy lead,
then the drums go double time into a liquid drum'n'bass with jungle breaks,
a deep sub and rolling sixteenths — and
the sky follows, stars swaying on the beat, gas clouds and waves of colour in
the harmony's hues. Leave it alone and it settles back into the dark.

The music is a [synthor](https://github.com/RobCvdV/synthor) song played by
synthor's headless player and conducted by its `GameConductor`, like Zwap's
music. See [`docs/MUSIC.md`](docs/MUSIC.md) for the score and how the page
conducts it.

## Commands

```bash
npm run dev        # dev server (http://localhost:5173); window.__music in the console
npm test           # vitest: score reading, engagement, phrases, sky geometry
npm run typecheck  # tsc -b
npm run build      # typecheck + production build into dist/
npm run score      # rebuild public/music/akiar.synthor (needs ../synthor checked out)
npm run check      # biome lint + format check
```

## Deploy

`.github/workflows/pages.yml` builds, tests and publishes to GitHub Pages on
every push to `main` or the working branch (and by hand from the Actions
tab): `https://robcvdv.github.io/akiar-experience/`. One-time setup:
Settings → Pages → Source: **GitHub Actions**.

## Layout

| Path | What it does |
|---|---|
| `src/Experience.tsx` | The canvas, input (pointer, touch, wheel, keys) and the frame loop |
| `src/music/Music.ts` | Loads the score, starts it on the first gesture, conducts it, tells each frame what is heard |
| `src/music/engagement.ts` | Pure: gestures → the conductor's progress (0..1), click streaks, slow fading |
| `src/music/score.ts` | Pure: a cue's row → pattern row, the notes struck there, the harmony sounding |
| `src/music/tempo.ts` | Pure: each stage's tempo, eased so the music speeds up and slows down gradually |
| `src/music/phrases.ts` | Pure: a star's tone and a click's arpeggio in the harmony of the moment |
| `src/visuals/effects.ts` | Pure: threads between stars, the shockwave's push, the hold's pull, and what each stage shows |
| `src/visuals/gestures.ts` | Pure: what two fingers do (pan, twist, pinch) and how a drag rolls the sky |
| `src/visuals/space.ts` | Pure: stars, quaternion rotation, projection, pitch-class colours |
| `src/visuals/Sky.ts` | Draws the gas, waves, stars and ripples from each frame's state |
| `scripts/score/` | Writes the synthor score: instruments, harmony, patterns, game settings |
| `vendor/synthor-player/` | The synthor player build (`SYNTHOR_COMMIT` names its synthor commit) |

The page opens on a quiet cue, "tik/klik om te luisteren" (tap/click to listen): that tap is what lets
the browser play audio (iOS only allows it inside a tap), so the audio
context is made right there and the tap plays the first arpeggio.

Interaction: one finger, or the mouse with its left button held, draws a
melody: a tone on every sixteenth while the hand moves, stepping up as it
rises and down as it falls through the harmony of the moment; the stars it
passes light up and are threaded into a constellation that slowly fades.
Hovering without a button plays a star now and then as it passes.
Click or tap: an arpeggio and a shockwave that pushes the stars aside. Press
and hold: a gravity well (the stars around the finger are pulled in and light
up, a held tone sounds; drag it through the sky). Steering is separate, so
drawing never spins the sky: two fingers roll it with their move, turn it
with their twist and zoom with their spread; on a computer the right mouse
button rolls it, a trackpad pinch zooms, and a scroll or the arrow keys turn
it gently. Space or enter plays an arpeggio somewhere. The button bottom right mutes. `?debug` shows the audio settings,
frame rate and section; `?latency=…` tries another buffer size (see
`docs/MUSIC.md`, CPU). Reduced-motion preferences calm the
movement down.

# Snake Clash 🐍

You start as a baby snake in a garden full of rival snakes. Gobble the little
balls to get longer — and eat any snake **smaller** than you. Bump into a
**bigger** snake, or a wall, and you're the snack.

Open `index.html` — no build step, works offline.

## Rules

- 24×18 garden with **no walls** — slither off an edge and you come back on the
  other side. The dashed border is the hint.
- Balls: +1 length each. Ten are always on the field.
- Snake vs snake: bump a **smaller** snake and you eat it (gaining half its
  length, at least 2) — it's swallowed with a small 💥 and hatches again
  elsewhere as a baby. Bump a **bigger** one and you're done. You only lose by
  bumping into a bigger snake yourself; one running into your side can't end
  your run. **Same size and
  nobody gets hurt.** Sizes are compared as they stood at the *start* of the
  tick, so a head-on clash always has one clear winner.
- Your own tail is safe to slither through.
- Speed ramps with your size: `SLOW` (400ms/move) as a baby down to `FAST`
  (130ms) — 9ms quicker per segment. Being long is the difficulty.
- Best length is kept in `localStorage`.

## Smooth motion

Snakes aren't redrawn each tick. Each segment keeps its own `<rect>`; one
`requestAnimationFrame` loop runs a game tick every `speedOf()` ms and, every
frame in between, sets each segment's `transform` part-way from its old square
to its new one (`slide()`). Crossing an edge, a segment slides out for the
first half of the move and in from the far side for the second; a freshly
hatched rival just appears. (CSS transitions on the SVG `transform` attribute
stuttered on iPad Safari, hence JS.) Reduced motion snaps square to square.

## Finding yourself

Your snake has a white outline and a pulsing white ring around its head, and a
**YOU** tag floats over it for the first few seconds.

## Crash

When you hit a bigger snake the garden freezes, the board shakes, a 💥 pops
where you hit, and your snake bursts into tumbling pieces (`crash()` /
`crashing()`), then the game-over card appears ~1.3s later.

## Controls

Swipe anywhere on the board to turn. Arrow keys work on a laptop. No U-turns —
you can't double back into your own neck.

## Rivals

Rival snakes chase the nearest ball and avoid any snake their own size or
bigger (`rivalDir`). They don't hunt you on purpose — they just get in the way,
which is what makes the garden crowded.

## Test

```
node test.js
```

Runs on the pure logic: `tick()` for moving, eating, being eaten, walls, and
self-crossing, plus a 60-tick auto-run asserting the rivals stay on the board
and the field restocks.

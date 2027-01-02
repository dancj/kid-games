# Snake Clash 🐍

You start as a baby snake in a garden full of rival snakes. Gobble the little
balls to get longer — and eat any snake **smaller** than you. Grow to the
level's goal length to win and unlock the next map. Bump into a **bigger**
snake, or a rock, and you're the snack.

Open `index.html` — no build step, works offline.

## Levels

Pick a level on the title screen (map preview + goal). Locked levels show
grayed with 🔒; winning one unlocks the next (kept in `localStorage`).

| # | Map | Goal | Rivals |
|---|-----|------|--------|
| 1 | Open garden | 10 | 2 |
| 2 | Rock garden | 12 | 3 |
| 3 | Fence (gates in the middle of each side) | 14 | 3 |
| 4 | Hedge rows | 16 | 3 |
| 5 | Ring | 18 | 4 |
| 6 | Maze | 20 | 4 |

Maps are ASCII art in `LEVELS` (`game.js`): 24×18, `#` = rock. You always
start on row 9 heading right, so keep row 9 clear — `test.js` checks the size,
the clear start row, and that each goal is longer than the last. To add a
level, draw a map and add a row.

## Rules

- 24×18 garden. The **edges are open** — slither off one and you come back on
  the other side (the dashed border is the hint). Rocks are solid.
- Balls: +1 length each. Ten are always on the field.
- Snake vs snake: bump a **smaller** snake and you eat it (gaining half its
  length, at least 2) — it's swallowed with a small 💥 and hatches again
  elsewhere as a baby. Bump a **bigger** one and you crash. **Same size and
  nobody gets hurt.** Sizes are compared as they stood at the *start* of the
  tick.
- A rival that runs into **you** always crashes, whatever its size, and you
  gobble it up. You only ever lose by bumping into something yourself.
- Your own tail is safe to slither through.
- Speed ramps with your size: `SLOW` (400ms/move) as a baby down to `FAST`
  (130ms) — 9ms quicker per segment.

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

Push the joystick beside (or under) the board to turn; it steers as soon as your finger moves. Arrow keys work on a laptop. No U-turns —
you can't double back into your own neck.

## Rivals

Rival snakes chase the nearest ball and steer clear of rocks, of you, and of
any snake bigger than they are (`rivalDir`). They only crash into you when
boxed in — or when you cut them off.

## Test

```
node test.js
```

Runs on the pure logic: `tick()` for moving, eating, being eaten, rivals
crashing into you, rocks, winning, and self-crossing; `slide()` for the glide;
every level map; and auto-runs asserting rivals and balls never land on rocks.

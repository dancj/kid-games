# Squishy Tennis 🎾

Side-view tennis for squishy toys, in the spirit of the old one-button slime
sports games. Pick your squishy, pick who to play, then move and jump to bop
the ball over the net. First to **5** wins.

Open `index.html` — no build step, works offline.

## Stations

1. **Pick your squishy** — Mochi (round), Cube, Pineapple, Berry, Donut, Kitty.
   All the same speed; the shape is just for looks (and what the ball bounces off).
2. **Who do you want to play?** — the other five, easiest first (⭐ to ⭐⭐⭐⭐⭐).
   Beat one to unlock the next (kept in `localStorage`); locked ones show 🔒.
3. **Play.**

## Controls

Push the joystick left/right to walk, tap ⬆ to jump. Each is its own finger, so you can hold
one and tap another. Or tap the court and your squishy walks there. Arrow keys /
A D and W / space work on a laptop. A jump tapped just before landing still
happens (`JUMP_BUF`).

## Rules

- The ball may bounce **once** on your side. A second bounce is a point for the
  other side. The count starts again whenever the ball crosses the net.
- No outs: the padded walls at both ends bounce the ball back.
- The next serve drops on the side that lost the point.
- A yellow ring shows where the ball will land on your side.

## Hitting

Any touch pops the ball (`hit()`): up at `POP`, and toward the net at `AIM` —
enough that a centre hit clears the net from anywhere on your side (tested for
every squishy). Where it lands on you steers it: your front edge (net side) adds
up to `KICK`, your back edge takes it off. Running while you hit carries the ball
along (`CARRY`). Hitting while in the air is a **smash**: faster and flatter.

Every hit in a rally runs the ball's clock 5% faster (`PACE_UP`, up to
`MAX_PACE`): same arcs, less time, so long rallies end.

## Opponents

| # | Speed | Looks again every | Stands off by | Misjudges a ball | Aims away from you | Jumps to smash |
|---|-------|-------------------|---------------|------------------|--------------------|----------------|
| 1 | 170 | 0.6 s | 40 | 30% | no, plays to your middle | never |
| 2 | 200 | 0.5 s | 36 | 24% | a little | never |
| 3 | 240 | 0.4 s | 28 | 18% | half | 15% |
| 4 | 285 | 0.28 s | 20 | 12% | mostly | 35% |
| 5 | 330 | 0.18 s | 12 | 7% | yes | 55% |

You walk at 380, faster than all of them. The computer looks ahead at the ball's
flight (`predict()`), stands where it drops to head height, shifted so its pop
sends the ball toward its goal (`spot()`). A misjudged ball (`slip`) sends it
`SLIP` the wrong way; it never misjudges its own serve. All the tuning knobs are
constants at the top of `game.js`.

## Squish

Each squishy wobbles on a spring (`wobble()`): jumping stretches it, landing and
hitting squash it. Eyes follow the ball; scoring shows ^ ^, losing a point > <.
Reduced motion turns the wobble off.

## Test

```
node test.js
```

Checks bounces off squishies, walls and net, the pop, smash and carry, that a
centre hit always clears the net, that the ball never leaves the view, the
one-bounce rule, serving, winning at 5, walking and jumping, that every
opponent can serve, that aimed returns go away from you, and whole matches: a
fair player bot beats opponent 1 more often than opponent 5, and standing still
loses.

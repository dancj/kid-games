# Tunnel Pong 🏓

Pong down a 3D tunnel. You look in from your end; your see-through paddle is
right in front of you and a critter's paddle is at the far end. Hit the ball
back down the tunnel — first to **5** wins.

Open `index.html` — no build step, works offline.

## Controls

Touch where you want your paddle and it glides there (keep your finger down
and it follows). Mouse pointing works too, and arrow keys / WASD on a laptop.
The paddle moves up, down, left and right, at most `PSPEED` units/s.

Dragging is allowed here on purpose, an exception to the repo's tap-only
rule: sliding the paddle is how you put spin on the ball. Tapping alone
still works.

## Spin

Whatever way your paddle is **moving** when it hits the ball, that spin is
**added** to the spin the ball already has, and the ball **curves** as it
flies (`addSpin()` adds paddle speed × `SPIN`, capped at `SPIN_MAX`; `fly()`
bends the path by it and fades it by `SPIN_FADE`). Spin stacks hit after hit:
a still paddle sends a spinning ball straight back still spinning, and
sweeping the other way takes the spin off. A wall bounce mirrors the spin so
the curve carries the ball away from the wall.

The ball is a **beach ball** so you can see the spin: its wedges turn only
while it spins, faster with more spin, and the front of the ball always rolls
the way the ball is curving (`turnBall()`; flips when a wall flips the curve).
Big spin pops "Spin! 🌀" and the ball glows pink.

Hitting off-centre also angles the ball (`ANGLE`), like regular pong.

## Seeing depth

- A yellow frame slides along the tunnel at the ball's depth.
- The ball casts a shadow on the floor.
- While the ball comes at you, a yellow dot on your paddle shows where it
  lines up.

## Opponents

| # | Who | Paddle speed | Serve speed | Curve | Aims away from you | Misses by |
|---|-----|--------------|-------------|-------|--------------------|-----------|
| 1 | 🐢 Turtle | 1.6 | 5.5 | none | no, plays to the middle | 0.6 |
| 2 | 🐰 Bunny | 2.4 | 6.5 | a little (1.5) | 0.8 | 0.5 |
| 3 | 🦊 Fox | 3.2 | 7.5 | real (3) | 1.4 | 0.35 |
| 4 | 🤖 Robot | 3.8 | 8.5 | big (4) | 1.6 | 0.28 |

Beat one to unlock the next (kept in `localStorage`). They chase the ball
only while it's coming at them, so a curving ball or a corner shot gets past.
When they hit it they pick a random open spot far from your paddle (`reach`),
put a random amount of curve on it (up to `spin`) bending toward that spot,
and land within `miss` of it (`pickShot()`, `foeHit()`). Their spin adds to
the ball's spin the same way yours does. The ball speeds up 4% every hit
(max `MAX_VZ`). The serve goes to whoever lost the last point.

All the tuning knobs are constants at the top of `game.js`.

## Test

```
node test.js
```

Checks hitting, missing, scoring, serving, spin adding up and its cap, curve,
walls, where each critter aims and how hard it curves, that a critter's
return lands on its spot, paddle limits, winning at 5, and a long auto-rally
on every level.

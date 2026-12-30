# Tunnel Pong 🏓

Pong down a 3D tunnel. You look in from your end; your see-through paddle is
right in front of you and a critter's paddle is at the far end. Hit the ball
back down the tunnel — first to **5** wins.

Open `index.html` — no build step, works offline.

## Controls

Touch where you want your paddle and it glides there (keep your finger down
and it follows). Mouse pointing works too, and arrow keys / WASD on a laptop.
The paddle moves up, down, left and right, at most `PSPEED` units/s.

## Spin

Whatever way your paddle is **moving** when it hits the ball, the ball spins
that way and **curves** as it flies (`bounce()` sets spin = paddle speed ×
`SPIN`; `fly()` bends the path by it and fades it by `SPIN_FADE`). A still
paddle hits it flat. Big spin pops "Spin! 🌀" and the ball glows pink. A wall
bounce mirrors the spin so the curve carries the ball away from the wall.

Hitting off-centre also angles the ball (`ANGLE`), like regular pong.

## Seeing depth

- A yellow frame slides along the tunnel at the ball's depth.
- The ball casts a shadow on the floor.
- While the ball comes at you, a yellow dot on your paddle shows where it
  lines up.

## Opponents

| # | Who | Paddle speed | Serve speed |
|---|-----|--------------|-------------|
| 1 | 🐢 Turtle | 1.6 | 5.5 |
| 2 | 🐰 Bunny | 2.4 | 6.5 |
| 3 | 🦊 Fox | 3.2 | 7.5 |
| 4 | 🤖 Robot | 4.2 | 8.5 |

Beat one to unlock the next (kept in `localStorage`). They chase the ball
only while it's coming at them, aiming a little off-centre (`err`), so a
curving ball or a corner shot gets past. The ball speeds up 4% every hit
(max `MAX_VZ`). The serve goes to whoever lost the last point.

All the tuning knobs are constants at the top of `game.js`.

## Test

```
node test.js
```

Checks hitting, missing, scoring, serving, spin and curve, walls, paddle
limits, winning at 5, and a long auto-rally on every level.

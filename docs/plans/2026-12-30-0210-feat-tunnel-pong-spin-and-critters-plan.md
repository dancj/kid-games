---
title: Tunnel Pong Spin and Critter Ladder - Plan
type: feat
date: 2026-12-30
topic: tunnel-pong-spin-and-critters
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-brainstorm
execution: code
---

# Tunnel Pong Spin and Critter Ladder - Plan

## Goal Capsule

- **Objective:** In Tunnel Pong against the computer, spin is what makes the game fun. A kid can see which way the ball is spinning, can build up or cancel spin with paddle motion, and meets trickier critters at each step of the ladder. Rallies stay unpredictable.
- **Means:** additive capped spin in the ball physics (KTD1), a shot-picking computer tuned per critter (KTD3–KTD5), and a beach-ball ball drawn in SVG from a tracked orientation (KTD6, KTD7).
- **Product authority:** this Product Contract first, then the Planning Contract, inside the repo rules in `CLAUDE.md` (young kids on iPads, plain HTML/CSS/JS, inline SVG art, game rules in pure functions tested by `node test.js`).
- **Execution profile:** one pull request; this feature's changes stay inside `tunnel-pong/`, and the branch also carries the game's existing root `index.html` card and `README.md` row (see Assumptions). `ce-work` implements U1 → U2 → U3; `lfg` reviews, opens the PR and watches CI. Merging stays with the user, and a merge to `main` deploys to GitHub Pages.
- **Stop conditions:** stop and report if additive spin can't stay capped without breaking R2, or if the beach ball can't render in SVG at a smooth frame rate on the existing loop.
- **Open blockers:** none.
- **Product Contract preservation:** changed: two Deferred-to-Planning questions (how the computer produces spin; how the shot-picker handles wall flips) were answered by KTD2 and KTD3 and removed. Requirements, examples and Key Decisions unchanged.

---

## Product Contract

### Summary

Spin you can see and build up. The ball becomes a beach ball whose wedges turn the way it really spins. Each hit adds the paddle's motion to the spin already on the ball, up to a maximum, and walls keep today's mirror bounce. The same 4 critters become shot-pickers that aim away from the kid's paddle and curve the ball there, getting faster, sharper and spinnier up the ladder, with randomness in every shot.

### Problem Frame

Tunnel Pong (`tunnel-pong/`) is meant to be fun mostly because of spin, but today spin is weak in three ways. A kid can't tell which way the ball is spinning: the ball shows one flat stripe that turns faster with more spin but always turns the same way. Each hit replaces the ball's spin with whatever the paddle gives it, so spin never builds up and can't be fought with counter-spin. The critters never spin the ball on purpose; they only chase it, so climbing from Turtle to Robot makes the game faster but not trickier.

### Key Decisions

- **Walls keep the mirror bounce.** Spin flips its curve at a wall but does not change the bounce angle or speed. (session-settled: user-directed — chosen over "wall grabs the spin" (spin changes bounce angle and speed) and "wall-hugger" (spin survives the bounce and curves the ball back into the wall): picked after seeing animated sketches of all three.) Governs R5.
- **Beach-ball look shows spin.** (session-settled: user-directed — chosen over today's flat stripe, a single seam line, and three lines with axis dots: the boldest read for kids.) Governs R7, R8.
- **Spin adds up, with a maximum.** (session-settled: user-approved — chosen over "every hit also knocks off part of the incoming spin" and "no limit": keeps "move the other way to cancel it" as the skill, while stopping runaway spin in long rallies.) Governs R2, R3.
- **Keep 4 critters, make each sharper.** (session-settled: user-directed — chosen over ladders of 6, 8 or 10 levels.) Governs R10.
- **Turtle hits flat, then spin ramps.** (session-settled: user-directed — chosen over "every critter spins, more each level" and "each critter has a signature trick shot".) Governs R13.
- **The computer is a shot-picker.** (session-settled: user-approved — chosen over "just turn up speed, aim and spin" (no aiming at open spots) and "shot-picker that eases off when the kid is behind": makes accuracy and spin visible in play.) Governs R11, R12.
- **Randomness lives in the computer's shots and the serve.** The user asked for randomness to keep the game interesting; it goes into shot choice, curve amount, miss size and serve angle, not into random events. Governs R14, R15.

### Requirements

**Spin from paddle hits**

- R1. A paddle moving at the moment of a hit spins the ball in the direction it was moving; a faster paddle gives more spin.
- R2. Spin is additive: a hit adds the paddle's spin to the spin the ball already carries, so a still paddle returns the ball with its spin, and moving the opposite way reduces or reverses it.
- R3. Spin has a maximum; adding spin beyond it leaves the spin at the maximum.
- R4. In flight, spin curves the ball sideways and up/down and fades over time, as it does today.
- R5. At a wall, floor or ceiling the ball bounces like a mirror and the matching part of the curve flips; spin does not otherwise change the bounce.
- R6. The computer's hits follow the same spin rules as the kid's (R1–R3), including adding to the spin the kid sent.

**Seeing spin**

- R7. The ball is drawn as a beach ball with colored wedges that turn around the ball's real spin axis: no spin means no turning, more spin means faster turning, and the turning direction shows the spin direction.
- R8. The ball's turning always matches its curve: it changes at every hit and flips at every wall bounce (per R5).
- R9. The existing spin cues stay: the "Spin! 🌀" message on a big-spin hit and the glow that grows with spin.

**Computer ladder**

- R10. The ladder stays Turtle, Bunny, Fox, Robot in that order; a match is first to 5 points, winning unlocks the next critter, and losing replays the same one.
- R11. On each return the computer picks a target spot on the kid's end away from the kid's paddle, and a spin meant to curve the ball toward that spot.
- R12. Each step up the ladder the critter moves its paddle faster, sends the ball faster, picks spots farther from the kid's paddle, misses its spot by less, and curves harder.
- R13. Turtle never adds spin and aims mostly toward the middle; Bunny adds a little spin; Fox curves for real; Robot uses big curves that bend away from the kid.

**Randomness**

- R14. Computer shots vary: the target is picked at random from several open spots, the curve amount varies from shot to shot, and every critter misses its target by a random amount that shrinks up the ladder.
- R15. The serve angle stays random, as it is today.

### Acceptance Examples

- AE1. Still paddle keeps spin
  - **Covers R2.**
  - **Given:** the ball arrives curving to the kid's right.
  - **When:** the kid hits it with a still paddle.
  - **Then:** the ball heads back still curving right; had the kid swept left fast instead, the curve would shrink or turn left.
- AE2. Spin stops at the maximum
  - **Covers R3.**
  - **Given:** a rally where every hit sweeps the same direction.
  - **When:** the spin reaches the maximum.
  - **Then:** further hits in that direction do not curve the ball any harder.
- AE3. Wall flips curve and picture together
  - **Covers R5, R8.**
  - **Given:** the ball is curving right.
  - **When:** it hits the right wall.
  - **Then:** it bounces off at the mirror angle, now curves left, and the beach ball's turning flips at the same moment.
- AE4. Critters aim differently
  - **Covers R11, R13.**
  - **Given:** the kid's paddle is on the left half.
  - **When:** Fox returns the ball.
  - **Then:** Fox aims at the right half with a curve toward that side; Turtle in the same spot returns it with no spin, toward the middle.
- AE5. Same setup, different shots
  - **Covers R14.**
  - **Given:** the same ball and paddle positions occur twice in a match.
  - **When:** the critter returns the ball each time.
  - **Then:** the two returns do not always aim at the same spot or curve the same amount.

### Success Criteria

- A kid can tell which way the ball will curve by looking at the beach ball.
- A kid who has just beaten Turtle can win points against Bunny, and each later critter feels harder than the one before.
- The new spin and computer rules are checked by `node test.js`, following the repo's pure-function test pattern.

### Scope Boundaries

- Spin changing the wall bounce angle or speed, and a ball that rides along the wall: rejected in favor of the mirror bounce.
- Topspin or backspin along the tunnel (the ball speeding up or dipping on its way down): not included.
- Easing off when a kid is far behind: deferred until a playtest shows a kid stuck on one critter.
- More critters or a boss level: deferred.
- Random tunnel events or power-ups: not included.
- Two-player play: not included.

### Dependencies / Assumptions

- No kid has played the current build yet, so every speed, spin and miss amount is a starting guess to tune after an iPad playtest.
- Turtle must stay beatable by a kid who doesn't yet understand spin.

### Outstanding Questions

**Deferred to Planning**

- The spin maximum, fade rate, and per-critter numbers (speed, target distance, miss size, curve amount).

### Sources / Research

- `tunnel-pong/game.js`: `bounce()` replaces spin from paddle velocity (spin is not additive today); `fly()` applies and fades spin and mirrors it at walls; `LEVELS` holds the 4 critters' speed, aim error and serve speed; the computer chases the ball plus a random offset and never aims shots. Confirmed against the code during the brainstorm.
- `tunnel-pong/README.md`: current rules, controls and opponent table.
- Visual sketch used to pick the wall bounce and ball look (machine-local, best effort; a missing file is not a blocker, and this contract governs any disagreement): `/tmp/compound-engineering-502/ce-brainstorm-visual/tunnel-pong-spin/screens/001-spin.html`.

---

## Planning Contract

### Key Technical Decisions

- KTD1. **Spin stays a 2D curve vector; hits add to it and clamp its length.** A hit adds the paddle's spin contribution to the ball's current spin vector, then scales the vector down to `SPIN_MAX` if it is longer, keeping its direction. Today `bounce()` assigns spin (`tunnel-pong/game.js`, the `b.sx = p.vx * SPIN` lines), which is what R2 changes. Starting value: `SPIN_MAX` ≈ 6, just above the 5.4 per-axis spin a full-speed swipe gives today. Implements R1–R3 (session-settled: user-approved — chosen over "every hit also knocks off part of the incoming spin" and "no limit": keeps counter-spin as the skill and stops runaway spin).
- KTD2. **One add-and-clamp rule serves both paddles.** The computer's chosen spin enters through the same rule as the kid's paddle motion, so R6 holds by construction rather than by a parallel copy. The computer passes in a "swipe" it chose; it does not have to physically slide its paddle to produce it. Implements R6.
- KTD3. **The shot-picker solves for the return's sideways speed from a target point.** On a computer hit: pick a target point on the kid's end (KTD4), add the critter's chosen swipe to the incoming spin (KTD1/KTD2), then set the return's sideways and up/down speed so a ball with that final spin would reach the target after one tunnel length. The solve includes spin fade in closed form: x(T) = x0 + vx·T + s·(T/k − (1 − e^(−kT))/k²), with k = `SPIN_FADE` and T = tunnel depth ÷ return speed (the same for y). Wall bounces are ignored. Under the mirror-wall decision (Governs R5), a shot that clips a wall flips and lands elsewhere, which counts as extra randomness, not a bug. The solve's sideways speed is still clamped by `MAX_SIDE`. Implements R11.
- KTD4. **Randomness comes from the game's seeded generator.** The target is a random pick from a small grid of spots on the kid's end. For Bunny, Fox and Robot the pool is the spots farther from the kid's paddle than the critter's `reach` threshold. Turtle's pool is the spots nearest the middle of the kid's end. Curve amount is the critter's `spin` scaled by a random factor (about 0.5–1). A random miss offset within the critter's `miss` radius is added to the target. Everything draws on the existing `rnd(s)` LCG in game state, so tests are repeatable and the next roll differs. The serve keeps its random angle. Implements R14, R15.
- KTD5. **Per-critter tuning grows the existing `LEVELS` table.** Each critter keeps `cpu` (paddle speed) and `vz` (serve speed) and gains `spin` (top curve it chooses), `reach` (how far from the kid's paddle it aims) and `miss` (miss radius). `miss` replaces today's `err`. Turtle has `spin: 0` and aims from its middle-only pool (KTD4), so its `reach` is unused. Every field gets harder each step up the ladder. Implements R10, R12, R13.
- KTD6. **The beach ball is SVG polygons from a tracked orientation, not a per-pixel canvas.** The repo's art is inline SVG (`CLAUDE.md`), and the brainstorm sketch's per-pixel canvas renderer doesn't fit that. The ball keeps a 3×3 orientation that each frame rotates a little about the current spin axis. The axis lies in the screen plane at a right angle to the curve direction, and the rotation rate is proportional to spin size. The turning sense is fixed on screen: the front of the ball moves the way the ball will curve (a ball curving right has its wedges sweeping left to right), whether the ball is going away from the kid or coming back. so the wedge direction changes smoothly with no jump when a wall flips the curve. Each frame projects a small latitude/longitude grid of sphere patches, keeps the front-facing ones, and writes one path per wedge color, clipped to the ball's circle. Implements R7, R8.
- KTD7. **No spin means no turning.** Today the stripe always turns at least 200°/s (`fly()`'s `b.roll` line); the beach ball turns only as fast as its spin. The pink glow and the "Spin! 🌀" message stay as they are. Implements R7, R9.

### High-Level Technical Design

The computer's hit, as one pipeline:

```mermaid
flowchart TB
  A[Ball reaches the far paddle] --> B[Pick target spot away from kid's paddle, seeded random]
  B --> C[Choose swipe: critter spin x random factor, pointed toward target side]
  C --> D[Add swipe to incoming spin, clamp to SPIN_MAX]
  D --> E[Solve sideways and up/down speed so the curved path reaches the target]
  E --> F[Add random miss within critter miss radius]
  F --> G[Ball heads back toward the kid]
```

The kid's hit uses step D only: their paddle velocity is the swipe.

### Assumptions

- Starting numbers (`SPIN_MAX`, each critter's `spin`/`reach`/`miss`, the random curve range) are first guesses; the success criteria are judged in a kid playtest after merge, not by this plan.
- The beach ball's per-frame polygon count (about 6 wedges × 8 latitude bands, culled to the front half) stays smooth on iPad Safari; the existing loop already updates about a dozen SVG attributes per frame.
- The game folder `tunnel-pong/` and its root `index.html` / `README.md` entries are uncommitted on `main` today. The branch carries them as the game's first commit, so the PR diff includes the base game as well as this feature.

---

## Implementation Units

### U1. Additive, capped spin

**Goal:** Hits add to the ball's existing spin up to a maximum, and both paddles go through that one rule.

**Requirements:** R1, R2, R3, R4, R5, R6 (KTD1, KTD2)

**Dependencies:** none

**Files:**
- Modify: `tunnel-pong/game.js`
- Test: `tunnel-pong/test.js`

**Approach:**
1. Add a `SPIN_MAX` constant beside `SPIN` / `SPIN_FADE`.
2. Pull the spin update out of `bounce()` into one pure add-and-clamp helper that takes the ball and a swipe velocity. `bounce()` calls it with the paddle velocity.
3. Leave `fly()`'s curve, fade and wall mirroring as they are (R4, R5).

**Patterns to follow:** the existing pure physics functions in `tunnel-pong/game.js` (`fly`, `bounce`, `movePad`) and the direct-call assertions in `tunnel-pong/test.js`.

**Test scenarios:**
- Covers AE1. A ball curving right hit by a still paddle leaves with the same rightward spin.
- Covers AE1. The same ball hit by a paddle sweeping left fast leaves with less rightward spin, or leftward spin.
- Covers AE2. Ten same-direction full-speed hits in a row leave the spin length at `SPIN_MAX`, pointing in the swipe direction.
- A diagonal spin over the cap is scaled down with its direction kept: the x:y ratio is unchanged.
- Covers AE3. A ball curving right that hits the right wall flips both sideways speed and spin; the existing wall test still passes.
- The existing auto-rally on every level still finishes with no NaN and no escaped ball.

**Verification:** `node test.js` passes. A still paddle no longer flattens a spinning ball.

### U2. Shot-picking critters with randomness

**Goal:** Each critter's return aims away from the kid's paddle with a chosen curve, harder each step up the ladder, and never the same twice in a row.

**Requirements:** R6, R10, R11, R12, R13, R14, R15 (KTD2–KTD5)

**Dependencies:** U1

**Files:**
- Modify: `tunnel-pong/game.js`
- Modify: `tunnel-pong/README.md` (opponent table and rules)
- Test: `tunnel-pong/test.js`

**Approach:**
1. Extend `LEVELS` with `spin`, `reach` and `miss`, replacing `err` (KTD5).
2. Add a pure shot-picker that takes the game state, the ball and the kid's paddle and returns the chosen target point and swipe, drawing randomness from `rnd(s)` (KTD3, KTD4).
3. In `step()`'s far-end hit branch, replace the plain `bounce(b, s.foe)` with: shot-picker → add-and-clamp with the swipe (U1's helper) → solve the return's sideways/up-down speed → add the miss offset.
4. The computer paddle chases the ball itself, with no aim offset: remove `s.aim` and its roll in `step()` along with `err`. The far paddle still has to physically reach the ball at `cpu` speed, and missing still scores for the kid.

**Patterns to follow:** the seeded `rnd(s)` already used by `serve()` and the old `aim` roll in `step()`.

**Test scenarios:**
- Covers AE4. Kid's paddle on the left half, Fox hits: the picked target lies in the right half, and the swipe points right.
- Covers AE4. Same setup with Turtle: the swipe is zero and the target sits near the middle.
- With the miss offset zeroed in the test setup, a Fox return lands within 0.1 units of its target when no wall is in the way (checks KTD3's solve, fade included).
- Covers AE5. Two Fox returns from identical ball and paddle positions in the same match (the generator advances) don't both pick the same target and curve.
- Each critter's `cpu`, `vz`, `spin` and `reach` rise and `miss` falls from Turtle to Robot.
- The computer's return carries incoming spin plus its swipe, capped (R6).
- A `step()` integration run: a ball reaching the far paddle is returned toward the kid with spin and speed set, and nothing is NaN.

**Verification:** `node test.js` passes. The README opponent table lists the new per-critter fields in plain words.

### U3. Beach-ball spin display

**Goal:** The ball's wedges show spin direction and amount, and the picture always matches the curve.

**Requirements:** R7, R8, R9 (KTD6, KTD7)

**Dependencies:** U1

**Files:**
- Modify: `tunnel-pong/game.js`
- Modify: `tunnel-pong/style.css` (wedge colors; remove the stripe style)
- Modify: `tunnel-pong/README.md` (how spin looks)
- Test: `tunnel-pong/test.js`

**Approach:**
1. Replace the ball's stripe ellipse in `drawBoard()` with a clip-pathed group holding one path per wedge color over the existing gradient body.
2. Keep the orientation in game state. A pure function advances it by spin and frame time (axis at a right angle to the curve in the screen plane, rate proportional to spin length). Re-orthonormalize it often enough that it never drifts.
3. A pure function turns orientation, screen center and radius into the wedge path strings. `paint()` writes them each frame.
4. Remove the constant base roll from `fly()` (KTD7). Keep `ballGlow` and the "Spin! 🌀" pop.

**Execution note:** after the pure checks pass, take a headless browser screenshot of a spinning ball to confirm the wedges render and the limb is clean.

**Patterns to follow:** template-string SVG and `set()` attribute updates in `drawBoard()` / `paint()`; the `layout()` pure-numbers-for-tests pattern.

**Test scenarios:**
- Zero spin over 60 frames leaves the orientation unchanged (R7: no turning).
- A rightward-curving ball advanced one frame moves its front-most sphere point toward +x on screen, and an upward-curving ball moves it upward (R7: direction readable).
- Rightward curve then the same curve flipped by a wall: the change in orientation from one frame to the next reverses direction, with no jump bigger than one frame's step (R8).
- Orientation stays orthonormal (rows unit length, mutually perpendicular within tolerance) after 10,000 frames of maximum spin.
- Wedge path output for a fresh ball and for a heavily spun ball contains no `NaN` or `undefined`, with one non-empty path per wedge color.
- Faster spin turns the orientation further per frame than slower spin.

**Verification:** `node test.js` passes. A headless screenshot shows a striped beach ball that turns with spin and stops turning when spin fades.

---

## Verification Contract

| Check | Command or method | Proves |
|---|---|---|
| Game rules | `node test.js` from `tunnel-pong/` | U1–U3 test scenarios, existing tunnel-pong tests |
| Other games untouched | `node test.js` from `snake-clash/` and the other game folders that have one | No collateral change |
| Render smoke | Headless Chromium (Playwright's installed browser) loads `tunnel-pong/index.html`, starts the Turtle match, screenshots mid-rally, no page errors | The SVG beach ball renders and the loop runs |

---

## Definition of Done

- R1–R15 hold, each traced by the units above.
- `node test.js` passes in `tunnel-pong/` with the new scenarios added; other games' tests still pass.
- The headless render smoke shows the beach ball and reports no page errors.
- `tunnel-pong/README.md` describes additive spin, the beach ball, and the new opponent table.
- The root `index.html` card and root `README.md` row for Tunnel Pong are on the branch (`CLAUDE.md` requires them for every game).
- No dead code from abandoned attempts remains: the old stripe element, its style, the `err` field, the computer's `s.aim` chase offset and the always-on roll are removed, not left unused.

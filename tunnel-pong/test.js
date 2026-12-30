/* Tiny smoke test: node test.js — stubs the DOM, loads game.js, checks the pong rules. */
'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');

global.window = { addEventListener() {} };
global.localStorage = { getItem: () => null, setItem() {} };
global.document = { addEventListener: null };   // skips the UI wiring block

const src = fs.readFileSync(path.join(__dirname, 'game.js'), 'utf8');
eval(src + '\nmodule.exports = { W, H, D, R, PW, PH, POINTS, LEVELS, SPIN_MAX, SPIN_FADE, addSpin, pickShot, foeHit, fly, turnBall, ballPaths, startGame, serve, step, movePad, hits, bounce, spinOf, layout, drawBoard, project };');
const g = module.exports;
const DT = 1 / 60;
const run = (s, secs, until) => { for (let t = 0; t < secs; t += DT) { const ev = g.step(s, DT); if (ev && (!until || ev === until)) return ev; } return ''; };
const noNaN = (o, label) => assert(!JSON.stringify(o).includes('null') && !/NaN|undefined/.test(JSON.stringify(o)), `bad numbers: ${label}`);

// fresh game: ball waits mid-tunnel, then comes at you
let s = g.startGame(0, 7);
assert(s.ball.z === g.D / 2 && s.ball.vz < 0 && s.wait > 0, 'serve starts in the middle heading your way');
assert(g.drawBoard(s).includes('<svg') && !/undefined|NaN/.test(g.drawBoard(s)), 'board svg is clean');
noNaN(g.layout(s), 'fresh layout');

// projection: your end fills the view, the far end is smaller and centred
const near = g.project(g.W / 2, g.H / 2, 0), far = g.project(g.W / 2, g.H / 2, g.D);
assert(Math.abs(near.x - 400) < 1e-9 && Math.abs(near.y) < 1e-9, 'near corner is the view corner');
assert(far.x < 400 && far.x > 200 && far.y > 0, 'far end shrinks toward the middle');

// paddle in the way: you hit it back, no point
s = g.startGame(0, 7);
s.ball.vx = s.ball.vy = 0;
assert(run(s, 3, 'hit') === 'hit', 'a centred ball hits your centred paddle');
assert(s.ball.vz > 0 && s.you === 0 && s.cpu === 0, 'ball heads back down the tunnel');

// paddle out of the way: they score, then serve back to you
s = g.startGame(0, 7);
s.ball.vx = s.ball.vy = 0;
s.target = { x: -9, y: -9 };   // clamped into the bottom-left corner
assert(run(s, 3, 'cpu') === 'cpu' && s.cpu === 1, 'miss = their point');
run(s, 1.5);
assert(s.ball.vz < 0 && s.ball.z <= g.D / 2, 'next serve comes to the player who lost the point');

// a slow far paddle can't reach a ball in the corner: you score
s = g.startGame(0, 7);
Object.assign(s.ball, { x: 1.7, y: 1.2, z: g.D - .5, vx: 0, vy: 0, vz: 6 });
s.wait = 0;
assert(run(s, 1, 'you') === 'you' && s.you === 1, 'corner shot beats the turtle');

// spin: a still paddle hits flat, a moving paddle spins the ball and it curves
const b = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: -6, sx: 0, sy: 0 };
g.bounce(b, { x: 0, y: 0, vx: 0, vy: 0 });
assert(b.vz > 6 && g.spinOf(b) === 0, 'still paddle: faster, no spin');
const c = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: -6, sx: 0, sy: 0 };
g.bounce(c, { x: 0, y: 0, vx: 8, vy: 0 });
assert(c.sx > 0 && c.vx === 0, 'moving right puts right-spin on, no instant sideways kick');
for (let i = 0; i < 30; i++) g.fly(c, DT);
assert(c.vx > 0 && c.x > 0, 'spin curves the ball the way you were moving');
assert(Math.abs(c.sx) < 8 * .6, 'spin fades');

// spin adds up: a still paddle keeps the incoming spin, sweeping the other way takes it off
const still = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: -6, sx: 3, sy: 0 };
g.bounce(still, { x: 0, y: 0, vx: 0, vy: 0 });
assert(still.sx === 3 && still.sy === 0, 'still paddle sends the spin straight back');
const counter = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: -6, sx: 3, sy: 0 };
g.bounce(counter, { x: 0, y: 0, vx: -9, vy: 0 });
assert(counter.sx < 3, 'sweeping the other way takes spin off');

// ...but never past the maximum, and the cap keeps the spin's direction
const stack = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: -6, sx: 0, sy: 0 };
for (let i = 0; i < 10; i++) { g.bounce(stack, { x: 0, y: 0, vx: 9, vy: 0 }); stack.vz = -6; }
assert(Math.abs(g.spinOf(stack) - g.SPIN_MAX) < 1e-9 && stack.sx > 0, 'stacked spin stops at the max');
const diag = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: -6, sx: 4, sy: 3 };
g.addSpin(diag, 9, 6.75);
assert(Math.abs(g.spinOf(diag) - g.SPIN_MAX) < 1e-9 && Math.abs(diag.sx / diag.sy - 4 / 3) < 1e-9, 'capped spin keeps its direction');

// off-centre hit angles the ball
const d = { x: .5, y: 0, z: 0, vx: 0, vy: 0, vz: -6, sx: 0, sy: 0 };
g.bounce(d, { x: 0, y: 0, vx: 0, vy: 0 });
assert(d.vx > 0, 'hit on the right edge goes right');

// walls bounce the ball and mirror its spin, never let it out
const w = { x: g.W / 2 - g.R - .01, y: 0, z: 5, vx: 4, vy: 0, vz: 0, sx: 3, sy: 0 };
g.fly(w, DT);
assert(w.vx < 0 && w.sx < 0 && Math.abs(w.x) <= g.W / 2 - g.R, 'side wall bounce');
const f = { x: 0, y: -(g.H / 2 - g.R - .01), z: 5, vx: 0, vy: -4, vz: 0, sx: 0, sy: 0 };
g.fly(f, DT);
assert(f.vy > 0 && f.y >= -(g.H / 2 - g.R), 'floor bounce');

// paddles: capped speed, stay inside the tunnel, velocity recorded
const p = { x: 0, y: 0, vx: 0, vy: 0 };
g.movePad(p, 100, 0, 9, .1);
assert(Math.abs(p.x - .9) < 1e-9 && p.vx > 0, 'paddle glides at top speed');
for (let i = 0; i < 100; i++) g.movePad(p, 100, 100, 9, .1);
assert(p.x === (g.W - g.PW) / 2 && p.y === (g.H - g.PH) / 2, 'paddle stays in the tunnel');
assert(g.hits({ x: 0, y: 0 }, { x: g.PW / 2 + g.R, y: 0 }) && !g.hits({ x: 0, y: 0 }, { x: g.PW / 2 + g.R + .01, y: 0 }), 'any overlap counts as a hit');

// first to POINTS wins
s = g.startGame(0, 7);
s.you = g.POINTS - 1;
Object.assign(s.ball, { x: 1.7, y: 1.2, z: g.D - .1, vx: 0, vy: 0, vz: 6 });
s.wait = 0;
g.step(s, DT);
assert(s.over === 'win', 'fifth point wins');

// critters pick a spot away from your paddle and curve the ball toward it
const shotFrom = (level, kidX, seed, miss) => {
  const st = g.startGame(level, seed);
  if (miss !== undefined) st.lv = { ...st.lv, miss };
  st.pad.x = kidX;
  return { st, shot: g.pickShot(st, { x: 0, y: 0 }) };
};
for (let seed = 1; seed < 40; seed++) {
  const fox = shotFrom(2, -1.35, seed, 0).shot;
  assert(fox.x > 0 && fox.swipeX > 0, 'Fox aims and curves to the open right side');
  const turtle = shotFrom(0, -1.35, seed).shot;
  assert(turtle.swipeX === 0 && turtle.swipeY === 0, 'Turtle never spins');
  assert(Math.hypot(turtle.x, turtle.y) <= .5 + g.LEVELS[0].miss + 1e-9, 'Turtle plays to the middle');
}

assert(g.LEVELS.every((_, i) => Number.isFinite(shotFrom(i, 0, 1).shot.x)), 'every critter has a spot to aim at, even with your paddle centred');

// the same setup twice in one match gives a different shot
{
  const { st } = shotFrom(2, -1.35, 7);
  const a = g.pickShot(st, { x: 0, y: 0 }), b2 = g.pickShot(st, { x: 0, y: 0 });
  assert(a.x !== b2.x || a.swipeX !== b2.swipeX, 'shots vary');
}

// the ladder: each critter faster, reaches farther, curves harder, misses by less
for (let i = 1; i < g.LEVELS.length; i++) {
  const a = g.LEVELS[i - 1], b2 = g.LEVELS[i];
  assert(b2.cpu > a.cpu && b2.vz > a.vz && b2.spin > a.spin && b2.reach > a.reach && b2.miss < a.miss, `${b2.name} is harder than ${a.name}`);
}

// with no miss, a Fox return curves onto its target (fade included)
for (let seed = 1; seed < 20; seed++) {
  const { st } = shotFrom(2, -1.35, seed, 0);
  const b2 = { x: 0, y: 0, z: g.D, vx: 1, vy: 0, vz: 7, sx: 2, sy: -1 };
  const shot = g.foeHit(st, b2);
  assert(b2.vz < 0, 'return heads back');
  while (b2.z > 0) g.fly(b2, DT);
  assert(Math.hypot(b2.x - shot.x, b2.y - shot.y) < .1, `Fox lands on target (seed ${seed}): ${b2.x.toFixed(2)},${b2.y.toFixed(2)} vs ${shot.x},${shot.y}`);
}

// a critter's hit goes through the same spin cap
{
  const { st } = shotFrom(3, -1.35, 5, 0);
  const b2 = { x: 0, y: 0, z: g.D, vx: 0, vy: 0, vz: 7, sx: g.SPIN_MAX, sy: 0 };
  g.foeHit(st, b2);
  assert(g.spinOf(b2) <= g.SPIN_MAX + 1e-9, 'critter spin capped');
}

// in a real rally, a ball reaching the far paddle comes back aimed and curved by the critter
{
  const st = g.startGame(2, 7);
  st.wait = 0;
  st.pad.x = st.target.x = -1.35;
  Object.assign(st.ball, { x: 0, y: 0, z: g.D - .05, vx: 0, vy: 0, vz: 7, sx: 0, sy: 0 });
  assert(g.step(st, DT) === 'foe' && st.ball.vz < 0 && st.ball.sx > 0, 'Fox returns through the shot-picker');
}

// the computer's return keeps the incoming spin and adds its own swipe
{
  const { st } = shotFrom(1, -1.35, 3, 0);
  const b2 = { x: 0, y: 0, z: g.D, vx: 0, vy: 0, vz: 7, sx: 0, sy: 1.5 };
  const shot = g.foeHit(st, b2);
  assert(Math.abs(b2.sy - (1.5 + shot.swipeY * .6)) < 1e-9, 'incoming spin carried through the computer hit');
}

// the beach ball: turns only with spin, the way the ball curves, and never drifts
const rowsDot = (m, i, j) => m[i * 3] * m[j * 3] + m[i * 3 + 1] * m[j * 3 + 1] + m[i * 3 + 2] * m[j * 3 + 2];
// where the point that was at the front of the ball (rot m) sits after turning to m2: [x, y]
const front = (m, m2) => [0, 1].map((i) => m2[i * 3] * m[6] + m2[i * 3 + 1] * m[7] + m2[i * 3 + 2] * m[8]);
{
  const m = g.startGame(0, 1).ball.rot, still = m.slice();
  for (let i = 0; i < 60; i++) g.turnBall(m, 0, 0, DT);
  assert(m.every((v, i) => v === still[i]), 'no spin, no turning');
  const r = m.slice(); g.turnBall(r, 3, 0, DT);
  assert(front(m, r)[0] > 1e-3, 'curving right: the front of the ball moves right');
  const u = m.slice(); g.turnBall(u, 0, 3, DT);
  assert(front(m, u)[1] > 1e-3, 'curving up: the front of the ball moves up');
  // a wall flips the curve: the turning reverses smoothly, no jump
  const a = m.slice(); g.turnBall(a, 3, 1, DT);
  const b2 = a.slice(); g.turnBall(b2, -3, 1, DT);
  const d1 = a.map((v, i) => v - m[i]), d2 = b2.map((v, i) => v - a[i]);
  const n = (d) => Math.hypot(...d), dot = d1.reduce((t, v, i) => t + v * d2[i], 0);
  assert(dot < 0 && n(d2) < n(d1) * 1.5, 'wall flip reverses the turn without a jump');
  // faster spin turns further per frame
  const slow = m.slice(), fast = m.slice();
  g.turnBall(slow, 1, 0, DT); g.turnBall(fast, 5, 0, DT);
  assert(front(m, fast)[0] > front(m, slow)[0], 'more spin, faster turning');
  // stays a clean rotation after a long rally at full spin
  const long = m.slice();
  for (let i = 0; i < 10000; i++) g.turnBall(long, g.SPIN_MAX * .6, g.SPIN_MAX * .8, DT);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++)
    assert(Math.abs(rowsDot(long, i, j) - (i === j ? 1 : 0)) < 1e-9, 'orientation stays orthonormal');
  for (const rot of [m, long]) {
    const paths = g.ballPaths(rot, 200, 150, 20);
    assert(paths.length === 3 && paths.every((d) => d.startsWith('M') && !/NaN|undefined/.test(d)), 'one clean path per wedge colour');
  }
}

// long auto-rally on every level: nothing goes NaN or escapes, and the game ends
g.LEVELS.forEach((lv, i) => {
  s = g.startGame(i, 1234 + i);
  let t = 0;
  for (; t < 600 && !s.over; t += DT) {
    s.target = { x: s.ball.x, y: s.ball.y };   // a perfect-tracking player
    g.step(s, DT);
    assert(Math.abs(s.ball.x) <= g.W / 2 && Math.abs(s.ball.y) <= g.H / 2, `ball escaped on ${lv.name}`);
  }
  noNaN(g.layout(s), lv.name);
  assert(s.over, `${lv.name}: a match finishes`);
});

console.log('tunnel-pong: all tests passed');

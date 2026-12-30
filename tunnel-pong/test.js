/* Tiny smoke test: node test.js — stubs the DOM, loads game.js, checks the pong rules. */
'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');

global.window = { addEventListener() {} };
global.localStorage = { getItem: () => null, setItem() {} };
global.document = { addEventListener: null };   // skips the UI wiring block

const src = fs.readFileSync(path.join(__dirname, 'game.js'), 'utf8');
eval(src + '\nmodule.exports = { W, H, D, R, PW, PH, POINTS, LEVELS, SPIN_MAX, addSpin, startGame, serve, step, movePad, fly, hits, bounce, spinOf, layout, drawBoard, project };');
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
const b = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: -6, sx: 0, sy: 0, roll: 0 };
g.bounce(b, { x: 0, y: 0, vx: 0, vy: 0 });
assert(b.vz > 6 && g.spinOf(b) === 0, 'still paddle: faster, no spin');
const c = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: -6, sx: 0, sy: 0, roll: 0 };
g.bounce(c, { x: 0, y: 0, vx: 8, vy: 0 });
assert(c.sx > 0 && c.vx === 0, 'moving right puts right-spin on, no instant sideways kick');
for (let i = 0; i < 30; i++) g.fly(c, DT);
assert(c.vx > 0 && c.x > 0, 'spin curves the ball the way you were moving');
assert(Math.abs(c.sx) < 8 * .6, 'spin fades');

// spin adds up: a still paddle keeps the incoming spin, sweeping the other way takes it off
const still = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: -6, sx: 3, sy: 0, roll: 0 };
g.bounce(still, { x: 0, y: 0, vx: 0, vy: 0 });
assert(still.sx === 3 && still.sy === 0, 'still paddle sends the spin straight back');
const counter = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: -6, sx: 3, sy: 0, roll: 0 };
g.bounce(counter, { x: 0, y: 0, vx: -9, vy: 0 });
assert(counter.sx < 3, 'sweeping the other way takes spin off');

// ...but never past the maximum, and the cap keeps the spin's direction
const stack = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: -6, sx: 0, sy: 0, roll: 0 };
for (let i = 0; i < 10; i++) { g.bounce(stack, { x: 0, y: 0, vx: 9, vy: 0 }); stack.vz = -6; }
assert(Math.abs(g.spinOf(stack) - g.SPIN_MAX) < 1e-9 && stack.sx > 0, 'stacked spin stops at the max');
const diag = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: -6, sx: 4, sy: 3, roll: 0 };
g.addSpin(diag, 9, 6.75);
assert(Math.abs(g.spinOf(diag) - g.SPIN_MAX) < 1e-9 && Math.abs(diag.sx / diag.sy - 4 / 3) < 1e-9, 'capped spin keeps its direction');

// off-centre hit angles the ball
const d = { x: .5, y: 0, z: 0, vx: 0, vy: 0, vz: -6, sx: 0, sy: 0, roll: 0 };
g.bounce(d, { x: 0, y: 0, vx: 0, vy: 0 });
assert(d.vx > 0, 'hit on the right edge goes right');

// walls bounce the ball and mirror its spin, never let it out
const w = { x: g.W / 2 - g.R - .01, y: 0, z: 5, vx: 4, vy: 0, vz: 0, sx: 3, sy: 0, roll: 0 };
g.fly(w, DT);
assert(w.vx < 0 && w.sx < 0 && Math.abs(w.x) <= g.W / 2 - g.R, 'side wall bounce');
const f = { x: 0, y: -(g.H / 2 - g.R - .01), z: 5, vx: 0, vy: -4, vz: 0, sx: 0, sy: 0, roll: 0 };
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

/* Smoke test: node test.js — stubs the DOM, loads game.js, checks the tennis rules. */
'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');

global.window = { addEventListener() {} };
global.localStorage = { getItem: () => null, setItem() {} };
global.document = { addEventListener: null };   // skips the UI wiring block

const src = fs.readFileSync(path.join(__dirname, 'game.js'), 'utf8');
eval(src + '\nmodule.exports = { VW, GROUND, WALL, NET_X, HOME, BR, TOP, POP, AIM, JUMP_V, JUMP_BUF, PSPEED, POINTS, SQUISHIES, LEVELS, opponents, boxDist, fly, hit, movePlayer, startGame, serve, step, think, landing, layout, drawBoard, portrait, stickDir };');
const g = module.exports;
const DT = 1 / 120;
const clean = (str, label) => assert(!/undefined|NaN|null/.test(str), `bad output: ${label}`);
const finite = (o, label) => clean(JSON.stringify(o, (k, v) => (v === null ? 0 : typeof v === 'number' && !Number.isFinite(v) ? NaN + '' : v)), label);
const ball = (o) => ({ x: 200, y: 200, vx: 0, vy: 0, rot: 0, ...o });
const landX = (b) => { for (let i = 0; i < 3000; i++) if (g.fly(b, DT) === 'floor') return b.x; return NaN; };
const runUntil = (s, want, steps = 2000) => { for (let i = 0; i < steps; i++) { const ev = g.step(s, DT); if (ev === want) return ev; } return ''; };
const freeze = (p) => { p.lo = p.hi = p.x; };   // a player who can't move

// rounded boxes: a circle, a cube, inside and out
{
  const c = g.boxDist(0, 50, 42, 42, 42);
  assert(Math.abs(c.d - 8) < 1e-9 && c.nx === 0 && c.ny === 1, 'above a circle');
  assert(Math.abs(g.boxDist(30, 30, 42, 42, 42).d - (Math.hypot(30, 30) - 42)) < 1e-9, 'diagonal off a circle');
  assert(g.boxDist(5, 0, 40, 40, 16).d < 0, 'inside a cube is negative');
  const side = g.boxDist(50, 0, 40, 40, 16);
  assert(Math.abs(side.d - 10) < 1e-9 && side.nx === 1 && side.ny === 0, 'flat side of a cube');
}

// the ball: gravity, floor bounce, walls, net
{
  const b = ball({ y: 100 });
  g.fly(b, DT);
  assert(b.vy < 0 && b.y < 100, 'gravity pulls it down');
  const f = ball({ y: g.BR + .5, vy: -300 });
  assert(g.fly(f, DT) === 'floor' && f.vy > 0 && f.vy < 300, 'floor bounce loses some height');
  const l = ball({ x: g.WALL + g.BR + 1, vx: -500 });
  g.fly(l, DT); g.fly(l, DT);
  assert(l.vx > 0 && l.x >= g.WALL + g.BR, 'left wall bounces it back');
  const r = ball({ x: g.VW - g.WALL - g.BR - 1, vx: 500 });
  g.fly(r, DT); g.fly(r, DT);
  assert(r.vx < 0 && r.x <= g.VW - g.WALL - g.BR, 'right wall bounces it back');
  const low = ball({ x: 300, y: 30, vx: 400 });
  let crossed = false;
  for (let i = 0; i < 240; i++) { g.fly(low, DT); if (low.x > g.NET_X) crossed = true; }
  assert(!crossed, 'the net stops a low ball');
  assert(landX(ball({ x: 300, vx: 300, vy: 100 })) > g.NET_X, 'a high ball sails over');
  const top = ball({ x: g.NET_X, y: 150 });
  assert(Math.abs(landX(top) - g.NET_X) > g.BR, 'nothing balances on top of the net');
}

// hits: centre pops it toward the net, front edge farther, back edge shorter, jumping smashes
{
  const s = g.startGame(0, 0, 1), me = s.me, foe = s.foe;
  const at = (dx, up = 0) => { Object.assign(me, { y: up, vx: 0 }); const b = ball({ x: me.x + dx, y: 98 }); g.hit(b, me, 1); return b; };
  const mid = at(0);
  assert(mid.vy === g.POP && mid.vx === g.AIM, 'centre hit: a straight pop toward the net');
  assert(at(30).vx > mid.vx && at(-30).vx < mid.vx, 'front edge farther, back edge shorter');
  const sm = at(0, 60);
  assert(sm.vx > mid.vx && sm.vy < mid.vy, 'a hit in the air is a smash: faster and flatter');
  me.y = 0; me.vx = 200;
  const run = ball({ x: me.x, y: 98 });
  g.hit(run, me, 1);
  assert(run.vx > mid.vx, 'running while you hit carries the ball along');
  const fb = ball({ x: foe.x, y: 98 });
  g.hit(fb, foe, 1);
  assert(fb.vx === -g.AIM, 'the right side hits the other way');
  const under = ball({ x: me.x + 5, y: 14 });
  g.hit(under, me, -1);
  assert(under.vy < g.POP && Math.abs(under.vx) > 0, 'a ball caught underneath squirts out sideways');
}

// the promise to little players: every squishy, anywhere on its side, a centre hit goes over
g.SQUISHIES.forEach((sq, i) => {
  const me = g.startGame(i, 0, 1).me;
  for (let x = me.lo; x <= me.hi; x += 10) {
    Object.assign(me, { x, y: 0, vx: 0 });
    const b = ball({ x, y: 2 * sq.hh + g.BR });
    g.hit(b, me, 1);
    const lx = landX(b);
    assert(lx > g.NET_X + 10, `${sq.name} centre hit from x=${x.toFixed(0)} lands at ${lx.toFixed(0)}`);
  }
});

// the ball never leaves the view, however high it's hit
{
  const me = g.startGame(0, 0, 1).me;
  for (const y of [98, 150, 200, 250, 300, g.TOP]) for (const up of [0, 80]) {
    Object.assign(me, { y: up, vx: 0 });
    const b = ball({ x: me.x, y });
    g.hit(b, me, 1);
    let peak = 0;
    for (let i = 0; i < 400; i++) { g.fly(b, DT); peak = Math.max(peak, b.y); }
    assert(peak <= g.TOP + 1, `hit at ${y} peaks at ${peak.toFixed(0)}`);
  }
}

// tennis rules: one bounce is fine, the second is a point; the net starts the count again
{
  let s = g.startGame(0, 0, 1);
  s.phase = 'play';
  s.me.x = 300;
  freeze(s.me);
  Object.assign(s.ball, { x: 100, y: g.BR + 1, vy: -400 });
  assert(g.step(s, DT) === 'bounce' && s.cpu === 0, 'one bounce: no point');
  assert(runUntil(s, 'cpu') === 'cpu' && s.cpu === 1 && s.you === 0, 'two bounces on your side: their point');
  assert(s.mood[0] === 'oops' && s.mood[1] === 'happy', 'faces: oops for you, happy for them');
  for (let i = 0; i < 200; i++) g.step(s, DT);
  assert(s.phase === 'serve' && s.ball.x === g.HOME[0], 'next serve drops on the side that lost the point');

  s = g.startGame(0, 0, 1);
  s.phase = 'play';
  s.bounces = 1;
  Object.assign(s.ball, { x: 380, y: 200, vx: 200 });
  for (let i = 0; i < 30; i++) g.step(s, DT);
  assert(s.ball.x > g.NET_X && s.bounces === 0, 'over the net: a fresh bounce count');

  s = g.startGame(0, 0, 1);
  s.phase = 'play';
  s.foe.x = 740;
  freeze(s.foe);
  s.you = g.POINTS - 1;
  Object.assign(s.ball, { x: 500, y: g.BR + 1, vy: -300 });
  assert(runUntil(s, 'you') === 'you' && s.over === 'win', 'their double bounce is your point; the fifth wins');
}

// moving: top speed, your own side only, tap-to-go, one jump ~110 high, a tap just before landing counts
{
  const me = g.startGame(2, 0, 1).me, inp = me.input, go = (n) => { for (let i = 0; i < n; i++) g.movePlayer(me, inp, g.PSPEED, DT); };
  inp.dir = 1;
  go(240);
  assert(me.x === me.hi && me.hi < g.NET_X, 'you stop at the net');
  inp.dir = -1;
  go(1);
  assert(Math.abs(me.vx + g.PSPEED) < 1e-6, 'top speed');
  inp.dir = 0;
  inp.to = 100;
  go(240);
  assert(Math.abs(me.x - 100) < 1e-6 && me.vx === 0, 'tap-to-go stops on the spot');
  let peak = 0;
  inp.jump = g.JUMP_BUF;
  for (let i = 0; i < 240; i++) { go(1); peak = Math.max(peak, me.y); }
  assert(peak > 95 && peak < 125 && me.y === 0, `jump peaks at ${peak.toFixed(0)} and lands`);
  inp.jump = g.JUMP_BUF;
  go(30);
  const vy = me.vy;
  inp.jump = g.JUMP_BUF;
  go(1);
  assert(me.vy < vy && me.y > 0, 'no second jump in the air');
  while (me.vy >= 0 || me.y > 8) go(1);
  inp.jump = g.JUMP_BUF;
  go(20);
  assert(me.y > 0, 'a jump tapped just before landing still happens');
}

// the computer can hit its own serve over the net on every level
g.LEVELS.forEach((lv, level) => {
  let over = 0;
  for (let seed = 1; seed <= 20; seed++) {
    const s = g.startGame(1, level, seed);
    g.serve(s, 1);
    for (let i = 0; i < 1500 && s.phase !== 'point'; i++) { g.step(s, DT); if (s.ball.x < g.NET_X) { over++; break; } }
  }
  assert(over >= 16, `level ${level + 1} serves over ${over}/20`);
});

// with aim, the computer plays it short when you're back and deep when you're up at the net
for (const [kid, want] of [[80, (x) => x > 260], [330, (x) => x < 140]]) {
  for (let seed = 1; seed <= 5; seed++) {
    const s = g.startGame(0, 4, seed);
    s.lv = { ...s.lv, err: 0, jump: 0 };
    g.serve(s, 1);
    s.me.x = kid;
    freeze(s.me);
    let landed = null;
    for (let i = 0; i < 1500 && landed === null; i++) { const ev = g.step(s, DT); if (ev === 'bounce' && s.ball.x < g.NET_X) landed = s.ball.x; }
    assert(landed !== null && want(landed), `kid at ${kid}: aimed return landed at ${landed && landed.toFixed(0)}`);
  }
}

// the yellow ring shows where a ball will land on your side, and only your side
{
  const s = g.startGame(0, 0, 1);
  assert(Math.abs(g.landing(s) - g.HOME[0]) < 1, 'your serve: the ring is right under it');
  g.serve(s, 1);
  assert(g.landing(s) === null, 'their serve: no ring');
}

// every opponent ladder: the other five squishies, each level harder than the last
g.SQUISHIES.forEach((_, i) => {
  const foes = g.opponents(i);
  assert(foes.length === g.LEVELS.length && !foes.includes(g.SQUISHIES[i]), 'you never play yourself');
});
for (let i = 1; i < g.LEVELS.length; i++) {
  const a = g.LEVELS[i - 1], b = g.LEVELS[i];
  assert(b.speed > a.speed && b.think < a.think && b.err < a.err && b.slip < a.slip && b.aim > a.aim && b.jump >= a.jump, `level ${i + 1} is harder`);
}
assert(g.LEVELS.every((lv) => lv.speed < g.PSPEED), 'you are faster than every computer squishy');

// drawings: every squishy, portrait and board, with no undefined/NaN
g.SQUISHIES.forEach((sq, i) => {
  clean(g.portrait(sq), sq.name);
  const s = g.startGame(i, 0, 1);
  clean(g.drawBoard(s), `${sq.name} board`);
  finite(g.layout(s), `${sq.name} layout`);
});

// whole matches: a fair little player beats the first opponent more than the last; an idle one loses
const KID = { think: .3, err: 22, slip: .1, aim: 0, jump: 0 };   // a fair little player: sometimes misjudges one too
function match(pick, level, seed, bot) {
  const s = g.startGame(pick, level, seed);
  for (let t = 0; t < 900 && !(s.over && s.wait <= 0); t += DT) {
    if (bot) g.think(s, s.me, bot, DT);
    g.step(s, DT);
    const b = s.ball;
    assert(b.x >= g.WALL + g.BR - 1e-6 && b.x <= g.VW - g.WALL - g.BR + 1e-6 && b.y <= g.TOP + 1, 'ball stays in view');
  }
  finite(g.layout(s), `layout after match ${level}`);
  assert(s.over, `match vs level ${level + 1} (seed ${seed}) finishes`);
  return s;
}
const wins = g.LEVELS.map((_, level) => {
  let w = 0;
  for (let seed = 1; seed <= 10; seed++) if (match(seed % 6, level, seed, KID).over === 'win') w++;
  return w;
});
console.log('fair kid wins out of 10, by level:', wins.join(' '));
assert(wins[0] >= 7, 'a fair little player usually beats the first opponent');
assert(wins[0] > wins[4], 'the last opponent is harder than the first');
for (let seed = 1; seed <= 3; seed++) assert(match(0, 0, seed, null).over === 'lose', 'standing still loses, even to the first opponent');

// joystick: dead zone in the middle, otherwise left or right
assert(g.stickDir(0) === 0 && g.stickDir(.15) === 0 && g.stickDir(-.1) === 0, 'centre of the stick stands still');
assert(g.stickDir(.6) === 1 && g.stickDir(-.9) === -1, 'push left or right to walk');

console.log('squishy-tennis: all tests passed');

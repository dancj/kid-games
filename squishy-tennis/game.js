/* Squishy Tennis — side-view tennis with squishy toys. Move ◀ ▶ and jump ⬆ to pop
   the ball over the net. It may bounce once on your side; a second bounce is a point. */
'use strict';

const $ = (id) => document.getElementById(id);

/* ============================== WORLD ============================== */
// World units match the 800×400 view. x is right, y is UP from the court floor,
// which is drawn at screen y = GROUND. You play on the left, the computer on the right.
const VW = 800, VH = 400, GROUND = 360;
const WALL = 8;                     // padded walls at both ends; the ball bounces off them
const NET_X = 400, NET_HALF = 5, NET_H = 64;
const HOME = [200, 600];            // where each side stands, and where its serve drops
const BR = 14;                      // ball radius
const TOP = GROUND - BR - 6;        // the ball's centre never goes higher, so it stays in view
const G = 900;                      // ball gravity: floaty, so little players have time
const GP = 1800;                    // squishy gravity: snappy jumps
const PSPEED = 380;                 // your top speed (faster than every computer squishy)
const JUMP_V = 630;                 // about 110 high
const JUMP_BUF = .15;               // a jump tapped just before landing still happens
const POP = 620;                    // every hit pops the ball up this fast…
const AIM = 260;                    // …and toward the net this fast: clears it from anywhere
const KICK = 300;                   // your front edge (net side) adds this much, your back edge takes it off
const CARRY = .4;                   // running while you hit carries the ball along
const SMASH = 460, SMASH_UP = 280;  // a hit while jumping: faster and flatter
const VMAX = 900;
const FLOOR_E = .72, ROLL = .92, WALL_E = .9, NET_E = .5;
const COOL = .2;                    // no double-pops while the ball is still touching
const PACE_UP = 1.05, MAX_PACE = 2.2;   // every hit in a rally runs the ball's clock 5% faster: same arcs, less time
const SPRING = 220, DAMP = 10;      // the squish wobble
const POINTS = 5;                   // first to 5 wins
const SERVE_WAIT = 1, POINT_WAIT = 1.4;
const PDT = 1 / 60;                 // step for looking ahead at the ball's flight
const LEVEL_KEY = 'squishyTennisLevel';   // how many opponents are unlocked

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const rnd = (s) => (s.seed = (s.seed * 9301 + 49297) % 233280) / 233280;

/* ============================== SQUISHIES ============================== */
// Each is drawn with its bottom centre at 0,0 (up is negative y in SVG). Its body is a
// rounded box — hw/hh half width/height, rr corner radius — and that box is what the
// ball bounces off (leaves and ears are just for looks). fy = face height, ex = eye spacing.

const shine = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="10" ry="6" transform="rotate(-30 ${x} ${y})" class="shine"/>`;

/* Little marks on a staggered grid inside the body, leaving the face clear. */
function marks(inside, mark, gap, sq) {
  let out = '';
  for (let row = 0; row < 12; row++) {
    const y = -gap * (row + .5);
    for (let k = -6; k <= 6; k++) {
      const x = (k + (row % 2) / 2) * gap;
      const face = Math.abs(x) < sq.ex + 15 && y > -sq.fy - 13 && y < -sq.fy + 15;
      if (inside(x, y) && !face) out += mark(x, y);
    }
  }
  return out;
}

// Rainbow sprinkles on the donut's frosting: seeded, so they never move between draws.
function sprinkles(sq) {
  const s = { seed: 7 }, colors = ['#ff5d8f', '#ffd23f', '#6ee07a', '#fff', '#b38bff', '#ff9f43'];
  let out = '';
  for (let n = 0, tries = 0; n < 14 && tries < 500; tries++) {
    const x = (rnd(s) - .5) * 80, y = -62 + rnd(s) * 40, a = Math.round(rnd(s) * 180);
    const onTop = (x / 38) ** 2 + ((y + 42) / 20) ** 2 < 1;
    const hole = Math.abs(x) < 18 && Math.abs(y + 53) < 8;
    const face = Math.abs(x) < sq.ex + 14 && y > -sq.fy - 11 && y < -sq.fy + 14;
    if (!onTop || hole || face) continue;
    out += `<rect x="${(x - 3.5).toFixed(1)}" y="${(y - 1.2).toFixed(1)}" width="7" height="2.4" rx="1.2" fill="${colors[n % colors.length]}" transform="rotate(${a} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
    n++;
  }
  return out;
}

// A pointed pineapple leaf growing from the top, tipped `a` degrees.
function leaf(a) {
  const len = 44 - Math.abs(a) * .3, y = -80;
  return `<path d="M0 ${y}C-9 ${y - len * .35} -7 ${y - len * .75} 0 ${y - len}C7 ${y - len * .75} 9 ${y - len * .35} 0 ${y}Z" transform="rotate(${a} 0 ${y})" class="leaf"/>`;
}

const ear = (k) => `<path d="M${k * 37} -54L${k * 31} -96L${k * 9} -72Z" fill="#dccbff" stroke="#a68cf0" class="b"/><path d="M${k * 30} -64L${k * 29} -87L${k * 17} -72Z" class="ear-in"/>`;

const SQUISHIES = [
  { name: 'Mochi', emoji: '🍡', hw: 42, hh: 42, rr: 42, fy: 40, ex: 14,
    body: () => `<circle cy="-42" r="42" fill="#ffbfdc" stroke="#ef8ab8" class="b"/>${shine(-18, -64)}` },
  { name: 'Cube', emoji: '🧊', hw: 40, hh: 40, rr: 16, fy: 38, ex: 15,
    body: () => `<rect x="-40" y="-80" width="80" height="80" rx="16" fill="#a6efc4" stroke="#4fcb8a" class="b"/>${shine(-22, -64)}` },
  { name: 'Pineapple', emoji: '🍍', hw: 38, hh: 46, rr: 38, fy: 40, ex: 13,
    body: (sq) => `${[-55, 55, -28, 28, 0].map(leaf).join('')}
      <ellipse cy="-46" rx="38" ry="46" fill="#ffd75e" stroke="#e6ad3a" class="b"/>
      ${marks((x, y) => (x / 31) ** 2 + ((y + 46) / 39) ** 2 < 1, (x, y) => `<path d="M${x - 4} ${y - 2}L${x} ${y + 2}L${x + 4} ${y - 2}" class="mark"/>`, 12, sq)}
      ${shine(-17, -74)}` },
  { name: 'Berry', emoji: '🍓', hw: 42, hh: 40, rr: 36, fy: 42, ex: 14,
    body: (sq) => `<path d="M0 -1C-27 -3 -45 -32 -42 -55C-40 -75 -20 -81 0 -79C20 -81 40 -75 42 -55C45 -32 27 -3 0 -1Z" fill="#ff7088" stroke="#e04a66" class="b"/>
      ${marks((x, y) => (x / 33) ** 2 + ((y + 47) / 27) ** 2 < 1 && Math.abs(x) < -y * .8, (x, y) => `<ellipse cx="${x}" cy="${y}" rx="1.7" ry="2.7" class="seed"/>`, 13, sq)}
      <path d="M-20 -77Q-10 -70 -4 -80Q0 -70 4 -80Q10 -70 20 -77Q12 -86 0 -84Q-12 -86 -20 -77Z" class="leaf"/>
      <path d="M0 -83Q1 -92 6 -96" class="stem"/>${shine(-20, -62)}` },
  { name: 'Donut', emoji: '🍩', hw: 48, hh: 34, rr: 30, fy: 32, ex: 15,
    body: (sq) => `<ellipse cy="-34" rx="48" ry="34" fill="#f4c48c" stroke="#d9985a" class="b"/>
      <ellipse cy="-41" rx="43" ry="25" class="frosting"/>
      <ellipse cy="-53" rx="12" ry="5" class="hole"/>${sprinkles(sq)}${shine(-24, -56)}` },
  { name: 'Kitty', emoji: '🐱', hw: 42, hh: 38, rr: 36, fy: 36, ex: 15, cat: true,
    body: () => `${ear(-1)}${ear(1)}<rect x="-42" y="-76" width="84" height="76" rx="36" fill="#dccbff" stroke="#a68cf0" class="b"/>
      ${[-1, 1].map((k) => `<path d="M${k * 27} -31L${k * 47} -35M${k * 27} -26L${k * 47} -24" class="whisk"/>`).join('')}${shine(-20, -60)}` },
];

/* A kawaii face: blush, a little smile, and three sets of eyes — looking (they follow
   the ball), happy ^ ^ and oops > < — paint() shows one. */
function face(sq) {
  const y = -sq.fy, e = sq.ex;
  const eye = (x) => `<ellipse cx="${x}" cy="${y}" rx="5" ry="6.5" class="eye"/><circle cx="${x + 1.7}" cy="${y - 2.3}" r="1.9" class="glint"/>`;
  const happy = (x) => `<path d="M${x - 5} ${y + 1.5}Q${x} ${y - 6} ${x + 5} ${y + 1.5}" class="line"/>`;
  const oops = (x, k) => `<path d="M${x - 4 * k} ${y - 4.5}L${x + 4 * k} ${y}L${x - 4 * k} ${y + 4.5}" class="line"/>`;
  const mouth = sq.cat ? `M-6 ${y + 7}Q-3 ${y + 11} 0 ${y + 7}Q3 ${y + 11} 6 ${y + 7}` : `M-4 ${y + 7}Q0 ${y + 11} 4 ${y + 7}`;
  return `<ellipse cx="${-e - 9}" cy="${y + 8}" rx="7" ry="4" class="blush"/><ellipse cx="${e + 9}" cy="${y + 8}" rx="7" ry="4" class="blush"/>
    <path d="${mouth}" class="line"/>
    <g class="eyes">${eye(-e)}${eye(e)}</g><g class="happy">${happy(-e)}${happy(e)}</g><g class="oops">${oops(-e, 1)}${oops(e, -1)}</g>`;
}

const art = (sq) => sq.body(sq) + face(sq);
const portrait = (sq) => `<svg class="portrait" viewBox="-66 -134 132 138" xmlns="http://www.w3.org/2000/svg">${art(sq)}</svg>`;

/* Opponents get harder left to right: whoever you didn't pick, in roster order.
   speed = top speed, think = seconds between looks at the ball (slow reactions),
   err = how far off their spot they stand, slip = chance they misjudge a ball
   completely (run SLIP off), aim = 0 plays to your middle … 1 aims away from you,
   jump = chance they jump to smash a ball dropping on them. */
const LEVELS = [
  { speed: 170, think: .6, err: 40, slip: .3, aim: 0, jump: 0 },
  { speed: 200, think: .5, err: 36, slip: .24, aim: .25, jump: 0 },
  { speed: 240, think: .4, err: 28, slip: .18, aim: .5, jump: .15 },
  { speed: 285, think: .28, err: 20, slip: .12, aim: .75, jump: .35 },
  { speed: 330, think: .18, err: 12, slip: .07, aim: 1, jump: .55 },
];
const SLIP = 110;
const opponents = (pick) => SQUISHIES.filter((_, i) => i !== pick);

/* ============================== PHYSICS ============================== */
/* How far point (dx, dy), measured from a rounded box's centre, is outside the box
   (negative = inside), and the outward direction there. Squishies and the net. */
function boxDist(dx, dy, hw, hh, r) {
  const qx = Math.abs(dx) - (hw - r), qy = Math.abs(dy) - (hh - r);
  const ox = Math.max(qx, 0), oy = Math.max(qy, 0), out = Math.hypot(ox, oy);
  if (out > 0) return { d: out - r, nx: ox / out * Math.sign(dx), ny: oy / out * Math.sign(dy) };
  return qx > qy ? { d: qx - r, nx: Math.sign(dx) || 1, ny: 0 } : { d: qy - r, nx: 0, ny: Math.sign(dy) || 1 };
}

/* Move the ball one step: gravity, then the walls, the net and the floor.
   Returns 'floor' when it bounces on the court. However it was hit or bounced, it
   never rises past TOP, so it stays in view. */
function fly(b, dt) {
  b.vy -= G * dt;
  if (b.vy > 0) b.vy = Math.min(b.vy, Math.sqrt(2 * G * Math.max(0, TOP - b.y)));
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  if (b.x < WALL + BR) { b.x = WALL + BR; b.vx = Math.abs(b.vx) * WALL_E; }
  if (b.x > VW - WALL - BR) { b.x = VW - WALL - BR; b.vx = -Math.abs(b.vx) * WALL_E; }
  const n = boxDist(b.x - NET_X, b.y - NET_H / 2, NET_HALF, NET_H / 2, NET_HALF);
  if (n.d < BR) {
    b.x += n.nx * (BR - n.d);
    b.y += n.ny * (BR - n.d);
    const vn = b.vx * n.nx + b.vy * n.ny;
    if (vn < 0) { b.vx -= (1 + NET_E) * vn * n.nx; b.vy -= (1 + NET_E) * vn * n.ny; }
    if (Math.abs(n.nx) < .3) b.vx += (b.x < NET_X ? -1 : 1) * 30;   // nothing balances on the net
  }
  if (b.y < BR) {
    b.y = BR;
    if (b.vy < 0) { b.vy = -b.vy * FLOOR_E; b.vx *= ROLL; return 'floor'; }
  }
  return '';
}

/* The pop. Where the ball lands on you steers it: your front edge (net side) sends it
   farther, your back edge shorter. Running carries it along; hitting while in the air
   is a smash. A ball caught underneath squirts out sideways. Returns true for a smash. */
function hit(b, p, ny) {
  if (ny < -.3) { b.vx = Math.sign(b.x - p.x || p.dir) * KICK; b.vy = 120; return false; }
  const off = clamp((b.x - p.x) / (p.sq.hw + BR), -1, 1) * p.dir, smash = p.y > 1;
  b.vx = clamp(p.dir * (smash ? SMASH + off * KICK / 2 : AIM + off * KICK) + p.vx * CARRY, -VMAX, VMAX);
  b.vy = smash ? SMASH_UP : POP;
  return smash;
}

/* Ball against a squishy: any touch pops it. Returns '', 'hit'/'smash' (you) or
   'foehit'/'foesmash'. */
function touch(s, p) {
  const b = s.ball, sq = p.sq;
  if (p.cool > 0) return '';
  const c = boxDist(b.x - p.x, b.y - p.y - sq.hh, sq.hw, sq.hh, sq.rr);
  if (c.d > BR) return '';
  b.x = clamp(b.x + c.nx * (BR - c.d), WALL + BR, VW - WALL - BR);   // pinned against a wall: stay in
  b.y += c.ny * (BR - c.d);
  const smash = hit(b, p, c.ny);
  p.cool = COOL;
  p.sv += 3;
  s.touches++;
  s.pace = Math.min(MAX_PACE, s.pace * PACE_UP);
  return (p.side ? 'foe' : '') + (smash ? 'smash' : 'hit');
}

/* Walk toward input.to, or hold a direction; jump if asked while on the ground.
   Lands with a squash. */
function movePlayer(p, input, top, dt) {
  let vx = 0;
  if (input.dir) vx = input.dir * top;
  else if (input.to !== null) { const d = input.to - p.x; vx = Math.sign(d) * Math.min(top, Math.abs(d) / dt); }
  const x = clamp(p.x + vx * dt, p.lo, p.hi);
  p.vx = (x - p.x) / dt;
  p.x = x;
  if (input.jump > 0 && p.y === 0 && p.vy === 0) { p.vy = JUMP_V; input.jump = 0; p.sv -= 4; }
  input.jump = Math.max(0, input.jump - dt);
  if (p.y > 0 || p.vy > 0) {
    p.vy -= GP * dt;
    p.y += p.vy * dt;
    if (p.y <= 0) { p.sv += 2 - p.vy / 300; p.y = 0; p.vy = 0; }
  }
}

// The squish: a springy wobble that hits, jumps and landings kick.
function wobble(p, dt) {
  p.sv += (-SPRING * p.squish - DAMP * p.sv) * dt;
  p.squish += p.sv * dt;
}

/* ============================== MATCH ============================== */
let state = {};

function player(sq, side) {
  return {
    sq, side, dir: side ? -1 : 1,
    lo: side ? NET_X + NET_HALF + sq.hw : WALL + sq.hw, hi: side ? VW - WALL - sq.hw : NET_X - NET_HALF - sq.hw,
    x: HOME[side], y: 0, vx: 0, vy: 0, cool: 0, squish: 0, sv: 0,
    input: { dir: 0, to: null, jump: 0 }, plan: 0, seen: -1, noise: 0, leap: false,
  };
}

function startGame(pick, level, seed) {
  state = {
    pick, level, lv: LEVELS[level], seed: seed % 233280, t: 0, you: 0, cpu: 0, over: '', touches: 0,
    me: player(SQUISHIES[pick], 0), foe: player(opponents(pick)[level], 1), server: 0,
  };
  serve(state, 0);
  return state;
}

/* Everyone goes home; the ball hangs over the server for a moment, then drops. */
function serve(s, side) {
  s.ball = { x: HOME[side], y: 250, vx: 0, vy: 0, rot: 0 };
  s.phase = 'serve';
  s.wait = SERVE_WAIT;
  s.bounces = 0;
  s.pace = 1;
  s.mood = null;
  s.touches++;
  for (const p of [s.me, s.foe]) Object.assign(p, { x: HOME[p.side], y: 0, vx: 0, vy: 0, cool: 0 });
  s.me.input.to = s.foe.input.to = null;
}

function point(s, side) {   // side = who won it (0 = you)
  const who = side ? 'cpu' : 'you';
  s[who]++;
  s.server = 1 - side;      // the next serve drops on whoever lost the point
  s.phase = 'point';
  s.wait = POINT_WAIT;
  s.mood = side ? ['oops', 'happy'] : ['happy', 'oops'];
  if (s[who] >= POINTS) s.over = side ? 'lose' : 'win';
  return who;
}

/* One step of the game. Returns what happened: '', 'hit'/'smash' (you hit it),
   'foehit'/'foesmash', 'bounce', or who scored: 'you'/'cpu'. */
function step(s, dt) {
  const b = s.ball;
  s.t += dt;
  think(s, s.foe, s.lv, dt);
  movePlayer(s.me, s.me.input, PSPEED, dt);
  movePlayer(s.foe, s.foe.input, s.lv.speed, dt);
  for (const p of [s.me, s.foe]) { p.cool = Math.max(0, p.cool - dt); wobble(p, dt); }
  if (s.phase !== 'play') {
    s.wait -= dt;
    if (s.wait > 0) return '';
    if (s.phase === 'serve') s.phase = 'play';
    else if (!s.over) serve(s, s.server);
    return '';
  }
  const bt = dt * s.pace, left = b.x < NET_X, floor = fly(b, bt) === 'floor';
  b.rot = (b.rot + b.vx * bt / BR * 180 / Math.PI) % 360;
  if ((b.x < NET_X) !== left) s.bounces = 0;      // over the net: a fresh bounce for that side
  let ev = touch(s, s.me) || touch(s, s.foe);
  if (floor) ev = ++s.bounces >= 2 ? point(s, b.x < NET_X ? 1 : 0) : 'bounce';
  return ev;
}

/* ============================== COMPUTER ============================== */
const onSide = (p, x) => (x < NET_X) === (p.side === 0);

/* Fly a copy of the ball ahead (players ignored) until test(copy, previousY, event)
   says stop. Returns where and when, or null. */
function predict(b, test, secs = 3.5) {
  const c = { x: b.x, y: b.y, vx: b.vx, vy: b.vy };
  for (let t = PDT; t <= secs; t += PDT) {
    const py = c.y, ev = fly(c, PDT);
    if (test(c, py, ev)) return { x: c.x, y: c.y, t };
  }
  return null;
}

/* Where to stand for the ball that's coming: under the spot where it drops to head
   height, shifted so the pop sends it toward the goal — your middle, or (with aim)
   short or deep, away from you. Nothing coming: go home. */
function spot(s, p, lv) {
  const b = s.ball, other = p.side ? s.me : s.foe;
  if (!onSide(p, b.x) && b.vx * p.dir >= 0) return HOME[p.side];
  const head = 2 * p.sq.hh + BR / 2;
  const at = predict(b, (c, py) => c.vy < 0 && py >= head && c.y < head && onSide(p, c.x));
  if (!at) return onSide(p, b.x) ? b.x + p.noise : HOME[p.side];   // a low ball: run at it
  const mid = HOME[other.side], deep = other.side ? VW - 60 : 60, short = other.side ? NET_X + 70 : NET_X - 70;
  const away = Math.abs(other.x - NET_X) < Math.abs(mid - NET_X) ? deep : short;
  const goal = mid + (away - mid) * lv.aim;
  const T = (POP + Math.sqrt(POP * POP + 2 * G * (head - BR))) / G;   // flight time of a pop from head height
  const off = clamp(((goal - at.x) / T * p.dir - AIM) / KICK, -.8, .8);
  return at.x - p.dir * off * (p.sq.hw + BR) + p.noise;
}

/* A computer squishy (the tests drive your side with it too): every lv.think seconds it
   looks at the ball and picks a spot; each new ball it decides how sloppy to be and
   whether to jump and smash it as it drops. */
function think(s, p, lv, dt) {
  const b = s.ball, inp = p.input;
  if (s.phase === 'point') { inp.to = null; return; }
  if (p.seen !== s.touches) {
    p.seen = s.touches;
    const slip = s.phase !== 'serve' && rnd(s) < lv.slip;   // never whiffs a serve dropping on its own head
    p.noise = (rnd(s) * 2 - 1) * lv.err + (slip ? (rnd(s) < .5 ? -SLIP : SLIP) : 0);
    p.leap = rnd(s) < lv.jump;
  }
  p.plan -= dt;
  if (p.plan <= 0) { p.plan = lv.think; inp.to = spot(s, p, lv); }
  const above = b.y - p.y - 2 * p.sq.hh;
  if (p.leap && s.phase === 'play' && b.vy < 0 && Math.abs(b.x - p.x) < p.sq.hw && above > 30 && above < 130) {
    inp.jump = JUMP_BUF;
    p.leap = false;
  }
}

/* ============================== DRAWING ============================== */
// Where the ball will first land, if that's on your side: the yellow ring.
function landing(s) {
  if (s.phase === 'point') return null;
  const at = predict(s.ball, (c, py, ev) => ev === 'floor');
  return at && at.x < NET_X ? at.x : null;
}

/* Where everything that moves goes on screen. Pure numbers so tests can check it. */
function layout(s) {
  const b = s.ball, k = s.calm ? 0 : 1;
  const bob = s.phase === 'serve' ? 3 * k * Math.sin(s.t * 6) : 0;
  const by = GROUND - b.y + bob;
  const who = (p) => {
    const q = clamp(p.squish, -.5, .6) * k, sx = 1 + .32 * q, sy = 1 - .32 * q + .015 * k * Math.sin(s.t * 3 + p.side * 2);
    const fy = GROUND - p.y - p.sq.fy * sy, dx = b.x - p.x, dy = by - fy, d = Math.hypot(dx, dy) || 1;
    return { x: p.x, y: GROUND - p.y, sx, sy, lx: dx / d * 2.5, ly: dy / d * 2.5, mood: s.mood ? s.mood[p.side] : '' };
  };
  const h = Math.min(300, Math.max(0, b.y - BR));
  return {
    me: who(s.me), foe: who(s.foe),
    ball: { x: b.x, y: by, rot: b.rot },
    shadow: { x: b.x, rx: BR * (1.2 - h / 500), o: .3 - h / 1200 },
    ring: landing(s),
  };
}

const cloud = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})" class="cloud"><circle r="22"/><circle cx="24" cy="6" r="17"/><circle cx="-24" cy="7" r="15"/><rect x="-38" y="4" width="78" height="20" rx="10"/></g>`;

/* The court is static; the moving parts are shells that paint() positions. */
function drawBoard(s) {
  const stripes = Array.from({ length: VW / 80 }, (_, i) => `<rect x="${i * 80}" y="${GROUND}" width="40" height="${VH - GROUND}" class="stripe"/>`).join('');
  const n = NET_X - NET_HALF;
  return `<svg class="board" viewBox="0 0 ${VW} ${VH}" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9edcff"/><stop offset="1" stop-color="#eefaff"/></linearGradient></defs>
    <rect width="${VW}" height="${GROUND}" fill="url(#sky)"/>
    ${cloud(130, 70, 1)}${cloud(540, 48, .8)}${cloud(700, 130, .6)}${cloud(300, 150, .5)}
    <rect y="${GROUND}" width="${VW}" height="${VH - GROUND}" class="court"/>${stripes}
    <rect y="${GROUND - 1}" width="${VW}" height="4" class="court-line"/>
    <rect width="${WALL}" height="${GROUND}" class="wall"/><rect x="${VW - WALL}" width="${WALL}" height="${GROUND}" class="wall"/>
    <ellipse id="ring" class="ring" rx="24" ry="7" cy="${GROUND + 8}"/>
    <ellipse id="ripple" class="ripple" rx="20" ry="6" cy="${GROUND + 4}"/>
    <ellipse id="shadow" class="shadow" ry="5" cy="${GROUND + 5}"/>
    <rect x="${n}" y="${GROUND - NET_H}" width="${NET_HALF * 2}" height="${NET_H}" rx="${NET_HALF}" class="net"/>
    <path d="M${n} ${GROUND - 48}h10M${n} ${GROUND - 32}h10M${n} ${GROUND - 16}h10" class="mesh"/>
    <g id="me">${art(s.me.sq)}</g>
    <g id="foe">${art(s.foe.sq)}</g>
    <g id="ball"><circle r="${BR}" class="ball"/><path d="M-9 -10C-3 -4 -3 4 -9 10M9 -10C3 -4 3 4 9 10" class="seam"/></g>
    <text id="pop" class="pop" x="${VW / 2}" y="110"></text>
  </svg>`;
}

let els = null;

function mount(s) {
  $('board').innerHTML = drawBoard(s);
  const part = (id) => { const g = $(id); return { g, eyes: g.querySelector('.eyes'), happy: g.querySelector('.happy'), oops: g.querySelector('.oops') }; };
  els = { me: part('me'), foe: part('foe'), ball: $('ball'), shadow: $('shadow'), ring: $('ring'), ripple: $('ripple'), pop: $('pop') };
}

function paint(s) {
  const L = layout(s), f = (v, n = 1) => v.toFixed(n);
  for (const k of ['me', 'foe']) {
    const p = L[k], e = els[k];
    e.g.setAttribute('transform', `translate(${f(p.x)} ${f(p.y)}) scale(${f(p.sx, 3)} ${f(p.sy, 3)})`);
    e.eyes.setAttribute('transform', `translate(${f(p.lx)} ${f(p.ly)})`);
    e.eyes.style.display = p.mood ? 'none' : '';
    e.happy.style.display = p.mood === 'happy' ? 'inline' : 'none';
    e.oops.style.display = p.mood === 'oops' ? 'inline' : 'none';
  }
  els.ball.setAttribute('transform', `translate(${f(L.ball.x)} ${f(L.ball.y)}) rotate(${f(L.ball.rot, 0)})`);
  els.shadow.setAttribute('cx', f(L.shadow.x));
  els.shadow.setAttribute('rx', f(L.shadow.rx));
  els.shadow.setAttribute('opacity', f(L.shadow.o, 2));
  els.ring.style.display = L.ring === null ? 'none' : '';
  if (L.ring !== null) els.ring.setAttribute('cx', f(L.ring));
}

/* ============================== LOOP + UI ============================== */
let raf = 0, last = 0, pick = 0, next = 0;
const held = new Set();   // what's holding a direction: 'kL' / 'kR' keys, 'jL' / 'jR' joystick
const dirNow = () => ([...held].some((h) => h[1] === 'R') ? 1 : 0) - ([...held].some((h) => h[1] === 'L') ? 1 : 0);
const jump = () => { if (state.me) state.me.input.jump = JUMP_BUF; };
// Let go of everything: a key or finger lifted in another tab, or a mouse let go over
// the game-over card, never reaches its button.
const release = () => {
  held.clear();
  document.querySelectorAll('.ctl.down').forEach((el) => el.classList.remove('down'));
};

// Restart a CSS animation on an SVG element.
function flash(el) {
  el.classList.remove('show');
  void el.getBoundingClientRect();
  el.classList.add('show');
}

function pop(text) {
  els.pop.textContent = text;
  flash(els.pop);
  clearTimeout(pop.t);
  pop.t = setTimeout(() => { els.pop.textContent = ''; }, 1000);   // reduced motion has no fade, so clear it
}

function hud() {
  $('score').textContent = `${state.me.sq.emoji} ${state.you}  :  ${state.cpu} ${state.foe.sq.emoji}`;
}

function react(ev) {
  if (ev === 'smash' || ev === 'foesmash') pop('Smash! 💥');
  if (ev === 'you') pop('Point! 🎉');
  if (ev === 'cpu') pop('Oh no! 😮');
  if (ev === 'bounce' || ev === 'you' || ev === 'cpu') {   // a ripple where it landed; red if that bounce scored
    els.ripple.setAttribute('cx', state.ball.x.toFixed(1));
    els.ripple.classList.toggle('bad', ev !== 'bounce');
    flash(els.ripple);
  }
  if (ev === 'you' || ev === 'cpu') hud();
}

function frame(now) {
  const dt = Math.min(1 / 30, (now - last) / 1000);   // back from a hidden tab: no fast-forward
  last = now;
  const inp = state.me.input, d = dirNow();
  inp.dir = d;
  if (d) inp.to = null;
  const n = Math.max(1, Math.ceil(dt * 120));         // small steps, so a fast ball can't skip through anything
  for (let i = 0; i < n; i++) react(step(state, dt / n));
  paint(state);
  if (state.over && state.wait <= 0) return finish(state.over === 'win');
  raf = requestAnimationFrame(frame);
}

const unlocked = () => { try { return Math.max(1, +localStorage.getItem(LEVEL_KEY) || 1); } catch { return 1; } };
const unlock = (n) => { try { if (n > unlocked()) localStorage.setItem(LEVEL_KEY, Math.min(n, LEVELS.length)); } catch { /* private mode */ } };

function show(id) {
  document.querySelectorAll('.screen').forEach((el) => el.classList.remove('active'));
  $(id).classList.add('active');
}

// Station 1: pick your squishy.
function renderPick() {
  $('squishies').innerHTML = SQUISHIES.map((sq, i) => `
    <button class="card" data-pick="${i}" aria-label="${sq.name}">${portrait(sq)}<span>${sq.name}</span></button>`).join('');
}

// Station 2: pick who to play. Locked ones grayed with 🔒.
function showFoes() {
  const open = unlocked(), me = SQUISHIES[pick];
  $('you').innerHTML = `${portrait(me)}<b>${me.name}</b>`;
  $('foes').innerHTML = opponents(pick).map((sq, i) => `
    <button class="card${i < open ? '' : ' locked'}" data-level="${i}" aria-label="Play ${sq.name}"${i < open ? '' : ' disabled'}>
      ${portrait(sq)}<span>${sq.name}</span><span class="stars">${'⭐'.repeat(i + 1)}</span>
    </button>`).join('');
  $('score').textContent = '';
  show('screen-foes');
}

function play(level) {
  cancelAnimationFrame(raf);
  startGame(pick, level, Date.now());
  state.calm = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  mount(state);
  release();
  $('overlay-over').classList.add('hidden');
  show('screen-play');
  hud();
  paint(state);
  last = performance.now();
  raf = requestAnimationFrame(frame);
}

function finish(won) {
  cancelAnimationFrame(raf);
  const foe = state.foe.sq, lastOne = state.level === LEVELS.length - 1;
  if (won) unlock(state.level + 2);
  next = won && !lastOne ? state.level + 1 : state.level;
  const up = opponents(pick)[next];
  $('overFace').textContent = won ? '🏆' : foe.emoji;
  $('overTitle').textContent = won ? (lastOne ? 'You beat everyone!' : `You beat ${foe.name}!`) : `${foe.name} wins this time`;
  $('overScore').textContent = `${state.you} : ${state.cpu}`;
  $('btnAgain').textContent = won && !lastOne ? `Play ${up.name} ${up.emoji}` : 'Play again 🎾';
  $('overlay-over').classList.remove('hidden');
}

/* Joystick push (x from -1 to 1, measured from the pad's centre) -> -1, 0 or 1.
   A small dead zone in the middle means "stand still". */
const stickDir = (x) => (Math.abs(x) < .2 ? 0 : Math.sign(x));

/* Virtual joystick: touch anywhere on the pad and the knob follows your finger.
   Direction is measured from the pad's centre, so the first touch already moves you. */
function joystick(pad, onMove) {
  const knob = pad.querySelector('.knob');
  let id = null;
  const move = (e) => {
    const r = pad.getBoundingClientRect(), R = r.width / 2;
    const dx = e.clientX - r.left - R, dy = e.clientY - r.top - R;
    const m = Math.hypot(dx, dy), k = m > R * .55 ? (R * .55) / m : 1;   // knob stays in the ring
    knob.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
    onMove(dx / R, dy / R);
  };
  const end = (e) => {
    if (e.pointerId !== id) return;
    id = null;
    knob.style.transform = '';
    onMove(0, 0);
  };
  pad.addEventListener('pointerdown', (e) => {
    if (id !== null) return;
    e.preventDefault();
    id = e.pointerId;
    pad.setPointerCapture(id);   // keep steering even if the finger slides off the pad
    move(e);
  });
  pad.addEventListener('pointermove', (e) => { if (e.pointerId === id) move(e); });
  pad.addEventListener('pointerup', end);
  pad.addEventListener('pointercancel', end);
}

/* Push the joystick to walk, tap ⬆ to jump, or tap the court to run there. The stick
   and ⬆ are separate fingers, so you can run and jump at once. Arrow keys / A D W /
   space on a laptop. */
function wireControls() {
  const press = (id, down) => {
    const el = $(id), off = () => el.classList.remove('down');
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); el.classList.add('down'); down(); });
    el.addEventListener('pointerup', off);
    el.addEventListener('pointercancel', off);
  };
  joystick($('stick'), (x) => {
    held.delete('jL');
    held.delete('jR');
    const d = stickDir(x);
    if (d) held.add(d > 0 ? 'jR' : 'jL');
  });
  press('btnJump', jump);
  $('board').addEventListener('pointerdown', (e) => {
    const svg = $('board').querySelector('svg');
    if (!svg || !state.me) return;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    state.me.input.to = pt.matrixTransform(svg.getScreenCTM().inverse()).x;
  });
  const KEYS = { ArrowLeft: 'L', a: 'L', ArrowRight: 'R', d: 'R' }, JUMPS = ['ArrowUp', 'w', ' '];
  // Shift/Caps Lock turn 'a' into 'A'; fold case so keyup always matches keydown.
  const keyOf = (e) => (e.key.length === 1 ? e.key.toLowerCase() : e.key);
  window.addEventListener('keydown', (e) => {
    const k = keyOf(e);
    if (KEYS[k]) { e.preventDefault(); held.add('k' + KEYS[k]); }
    else if (JUMPS.includes(k)) { e.preventDefault(); if (!e.repeat) jump(); }
  });
  window.addEventListener('keyup', (e) => { const k = KEYS[keyOf(e)]; if (k) held.delete('k' + k); });
  window.addEventListener('blur', release);
}

/* ============================== WIRING ============================== */
if (typeof document !== 'undefined' && document.addEventListener) {
  wireControls();
  renderPick();
  $('squishies').addEventListener('click', (e) => {
    const card = e.target.closest('.card');
    if (card) { pick = +card.dataset.pick; showFoes(); }
  });
  $('foes').addEventListener('click', (e) => {
    const card = e.target.closest('.card');
    if (card && !card.disabled) play(+card.dataset.level);
  });
  $('btnBack').addEventListener('click', () => show('screen-pick'));
  $('btnAgain').addEventListener('click', () => play(next));
  $('btnQuit').addEventListener('click', () => {
    $('overlay-over').classList.add('hidden');
    showFoes();
  });

  // Mid-game exits lose progress. iPad Safari ignores beforeunload, so 🏠 asks itself.
  const busy = () => $('screen-play').classList.contains('active') && !state.over && state.you + state.cpu > 0;
  let leaving = false;
  $('btnHome').addEventListener('click', (e) => {
    if (busy() && !confirm('Leave this game?')) e.preventDefault(); else leaving = true;
  });
  window.addEventListener('beforeunload', (e) => {
    if (!leaving && busy()) { e.preventDefault(); e.returnValue = ''; }
  });
}

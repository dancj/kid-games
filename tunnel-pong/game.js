/* Tunnel Pong — 3D pong down a tunnel. You look in from your end; the ball flies
   away from you (z) to a critter at the far end and back. Slide your paddle up,
   down, left and right; moving while you hit puts spin on the ball and it curves. */
'use strict';

const $ = (id) => document.getElementById(id);

/* ============================== WORLD ============================== */
// World units. The tunnel is W wide, H tall, D deep. Your paddle sits at z = 0,
// theirs at z = D. x is right, y is up, z is away from you.
const W = 4, H = 3, D = 10;
const R = 0.25;                 // ball radius
const PW = 1.3, PH = 1;         // paddle size (both paddles)
const CAM = 5, F = 500;         // camera CAM behind your paddle; z = 0 fills the 400×300 view
const VW = 400, VH = 300;
const POINTS = 5;               // first to 5 wins
const PSPEED = 9;               // your paddle's top speed (units/s)
const SPIN = 0.6;               // paddle speed at the hit → curve (units/s² per unit/s)
const SPIN_FADE = 0.4;          // spin dies off over time (per second)
const SPIN_MAX = 6;             // spin adds up hit after hit, but never curves harder than this
const TURN = 2;                 // beach ball turns this many radians/s per unit of spin (~2 turns/s at SPIN_MAX)
const ANGLE = 3;                // off-centre hits angle the ball away
const SPEEDUP = 1.04, MAX_VZ = 14, MAX_SIDE = 5;
const LEVEL_KEY = 'tunnelPongLevel';   // how many opponents are unlocked

/* Opponents, easiest first. cpu = their paddle's top speed, vz = serve speed,
   spin = the hardest curve they put on a return, reach = how far from your paddle
   they aim (0 = they just play to the middle), miss = how far off their spot it lands. */
const LEVELS = [
  { name: 'Turtle', face: '🐢', cpu: 1.6, vz: 5.5, spin: 0, reach: 0, miss: .6 },
  { name: 'Bunny', face: '🐰', cpu: 2.4, vz: 6.5, spin: 1.5, reach: .8, miss: .5 },
  { name: 'Fox', face: '🦊', cpu: 3.2, vz: 7.5, spin: 3, reach: 1.4, miss: .35 },
  { name: 'Robot', face: '🤖', cpu: 4.2, vz: 8.5, spin: 5, reach: 1.75, miss: .2 },
];

// Spots a critter can aim for on your end. The middle ones are Turtle's.
const SPOTS = [-1.5, -.75, .75, 1.5].flatMap((x) => [-1, 0, 1].map((y) => ({ x, y })));
const MIDDLE = [{ x: 0, y: 0 }, { x: -.5, y: 0 }, { x: .5, y: 0 }, { x: 0, y: -.5 }, { x: 0, y: .5 }];

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const rnd = (s) => (s.seed = (s.seed * 9301 + 49297) % 233280) / 233280;

let state = {};

function startGame(level, seed) {
  state = {
    level, lv: LEVELS[level], you: 0, cpu: 0, seed: seed % 233280,
    pad: { x: 0, y: 0, vx: 0, vy: 0 }, foe: { x: 0, y: 0, vx: 0, vy: 0 },
    target: { x: 0, y: 0 },
    ball: null, wait: 0, missed: 0, over: '',
  };
  serve(state, -1);
  return state;
}

/* Ball waits in the middle for a beat, then heads to whoever lost the last point
   (dir -1 = toward you, +1 = toward them). */
function serve(s, dir) {
  s.ball = { x: 0, y: 0, z: D / 2, vx: (rnd(s) - .5) * 2, vy: (rnd(s) - .5) * 1.5, vz: dir * s.lv.vz, sx: 0, sy: 0, rot: ROT0.slice() };
  s.wait = 1;
  s.missed = 0;
}

/* Glide a paddle toward a target at no more than `top` speed. Its velocity is kept
   (smoothed a little) because that's what puts spin on the ball. */
function movePad(p, tx, ty, top, dt) {
  const mx = (W - PW) / 2, my = (H - PH) / 2;
  tx = clamp(tx, -mx, mx);
  ty = clamp(ty, -my, my);
  const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy), go = Math.min(d, top * dt);
  const nx = d ? p.x + dx / d * go : p.x, ny = d ? p.y + dy / d * go : p.y;
  p.vx = dt ? p.vx * .5 + (nx - p.x) / dt * .5 : 0;
  p.vy = dt ? p.vy * .5 + (ny - p.y) / dt * .5 : 0;
  p.x = nx;
  p.y = ny;
}

/* Move the ball: spin bends its path (and fades), walls bounce it. A wall bounce
   mirrors the spin too, so the curve carries it away from the wall, not into it. */
function fly(b, dt) {
  b.vx = clamp(b.vx + b.sx * dt, -MAX_SIDE, MAX_SIDE);
  b.vy = clamp(b.vy + b.sy * dt, -MAX_SIDE, MAX_SIDE);
  const fade = Math.exp(-SPIN_FADE * dt);
  b.sx *= fade;
  b.sy *= fade;
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  b.z += b.vz * dt;
  const mx = W / 2 - R, my = H / 2 - R;
  if (Math.abs(b.x) > mx) { b.x = Math.sign(b.x) * (2 * mx - Math.abs(b.x)); b.vx = -b.vx; b.sx = -b.sx; }
  if (Math.abs(b.y) > my) { b.y = Math.sign(b.y) * (2 * my - Math.abs(b.y)); b.vy = -b.vy; b.sy = -b.sy; }
}

// Generous for little hands: any overlap of ball and paddle counts.
const hits = (p, b) => Math.abs(b.x - p.x) <= PW / 2 + R && Math.abs(b.y - p.y) <= PH / 2 + R;

const spinOf = (b) => Math.hypot(b.sx, b.sy);

/* A hit adds the swipe's spin to whatever spin the ball already has: a still
   paddle sends it straight back, sweeping the other way takes it off. The total
   is capped at SPIN_MAX, keeping its direction. Both paddles go through here. */
function addSpin(b, swipeX, swipeY) {
  b.sx += swipeX * SPIN;
  b.sy += swipeY * SPIN;
  const m = spinOf(b);
  if (m > SPIN_MAX) { b.sx *= SPIN_MAX / m; b.sy *= SPIN_MAX / m; }
}

// Ball speed after a hit: back the other way, a little faster.
const turnBack = (b) => { b.vz = -Math.sign(b.vz) * Math.min(MAX_VZ, Math.abs(b.vz) * SPEEDUP); };

/* Paddle hit: back down the tunnel a little faster, angled by where it hit,
   and spun by how the paddle was moving. */
function bounce(b, p) {
  turnBack(b);
  b.vx = clamp(b.vx + (b.x - p.x) * ANGLE, -MAX_SIDE, MAX_SIDE);
  b.vy = clamp(b.vy + (b.y - p.y) * ANGLE, -MAX_SIDE, MAX_SIDE);
  addSpin(b, p.vx, p.vy);
}


/* Where a critter sends its return: a random open spot away from your paddle (or
   the middle, for Turtle), knocked off by a random miss, plus a swipe that curves
   the ball toward it. Bigger reach = only the spots far from you; one always is,
   since the far corner is at least 1.8 from anywhere your paddle can be. */
function pickShot(s, b) {
  const lv = s.lv, kid = s.pad;
  const pool = lv.reach ? SPOTS.filter((p) => Math.hypot(p.x - kid.x, p.y - kid.y) > lv.reach) : MIDDLE;
  const spot = pool[Math.floor(rnd(s) * pool.length)];
  const a = rnd(s) * 2 * Math.PI, off = rnd(s) * lv.miss;
  const x = spot.x + Math.cos(a) * off, y = spot.y + Math.sin(a) * off;
  const dx = x - b.x, dy = y - b.y, d = Math.hypot(dx, dy) || 1;
  const swipe = lv.spin * (.5 + .5 * rnd(s)) / SPIN;
  return { x, y, swipeX: dx / d * swipe, swipeY: dy / d * swipe };
}

/* Sideways speed that lands the ball on `to` after time T, given spin `sp` that
   fades as it flies: x(T) = x0 + v·T + sp·(T/k − (1 − e^(−kT))/k²). Walls ignored. */
function launch(from, to, sp, T) {
  const k = SPIN_FADE, bend = sp * (T / k - (1 - Math.exp(-k * T)) / (k * k));
  return clamp((to - from - bend) / T, -MAX_SIDE, MAX_SIDE);
}

// The critter's hit: pick a shot, spin it, and send the ball to land there.
function foeHit(s, b) {
  const shot = pickShot(s, b);
  turnBack(b);
  addSpin(b, shot.swipeX, shot.swipeY);
  const T = b.z / -b.vz;
  b.vx = launch(b.x, shot.x, b.sx, T);
  b.vy = launch(b.y, shot.y, b.sy, T);
  return shot;
}

function point(s, who) {
  s[who]++;
  s.missed = who === 'you' ? 1 : -1;   // next serve goes to whoever lost the point
  s.wait = 1.2;                         // let the missed ball sail on by first
  if (s[who] >= POINTS) s.over = who === 'you' ? 'win' : 'lose';
  return who;
}

/* ============================ BEACH BALL ============================ */
// The ball's orientation is a 3×3 rotation (rows) in screen axes: x right, y up,
// z out of the screen at you. It starts tipped so the wedges show as stripes.
const ROT0 = [1, 0, 0, 0, Math.cos(1.1), -Math.sin(1.1), 0, Math.sin(1.1), Math.cos(1.1)];

/* Turn the ball for one frame of spin. The axis lies flat on the screen at right
   angles to the curve, so the front of the ball rolls the way the ball is curving
   (a wall flips the curve, so the turning flips too). No spin, no turning. */
function turnBall(m, sx, sy, dt) {
  const w = Math.hypot(sx, sy);
  if (!w) return;
  const ax = -sy / w, ay = sx / w, t = TURN * w * dt, c = Math.cos(t), sn = Math.sin(t), C = 1 - c;
  const r = [c + ax * ax * C, ax * ay * C, ay * sn, ax * ay * C, c + ay * ay * C, -ax * sn, -ay * sn, ax * sn, c];
  // ponytail: no re-orthonormalizing; rounding drift is under 1e-9 after 10,000 frames and every serve resets the ball
  const n = [];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) n.push(r[i * 3] * m[j] + r[i * 3 + 1] * m[3 + j] + r[i * 3 + 2] * m[6 + j]);
  m.splice(0, 9, ...n);
}

/* The beach ball's coloured wedges as SVG path data, one string per colour: every
   other one of 6 wedges is coloured, the ball body shows through the rest. Each
   wedge is cut into latitude bands; only bands facing you are drawn. */
const WEDGES = 6, BANDS = 8, STEPS = 3;
function ballPaths(m, cx, cy, r) {
  const out = ['', '', ''];
  const at = (lat, lon) => {
    const p = [Math.sin(lat) * Math.cos(lon), Math.sin(lat) * Math.sin(lon), Math.cos(lat)];
    return [0, 1, 2].map((i) => m[i * 3] * p[0] + m[i * 3 + 1] * p[1] + m[i * 3 + 2] * p[2]);
  };
  const xy = (q) => `${(cx + r * q[0]).toFixed(1)} ${(cy - r * q[1]).toFixed(1)}`;
  for (let w = 0; w < WEDGES; w += 2) {
    for (let j = 0; j < BANDS; j++) {
      const lat0 = Math.PI * j / BANDS, lat1 = Math.PI * (j + 1) / BANDS, lon = (k) => (w + k / STEPS) * 2 * Math.PI / WEDGES;
      if (at((lat0 + lat1) / 2, lon(STEPS / 2))[2] <= 0) continue;   // facing away
      const pts = [];
      for (let k = 0; k <= STEPS; k++) pts.push(xy(at(lat0, lon(k))));
      for (let k = STEPS; k >= 0; k--) pts.push(xy(at(lat1, lon(k))));
      out[w / 2] += `M${pts.join('L')}Z`;
    }
  }
  return out;
}

/* One step of the game. Returns what happened: '', 'hit' (you hit it), 'foe'
   (they hit it), 'you' (you scored), 'cpu' (they scored). */
function step(s, dt) {
  const b = s.ball, lv = s.lv;
  turnBall(b.rot, b.sx, b.sy, dt);
  movePad(s.pad, s.target.x, s.target.y, PSPEED, dt);
  // They chase the ball when it's coming at them, otherwise drift home.
  const coming = b.vz > 0 && !s.missed && s.wait <= 0;
  movePad(s.foe, coming ? b.x : 0, coming ? b.y : 0, coming ? lv.cpu : lv.cpu / 2, dt);

  if (s.wait > 0) {
    s.wait -= dt;
    if (s.missed) fly(b, dt);
    if (s.wait <= 0 && s.missed && !s.over) serve(s, s.missed);
    return '';
  }

  fly(b, dt);
  if (b.vz < 0 && b.z <= 0) {
    if (!hits(s.pad, b)) return point(s, 'cpu');
    bounce(b, s.pad);
    b.z = -b.z;
    return 'hit';
  }
  if (b.vz > 0 && b.z >= D) {
    if (!hits(s.foe, b)) return point(s, 'you');
    b.z = 2 * D - b.z;
    foeHit(s, b);
    return 'foe';
  }
  return '';
}

/* ============================== DRAWING ============================== */
function project(x, y, z) {
  const k = F / (z + CAM);
  return { x: VW / 2 + x * k, y: VH / 2 - y * k, k };
}

// A world rectangle (centre cx,cy, size w×h) standing at depth z, as screen x/y/w/h.
function rectAt(cx, cy, w, h, z) {
  const p = project(cx - w / 2, cy + h / 2, z);
  return { x: p.x, y: p.y, w: w * p.k, h: h * p.k };
}

/* Where everything that moves goes on screen. Pure numbers so tests can check it. */
function layout(s) {
  const b = s.ball, c = project(b.x, b.y, b.z), f = project(b.x, -H / 2, b.z), a = project(b.x, b.y, 0);
  return {
    foe: rectAt(s.foe.x, s.foe.y, PW, PH, D),
    pad: rectAt(s.pad.x, s.pad.y, PW, PH, 0),
    ring: rectAt(0, 0, W, H, Math.max(0, b.z)),        // a glowing frame at the ball's depth
    ball: { x: c.x, y: c.y, r: R * c.k, wedges: ballPaths(b.rot, c.x, c.y, R * c.k), show: b.z > -1 && b.z < D + 4 },
    shadow: { x: f.x, y: f.y, rx: R * f.k, ry: R * f.k * .35 },
    dot: { x: a.x, y: a.y, show: b.vz < 0 && b.z > 0 },  // where the ball lines up on your paddle
    spin: Math.min(1, spinOf(b) / 4),
  };
}

const rect = (r) => `x="${r.x.toFixed(1)}" y="${r.y.toFixed(1)}" width="${r.w.toFixed(1)}" height="${r.h.toFixed(1)}"`;

/* The tunnel is static; the moving parts are empty shells that paint() fills in. */
function drawBoard(s) {
  const near = rectAt(0, 0, W, H, 0), far = rectAt(0, 0, W, H, D);
  const corners = (r) => [[r.x, r.y], [r.x + r.w, r.y], [r.x + r.w, r.y + r.h], [r.x, r.y + r.h]];
  const a = corners(near), b = corners(far);
  const wall = (i, j, fill) => `<polygon points="${[a[i], a[j], b[j], b[i]].map((p) => p.join(',')).join(' ')}" fill="${fill}"/>`;
  const rings = [2, 4, 6, 8].map((z) => `<rect class="ring" ${rect(rectAt(0, 0, W, H, z))}/>`).join('');
  const lane = (x, y1, y2) => {
    const p = project(x, y1, 0), q = project(x, y2, D);
    return `<line class="lane" x1="${p.x}" y1="${p.y}" x2="${q.x}" y2="${q.y}"/>`;
  };
  const lanes = [-1, 0, 1].map((x) => lane(x, -H / 2, -H / 2) + lane(x, H / 2, H / 2)).join('');
  return `<svg class="board" viewBox="0 0 ${VW} ${VH}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="ballGrad" cx=".35" cy=".35" r=".7">
        <stop offset="0" stop-color="#fff8c2"/><stop offset=".45" stop-color="#ffd23f"/><stop offset="1" stop-color="#f08a24"/>
      </radialGradient>
      <radialGradient id="shineGrad" cx=".35" cy=".3" r=".75">
        <stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".25"/>
      </radialGradient>
      <radialGradient id="glowGrad"><stop offset=".55" stop-color="#ff8fe0" stop-opacity=".9"/><stop offset="1" stop-color="#ff8fe0" stop-opacity="0"/></radialGradient>
      <clipPath id="ballClip"><circle id="ballClipC"/></clipPath>
    </defs>
    ${wall(0, 1, '#6a4bd1')}${wall(1, 2, '#4f7fe8')}${wall(2, 3, '#35b7cf')}${wall(3, 0, '#4f7fe8')}
    <rect ${rect(far)} fill="#2b1f6b"/>
    ${lanes}${rings}
    <g id="foe"><rect id="foePad" class="foe-pad" rx="3"/><text id="foeFace" class="foe-face">${s.lv.face}</text></g>
    <rect id="depth" class="depth"/>
    <ellipse id="shadow" class="shadow"/>
    <g id="ball">
      <circle id="ballGlow" class="ball-glow"/>
      <circle id="ballBody" fill="url(#ballGrad)"/>
      <g clip-path="url(#ballClip)">${[0, 1, 2].map((i) => `<path id="wedge${i}" class="wedge${i}"/>`).join('')}</g>
      <circle id="ballShine" fill="url(#shineGrad)"/>
    </g>
    <rect id="pad" class="pad" rx="10"/>
    <circle id="dot" class="dot" r="5"/>
    <text id="pop" class="pop" x="200" y="70"></text>
  </svg>`;
}

const set = (el, attrs) => { for (const k in attrs) el.setAttribute(k, typeof attrs[k] === 'number' ? attrs[k].toFixed(1) : attrs[k]); };

function paint(s) {
  const L = layout(s), b = L.ball;
  set($('foePad'), { x: L.foe.x, y: L.foe.y, width: L.foe.w, height: L.foe.h });
  set($('foeFace'), { x: L.foe.x + L.foe.w / 2, y: L.foe.y + L.foe.h * .7, 'font-size': L.foe.h * .7 });
  if (b.show) {   // a missed ball flies behind the camera, where its sizes go negative
    set($('depth'), { x: L.ring.x, y: L.ring.y, width: L.ring.w, height: L.ring.h });
    set($('shadow'), { cx: L.shadow.x, cy: L.shadow.y, rx: L.shadow.rx, ry: L.shadow.ry });
    set($('ballGlow'), { cx: b.x, cy: b.y, r: b.r * 1.6, opacity: L.spin.toFixed(2) });
    set($('ballBody'), { cx: b.x, cy: b.y, r: b.r });
    set($('ballClipC'), { cx: b.x, cy: b.y, r: b.r });
    set($('ballShine'), { cx: b.x, cy: b.y, r: b.r });
    b.wedges.forEach((d, i) => $('wedge' + i).setAttribute('d', d));
  }
  set($('pad'), { x: L.pad.x, y: L.pad.y, width: L.pad.w, height: L.pad.h });
  set($('dot'), { cx: L.dot.x, cy: L.dot.y });
  $('ball').style.display = $('shadow').style.display = $('depth').style.display = b.show ? '' : 'none';
  $('dot').style.display = L.dot.show ? '' : 'none';
}

/* ============================== LOOP + UI ============================== */
let raf = 0, last = 0;
const keys = new Set();
const KEYS = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, 1], s: [0, -1], a: [-1, 0], d: [1, 0] };

function pop(text) {
  const el = $('pop');
  el.textContent = text;
  el.classList.remove('show');
  void el.getBoundingClientRect();   // restart the animation
  el.classList.add('show');
  clearTimeout(pop.t);
  pop.t = setTimeout(() => { el.textContent = ''; }, 1000);   // reduced motion has no fade, so clear it
}

function hud() {
  $('score').textContent = `🙂 ${state.you}  :  ${state.cpu} ${state.lv.face}`;
}

function frame(now) {
  const dt = Math.min(1 / 30, (now - last) / 1000);   // back from a hidden tab: no fast-forward
  last = now;
  if (keys.size) {
    let kx = 0, ky = 0;
    keys.forEach((k) => { kx += KEYS[k][0]; ky += KEYS[k][1]; });
    state.target = { x: state.pad.x + kx, y: state.pad.y + ky };
  }
  const ev = step(state, dt);
  if (ev === 'hit' && spinOf(state.ball) > 2) pop('Spin! 🌀');
  if (ev === 'you') pop('You scored! 🎉');
  if (ev === 'cpu') pop('Whoosh! 😮');
  if (ev === 'you' || ev === 'cpu') hud();
  paint(state);
  if (state.over && state.wait <= 0) return finish(state.over === 'win');
  raf = requestAnimationFrame(frame);
}

const unlocked = () => { try { return Math.max(1, +localStorage.getItem(LEVEL_KEY) || 1); } catch { return 1; } };
const unlock = (n) => { try { if (n > unlocked()) localStorage.setItem(LEVEL_KEY, Math.min(n, LEVELS.length)); } catch { /* private mode */ } };

/* Opponent picker; locked ones grayed with 🔒. */
function renderLevels() {
  const open = unlocked();
  $('levels').innerHTML = LEVELS.map((lv, i) => `
    <button class="level-card${i < open ? '' : ' locked'}" data-level="${i}" aria-label="Play ${lv.name}"${i < open ? '' : ' disabled'}>
      <span class="face">${lv.face}</span><span>${lv.name}</span>
    </button>`).join('');
}

let next = 0;

function finish(won) {
  cancelAnimationFrame(raf);
  const level = state.level, lastOne = level === LEVELS.length - 1;
  if (won) unlock(level + 2);
  next = won && !lastOne ? level + 1 : level;
  $('overFace').textContent = won ? '🏆' : state.lv.face;
  $('overTitle').textContent = won ? (lastOne ? 'You beat everyone!' : `You beat ${state.lv.name}!`) : `${state.lv.name} wins this time`;
  $('overScore').textContent = `${state.you} : ${state.cpu}`;
  $('btnAgain').textContent = won && !lastOne ? `Play ${LEVELS[next].name} ${LEVELS[next].face}` : 'Play again 🏓';
  $('overlay-over').classList.remove('hidden');
}

function play(level) {
  cancelAnimationFrame(raf);
  startGame(level, Date.now());
  $('board').innerHTML = drawBoard(state);
  $('overlay-over').classList.add('hidden');
  $('level').textContent = `vs ${state.lv.face} ${state.lv.name}`;
  show('screen-play');
  hud();
  paint(state);
  last = performance.now();
  raf = requestAnimationFrame(frame);
}

function show(id) {
  document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
  $(id).classList.add('active');
}

/* Touch (or point) where you want the paddle and it glides there; keep your finger
   down and it follows. Arrow keys / WASD on a laptop. */
function wireControls() {
  const board = $('board');
  const aimAt = (e) => {
    const svg = board.querySelector('svg');
    if (!svg || !state.ball) return;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM().inverse());
    const k = F / CAM;
    state.target = { x: (p.x - VW / 2) / k, y: (VH / 2 - p.y) / k };
  };
  board.addEventListener('pointerdown', aimAt);
  board.addEventListener('pointermove', aimAt);
  // Shift/Caps Lock turn 'w' into 'W'; fold case so keyup always matches keydown.
  const keyOf = (e) => (e.key.length === 1 ? e.key.toLowerCase() : e.key);
  const stopKeys = () => { if (state.pad) state.target = { x: state.pad.x, y: state.pad.y }; };
  window.addEventListener('keydown', (e) => {
    const k = keyOf(e);
    if (!KEYS[k]) return;
    e.preventDefault();
    keys.add(k);
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(keyOf(e));
    if (!keys.size) stopKeys();
  });
  // A key released while the tab is in the background never sends keyup.
  window.addEventListener('blur', () => { keys.clear(); stopKeys(); });
}

/* ============================== WIRING ============================== */
if (typeof document !== 'undefined' && document.addEventListener) {
  wireControls();
  $('levels').addEventListener('click', (e) => {
    const card = e.target.closest('.level-card');
    if (card && !card.disabled) play(+card.dataset.level);
  });
  $('btnAgain').addEventListener('click', () => play(next));
  $('btnQuit').addEventListener('click', () => {
    $('overlay-over').classList.add('hidden');
    renderLevels();
    show('screen-title');
  });
  renderLevels();

  // Mid-game exits lose progress. iPad Safari ignores beforeunload, so 🏠 asks itself.
  const busy = () => state.ball && !state.over && state.you + state.cpu > 0;
  let leaving = false;
  $('btnHome').addEventListener('click', (e) => {
    if (busy() && !confirm('Leave this game?')) e.preventDefault(); else leaving = true;
  });
  window.addEventListener('beforeunload', (e) => {
    if (!leaving && busy()) { e.preventDefault(); e.returnValue = ''; }
  });
}

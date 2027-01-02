/* Tiny smoke test: node test.js — stubs the DOM, loads game.js, checks the snake rules. */
'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const fakeEl = () => new Proxy({}, {
  get(t, k) {
    if (k === 'classList') return { add() {}, remove() {}, toggle() {} };
    if (k === 'querySelectorAll') return () => [];
    if (k === 'style') return {};
    if (k === 'dataset') return {};
    if (k === 'appendChild' || k === 'remove' || k === 'animate' || k === 'addEventListener') return () => {};
    return t[k];
  },
  set(t, k, v) { t[k] = v; return true; },
});

global.window = { addEventListener() {} };
global.localStorage = { getItem: () => null, setItem() {} };
global.document = {
  getElementById: fakeEl,
  querySelector: fakeEl,
  querySelectorAll: () => [],
  createElement: fakeEl,
  addEventListener: null, // skips the UI wiring block
};

const src = fs.readFileSync(path.join(__dirname, 'game.js'), 'utf8');
eval(src + '\nmodule.exports = { COLS, ROWS, BABY, BALLS, SLOW, FAST, state, startGame, tick, turn, drawBoard, len, hatch, speedOf, slide, boomSvg, LEVELS, thumbSvg, stickDir };');
const g = module.exports;

const ok = (svg, label) => assert(svg.includes('<svg') && !svg.includes('undefined') && !svg.includes('NaN'), `bad svg: ${label}`);
const park = (s) => s.rivals.forEach((r) => { r.cells = [{ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 0, y: 2 }]; r.alive = false; });
const clear = (s) => { s.balls = []; park(s); };

// a fresh game: one baby player, rivals hatched, balls scattered
g.startGame(7);
const s = g.state;
assert(g.len(s.player) === g.BABY, 'you start as a baby snake');
assert(s.rivals.length === g.LEVELS[0].rivals && s.rivals.every((r) => r.alive && g.len(r) === g.BABY), 'rivals hatch as babies too');
assert(s.balls.length === g.BALLS, 'the field is stocked with balls');
ok(g.drawBoard(s), 'fresh board');

// plain slithering: move along, no growth
clear(s);
s.player.cells = [{ x: 5, y: 5 }, { x: 4, y: 5 }, { x: 3, y: 5 }];
s.player.dir = s.player.nextDir = 'right';
assert(g.tick(s) === 'ok', 'a plain move is fine');
assert(g.len(s.player) === 3 && s.player.cells[0].x === 6, 'the snake moved without growing');

// U-turns refused, right angles fine
assert(!g.turn(s.player, 'left'), 'no doubling back into your own neck');
assert(g.turn(s.player, 'up'), 'a right-angle turn works');

// balls: eat one, get longer
clear(s);
s.player.cells = [{ x: 5, y: 5 }, { x: 4, y: 5 }, { x: 3, y: 5 }];
s.player.dir = s.player.nextDir = 'right';
s.balls = [{ x: 6, y: 5, color: '#ffd23f' }];
assert(g.tick(s) === 'eat', 'sliding onto a ball eats it');
assert(g.len(s.player) === 4, 'a ball makes you one longer');
assert(s.balls.length === g.BALLS, 'the field restocks itself');

// you can slither straight through your own tail
clear(s);
s.player.cells = [{ x: 8, y: 5 }, { x: 7, y: 5 }, { x: 7, y: 6 }, { x: 8, y: 6 }, { x: 9, y: 6 }, { x: 9, y: 5 }];
s.player.dir = s.player.nextDir = 'right';
g.turn(s.player, 'down');
assert(g.tick(s) !== 'dead', 'your own body is safe to cross');
assert(!s.over, 'still alive after crossing yourself');

// a smaller snake is lunch
g.startGame(21);
clear(s);
s.player.cells = [{ x: 5, y: 5 }, { x: 4, y: 5 }, { x: 3, y: 5 }, { x: 2, y: 5 }, { x: 1, y: 5 }, { x: 0, y: 5 }];
s.player.dir = s.player.nextDir = 'right';
const small = s.rivals[0];
small.alive = true;
small.cells = [{ x: 6, y: 5 }, { x: 6, y: 6 }];   // 2 long, right in front
small.dir = small.nextDir = 'down';
const wasLen = g.len(s.player);
assert(g.tick(s) === 'eat', 'bumping a smaller snake eats it');
assert(g.len(s.player) > wasLen, 'swallowing a snake makes you longer');
assert(!s.over, 'you survive eating a smaller snake');
assert(small.alive && g.len(small) === g.BABY, 'an eaten rival is swallowed and hatches again as a baby');
assert(s.gulps.length === 1 && s.gulps[0].x === 6 && s.gulps[0].y === 5, 'a 💥 marks where you swallowed it');

// a rival that runs into you crashes — even a big one — and you gobble it up
g.startGame(27);
clear(s);
s.player.cells = [{ x: 5, y: 5 }, { x: 4, y: 5 }, { x: 3, y: 5 }];
s.player.dir = s.player.nextDir = 'right';
const bully = s.rivals[0];
bully.alive = true;
bully.cells = [{ x: 4, y: 4 }, { x: 4, y: 3 }, { x: 4, y: 2 }, { x: 4, y: 1 }, { x: 4, y: 0 }];
bully.dir = bully.nextDir = 'down';
s.walls = [{ x: 3, y: 4 }, { x: 5, y: 4 }];   // boxed in: its only way is down, into you
assert(g.tick(s) === 'eat' && !s.over, 'a snake crashing into you is not your fault');
assert(g.len(bully) === g.BABY, 'the crashed rival hatches again as a baby');
assert(g.len(s.player) === 5, 'and you gobble it up');
assert(s.gulps.length === 1 && s.gulps[0].x === 4 && s.gulps[0].y === 5, 'a 💥 marks the crash');

// ...but given any way out, rivals steer around you
g.startGame(27);
clear(s);
s.player.cells = [{ x: 5, y: 5 }, { x: 4, y: 5 }, { x: 3, y: 5 }];
s.player.dir = s.player.nextDir = 'right';
const dodger = s.rivals[0];
dodger.alive = true;
dodger.cells = [{ x: 4, y: 4 }, { x: 4, y: 3 }, { x: 4, y: 2 }];
dodger.dir = dodger.nextDir = 'down';
s.balls = [{ x: 4, y: 6, color: '#ffd23f' }];   // the ball is right behind you
g.tick(s);
assert(dodger.cells[0].y === 4 && g.len(dodger) === 3, 'the rival turns away instead of crashing');
assert(s.gulps.length === 0, 'no 💥 when nobody crashed');

// same size: nobody gets hurt
g.startGame(41);
clear(s);
s.player.cells = [{ x: 5, y: 5 }, { x: 4, y: 5 }, { x: 3, y: 5 }];
s.player.dir = s.player.nextDir = 'right';
const twin = s.rivals[0];
twin.alive = true;
twin.cells = [{ x: 6, y: 5 }, { x: 6, y: 6 }, { x: 6, y: 7 }];   // same length as you
twin.dir = twin.nextDir = 'up';
assert(g.tick(s) !== 'dead', 'a snake your own size is harmless');
assert(!s.over && g.len(s.player) === 3, 'you slide past a same-size snake unchanged');

// the edges wrap instead of killing
g.startGame(5);
clear(s);
s.player.cells = [{ x: g.COLS - 1, y: 5 }, { x: g.COLS - 2, y: 5 }, { x: g.COLS - 3, y: 5 }];
s.player.dir = s.player.nextDir = 'right';
assert(g.tick(s) !== 'dead', 'the right edge is not a wall');
assert(s.player.cells[0].x === 0 && s.player.cells[0].y === 5, 'you come back on the left');

clear(s);
s.player.cells = [{ x: 5, y: 0 }, { x: 5, y: 1 }, { x: 5, y: 2 }];
s.player.dir = s.player.nextDir = 'up';
g.tick(s);
assert(s.player.cells[0].y === g.ROWS - 1, 'the top wraps to the bottom');

// speed: babies crawl, big snakes race, and it never gets silly-fast
g.startGame(17);
assert(g.speedOf(s) === g.SLOW, 'a baby snake moves at the slowest speed');
s.player.cells = Array.from({ length: 20 }, (_, i) => ({ x: 20 - i, y: 2 }));
assert(g.speedOf(s) < g.SLOW, 'growing speeds you up');
s.player.cells = Array.from({ length: 200 }, (_, i) => ({ x: i % g.COLS, y: 2 }));
assert(g.speedOf(s) === g.FAST, 'speed is capped');

// rivals keep playing by themselves without falling apart
g.startGame(99);
for (let i = 0; i < 60 && !s.over; i++) {
  g.tick(s);
  assert(s.balls.length === g.BALLS, `balls restocked on tick ${i}`);
  assert(s.rivals.every((r) => r.alive && g.len(r) >= g.BABY), `rivals alive on tick ${i}`);
  assert(s.rivals.every((r) => r.cells.every((c) => c.x >= 0 && c.y >= 0 && c.x < g.COLS && c.y < g.ROWS)), `rivals stay on the board on tick ${i}`);
}
ok(g.drawBoard(s), 'board after a long run');

// drawing: segments glide between squares, slide through the edges, hatchlings pop in
const at = (p, x, y) => Math.abs(p.x - x) < 1e-9 && Math.abs(p.y - y) < 1e-9;
assert(at(g.slide({ x: 3, y: 4 }, { x: 4, y: 4 }, .5), 3.5, 4), 'halfway between squares');
assert(at(g.slide({ x: g.COLS - 1, y: 4 }, { x: 0, y: 4 }, .25), g.COLS - .75, 4), 'slides out the right edge...');
assert(at(g.slide({ x: g.COLS - 1, y: 4 }, { x: 0, y: 4 }, .75), -.25, 4), '...then in from the left');
assert(at(g.slide({ x: 5, y: 0 }, { x: 5, y: g.ROWS - 1 }, .75), 5, g.ROWS - .75), 'the top edge wraps smoothly too');
assert(at(g.slide({ x: 2, y: 2 }, { x: 15, y: 9 }, .5), 15, 9), 'a new hatchling just appears');

// the crash burst draws cleanly, even right on the edge
ok(`<svg>${g.boomSvg({ x: 0, y: 6.5 })}</svg>`, 'crash burst');
ok(`<svg>${g.boomSvg({ x: 3.5, y: 2.5 }, 'gulp')}</svg>`, 'gulp burst');

// rocks: crash into one and your run is over
g.startGame(3, 1);
clear(s);
s.walls = [{ x: 6, y: 5 }];
s.player.cells = [{ x: 5, y: 5 }, { x: 4, y: 5 }, { x: 3, y: 5 }];
s.player.dir = s.player.nextDir = 'right';
assert(g.tick(s) === 'dead' && s.over, 'rocks are hard');

// reach the goal and you win the level
g.startGame(3);
clear(s);
s.player.cells = [{ x: 5, y: 5 }, { x: 4, y: 5 }, { x: 3, y: 5 }];
s.player.dir = s.player.nextDir = 'right';
s.goal = 4;
s.balls = [{ x: 6, y: 5, color: '#ffd23f' }];
assert(g.tick(s) === 'win' && s.won && s.over, 'growing to the goal wins');
assert(g.tick(s) === 'win', 'a won level stays won');

// every map is the right size, starts you on clear grass, and gets harder
g.LEVELS.forEach((lv, i) => {
  assert(lv.map.length === 0 || (lv.map.length === g.ROWS && lv.map.every((row) => row.length === g.COLS)), `level ${i + 1} map is ${g.COLS}x${g.ROWS}`);
  assert(!lv.walls.some((w) => w.y === 9), `level ${i + 1} keeps row 9 clear for your start`);
  assert(i === 0 || lv.goal > g.LEVELS[i - 1].goal, `level ${i + 1} asks for a longer snake`);
  ok(g.thumbSvg(lv), `level ${i + 1} preview`);
  g.startGame(i + 1, i);
  ok(g.drawBoard(s), `level ${i + 1} board`);
  assert(s.rivals.length === lv.rivals, `level ${i + 1} has its rivals`);
});

// on the maze, nothing ever lands on a rock
g.startGame(99, g.LEVELS.length - 1);
const onRock = (c) => s.walls.some((w) => w.x === c.x && w.y === c.y);
for (let i = 0; i < 80 && !s.over; i++) {
  g.tick(s);
  assert(!s.balls.some(onRock), `no balls on rocks, tick ${i}`);
  assert(s.rivals.every((r) => !r.cells.some(onRock)), `no rivals on rocks, tick ${i}`);
}

// joystick: dead zone in the middle, otherwise the stronger push wins
assert(g.stickDir(0, 0) === null && g.stickDir(.1, -.1) === null, 'centre of the stick does nothing');
assert(g.stickDir(.9, .3) === 'right' && g.stickDir(-.5, .2) === 'left', 'sideways push');
assert(g.stickDir(.2, -.8) === 'up' && g.stickDir(-.3, .6) === 'down', 'up/down push');

console.log('all checks passed');

/* Tiny smoke test: node test.js — stubs the DOM, loads game.js, checks riddles & rendering. */
'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const fakeEl = () => new Proxy({}, {
  get(t, k) {
    if (k === 'classList') return { add() {}, remove() {}, toggle() {} };
    if (k === 'querySelectorAll') return () => [];
    if (k === 'querySelector') return fakeEl;
    if (k === 'style') return {};
    if (k === 'dataset') return {};
    if (k === 'appendChild') return () => {};
    if (k === 'animate') return () => {};
    if (k === 'remove') return () => {};
    if (k === 'addEventListener') return () => {};
    return t[k];
  },
  set(t, k, v) { t[k] = v; return true; },
});

global.window = { addEventListener() {} };
global.document = {
  getElementById: fakeEl,
  querySelector: fakeEl,
  querySelectorAll: () => [],
  createElement: fakeEl,
};

// game timers never run in tests: flow functions (tapBin, tapSlice) would otherwise leave live intervals
global.setInterval = () => 0;
global.setTimeout = () => 0;
global.clearInterval = () => {};
const store = {};
global.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };

const src = fs.readFileSync(path.join(__dirname, 'game.js'), 'utf8');
eval(src + '\nmodule.exports = { state, freshPizza, unionSet, TEMPLATES, TOPPINGS, newOrder, drawPizza, ovenSvg, pieceSvg, spotsFor, HALF_UNLOCK, UPGRADES, bakeMs, decoCount, canBuy, buyUpgrade, CUTS_NEEDED, speak, stopSpeaking, scorePizza, makeLine, NAMES, FACES, tapBin, tapSlice, servePizza, customerLeaves, nextCustomer, CUSTOMERS_PER_DAY, saveShop, loadShop, STATIONS, stationNav, stepsHtml, nextStation, prevStation, tapPizza, startSlicing };');
const g = module.exports;

const P = (whole = [], left = [], right = []) => ({ whole: new Set(whole), left: new Set(left), right: new Set(right) });
const tpl = (id) => g.TEMPLATES.find(t => t.id === id);

g.state.earned = 0;
const nonBase = g.TOPPINGS.filter(t => !t.tags.includes('base'));

// plain: sauce and cheese are always allowed
let o = tpl('plain').make('Andy');
assert(o.check(P()), 'plain: empty pizza correct');
assert(o.check(P(['sauce', 'xcheese'])), 'plain: sauce + extra cheese still counts as plain');
assert(!o.check(P(['olive'])), 'plain: topping = wrong');

// meats: "cheesy pizza with N meats"
g.state.earned = 999; // unlock everything so templates can use all toppings
for (let i = 0; i < 50; i++) {
  o = tpl('meats').make('Andy');
  const n = +o.text.match(/(\d+) different meats/)[1];
  const meats = nonBase.filter(t => t.tags.includes('meat')).slice(0, n).map(t => t.id);
  assert(o.check(P(['sauce', 'xcheese', ...meats])), `meats: cheese + ${n} meats correct`);
  assert(!o.check(P(['sauce', ...meats])), 'meats: missing cheese = wrong');
  assert(!o.check(P(['xcheese', ...meats, 'olive'])), 'meats: extra veggie = wrong');
}

// dislike: cheese on top must not break the count
for (let i = 0; i < 50; i++) {
  o = tpl('dislike').make('Margot');
  const n = +o.text.match(/wants (\d+) toppings/)[1];
  const hatedName = o.text.match(/NOT like (.+)\./)[1];
  const hated = g.TOPPINGS.find(t => t.name.toLowerCase() === hatedName);
  assert(hated, `dislike: hated topping "${hatedName}" resolvable`);
  const others = nonBase.filter(t => t.id !== hated.id).slice(0, n).map(t => t.id);
  assert(o.check(P(others)), 'dislike: n others correct');
  assert(o.check(P(['sauce', 'xcheese', ...others])), 'dislike: extra cheese does not spoil the count');
  assert(!o.check(P([hated.id, ...others.slice(1)])), 'dislike: includes hated = wrong');
}

// veggie only
o = tpl('veggie').make('Zoe');
{
  const n = +o.text.match(/(\d+) toppings/)[1];
  const veg = nonBase.filter(t => t.tags.includes('veggie')).slice(0, n).map(t => t.id);
  assert(o.check(P(veg)), 'veggie: all veggies correct');
  assert(o.check(P(['xcheese', ...veg])), 'veggie: cheese allowed');
  assert(!o.check(P([...veg.slice(1), 'pepperoni'])), 'veggie: meat = wrong');
}

// half & half
o = tpl('half').make('Leo');
{
  const m = o.text.match(/wants (.+) on one half and (.+) on the other/);
  const a = g.TOPPINGS.find(t => t.name.toLowerCase() === m[1]);
  const b = g.TOPPINGS.find(t => t.name.toLowerCase() === m[2]);
  assert(o.check(P([], [a.id], [b.id])), 'half: correct split');
  assert(o.check(P(['sauce', 'xcheese'], [b.id], [a.id])), 'half: base items on whole are fine');
  assert(!o.check(P([a.id, b.id])), 'half: both on whole = wrong');
  assert(!o.check(P([], [a.id, b.id], [])), 'half: both on same half = wrong');
}

// every unlocked-state generator produces valid orders without throwing
for (const earned of [0, 20, 40, 60, 80, 120]) {
  g.state.earned = earned;
  for (let i = 0; i < 100; i++) {
    g.state.served = i % 10;
    const ord = g.newOrder();
    assert(ord.text && ord.text.length > 10, 'order has text');
    assert(typeof ord.check === 'function', 'order has check');
    ord.check(P());          // never throws on empty
    ord.check(P(['olive'])); // or simple pizza
  }
}

// pizza renders every topping in every region, no NaN/undefined
g.state.earned = 999;
for (const t of g.TOPPINGS) {
  for (const region of ['whole', 'left', 'right']) {
    g.state.pizza = P();
    g.state.pizza[region].add(t.id);
    const svg = g.drawPizza();
    assert(svg.includes('<svg') && !svg.includes('undefined') && !svg.includes('NaN'), `bad svg ${t.id} ${region}`);
  }
}

// half spots stay on their half
for (const t of g.TOPPINGS) {
  g.spotsFor(t.id, 'left', 8).forEach(([x]) => assert(x <= 131, `left spot leaked right: ${t.id} x=${x}`));
  g.spotsFor(t.id, 'right', 8).forEach(([x]) => assert(x >= 129, `right spot leaked left: ${t.id} x=${x}`));
}

// baked + sliced pizza and oven render clean
g.state.pizza = P(['sauce', 'pepperoni']);
for (let cuts = 0; cuts <= g.CUTS_NEEDED; cuts++) {
  const svg = g.drawPizza({ baked: true, cuts });
  assert(!svg.includes('undefined') && !svg.includes('NaN'), `bad sliced svg cuts=${cuts}`);
  assert(svg.split('<line').length - 1 >= cuts, `missing cut lines at cuts=${cuts}`);
}
{
  const svg = g.ovenSvg();
  assert(svg.includes('<svg') && !svg.includes('undefined') && !svg.includes('NaN'), 'bad oven svg');
}

// oven upgrades shorten bake time
g.state.owned = new Set();
const slow = g.bakeMs();
g.state.owned.add('oven2');
const fast = g.bakeMs();
g.state.owned.add('oven3');
const turbo = g.bakeMs();
assert(slow > fast && fast > turbo, 'each oven upgrade bakes faster');

// store: buy rules — afford, no double-buy, oven3 needs oven2, spending never re-locks toppings
g.state.owned = new Set();
g.state.money = 50;
g.state.earned = 999;
assert(!g.canBuy(g.UPGRADES.find(u => u.id === 'oven3')), 'oven3 locked without oven2');
g.buyUpgrade('plant');
assert(g.state.money === 35 && g.state.owned.has('plant'), 'plant bought, money deducted');
g.buyUpgrade('plant');
assert(g.state.money === 35, 'no double-buy');
g.buyUpgrade('cat'); // costs 100 > 35
assert(!g.state.owned.has('cat') && g.state.money === 35, 'cannot afford cat');
assert(g.decoCount() === 1, 'one decoration owned');
assert(g.TOPPINGS.every(t => t.unlock <= g.state.earned), 'earned untouched by spending — toppings stay unlocked');

// speech is a safe no-op where speechSynthesis is unavailable
g.speak();
g.stopSpeaking();

// scoring: one pure rule for price and tip, whichever mode is showing
{
  const c = { check: () => true };
  const pizza = P(['sauce', 'pepperoni', 'olive']);
  g.state.mode = 'simple';
  const r = g.scorePizza(c, pizza, 1, 1);
  assert.deepStrictEqual([r.correct, r.price, r.tip, r.total], [true, 10, 6, 16], 'correct: price 8+2, tip ceil(1*(3+2))+1');
  g.state.mode = 'kitchen';
  assert.deepStrictEqual(g.scorePizza(c, pizza, 1, 1), r, 'kitchen mode pays exactly the same');
  g.state.mode = 'simple';
  const cheesy = g.scorePizza(c, P(['sauce', 'xcheese', 'ham']), 0.5, 0);
  assert.strictEqual(cheesy.price, 10, 'extra cheese counts toward price');
  assert.strictEqual(cheesy.tip, Math.ceil(0.5 * 5), 'tip scales with patience');
  const wrong = g.scorePizza({ check: () => false }, pizza, 1, 3);
  assert.deepStrictEqual([wrong.correct, wrong.tip, wrong.total], [false, 0, 5], 'wrong: half price, no tip');
}

// the day's line: everyone waiting is picked up front, orders are made when they step up
{
  const line = g.makeLine(5);
  assert.strictEqual(line.length, 5, 'five guests in line');
  line.forEach(q => assert(g.NAMES.includes(q.name) && g.FACES.includes(q.face), 'guest has a real name and face'));
  assert.strictEqual(new Set(line.map(q => q.name)).size, 5, 'no two guests share a name');
  g.state.earned = 0;
  g.state.served = 5;
  for (let i = 0; i < 30; i++) {
    const ord = g.newOrder({ name: 'Ruby', face: '👵' });
    assert(ord.name === 'Ruby' && ord.face === '👵' && ord.text.includes('Ruby'), 'order uses the guest who stepped up');
  }
}

// stations: taps only work where the pizza is
{
  g.state.served = 0;
  g.state.dayServed = 0;
  g.state.line = g.makeLine(g.CUSTOMERS_PER_DAY);
  g.nextCustomer();
  assert.strictEqual(g.state.stage, 'prep', 'new customer starts at the prep counter');
  assert.strictEqual(g.state.line.length, g.CUSTOMERS_PER_DAY - 1, 'front guest left the line');
  g.tapBin('olive');
  assert(g.unionSet(g.state.pizza).has('olive'), 'prep: drawer tap adds a topping');
  g.tapSlice();
  assert.strictEqual(g.state.cuts, 0, 'prep: slicing taps do nothing');
  g.servePizza();
  assert.strictEqual(g.state.stage, 'oven', 'bake moves the pizza to the oven');
  g.tapBin('pepperoni');
  assert(!g.unionSet(g.state.pizza).has('pepperoni'), 'oven: drawer taps do nothing');
  g.servePizza();
  assert.strictEqual(g.state.stage, 'oven', 'oven: a second bake tap does nothing');
  g.state.stage = 'slice';
  for (let i = 0; i < g.CUTS_NEEDED; i++) g.tapSlice();
  assert.strictEqual(g.state.cuts, g.CUTS_NEEDED, 'slice: four taps cut it');
  assert.strictEqual(g.state.stage, 'register', 'last cut sends the pizza to the register');
  g.tapSlice();
  assert.strictEqual(g.state.cuts, g.CUTS_NEEDED, 'register: extra taps do nothing');
}

// a customer who storms off can't be served or restarted by late taps
{
  g.state.line = g.makeLine(3);
  g.nextCustomer();
  const before = g.state.dayServed;
  g.customerLeaves();
  assert.strictEqual(g.state.stage, null, 'storm-off clears the station');
  g.tapBin('olive');
  assert(!g.unionSet(g.state.pizza).has('olive'), 'after storm-off: drawer taps do nothing');
  g.servePizza();
  assert.strictEqual(g.state.stage, null, 'after storm-off: bake does nothing');
  assert.strictEqual(g.state.dayServed, before + 1, 'storm-off counts once toward the day');
}

// kitchen mode: the pizza walks station to station, Next only once each job is done
{
  g.state.owned = new Set();
  const ms = g.bakeMs();
  g.state.mode = 'kitchen';
  g.state.line = g.makeLine(2);
  const served = g.state.dayServed;
  g.nextCustomer();
  const at = () => g.STATIONS[g.state.station].id;
  assert.strictEqual(at(), 'sauce', 'kitchen starts at the sauce station');
  assert(!g.unionSet(g.state.pizza).has('sauce'), 'kitchen starts on bare dough');
  g.prevStation();
  assert.strictEqual(at(), 'sauce', 'no station before sauce');
  g.tapPizza(); g.tapPizza();
  assert(g.state.pizza.whole.has('sauce'), 'tapping the pizza spreads sauce (and a 2nd tap keeps it)');
  g.nextStation();
  assert.strictEqual(at(), 'cheese', 'next: cheese');
  g.prevStation();
  assert.strictEqual(at(), 'sauce', 'back while building');
  g.nextStation(); g.nextStation();
  assert.strictEqual(at(), 'toppings', 'next: toppings');
  g.tapBin('olive');
  assert(g.unionSet(g.state.pizza).has('olive'), 'toppings station: drawer tap adds');
  g.nextStation();
  assert.strictEqual(at(), 'oven', 'next: oven');
  assert.strictEqual(g.state.stage, 'oven', 'arriving at the oven bakes');
  g.nextStation(); g.prevStation();
  assert.strictEqual(at(), 'oven', 'stuck in the oven until it dings');
  g.startSlicing();
  assert.strictEqual(at(), 'oven', 'ding waits for the kid to move on');
  g.tapPizza();
  assert.strictEqual(g.state.cuts, 0, 'no slicing inside the oven');
  g.nextStation();
  assert.strictEqual(at(), 'slice', 'next: slice');
  g.nextStation();
  assert.strictEqual(at(), 'slice', 'cannot skip slicing');
  for (let i = 0; i < g.CUTS_NEEDED; i++) g.tapPizza();
  assert.strictEqual(g.state.stage, 'register', 'four taps slice it');
  g.nextStation();
  assert.strictEqual(at(), 'serve', 'next: serve');
  g.nextStation(); g.nextStation();
  assert.strictEqual(g.state.dayServed, served + 1, 'serve scores once, even on a double tap');
  assert.strictEqual(g.bakeMs(), ms, 'mode never changes bake time');
  g.state.mode = 'simple';

  assert.deepStrictEqual(g.stationNav(0, null), { back: false, next: false }, 'stormed off: nowhere to go');
  const bar = g.stepsHtml(2);
  assert.strictEqual(bar.split('step done').length - 1, 2, 'two stations done');
  assert(bar.includes('step now') && !/undefined|NaN/.test(bar), 'steps bar clean');
}

// save: money, lifetime earnings, upgrades and day survive a reload
{
  const s = g.state;
  Object.assign(s, { money: 42, earned: 99, served: 7, day: 3, owned: new Set(['plant']) });
  g.saveShop();
  Object.assign(s, { money: 0, earned: 0, served: 0, day: 1, owned: new Set() });
  g.loadShop();
  assert.deepStrictEqual([s.money, s.earned, s.served, s.day, [...s.owned]], [42, 99, 7, 3, ['plant']], 'save round-trips');
  assert.ok(s.owned instanceof Set, 'owned comes back as a Set');
  store.pizzeriaSave = '{broken';
  g.loadShop();
  assert.strictEqual(s.money, 42, 'a broken save is ignored');
}

console.log('all checks passed');

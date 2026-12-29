// Checks the parts: when they are offered, that each does what its card says, and that scores are untouched.
import assert from 'node:assert/strict';
import { createGame, step, fitPart, partsOwed, applyPickup, tankStats, spawnShape, damageTank, PARTS, PART_IDS, PART_AT, SHAPES } from '../src/sim.js';
let n = 0; const check = (name, fn) => { fn(); n++; console.log('ok', name); };
const DT = 1 / 60, IDLE = { mx: 0, my: 0, aim: 0, fire: false };
// an empty arena: the player in the middle and one bot far away, no walls or crates
const quiet = (seed = 1) => { const g = createGame({ mode: 'ffa', diff: 'easy', seed, bots: 1 }); g.blocks.length = 0; g.shapes.length = 0; g.pickupT = 1e9; g.relicT = null; const p = g.player, e = g.tanks.find(t => t !== p); e.bot.thinkT = 1e9; e.bot.mode = 'farm'; e.x = 100; e.y = 100; p.x = p.y = 1900; p.grace = e.grace = 0; return { g, p, e }; };
const run = (g, secs, inp = IDLE) => { for (let i = 0; i < secs * 60; i++) step(g, DT, inp); };
const put = (g, kind, x, y) => { const s = spawnShape(g, kind); Object.assign(s, { x, y, vx: 0, vy: 0 }); return s; };

check('the first offer comes at 60 points, one offer per step, no repeats', () => {
  const { g, p } = quiet(); step(g, DT, IDLE); assert.equal(p.offer, null);
  for (let i = 0; i < PART_AT.length; i++) { p.score = PART_AT[i]; step(g, DT, IDLE); assert.equal(new Set(p.offer).size, 3); assert.ok(p.offer.every(id => PARTS[id] && !p.parts[id])); assert.equal(fitPart(g, p, 'nonsense'), false); assert.equal(fitPart(g, p, p.offer[0]), true); step(g, DT, IDLE); assert.equal(p.offer, null); assert.equal(partsOwed(p), 0); }
});
check('the same seed offers the same parts', () => { const f = s => { const { g, p } = quiet(s); p.score = 60; step(g, DT, IDLE); return p.offer.join(); }; assert.equal(f(7), f(7)); assert.ok(new Set([1, 2, 3, 4, 5, 6].map(f)).size > 1); });
check('bots fit theirs one step later than you, and lose them with their tank', () => { const { g, e } = quiet(); e.score = 700; run(g, 0.2); assert.equal(e.nParts, 2); g.mods = {}; damageTank(g, e, 1e6, g.player); e.respawnT = 0; step(g, DT, IDLE); assert.ok(e.alive && e.nParts <= 3 && Object.keys(e.parts).length === e.nParts); });
check('fitting a part never changes the score', () => { for (const id of PART_IDS) { const { g, p } = quiet(); p.score = 60; step(g, DT, IDLE); p.offer = [id]; fitPart(g, p, id); run(g, 1); assert.equal(p.score, 60, id); } });
check('side guns and tail gun fire sideways and behind', () => { const { g, p } = quiet(); p.parts = { side: true, tail: true }; step(g, DT, { ...IDLE, fire: true }); const a = g.bullets.map(b => Math.round(Math.atan2(b.vy, b.vx) / (Math.PI / 2))).map(Math.abs).sort().join(); assert.equal(a, '0,1,1,2'); });
check('the guard drone breaks a crate by itself', () => { const { g, p } = quiet(); p.parts = { drone: true }; put(g, 'crate', 2080, 1900); run(g, 5); assert.ok(p.score >= SHAPES.crate.score); });
check('blast shells reach the crate next door', () => { const f = parts => { const { g, p } = quiet(); p.parts = parts; put(g, 'core', 2100, 1900); const s = put(g, 'gem', 2100, 1960); for (let i = 0; i < 60; i++) { s.x = 2100; s.y = 1960; step(g, DT, { ...IDLE, fire: true }); } return s.hp; }; assert.equal(f({}), SHAPES.gem.hp); assert.ok(f({ blast: true }) < SHAPES.gem.hp); });
check('the blade hurts a tank you push into', () => { const f = parts => { const { g, p, e } = quiet(); p.parts = parts; e.x = p.x + 50; e.y = p.y; const h = e.hp; for (let i = 0; i < 12; i++) step(g, DT, { ...IDLE, mx: 1 }); return h - e.hp; }; assert.equal(f({}), 0); assert.ok(f({ blade: true }) > 10); });
check('the magnet pulls salvage from afar', () => { const f = parts => { const { g, p } = quiet(); p.parts = parts; g.salvage.push({ x: p.x + 250, y: p.y, vx: 0, vy: 0, v: 40, life: 24, r: 8 }); run(g, 2); return p.score; }; assert.equal(f({}), 0); assert.equal(f({ magnet: true }), 40); });
check('the welder repairs sooner', () => { const f = parts => { const { g, p } = quiet(); p.parts = parts; p.hp = 40; p.lastHitT = 0; run(g, 4); return p.hp; }; assert.equal(f({}), 40); assert.ok(f({ welder: true }) > 50); });
check('turbo and long barrel', () => { const { p } = quiet(); p.fireSlowT = 1; const a = tankStats(p); p.parts = { turbo: true, scope: true }; const b = tankStats(p); assert.ok(b.speed > a.speed * 1.2 && b.bs * b.life > a.bs * a.life * 1.3); });
check('a crate broken twice in one tick pays once', () => { const { g, p } = quiet(); put(g, 'crate', p.x + 60, p.y); const total = g.shapes.length; g.bullets.push(...[0, 1].map(() => ({ x: p.x + 58, y: p.y, vx: 1, vy: 0, r: 8, dmg: 50, owner: p, life: 1, ric: false, pierce: 0, hit: null, bounces: 0 }))); step(g, DT, IDLE); assert.equal(p.score, 10); assert.equal(g.shapes.length, total); });
console.log(`${n} passed`);

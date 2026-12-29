// Tank Arena.io — pure simulation (no DOM). Runs in browser and in node for balance sims.

export const CHASSIS = {
  scout:   { id: 'scout',   name: 'Scout',   desc: 'Fast and light. Rapid pellets.',       speed: 275, hp: 100, reload: 0.19, bs: 660,  dmg: 9.4, br: 6,  life: 0.9,  recoil: 6,  range: 360 },
  striker: { id: 'striker', name: 'Striker', desc: 'Balanced cannon. Good at everything.',   speed: 228, hp: 115, reload: 0.36, bs: 690,  dmg: 14,  br: 8,  life: 1.05, recoil: 12, range: 420 },
  bulwark: { id: 'bulwark', name: 'Bulwark', desc: 'Slow and tough. Heavy shells.',          speed: 188, hp: 190, reload: 0.68, bs: 540,  dmg: 31,  br: 11, life: 1.15, recoil: 26, range: 300 },
  lancer:  { id: 'lancer',  name: 'Lancer',  desc: 'Rail cannon. Hits hard from far away.',  speed: 206, hp: 95,  reload: 0.95, bs: 1050, dmg: 32,  br: 7,  life: 1.25, recoil: 34, range: 640 },
};
export const CHASSIS_IDS = Object.keys(CHASSIS);

export const TIERS = [0, 500, 1500, 3500, 7500, 15000];
export const TIER_NAMES = ['Light', 'Medium', 'Heavy', 'Assault', 'Siege', 'Titan'];
export function tierFor(score) { let t = 0; for (let i = 0; i < TIERS.length; i++) if (score >= TIERS[i]) t = i; return t; }

export const SHAPES = {
  crate: { hp: 10,  score: 10,  r: 15, sides: 4, w: 60 },
  gem:   { hp: 30,  score: 25,  r: 17, sides: 3, w: 28 },
  core:  { hp: 130, score: 130, r: 27, sides: 6, w: 9 },
  relic: { hp: 700, score: 800, r: 46, sides: 8, w: 0 },
};

export const PICKUPS = {
  spread:   { name: 'Spread Shot', dur: 10, color: '#ffb347' },
  shield:   { name: 'Shield',      dur: 9,  color: '#6fd3ff' },
  ricochet: { name: 'Ricochet',    dur: 12, color: '#c38bff' },
  speed:    { name: 'Overdrive',   dur: 9,  color: '#7dff8a' },
  repair:   { name: 'Repair',      dur: 0,  color: '#ff6b6b' },
  pierce:   { name: 'Piercer',     dur: 10, color: '#ff6fd8' }, // shells punch through two tanks or crates; walls still stop them
};
const PICKUP_IDS = Object.keys(PICKUPS);

export const MODES = {
  ffa:   { name: 'Free-for-all', desc: 'Every tank for itself. Last as long as you can.' },
  teams: { name: 'Teams',        desc: 'Red vs Blue. First to the kill target wins.' },
  zones: { name: 'Zones',        desc: 'Hold the three zones to score for your team.' },
};
export const DIFFS = {
  easy:   { name: 'Easy',   bots: 20, mix: [0.7, 0.27, 0.03], size: 3900, head: 2200, mercy: 0.25, pile: 0.6 },
  normal: { name: 'Normal', bots: 30, mix: [0.3, 0.5, 0.2],   size: 4000, head: 4000, mercy: 0.4, pile: 0.5 },
  hard:   { name: 'Hard',   bots: 40, mix: [0.05, 0.35, 0.6], size: 3700, head: 6500, mercy: 0.8, pile: 0.15 },
};
// Bot skill tiers: reaction (s), aim error (rad), lead factor, dodge chance, aggression, flee threshold, turret turn rate
export const SKILLS = [
  { lvl: 0, react: 0.6,  aimErr: 0.26, lead: 0.2,  dodge: 0.12, aggr: 0.35, flee: 0.22, turn: 4,    label: 'rookie' },
  { lvl: 1, react: 0.3,  aimErr: 0.09, lead: 0.7,  dodge: 0.5,  aggr: 0.62, flee: 0.32, turn: 7.5,  label: 'regular' },
  { lvl: 2, react: 0.16, aimErr: 0.035, lead: 1.0, dodge: 0.85, aggr: 0.75, flee: 0.38, turn: 11,   label: 'ace' },
];

const BOT_NAMES = ['Ironclad', 'Rustbucket', 'Gearhead', 'Boomer', 'Treadmill', 'Sgt Pepper', 'Kettle', 'Mortar Mike', 'Dozer', 'Clank', 'Havoc', 'Bolt', 'Grizzly', 'Pistonhead', 'Rivet', 'Sparky', 'Big Bertha', 'Tin Can', 'Ox', 'Rook', 'Barrage', 'Nimbus', 'Crater', 'Viper', 'Mamba', 'Badger', 'Cobalt', 'Sledge', 'Ember', 'Quartz', 'Torque', 'Hammer', 'Sabre', 'Flint', 'Glacier', 'Brick', 'Pebble', 'Thunder', 'Diesel', 'Panzerfaust', 'Sootie', 'Wrench', 'Tumble', 'Cinder', 'Juno', 'Atlas', 'Moss', 'Echo', 'Fang', 'Nova'];

export function rngFrom(seed) {
  let a = seed >>> 0;
  return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const TAU = Math.PI * 2;
function angDiff(a, b) { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

// Daily arena twists: one per day, applied to every tank.
export const TWISTS = {
  ricochet: { name: 'Bank Holiday',   desc: 'Every shell ricochets off walls and blocks.', ric: true },
  glass:    { name: 'Glass Cannons',  desc: 'All shells hit 70% harder.', dmg: 1.7 },
  storm:    { name: 'Pickup Storm',   desc: 'Three times the pickups, and they last longer.', pickupMul: 3, durMul: 1.5 },
  heavy:    { name: 'Heavy Start',    desc: 'Every tank starts in a Heavy hull.', startScore: 1500 },
  relics:   { name: 'Relic Rush',     desc: 'Four relics in the arena, and they come back fast.', relics: 4 },
  overdrive:{ name: 'Overdrive',      desc: 'Everything is faster: tanks move and reload quicker.', speed: 1.25, reload: 0.8 },
};
export const TWIST_IDS = Object.keys(TWISTS);
// Arena layouts. Field: scattered walls. Fortress: a walled keep with four gates in the middle, corner bastions, mirrored cover.
export const MAPS = {
  field:    { name: 'Open field', desc: 'Scattered walls, long sight lines.' },
  fortress: { name: 'Fortress',   desc: 'A walled keep with four gates holds the middle.' },
  canyons:  { name: 'Canyons',    desc: 'Two long ridges cut the arena into three lanes.' },
};
export const MAP_IDS = Object.keys(MAPS);
const NO_MODS = {};

// Parts: at each of these scores a tank bolts on one of three parts it does not have yet. Bots fit theirs too, at random.
export const PART_AT = [60, 250, 700, 1500, 3500, 7500, 15000];
export const PARTS = {
  side:   { name: 'Side guns',    desc: 'Two small guns fire left and right with every shot.' },
  tail:   { name: 'Tail gun',     desc: 'Every shot also fires one behind you.' },
  drone:  { name: 'Guard drone',  desc: 'Circles you and shoots whatever is near.' },
  blast:  { name: 'Blast shells', desc: 'Your shells burst and hurt everything close by.' },
  blade:  { name: 'Dozer blade',  desc: 'Drive into tanks and crates to smash them.' },
  magnet: { name: 'Scrap magnet', desc: 'Pulls in salvage and pickups. Salvage repairs you.' },
  welder: { name: 'Welder',       desc: 'Repairs start sooner and run faster.' },
  turbo:  { name: 'Turbo',        desc: 'Faster, and firing no longer slows you.' },
  scope:  { name: 'Long barrel',  desc: 'Shoot farther and see farther.' },
};
export const PART_IDS = Object.keys(PARTS);
export function partsOwed(t) { let n = 0; for (const s of PART_AT) if (t.score >= s) n++; if (t.bot) n--; return n - t.nParts; } // bots get each part one step later than you do
function offerParts(g, t) {
  const rng = t.isPlayer ? g.offerRng : g.partRng; // the player's offers have their own stream, so everyone gets the same ones in a Daily
  const free = PART_IDS.filter(id => !t.parts[id]), out = [];
  while (out.length < 3 && free.length) out.push(free.splice((rng() * free.length) | 0, 1)[0]);
  return out;
}
export function fitPart(g, t, id) {
  if (!t.alive || !t.offer || !t.offer.includes(id)) return false;
  t.parts[id] = true; t.nParts++; t.offer = null;
  g.events.push({ type: 'part', t, id });
  return true;
}
function stepParts(g, t, st, dt) {
  if (!t.offer && partsOwed(t) > 0) { t.offer = offerParts(g, t); if (t.isPlayer) g.events.push({ type: 'offer', t }); }
  if (t.offer && t.bot) { const pick = t.offer[(g.partRng() * t.offer.length) | 0]; fitPart(g, t, pick); }
  if (t.bladeT > 0) t.bladeT -= dt;
  if (t.parts.drone) stepDrone(g, t, st, dt);
}
export function dronePos(t, time) { const a = time * 1.7 + (t.id || 0), R = t.r * 1.5 + 26; return [t.x + Math.cos(a) * R, t.y + Math.sin(a) * R]; }
function stepDrone(g, t, st, dt) {
  t.droneT = (t.droneT || 0) - dt; if (t.droneT > 0) return;
  t.droneT = 0.7;
  const [x, y] = dronePos(t, g.time);
  let best = null, bd = 380;
  for (const e of g.tanks) if (e.alive && e.grace <= 0 && isEnemy(g, t, e)) { const d = Math.hypot(e.x - x, e.y - y) - e.r; if (d < bd && los(g, x, y, e.x, e.y)) { bd = d; best = e; } }
  if (!best) { bd = 260; for (const s of g.shapes) { if (Math.abs(s.x - x) > 300 || Math.abs(s.y - y) > 300) continue; const d = Math.hypot(s.x - x, s.y - y) - s.r; if (d < bd && los(g, x, y, s.x, s.y)) { bd = d; best = s; } } }
  if (!best) return;
  const a = Math.atan2(best.y - y, best.x - x); t.droneAim = a;
  g.bullets.push({ x, y, vx: Math.cos(a) * 620, vy: Math.sin(a) * 620, r: 4.5, dmg: 6 * (1 + 0.1 * t.tier) * (g.mods.dmg || 1), owner: t, life: 0.75, ric: hasRic(t), pierce: 0, hit: null, bounces: 0, bounced: false, chassis: t.chassis, small: true });
}

export function tankStats(t) {
  const c = CHASSIS[t.chassis], tier = t.tier, M = t.mods || NO_MODS;
  const adapt = M !== NO_MODS && c.id === 'striker'; // the all-rounder adapts on daily twist days: a little tougher and quicker to reload
  const P = t.parts || NO_MODS;
  const bwCut = t.bwCut && c.id === 'bulwark' ? 0.88 : 1; // Canyons on Pickup Storm / Bank Holiday days: Bulwark ran away (K/D 1.3-1.4)
  return {
    speed: c.speed * (1 - 0.045 * tier) * (t.fx.speed > 0 ? 1.4 : 1) * (P.turbo ? 1.1 : t.fireSlowT > 0 ? 0.82 : 1) * (M.speed || 1),
    maxHp: c.hp * (1 + 0.24 * tier) * (adapt ? 1.1 : 1) * bwCut,
    reload: c.reload * (tier >= 3 ? 0.8 : 1) * (M.reload || 1) * (adapt ? 0.92 : 1),
    dmg: c.dmg * (1 + 0.1 * tier) * 0.8 * (M.dmg || 1),
    bs: c.bs * (P.scope ? 1.18 : 1), br: c.br * (1 + 0.08 * tier), life: c.life * (P.scope ? 1.15 : 1), recoil: c.recoil,
    r: 24 + 3.6 * tier,
  };
}

// ---------- world creation ----------
export function createGame(opts = {}) {
  const mode = opts.mode || 'ffa', diff = opts.diff || 'normal';
  const D = DIFFS[diff];
  const seed = opts.seed ?? ((Math.random() * 2 ** 31) | 0);
  const rng = rngFrom(seed);
  const W = D.size + (mode === 'ffa' ? 0 : 200), H = mode === 'ffa' ? D.size : Math.round(D.size * 0.8);
  const g = {
    mode, diff, seed, rng, W, H, time: 0, nextId: 1,
    tanks: [], bullets: [], shapes: [], pickups: [], salvage: [], blocks: [], zones: [],
    events: [], over: false, result: null, player: null,
    teamScore: [0, 0], teamKills: [0, 0],
    roundLen: mode === 'ffa' ? 0 : 300, target: mode === 'teams' ? 15 + Math.round(D.bots * 0.6) : mode === 'zones' ? (opts.map === 'canyons' ? (diff === 'hard' ? 180 : diff === 'normal' ? 100 : 75) : diff === 'hard' ? 210 : 300) : 0, contest: mode === 'zones' && (diff === 'hard' || opts.map === 'canyons'),
    pickupT: 2, bountyId: null, bountyT: 0,
    grid: null, botCount: opts.bots ?? D.bots, noPlayer: !!opts.noPlayer,
    twist: opts.twist || null, mods: opts.twist ? TWISTS[opts.twist] : NO_MODS,
    map: MAPS[opts.map] ? opts.map : 'field', keep: null,
    partRng: rngFrom((seed ^ 0x2f6e2b1) >>> 0), offerRng: rngFrom((seed ^ 0x71c9a55) >>> 0),
  };
  if (g.map === 'fortress') makeFortress(g); else if (g.map === 'canyons') makeCanyons(g); else makeBlocks(g);
  if (mode === 'zones') {
    const cx = W / 2, cy = H / 2;
    g.zones = [{ x: cx, y: cy * 0.45 }, { x: cx, y: cy }, { x: cx, y: cy * 1.55 }].map((z, i) => ({ ...z, r: 210, ctrl: 0, owner: -1, id: i }));
  }
  const nShapes = Math.round(W * H / 52000);
  for (let i = 0; i < nShapes; i++) spawnShape(g);
  if (diff !== 'easy' || mode === 'ffa') for (let i = 0; i < (g.mods.relics || 1); i++) spawnShape(g, 'relic');
  if (mode !== 'ffa') {
    // team modes: keep the left half's shapes and mirror them, so both sides start with the same loot
    const left = g.shapes.filter(s => s.x < W / 2);
    g.shapes = [];
    for (const s of left) { g.shapes.push(s); g.shapes.push({ ...s, id: g.nextId++, x: W - s.x, vx: -s.vx, spin: -s.spin, rot: Math.PI - s.rot }); }
    for (const s of g.shapes) if (s.kind === 'relic') s.x = W / 2 + (s.x < W / 2 ? -40 : 40);
  }
  initGrid(g);
  if (!g.noPlayer) {
    const p = addTank(g, { name: opts.name || 'You', chassis: opts.chassis || 'striker', isPlayer: true, team: mode === 'ffa' ? null : 0, paint: opts.paint || 'sand', decal: opts.decal || null });
    g.player = p;
  }
  const skillMix = D.mix;
  const roll = () => { const r = rng(); return { lvl: r < skillMix[0] ? 0 : r < skillMix[0] + skillMix[1] ? 1 : 2, chassis: CHASSIS_IDS[(rng() * 4) | 0] }; };
  if (mode === 'ffa') {
    for (let i = 0; i < g.botCount; i++) {
      const o = roll();
      const b = addTank(g, { name: pickName(g), chassis: o.chassis, skill: o.lvl, team: null });
      // Populate the board: bots start spread across tiers in FFA.
      setScore(b, (g.mods.startScore || 0) + Math.floor(Math.pow(rng(), 2.2) * D.head));
    }
  } else {
    // Both teams get the same roster of chassis and skills; the player takes one regular slot on Blue.
    const size = Math.floor((g.botCount + (g.player ? 1 : 0)) / 2);
    const roster = Array.from({ length: size }, roll);
    let mine = -1;
    if (g.player) { mine = roster.findIndex(o => o.chassis === g.player.chassis && o.lvl === 1); if (mine < 0) mine = roster.findIndex(o => o.lvl === 1); if (mine < 0) mine = 0; roster[mine] = { lvl: 1, chassis: g.player.chassis }; }
    for (let i = 0; i < size; i++) {
      for (const team of [0, 1]) { if (team === 0 && i === mine) continue; addTank(g, { name: pickName(g), chassis: roster[i].chassis, skill: roster[i].lvl, team, slot: i }); }
    }
  }
  if (g.player) placeTank(g, g.player); // now that the bots exist, find the player a quiet spot
  // team modes shuffle the tank list every tick with their own seeded stream, so neither team is always
  // first in any loop (thinking, collisions, bullet hits). FFA keeps the fixed order, so daily replays are unchanged.
  if (mode !== 'ffa') g.orng = rngFrom((seed ^ 0x5bd1e995) >>> 0);
  return g;
}

function pickName(g) {
  const used = new Set(g.tanks.map(t => t.name));
  const free = BOT_NAMES.filter(n => !used.has(n));
  return free.length ? free[(g.rng() * free.length) | 0] : 'Tank ' + g.nextId;
}

function makeBlocks(g) {
  const { W, H, rng } = g;
  const n = Math.round(W * H / 420000);
  let tries = 0;
  while (g.blocks.length < n && tries++ < 600) {
    const horiz = rng() < 0.5;
    const w = horiz ? 160 + rng() * 260 : 50 + rng() * 40, h = horiz ? 50 + rng() * 40 : 160 + rng() * 260;
    const team = g.mode !== 'ffa';
    // team modes: build the left half, then mirror it so both sides get the same cover
    const x = team ? 420 + rng() * (W / 2 - 420 - w - 40) : 150 + rng() * (W - 300 - w), y = 150 + rng() * (H - 300 - h);
    const b = { x, y, w, h };
    const pad = 130;
    if (g.blocks.some(o => x < o.x + o.w + pad && x + w + pad > o.x && y < o.y + o.h + pad && y + h + pad > o.y)) continue;
    if (g.mode === 'zones') {
      const cx = W / 2, cy = H / 2, zs = [[cx, cy * 0.45], [cx, cy], [cx, cy * 1.55]];
      if (zs.some(([zx, zy]) => circleRect(zx, zy, 260, b))) continue;
    }
    if (team && (x < 420 || x + w > W / 2 - 40)) continue;
    g.blocks.push(b);
    if (team) g.blocks.push({ x: W - x - w, y, w, h });
  }
}

function zoneSpots(g) { const cx = g.W / 2, cy = g.H / 2; return [[cx, cy * 0.45], [cx, cy], [cx, cy * 1.55]]; }
function makeFortress(g) {
  const { W, H, rng } = g, cx = W / 2, cy = H / 2, T = 46, K = 360, GATE = 135;
  const B = g.blocks;
  // every piece is added in all four quadrants, so the arena is symmetric left-right and top-bottom
  const quad = (x, y, w, h) => { for (const [fx, fy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) B.push({ x: fx ? W - x - w : x, y: fy ? H - y - h : y, w, h }); };
  // the keep: four L-shaped corners leave a gate in the middle of each side
  quad(cx - K - T / 2, cy - K - T / 2, K - GATE + T / 2, T);
  quad(cx - K - T / 2, cy - K + T / 2, T, K - GATE - T / 2);
  // corner bastions: an L facing the keep, out toward each corner
  const bx = cx - W * 0.31, by = cy - H * 0.29, arm = 250;
  quad(bx, by, arm, T); quad(bx, by + T, T, arm - T);
  // cover on the long axis, between base and keep
  quad(cx - W * 0.235 - T / 2, cy - 230, T, 190);
  // (no cover beside the zones: pillars there let the holder sit tight and the round ran away)
  if (g.mode !== 'zones') quad(cx - 190, cy - H * 0.3 - T / 2, 190 - 50, T);
  g.keep = { x: cx - K, y: cy - K, w: K * 2, h: K * 2 };
  // a little scattered cover in the open, mirrored the same way
  const pre = B.length, want = pre + 4 * Math.max(1, Math.round(W * H / 420000 * 0.3 / 4));
  const minX = g.mode === 'ffa' ? 150 : 440;
  let tries = 0;
  while (B.length < want && tries++ < 400) {
    const horiz = rng() < 0.5, w = horiz ? 140 + rng() * 160 : 50 + rng() * 30, h = horiz ? 50 + rng() * 30 : 140 + rng() * 160;
    const x = minX + rng() * (cx - 90 - w - minX), y = 150 + rng() * (cy - 90 - h - 150), b = { x, y, w, h };
    if (B.some(o => x < o.x + o.w + 140 && x + w + 140 > o.x && y < o.y + o.h + 140 && y + h + 140 > o.y)) continue;
    if (g.mode === 'zones' && zoneSpots(g).some(([zx, zy]) => circleRect(zx, zy, 260, b))) continue;
    quad(x, y, w, h);
  }
}

// Canyons: two ridges at a third and two thirds of the height make three lanes. Each ridge has a crossing
// in the middle and one in each half; everything is mirrored four ways like the fortress.
function makeCanyons(g) {
  const { W, H, rng } = g, cx = W / 2, cy = H / 2, T = 56, B = g.blocks;
  const quad = (x, y, w, h) => { for (const [fx, fy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) B.push({ x: fx ? W - x - w : x, y: fy ? H - y - h : y, w, h }); };
  const ry = Math.round(H * 0.355) - T / 2, x0 = g.mode === 'ffa' ? 260 : 470, gx = W * 0.27, GAP = 170, MID = 150;
  quad(x0, ry, gx - GAP - x0, T);            // ridge, outer run
  quad(gx + GAP, ry, cx - MID - gx - GAP, T); // ridge, inner run up to the middle crossing
  g.ridges = [ry, H - ry - T]; g.ridgeT = T; g.crossings = [gx, cx, W - gx]; // for drawing the lanes
  // (no spurs at the crossings: they made crossings brawls that favoured Bulwarks, K/D 1.29)
  // pillars in the lanes, mirrored; the middle lane keeps a clear centre for the zone
  const pre = B.length, want = pre + 4 * Math.max(2, Math.round(W * H / 420000 * 0.28 / 4));
  const minX = g.mode === 'ffa' ? 150 : 440;
  let tries = 0;
  while (B.length < want && tries++ < 500) {
    const horiz = rng() < 0.55, w = horiz ? 120 + rng() * 140 : 50 + rng() * 30, h = horiz ? 50 + rng() * 30 : 110 + rng() * 120;
    const x = minX + rng() * (cx - 100 - w - minX), y = 140 + rng() * (cy - 80 - h - 140), b = { x, y, w, h };
    if (B.some(o => x < o.x + o.w + 150 && x + w + 150 > o.x && y < o.y + o.h + 150 && y + h + 150 > o.y)) continue;
    if (g.mode === 'zones' && zoneSpots(g).some(([zx, zy]) => circleRect(zx, zy, 260, b))) continue;
    quad(x, y, w, h);
  }
}

function circleRect(cx, cy, r, b) {
  const nx = clamp(cx, b.x, b.x + b.w), ny = clamp(cy, b.y, b.y + b.h);
  return (cx - nx) ** 2 + (cy - ny) ** 2 < r * r;
}
export function segHitsRect(x1, y1, x2, y2, b, pad = 0) {
  let t0 = 0, t1 = 1; const dx = x2 - x1, dy = y2 - y1;
  const p = [-dx, dx, -dy, dy], q = [x1 - (b.x - pad), (b.x + b.w + pad) - x1, y1 - (b.y - pad), (b.y + b.h + pad) - y1];
  for (let i = 0; i < 4; i++) {
    if (p[i] === 0) { if (q[i] < 0) return false; continue; }
    const r = q[i] / p[i];
    if (p[i] < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; }
  }
  return true;
}
export function los(g, x1, y1, x2, y2) {
  const minX = Math.min(x1, x2), maxX = Math.max(x1, x2), minY = Math.min(y1, y2), maxY = Math.max(y1, y2);
  for (const b of g.blocks) { if (b.x > maxX || b.x + b.w < minX || b.y > maxY || b.y + b.h < minY) continue; if (segHitsRect(x1, y1, x2, y2, b)) return false; }
  return true;
}
function inBlock(g, x, y, r) { for (const b of g.blocks) if (circleRect(x, y, r, b)) return true; return false; }

export function spawnShape(g, kind) {
  const { rng, W, H } = g;
  if (!kind) { let tot = 0; for (const k of ['crate', 'gem', 'core']) tot += SHAPES[k].w; let r = rng() * tot; kind = 'crate'; for (const k of ['crate', 'gem', 'core']) { r -= SHAPES[k].w; if (r <= 0) { kind = k; break; } } }
  const S = SHAPES[kind];
  let x, y, tries = 0;
  do {
    if (kind === 'core' && rng() < 0.6) { x = W / 2 + (rng() - 0.5) * W * 0.5; y = H / 2 + (rng() - 0.5) * H * 0.5; }
    else if (kind === 'relic') { const sp = g.mods.relics && g.mode === 'ffa' ? 0.6 : 0; x = W / 2 + (rng() - 0.5) * (300 + W * sp); y = H / 2 + (rng() - 0.5) * (300 + H * sp); } // Relic Rush spreads them out so it isn't one brawl
    else { x = 60 + rng() * (W - 120); y = 60 + rng() * (H - 120); }
  } while (inBlock(g, x, y, S.r + 10) && tries++ < 20);
  const a = rng() * TAU, sp = 6 + rng() * 10;
  const s = { id: g.nextId++, kind, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, rot: rng() * TAU, spin: (rng() - 0.5) * 0.8, hp: S.hp, maxHp: S.hp, r: S.r, hitT: -10 };
  g.shapes.push(s);
  return s;
}

export function addTank(g, o) {
  const t = {
    id: g.nextId++, name: o.name, chassis: o.chassis, isPlayer: !!o.isPlayer, team: o.team ?? null,
    paint: o.paint || null, decal: o.decal || null,
    x: 0, y: 0, vx: 0, vy: 0, hull: 0, aim: 0, r: 24, hp: 1, score: 0, tier: 0,
    reloadT: 0, barrel: 0, fx: { spread: 0, shield: 0, ricochet: 0, speed: 0, pierce: 0 }, shieldHp: 0,
    kills: 0, lifeKills: 0, alive: true, respawnT: 0, grace: 3, lastHitT: 99, lastHitBy: null,
    parts: {}, nParts: 0, offer: null, bladeT: 0, droneT: 0, droneAim: 0,
    born: g.time, deaths: 0, recoilT: 0, bestScore: 0,
    // bot
    bot: o.isPlayer ? null : { skill: SKILLS[o.skill ?? 1], mode: 'farm', thinkT: 0, aimErr: 0, strafe: 1, strafeT: 0, dodgeT: 0, dodgeX: 0, dodgeY: 0, goal: null, target: null, threat: null, wanderX: 0, wanderY: 0, aggr: 0, stuckT: 0, lx: 0, ly: 0, seen: {}, seenAt: {}, ignore: {}, chaseT0: 0, cover: null, bank: null },
  };
  t.mods = g.mods;
  t.bwCut = g.map === 'canyons' && (g.twist === 'storm' || g.twist === 'ricochet');
  if (t.bot) { t.bot.aggr = clamp(t.bot.skill.aggr + (g.rng() - 0.5) * 0.35, 0.15, 0.95); t.bot.slot = o.slot ?? ((g.rng() * 12) | 0); }
  setScore(t, g.mods.startScore || 0);
  placeTank(g, t);
  g.tanks.push(t);
  return t;
}

function setScore(t, s) { t.score = s; t.tier = tierFor(s); const st = tankStats(t); t.r = st.r; t.hp = st.maxHp; }

function placeTank(g, t) {
  const { rng, W, H } = g;
  let best = null, bestD = -1e9;
  const tries = g.mode === 'ffa' ? 36 : 14;
  for (let i = 0; i < tries; i++) {
    let x, y;
    if (g.mode === 'ffa') { x = 120 + rng() * (W - 240); y = 120 + rng() * (H - 240); }
    else { x = t.team === 0 ? 120 + rng() * 260 : W - 380 + rng() * 260; y = 200 + rng() * (H - 400); }
    if (inBlock(g, x, y, t.r + 20)) continue;
    // score a spot by its nearest enemy and by how crowded it is (heavier tanks count more)
    let md = 1e9, crowd = 0;
    for (const o of g.tanks) if (o !== t && o.alive && (g.mode === 'ffa' || o.team !== t.team)) {
      const d = Math.hypot(o.x - x, o.y - y); if (d < md) md = d;
      if (d < 1000) crowd += (1 + o.tier * 0.4) * (1 - d / 1000);
    }
    const sc = Math.min(md, 900) * 2 - crowd * 160;
    if (sc > bestD) { bestD = sc; best = [x, y]; }
  }
  if (!best) best = [W / 2, 120];
  t.x = best[0]; t.y = best[1]; t.vx = t.vy = 0;
  t.hull = t.aim = g.mode === 'ffa' ? rng() * TAU : (t.team === 0 ? 0 : Math.PI);
}

// ---------- spatial grid ----------
const CELL = 160;
function initGrid(g) {
  const cols = Math.ceil(g.W / CELL) + 1, rows = Math.ceil(g.H / CELL) + 1;
  g.grid = { cols, rows, cells: Array.from({ length: cols * rows }, () => []) };
}
function rebuildGrid(g) {
  const G = g.grid;
  for (const c of G.cells) c.length = 0;
  const put = (e) => {
    const x0 = clamp(((e.x - e.r) / CELL) | 0, 0, G.cols - 1), x1 = clamp(((e.x + e.r) / CELL) | 0, 0, G.cols - 1);
    const y0 = clamp(((e.y - e.r) / CELL) | 0, 0, G.rows - 1), y1 = clamp(((e.y + e.r) / CELL) | 0, 0, G.rows - 1);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) G.cells[y * G.cols + x].push(e);
  };
  for (const s of g.shapes) put(s);
  for (const t of g.tanks) if (t.alive) put(t);
}
function cellAt(g, x, y) { const G = g.grid; const cx = clamp((x / CELL) | 0, 0, G.cols - 1), cy = clamp((y / CELL) | 0, 0, G.rows - 1); return G.cells[cy * G.cols + cx]; }

// ---------- step ----------
export function isEnemy(g, a, b) { return a !== b && (g.mode === 'ffa' ? true : a.team !== b.team); }

export function step(g, dt, input) {
  if (g.over) return;
  g.time += dt;
  rebuildGrid(g);
  for (const t of g.tanks) t.hunters = 0;
  for (const t of g.tanks) if (t.alive && t.bot && t.bot.mode === 'fight' && t.bot.target && t.bot.target.alive) t.bot.target.hunters++;
  // alternate the update direction each frame so no team always acts last
  g.frame = (g.frame || 0) + 1;
  if (g.orng) { const A = g.tanks; for (let i = A.length - 1; i > 0; i--) { const j = (g.orng() * (i + 1)) | 0, x = A[i]; A[i] = A[j]; A[j] = x; } }
  const T = g.tanks, n = T.length, rev = g.frame & 1;
  for (let i = 0; i < n; i++) {
    const t = T[rev ? n - 1 - i : i];
    if (!t.alive) {
      t.respawnT -= dt;
      if (t.respawnT <= 0 && (!t.isPlayer || g.mode !== 'ffa')) respawn(g, t);
      continue;
    }
    if (t.isPlayer) controlPlayer(g, t, dt, input || {}); else botThink(g, t, dt);
    tickTank(g, t, dt);
  }
  collideTanks(g);
  stepBullets(g, dt);
  stepShapes(g, dt);
  stepPickups(g, dt);
  stepSalvage(g, dt);
  stepModes(g, dt);
}

function respawn(g, t) {
  t.alive = true; t.grace = 3; t.lifeKills = 0; t.born = g.time;
  t.fx = { spread: 0, shield: 0, ricochet: 0, speed: 0, pierce: 0 }; t.shieldHp = 0;
  if (t.bot) {
    if (g.mode === 'ffa') { const old = t.name; t.name = pickName(g) || old; t.chassis = CHASSIS_IDS[(g.rng() * 4) | 0]; t.parts = {}; t.nParts = 0; t.offer = null; setScore(t, (g.mods.startScore || 0) + Math.floor(g.rng() * g.rng() * 700)); }
    else setScore(t, Math.floor(t.score * 0.5));
    t.bot.mode = 'farm'; t.bot.target = t.bot.threat = null;
  } else setScore(t, Math.max(g.mods.startScore || 0, Math.floor(t.score * 0.5)));
  placeTank(g, t);
  g.events.push({ type: 'spawn', t });
}

function controlPlayer(g, t, dt, inp) {
  const st = tankStats(t);
  let mx = inp.mx || 0, my = inp.my || 0;
  const m = Math.hypot(mx, my); if (m > 1) { mx /= m; my /= m; }
  accel(t, mx * st.speed, my * st.speed, dt);
  if (inp.aim != null) t.aim = inp.aim;
  if (inp.fire) tryFire(g, t, st);
}

function accel(t, tvx, tvy, dt) {
  const k = 1 - Math.exp(-dt * 9);
  t.vx += (tvx - t.vx) * k; t.vy += (tvy - t.vy) * k;
}

function tickTank(g, t, dt) {
  const st = tankStats(t);
  t.reloadT -= dt; t.grace -= dt; if (t.fireSlowT > 0) t.fireSlowT -= dt; t.lastHitT += dt; t.recoilT -= dt;
  for (const k in t.fx) if (t.fx[k] > 0) { t.fx[k] -= dt; if (t.fx[k] <= 0) { t.fx[k] = 0; if (k === 'shield') t.shieldHp = 0; } }
  t.x += t.vx * dt; t.y += t.vy * dt;
  const sp = Math.hypot(t.vx, t.vy);
  t.odo = (t.odo || 0) + sp * dt;
  if (sp > 25) { const ta = Math.atan2(t.vy, t.vx); let d = angDiff(t.hull, ta); if (Math.abs(d) > Math.PI / 2) d = angDiff(t.hull, ta + Math.PI); t.hull += d * Math.min(1, dt * 8); }
  // walls
  t.x = clamp(t.x, t.r, g.W - t.r); t.y = clamp(t.y, t.r, g.H - t.r);
  for (const b of g.blocks) pushOutRect(t, b);
  // regen
  if (t.lastHitT > (t.parts.welder ? 2 : 5) && t.hp < st.maxHp) t.hp = Math.min(st.maxHp, t.hp + st.maxHp * (t.parts.welder ? 0.08 : 0.045) * dt);
  stepParts(g, t, st, dt);
  if (t.hp > st.maxHp) t.hp = st.maxHp;
  t.r += (st.r - t.r) * Math.min(1, dt * 4);
  if (t.score > t.bestScore) t.bestScore = t.score;
}

function pushOutRect(e, b) {
  if (e.x + e.r < b.x || e.x - e.r > b.x + b.w || e.y + e.r < b.y || e.y - e.r > b.y + b.h) return false;
  const nx = clamp(e.x, b.x, b.x + b.w), ny = clamp(e.y, b.y, b.y + b.h);
  const dx = e.x - nx, dy = e.y - ny, d2 = dx * dx + dy * dy;
  if (d2 >= e.r * e.r) return false;
  if (d2 > 0.0001) {
    const d = Math.sqrt(d2), push = e.r - d; e.x += dx / d * push; e.y += dy / d * push;
    const vn = (e.vx * dx + e.vy * dy) / d; if (vn < 0) { e.vx -= vn * dx / d; e.vy -= vn * dy / d; }
  } else {
    // center inside rect: push out the nearest side
    const l = e.x - b.x, r = b.x + b.w - e.x, u = e.y - b.y, dn = b.y + b.h - e.y, m = Math.min(l, r, u, dn);
    if (m === l) e.x = b.x - e.r; else if (m === r) e.x = b.x + b.w + e.r; else if (m === u) e.y = b.y - e.r; else e.y = b.y + b.h + e.r;
  }
  return true;
}

function tryFire(g, t, st) {
  if (t.reloadT > 0) return false;
  t.reloadT = st.reload;
  const shots = t.fx.spread > 0 ? [-0.24, 0, 0.24] : [0];
  const twin = t.tier >= 3;
  let off = 0;
  if (twin) { t.barrel ^= 1; off = (t.barrel ? 1 : -1) * t.r * 0.32; }
  const ca = Math.cos(t.aim), sa = Math.sin(t.aim);
  for (const s of shots) {
    const a = t.aim + s;
    const bx = t.x + ca * (t.r + 14) - sa * off, by = t.y + sa * (t.r + 14) + ca * off;
    g.bullets.push({ x: bx, y: by, vx: Math.cos(a) * st.bs + t.vx * 0.3, vy: Math.sin(a) * st.bs + t.vy * 0.3, r: st.br, dmg: st.dmg * (s ? 0.7 : 1), owner: t, life: st.life, ric: hasRic(t), pierce: t.fx.pierce > 0 ? 2 : 0, hit: null, bounces: 0, bounced: false, chassis: t.chassis });
  }
  // parts that fire along with the main gun
  const extra = (a, k) => { const c = Math.cos(a), s = Math.sin(a); g.bullets.push({ x: t.x + c * (t.r + 8), y: t.y + s * (t.r + 8), vx: c * st.bs * 0.9 + t.vx * 0.3, vy: s * st.bs * 0.9 + t.vy * 0.3, r: st.br * 0.75, dmg: st.dmg * k, owner: t, life: st.life * 0.6, ric: hasRic(t), pierce: 0, hit: null, bounces: 0, bounced: false, chassis: t.chassis, small: true }); };
  if (t.parts.side) { extra(t.aim + Math.PI / 2, 0.45); extra(t.aim - Math.PI / 2, 0.45); }
  if (t.parts.tail) extra(t.aim + Math.PI, 0.7);
  t.vx -= ca * st.recoil; t.vy -= sa * st.recoil; t.recoilT = 0.1; t.fireSlowT = 0.3;
  g.events.push({ type: 'fire', t });
  return true;
}

function collideTanks(g) {
  const T = g.tanks;
  for (let i = 0; i < T.length; i++) {
    const a = T[i]; if (!a.alive) continue;
    for (let j = i + 1; j < T.length; j++) {
      const b = T[j]; if (!b.alive) continue;
      const dx = b.x - a.x, dy = b.y - a.y, rr = a.r + b.r;
      if (Math.abs(dx) > rr || Math.abs(dy) > rr) continue;
      const d2 = dx * dx + dy * dy; if (d2 >= rr * rr || d2 < 0.01) continue;
      const d = Math.sqrt(d2), ov = rr - d, ma = a.r * a.r, mb = b.r * b.r, tot = ma + mb;
      const nx = dx / d, ny = dy / d;
      a.x -= nx * ov * mb / tot; a.y -= ny * ov * mb / tot; b.x += nx * ov * ma / tot; b.y += ny * ov * ma / tot;
      if (a.parts.blade) ram(g, a, b); if (b.parts.blade) ram(g, b, a);
    }
  }
}

function ram(g, a, b) { if (a.bladeT > 0 || !a.alive || !b.alive || !isEnemy(g, a, b)) return; a.bladeT = 0.4; damageTank(g, b, 14 * (1 + 0.1 * a.tier), a); }
// Blast shells: everything near the hit takes a share of it
const BLAST_R = 95;
function blast(g, b, first) {
  g.events.push({ type: 'blast', x: b.x, y: b.y });
  for (const t of g.tanks) if (t !== first && t.alive && isEnemy(g, b.owner, t) && Math.hypot(t.x - b.x, t.y - b.y) < BLAST_R + t.r) damageTank(g, t, b.dmg * 0.4, b.owner);
  for (const s of g.shapes.filter(s => s !== first && Math.abs(s.x - b.x) < BLAST_R + s.r && Math.abs(s.y - b.y) < BLAST_R + s.r)) damageShape(g, s, b.dmg * 0.4, b.owner);
}
function stepBullets(g, dt) {
  const out = [];
  for (const b of g.bullets) {
    b.life -= dt;
    if (b.life <= 0) continue;
    b.x += b.vx * dt; b.y += b.vy * dt;
    let dead = false;
    // world edges
    if (b.x < 0 || b.x > g.W || b.y < 0 || b.y > g.H) {
      if (b.ric && b.bounces < 3) { if (b.x < 0 || b.x > g.W) b.vx = -b.vx; else b.vy = -b.vy; b.x = clamp(b.x, 1, g.W - 1); b.y = clamp(b.y, 1, g.H - 1); b.bounces++; b.bounced = true; b.life += 0.25; g.events.push({ type: 'ricochet', x: b.x, y: b.y }); }
      else dead = true;
    }
    if (!dead) for (const k of g.blocks) {
      if (b.x > k.x - b.r && b.x < k.x + k.w + b.r && b.y > k.y - b.r && b.y < k.y + k.h + b.r) {
        if (b.ric && b.bounces < 3) {
          const px = b.x - b.vx * dt, py = b.y - b.vy * dt;
          const wasX = px > k.x - b.r && px < k.x + k.w + b.r;
          if (wasX) { b.vy = -b.vy; } else { b.vx = -b.vx; }
          b.x = px; b.y = py; b.bounces++; b.bounced = true; b.life += 0.25;
          g.events.push({ type: 'ricochet', x: b.x, y: b.y });
        } else { dead = true; g.events.push({ type: 'spark', x: b.x, y: b.y }); }
        break;
      }
    }
    if (!dead) {
      const cell = cellAt(g, b.x, b.y);
      for (const e of cell) {
        if (e === b.owner || (b.hit && b.hit.includes(e))) continue;
        const rr = e.r + b.r; const dx = e.x - b.x, dy = e.y - b.y;
        if (dx * dx + dy * dy > rr * rr) continue;
        if (e.kind) { damageShape(g, e, b.dmg, b.owner); }
        else if (e.alive && isEnemy(g, b.owner, e)) { damageTank(g, e, b.dmg, b.owner, b); }
        else continue;
        if (b.owner.parts.blast && !b.small) blast(g, b, e);
        if (b.pierce > 0) { b.pierce--; (b.hit || (b.hit = [])).push(e); } else dead = true;
        break;
      }
    }
    if (!dead) out.push(b);
  }
  g.bullets = out;
}

export function damageTank(g, t, dmg, src, bullet) {
  if (!t.alive || t.grace > 0) return;
  if (t.fx.shield > 0 && t.shieldHp > 0) {
    const ab = Math.min(t.shieldHp, dmg); t.shieldHp -= ab; dmg -= ab;
    g.events.push({ type: 'shieldHit', t, amount: ab });
    if (t.shieldHp <= 0) { t.fx.shield = 0; }
    if (dmg <= 0) return;
  }
  t.hp -= dmg; t.lastHitT = 0; t.lastHitBy = src;
  g.events.push({ type: 'hit', t, src, dmg, x: t.x, y: t.y, ric: !!(bullet && bullet.bounced) });
  if (t.hp <= 0) killTank(g, t, src, bullet);
}

function killTank(g, t, killer, bullet) {
  t.alive = false; t.deaths++; t.respawnT = g.mode === 'ffa' ? 2 + g.rng() * 3 : 3;
  const wasBounty = g.bountyId === t.id;
  let reward = 0;
  if (killer && killer.alive) {
    reward = Math.round(100 + t.score * 0.25 + (wasBounty ? 400 + g.bountyT * 8 : 0));
    killer.kills++; killer.lifeKills++;
    addScore(g, killer, reward);
    if (g.mode !== 'ffa') g.teamKills[killer.team]++;
    if (g.mode === 'teams') g.teamScore[killer.team]++;
  }
  // salvage
  const pool = t.score * 0.25;
  if (pool >= 30) {
    const n = clamp(Math.round(pool / 120), 2, 12);
    for (let i = 0; i < n; i++) {
      const a = g.rng() * TAU, sp = 60 + g.rng() * 160;
      g.salvage.push({ x: t.x, y: t.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, v: Math.round(pool / n), life: 25, r: 7 + Math.min(8, pool / n / 40) });
    }
  }
  if (wasBounty) { g.bountyId = null; g.bountyT = 0; }
  g.events.push({ type: 'kill', t, killer, reward, ric: !!(bullet && bullet.bounced), bounty: wasBounty, x: t.x, y: t.y, chassis: killer && killer.chassis });
}

function addScore(g, t, v) {
  const before = t.tier;
  t.score += v; t.tier = tierFor(t.score);
  if (t.tier > before) {
    const st = tankStats(t); const frac = t.hp / (CHASSIS[t.chassis].hp * (1 + 0.24 * before));
    t.hp = Math.min(st.maxHp, frac * st.maxHp + st.maxHp * 0.2);
    g.events.push({ type: 'tierUp', t, tier: t.tier });
  }
}

function damageShape(g, s, dmg, src) {
  if (s.hp <= 0) return; // already broken by another shell this tick
  s.hp -= dmg; s.hitT = 0.12;
  if (s.hp <= 0) {
    const S = SHAPES[s.kind];
    if (src && src.alive) addScore(g, src, S.score);
    g.events.push({ type: 'shape', s, src, x: s.x, y: s.y });
    g.shapes.splice(g.shapes.indexOf(s), 1);
    if (s.kind === 'relic') { if (g.mods.relics) setTimeoutRelic(g); else g.relicT = 45; } else spawnShape(g);
  }
}

function hasRic(t) { return t.fx.ricochet > 0 || !!(t.mods && t.mods.ric); }
function setTimeoutRelic(g) { (g.relicQ = g.relicQ || []).push(15); }
function stepShapes(g, dt) {
  if (g.relicQ) for (let i = g.relicQ.length - 1; i >= 0; i--) { g.relicQ[i] -= dt; if (g.relicQ[i] <= 0) { g.relicQ.splice(i, 1); spawnShape(g, 'relic'); } }
  for (const s of g.shapes) {
    s.x += s.vx * dt; s.y += s.vy * dt; s.rot += s.spin * dt; if (s.hitT > -10) s.hitT -= dt;
    if (s.x < s.r || s.x > g.W - s.r) { s.vx = -s.vx; s.x = clamp(s.x, s.r, g.W - s.r); }
    if (s.y < s.r || s.y > g.H - s.r) { s.vy = -s.vy; s.y = clamp(s.y, s.r, g.H - s.r); }
    for (const b of g.blocks) if (pushOutRect(s, b)) { s.vx = -s.vx; s.vy = -s.vy; }
    // damp toward drift speed
    const sp = Math.hypot(s.vx, s.vy); if (sp > 16) { s.vx *= 1 - dt * 2; s.vy *= 1 - dt * 2; }
    if (s.hp < s.maxHp) s.hp = Math.min(s.maxHp, s.hp + s.maxHp * 0.02 * dt);
  }
  // tanks push shapes
  for (const t of g.tanks) {
    if (!t.alive) continue;
    const cell = cellAt(g, t.x, t.y);
    for (const s of cell) {
      if (!s.kind) continue;
      const dx = s.x - t.x, dy = s.y - t.y, rr = s.r + t.r, d2 = dx * dx + dy * dy;
      if (d2 >= rr * rr || d2 < 0.01) continue;
      const d = Math.sqrt(d2), ov = rr - d, nx = dx / d, ny = dy / d;
      const heavy = s.kind === 'relic' ? 0.85 : 0.35;
      s.x += nx * ov * (1 - heavy); s.y += ny * ov * (1 - heavy); t.x -= nx * ov * heavy; t.y -= ny * ov * heavy;
      s.vx += nx * 40; s.vy += ny * 40;
      if (t.parts.blade && t.bladeT <= 0) { t.bladeT = 0.35; damageShape(g, s, 20 * (1 + 0.1 * t.tier), t); }
    }
  }
  if (g.relicT != null) { g.relicT -= dt; if (g.relicT <= 0) { g.relicT = null; spawnShape(g, 'relic'); } }
}

function stepPickups(g, dt) {
  g.pickupT -= dt;
  const max = Math.round(g.W * g.H / 1100000 * (g.mods.pickupMul || 1));
  if (g.pickupT <= 0 && g.pickups.length < max) {
    g.pickupT = (2.5 + g.rng() * 2.5) / (g.mods.pickupMul || 1);
    let x, y, tries = 0;
    do { x = 150 + g.rng() * (g.W - 300); y = 150 + g.rng() * (g.H - 300); } while (inBlock(g, x, y, 40) && tries++ < 20);
    const kind = PICKUP_IDS[(g.rng() * PICKUP_IDS.length) | 0], bob = g.rng() * TAU;
    g.pickups.push({ kind, x, y, life: 40, r: 18, bob });
    if (g.mode !== 'ffa') g.pickups.push({ kind, x: g.W - x, y, life: 40, r: 18, bob });
  }
  for (let i = g.pickups.length - 1; i >= 0; i--) {
    const p = g.pickups[i]; p.life -= dt; p.bob += dt * 3;
    if (p.life <= 0) { g.pickups.splice(i, 1); continue; }
    for (const t of g.tanks) {
      if (!t.alive) continue;
      const rr = t.r + p.r;
      if (t.parts.magnet) { const dx = t.x - p.x, dy = t.y - p.y, d = Math.hypot(dx, dy); if (d < t.r + 260 && d > 1) { p.x += dx / d * 170 * dt; p.y += dy / d * 170 * dt; } }
      if ((t.x - p.x) ** 2 + (t.y - p.y) ** 2 < rr * rr) { applyPickup(g, t, p.kind); g.pickups.splice(i, 1); break; }
    }
  }
}

export function applyPickup(g, t, kind) {
  const st = tankStats(t);
  if (kind === 'repair') t.hp = st.maxHp;
  else { t.fx[kind] = PICKUPS[kind].dur * (g.mods.durMul || 1); if (kind === 'shield') t.shieldHp = st.maxHp * 0.8; }
  g.events.push({ type: 'pickup', t, kind, x: t.x, y: t.y });
}

function stepSalvage(g, dt) {
  for (let i = g.salvage.length - 1; i >= 0; i--) {
    const s = g.salvage[i];
    s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= 1 - dt * 3; s.vy *= 1 - dt * 3;
    s.x = clamp(s.x, 10, g.W - 10); s.y = clamp(s.y, 10, g.H - 10);
    if (s.life <= 0) { g.salvage.splice(i, 1); continue; }
    if (s.life > 24.6) continue; // brief scatter before it can be taken
    for (const t of g.tanks) {
      if (!t.alive) continue;
      const dx = t.x - s.x, dy = t.y - s.y, d2 = dx * dx + dy * dy, mag = t.r + (t.parts.magnet ? 300 : 70);
      if (d2 < mag * mag) { const d = Math.sqrt(d2) || 1; s.x += dx / d * 260 * dt; s.y += dy / d * 260 * dt; }
      if (d2 < (t.r + s.r) ** 2) { addScore(g, t, s.v); if (t.parts.magnet) { const mh = tankStats(t).maxHp; t.hp = Math.min(mh, t.hp + mh * 0.05); } g.events.push({ type: 'salvage', t, v: s.v, x: s.x, y: s.y }); g.salvage.splice(i, 1); break; }
    }
  }
}

function stepModes(g, dt) {
  if (g.mode === 'ffa') {
    // bounty: the leader is marked once they pass 1500
    let lead = null; for (const t of g.tanks) if (t.alive && (!lead || t.score > lead.score)) lead = t;
    if (lead && lead.score >= 1500) { if (g.bountyId !== lead.id) { g.bountyId = lead.id; g.bountyT = 0; g.events.push({ type: 'bounty', t: lead }); } g.bountyT += dt; }
    else { g.bountyId = null; g.bountyT = 0; }
    return;
  }
  if (g.mode === 'zones') {
    for (const z of g.zones) {
      let n0 = 0, n1 = 0;
      for (const t of g.tanks) if (t.alive && (t.x - z.x) ** 2 + (t.y - z.y) ** 2 < z.r * z.r) { if (t.team === 0) n0++; else n1++; }
      z.n0 = n0; z.n1 = n1;
      const push = clamp(n0 - n1, -3, 3) * 22 * dt;
      const prev = z.owner;
      z.ctrl = clamp(z.ctrl + push, -100, 100);
      if (z.ctrl >= 100) z.owner = 0; else if (z.ctrl <= -100) z.owner = 1;
      else if ((z.owner === 0 && z.ctrl <= 0) || (z.owner === 1 && z.ctrl >= 0)) z.owner = -1;
      if (z.owner !== prev && z.owner >= 0) {
        g.events.push({ type: 'capture', z, team: z.owner, inside: g.tanks.filter(t => t.alive && t.team === z.owner && (t.x - z.x) ** 2 + (t.y - z.y) ** 2 < z.r * z.r) });
      }
      z.contested = g.contest && z.owner >= 0 && (z.owner === 0 ? n1 : n0) > 0;
      if (z.owner >= 0 && !z.contested) { // on Hard a held zone stops scoring while enemies are inside it
        g.teamScore[z.owner] += dt;
      }
    }
  }
  const t0 = Math.floor(g.teamScore[0]), t1 = Math.floor(g.teamScore[1]);
  if (t0 >= g.target || t1 >= g.target || g.time >= g.roundLen) {
    g.over = true;
    g.result = { winner: t0 === t1 ? -1 : t0 > t1 ? 0 : 1, score: [t0, t1] };
    g.events.push({ type: 'roundOver', result: g.result });
  }
}

// ---------- bots ----------
function power(t) { const st = tankStats(t); const c = CHASSIS[t.chassis]; return (t.hp + (t.fx.shield > 0 ? t.shieldHp : 0)) * (st.dmg / st.reload) * (t.fx.spread > 0 ? 1.6 : 1) * (t.fx.pierce > 0 ? 1.2 : 1) * (1 + 0.06 * (t.nParts || 0)) + 0 * c.hp; }

function botThink(g, t, dt) {
  const B = t.bot, S = B.skill, st = tankStats(t), c = CHASSIS[t.chassis];
  B.thinkT -= dt; B.strafeT -= dt; B.dodgeT -= dt;
  if (B.strafeT <= 0) { B.strafe = g.rng() < 0.5 ? -1 : 1; B.strafeT = 1 + g.rng() * 2.2; }
  if (B.thinkT <= 0) { B.thinkT = S.react * (0.7 + 0.6 * g.rng()); decide(g, t); }

  let mx = 0, my = 0; let aimAt = null; let wantFire = false;
  const range = c.range * (t.fx.ricochet > 0 ? 1.05 : 1);
  const tg = B.target && B.target.alive ? B.target : null;
  const th = B.threat && B.threat.alive ? B.threat : null;
  if (B.mode === 'flee' && th) {
    let ax = t.x - th.x, ay = t.y - th.y; const d = Math.hypot(ax, ay) || 1; ax /= d; ay /= d;
    // veer sideways a bit so the escape is not a straight line
    mx = ax + -ay * B.strafe * 0.45; my = ay + ax * B.strafe * 0.45;
    if (B.goal) {
      const gx = B.goal.x - t.x, gy = B.goal.y - t.y, gd = Math.hypot(gx, gy) || 1;
      if (gd < 45 && !los(g, t.x, t.y, th.x, th.y)) { mx = my = 0; } // tucked in behind cover: sit still and heal
      else { mx += gx / gd * 1.3; my += gy / gd * 1.3; }
    }
    // firing slows you, so a fleeing tank only shoots back when the chaser is right on it
    aimAt = th; wantFire = d < range * 0.55;
  } else if (B.mode === 'fight' && tg && !los(g, t.x, t.y, tg.x, tg.y) && !B.bank && B.seenAt[tg.id]) {
    // lost sight: go to where the target was last seen, not where it really is
    const lp = B.seenAt[tg.id], dx = lp.x - t.x, dy = lp.y - t.y, d = Math.hypot(dx, dy) || 1;
    if (d > 40) { mx = dx / d; my = dy / d; }
    aimAt = null;
  } else if (B.mode === 'fight' && tg) {
    const dx = tg.x - t.x, dy = tg.y - t.y, d = Math.hypot(dx, dy) || 1;
    const pref = range * (c.id === 'scout' ? 0.6 : c.id === 'bulwark' ? 0.75 : 0.8);
    const radial = clamp((d - pref) / 120, -1, 1);
    mx = dx / d * radial + -dy / d * B.strafe * 0.85; my = dy / d * radial + dx / d * B.strafe * 0.85;
    if (B.cover && t.reloadT > st.reload * 0.3) { // duck behind the block while reloading, step out to shoot
      const cx = B.cover.x - t.x, cy = B.cover.y - t.y, cd = Math.hypot(cx, cy) || 1;
      if (cd > 30) { mx = cx / cd; my = cy / cd; } else { mx = my = 0; }
    }
    aimAt = tg; wantFire = d < range * 1.15;
  } else if ((B.mode === 'pickup' || B.mode === 'zone' || B.mode === 'salvage' || B.mode === 'wander') && B.goal) {
    const dx = B.goal.x - t.x, dy = B.goal.y - t.y, d = Math.hypot(dx, dy) || 1;
    if (B.mode === 'zone' && d < (B.goal.r || 100) * 0.5) { mx = -dy / d * B.strafe * 0.5; my = dx / d * B.strafe * 0.5; }
    else { mx = dx / d; my = dy / d; }
    if (tg) { const td = Math.hypot(tg.x - t.x, tg.y - t.y); if (td < range * 1.1) { aimAt = tg; wantFire = true; } }
    else if (B.shape && g.shapes.includes(B.shape)) { aimAt = B.shape; wantFire = Math.hypot(B.shape.x - t.x, B.shape.y - t.y) < range; }
  } else if (B.mode === 'farm' && B.shape && g.shapes.includes(B.shape)) {
    const s = B.shape, dx = s.x - t.x, dy = s.y - t.y, d = Math.hypot(dx, dy) || 1;
    const pref = Math.min(range * 0.6, 260);
    const radial = clamp((d - pref) / 100, -1, 1);
    mx = dx / d * radial + -dy / d * 0.25 * B.strafe; my = dy / d * radial + dx / d * 0.25 * B.strafe;
    aimAt = s; wantFire = d < range;
  } else {
    if (!B.goal || Math.hypot(B.goal.x - t.x, B.goal.y - t.y) < 120) B.goal = { x: 200 + g.rng() * (g.W - 400), y: 200 + g.rng() * (g.H - 400) };
    const dx = B.goal.x - t.x, dy = B.goal.y - t.y, d = Math.hypot(dx, dy) || 1; mx = dx / d * 0.8; my = dy / d * 0.8;
  }
  // dodge
  if (B.dodgeT > 0) { mx = mx * 0.35 + B.dodgeX * 1.3; my = my * 0.35 + B.dodgeY * 1.3; }
  // avoid blocks and walls
  const m0 = Math.hypot(mx, my);
  if (m0 > 0.01) {
    const look = t.r + 70, fx = t.x + mx / m0 * look, fy = t.y + my / m0 * look;
    for (const k of g.blocks) {
      if (!circleRect(fx, fy, t.r + 6, k)) continue;
      const nx = clamp(fx, k.x, k.x + k.w), ny = clamp(fy, k.y, k.y + k.h);
      let ax = fx - nx, ay = fy - ny; let ad = Math.hypot(ax, ay);
      if (ad < 0.01) { ax = fx - (k.x + k.w / 2); ay = fy - (k.y + k.h / 2); ad = Math.hypot(ax, ay) || 1; }
      // slide along the face: steer perpendicular, toward the side the bot was already heading
      const px = -ay / ad, py = ax / ad, dot = px * mx + py * my, side = dot > 0.05 ? 1 : dot < -0.05 ? -1 : B.strafe;
      mx = mx * 0.3 + (ax / ad) * 0.7 + px * side * 0.9; my = my * 0.3 + (ay / ad) * 0.7 + py * side * 0.9;
    }
    const edge = 140;
    if (t.x < edge) mx += (edge - t.x) / edge * 1.5; if (t.x > g.W - edge) mx -= (t.x - (g.W - edge)) / edge * 1.5;
    if (t.y < edge) my += (edge - t.y) / edge * 1.5; if (t.y > g.H - edge) my -= (t.y - (g.H - edge)) / edge * 1.5;
  }
  // stuck check
  B.stuckT += dt;
  if (B.stuckT > 1.2) { const moved = Math.hypot(t.x - B.lx, t.y - B.ly); if (moved < 30 && m0 > 0.3) { B.strafe = -B.strafe; B.dodgeT = 0.6; const a = g.rng() * TAU; B.dodgeX = Math.cos(a); B.dodgeY = Math.sin(a); } B.lx = t.x; B.ly = t.y; B.stuckT = 0; }
  const mm = Math.hypot(mx, my); if (mm > 1) { mx /= mm; my /= mm; }
  accel(t, mx * st.speed, my * st.speed, dt);

  // aim
  if (aimAt) {
    let px = aimAt.x, py = aimAt.y;
    const d = Math.hypot(px - t.x, py - t.y);
    if (aimAt.vx != null) { const tt = d / st.bs * S.lead; px += (aimAt.vx - t.vx * 0.3) * tt; py += (aimAt.vy - t.vy * 0.3) * tt; }
    let want = Math.atan2(py - t.y, px - t.x) + B.aimErr;
    if (wantFire && !los(g, t.x, t.y, aimAt.x, aimAt.y)) {
      if (B.bank != null && aimAt === B.target && (g.time - (B.bankAt || 0) < 0.1 || ((B.bankAt = g.time), (B.bank = bankAngle(g, t, aimAt, st)) != null))) { want = B.bank + B.aimErr * 0.4; g.bankAims = (g.bankAims || 0) + 1; }
      else wantFire = false; // no shooting into walls
    }
    const diff = angDiff(t.aim, want), maxTurn = S.turn * dt;
    t.aim += clamp(diff, -maxTurn, maxTurn);
    if (wantFire && Math.abs(diff) < 0.18) tryFire(g, t, st);
  } else if (mm > 0.1) {
    const want = Math.atan2(my, mx); t.aim += clamp(angDiff(t.aim, want), -S.turn * dt * 0.5, S.turn * dt * 0.5);
  }
}

function decide(g, t) {
  const B = t.bot, S = B.skill, c = CHASSIS[t.chassis], st = tankStats(t);
  B.aimErr = (g.rng() - 0.5) * 2 * S.aimErr;
  const hpFrac = t.hp / st.maxHp;
  const myP = power(t);
  const view = 900;
  // threats and targets
  let threat = null, threatScore = 0, target = null, targetScore = 0;
  for (const e of g.tanks) {
    if (!e.alive || !isEnemy(g, t, e)) continue;
    const dx = e.x - t.x, dy = e.y - t.y, d = Math.hypot(dx, dy);
    if (d > view) continue;
    if (los(g, t.x, t.y, e.x, e.y)) { B.seen[e.id] = g.time; B.seenAt[e.id] = { x: e.x, y: e.y }; }
    else if (!(g.time - (B.seen[e.id] ?? -99) < 2.5) && !(hasRic(t) && d < 650)) continue; // remembers a tank that just ducked out of sight
    const eP = power(e), ratio = eP / (myP + 1);
    const ec = CHASSIS[e.chassis];
    const inTheirRange = d < ec.range * 1.15;
    if (inTheirRange || d < 520) {
      const danger = ratio * (1 - d / view) * (e.lastHitBy === t || t.lastHitBy === e ? 1.4 : 1);
      if (danger > threatScore) { threatScore = danger; threat = e; }
    }
    if (e.grace > 0 || (B.ignore[e.id] || 0) > g.time) continue;
    let val = (100 + Math.max(0, e.score - (g.mods.startScore || 0)) * 0.25 + (g.bountyId === e.id ? 600 : 0)) / (d + 400);
    val *= Math.pow(clamp(1.6 / (ratio + 0.4), 0.15, 1.4), 0.4 + 0.6 * S.lvl);
    if (e.tier <= t.tier - 2) val *= 0.45; // small fry: not worth chasing across the map
    if (g.time - e.born < 12 && e.lastHitBy !== t && t.lastHitBy !== e) val *= DIFFS[g.diff].mercy; // leave fresh spawns alone unless they start it (less so on Hard)
    if (e.hunters > 1) val /= 1 + DIFFS[g.diff].pile * (e.hunters - 1); // others are already on it
    if (t.lastHitBy === e && t.lastHitT < 3) val *= 1.8;
    if (e.isPlayer && g.diff === 'easy') val *= 0.8;
    if (val > targetScore) { targetScore = val; target = e; }
  }
  const fleeing = B.mode === 'flee';
  const fleeHp = S.flee + (fleeing ? 0.2 : 0);
  const shouldFlee = threat && ((hpFrac < fleeHp && threatScore > 0.25) || threatScore > (fleeing ? 0.9 : 1.6 - B.aggr * 0.4));
  // pickups
  let pk = null, pkScore = 0;
  for (const p of g.pickups) {
    const d = Math.hypot(p.x - t.x, p.y - t.y); if (d > 650) continue;
    let v = (p.kind === 'repair' ? (1 - hpFrac) * 3 : p.kind === 'shield' && shouldFlee ? 2 : 0.9) / (d + 120) * 300;
    if (v > pkScore) { pkScore = v; pk = p; }
  }
  // dodge incoming bullets
  if (g.rng() < S.dodge) {
    for (const b of g.bullets) {
      if (!isEnemy(g, b.owner, t)) continue;
      const rx = t.x - b.x, ry = t.y - b.y; if (rx * rx + ry * ry > 380 * 380) continue;
      const bv2 = b.vx * b.vx + b.vy * b.vy; const tt = (rx * b.vx + ry * b.vy) / bv2; if (tt < 0 || tt > 0.7) continue;
      const cx = b.x + b.vx * tt - t.x, cy = b.y + b.vy * tt - t.y; if (cx * cx + cy * cy > (t.r + b.r + 14) ** 2) continue;
      const bl = Math.sqrt(bv2); let px = -b.vy / bl, py = b.vx / bl;
      if (px * -cx + py * -cy < 0) { px = -px; py = -py; }
      B.dodgeX = px; B.dodgeY = py; B.dodgeT = 0.3 + 0.2 * S.lvl; break;
    }
  }
  if (shouldFlee) {
    B.mode = 'flee'; B.threat = threat; B.target = threat;
    B.goal = pk && (pk.kind === 'repair' || pk.kind === 'shield' || pk.kind === 'speed') ? pk : null;
    if (!B.goal && S.lvl > 0 || (!B.goal && g.rng() < 0.4)) B.goal = coverFrom(g, t, threat);
    return;
  }
  B.threat = null;
  const engage = target && targetScore * (0.5 + B.aggr) > 0.55 && Math.hypot(target.x - t.x, target.y - t.y) < c.range * 1.25 + 120;
  if (pk && pkScore > 1.3 && !(engage && targetScore > 0.6)) { B.mode = 'pickup'; B.goal = pk; B.target = engage ? target : null; return; }
  if (engage) {
    if (B.mode !== 'fight' || B.target !== target) { B.chaseT0 = g.time; }
    // give up a long chase that is going nowhere (target running, no damage landed lately)
    if (g.time - B.chaseT0 > 5 && !(target.lastHitBy === t && target.lastHitT < 3) && target.bot && target.bot.mode === 'flee' && S.lvl < 2 || g.time - B.chaseT0 > 9 && !(target.lastHitBy === t && target.lastHitT < 3)) {
      B.ignore[target.id] = g.time + 6; B.mode = 'farm'; B.target = null; return;
    }
    B.mode = 'fight'; B.target = target;
    B.cover = (S.lvl >= 1 && c.reload >= 0.6) ? coverFrom(g, t, target, 320) : null;
    B.bank = hasRic(t) && !los(g, t.x, t.y, target.x, target.y) ? bankAngle(g, t, target, tankStats(t)) : null;
    return;
  }
  B.target = null;
  // salvage nearby
  let sv = null, svd = 700;
  for (const s of g.salvage) { const d = Math.hypot(s.x - t.x, s.y - t.y); if (d < svd) { svd = d; sv = s; } }
  if (sv) { B.mode = 'salvage'; B.goal = sv; return; }
  if (pk) { B.mode = 'pickup'; B.goal = pk; return; }
  if (g.mode === 'zones') {
    let best = null, bv = -1;
    for (const z of g.zones) {
      const d = Math.hypot(z.x - t.x, z.y - t.y);
      const need = z.owner !== t.team ? 2 : (t.team === 0 ? z.ctrl < 100 : z.ctrl > -100) ? 1.2 : 0.35;
      const v = need / (d + 300) + (B.slot % 3 === z.id ? 0.0008 : 0);
      if (v > bv) { bv = v; best = z; }
    }
    if (best && (bv > 0.0012 || B.slot % 4 !== 0)) { B.mode = 'zone'; B.goal = best; return; }
  }
  // farm shapes
  let sh = null, shv = 0;
  const cell = g.shapes;
  for (let i = 0; i < cell.length; i++) {
    const s = cell[i]; const dx = s.x - t.x, dy = s.y - t.y; if (Math.abs(dx) > 800 || Math.abs(dy) > 800) continue;
    const d = Math.hypot(dx, dy);
    const v = SHAPES[s.kind].score / (SHAPES[s.kind].hp + 20) / (d + 150) * (s.kind === 'relic' ? (t.tier >= 2 ? 3 : 0.3) : 1);
    if (v > shv) { shv = v; sh = s; }
  }
  if (sh) { B.mode = 'farm'; B.shape = sh; return; }
  B.mode = 'wander';
}

function coverFrom(g, t, th, maxD = 650) {
  let best = null, bd = maxD;
  for (const b of g.blocks) {
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    let ux = cx - th.x, uy = cy - th.y; const ul = Math.hypot(ux, uy) || 1; ux /= ul; uy /= ul;
    const R = Math.hypot(b.w, b.h) / 2 + t.r + 25;
    const px = clamp(cx + ux * R, 60, g.W - 60), py = clamp(cy + uy * R, 60, g.H - 60);
    const d = Math.hypot(px - t.x, py - t.y);
    // the cover point must not be toward the threat
    if (Math.hypot(px - th.x, py - th.y) < Math.hypot(t.x - th.x, t.y - th.y) * 0.75) continue;
    if (d < bd) { bd = d; best = { x: px, y: py }; }
  }
  return best;
}

// Aim for a one-bounce ricochet off a block face or the arena wall. Returns an angle or null.
export function bankAngle(g, t, e, st) {
  const reach = st.bs * (st.life + 0.25);
  let best = null, bestLen = reach;
  const faces = [{ v: true, at: 0, lo: 0, hi: g.H, out: 1 }, { v: true, at: g.W, lo: 0, hi: g.H, out: -1 }, { v: false, at: 0, lo: 0, hi: g.W, out: 1 }, { v: false, at: g.H, lo: 0, hi: g.W, out: -1 }];
  for (const b of g.blocks) {
    if (Math.abs(b.x + b.w / 2 - t.x) > 700 || Math.abs(b.y + b.h / 2 - t.y) > 700) continue;
    faces.push({ v: true, at: b.x, lo: b.y, hi: b.y + b.h, out: -1 }, { v: true, at: b.x + b.w, lo: b.y, hi: b.y + b.h, out: 1 }, { v: false, at: b.y, lo: b.x, hi: b.x + b.w, out: -1 }, { v: false, at: b.y + b.h, lo: b.x, hi: b.x + b.w, out: 1 });
  }
  for (const f of faces) {
    // both shooter and target must be on the face's open side
    const ts = f.v ? (t.x - f.at) * f.out : (t.y - f.at) * f.out, es = f.v ? (e.x - f.at) * f.out : (e.y - f.at) * f.out;
    if (ts <= t.r || es <= 0) continue;
    const mx = f.v ? 2 * f.at - e.x : e.x, my = f.v ? e.y : 2 * f.at - e.y; // mirror image of the target
    const u = f.v ? (f.at - t.x) / (mx - t.x) : (f.at - t.y) / (my - t.y);
    if (!(u > 0 && u < 1)) continue;
    const hx = t.x + (mx - t.x) * u, hy = t.y + (my - t.y) * u, along = f.v ? hy : hx;
    if (along < f.lo + 12 || along > f.hi - 12) continue;
    const len = Math.hypot(mx - t.x, my - t.y); if (len >= bestLen) continue;
    const ox = f.v ? f.out * 3 : 0, oy = f.v ? 0 : f.out * 3; // test just off the face
    if (!los(g, t.x, t.y, hx + ox, hy + oy) || !los(g, hx + ox, hy + oy, e.x, e.y)) continue;
    bestLen = len; best = Math.atan2(my - t.y, mx - t.x);
  }
  return best;
}

// ---------- queries ----------
export function leaderboard(g, n = 10) {
  return g.tanks.filter(t => t.alive || (t.isPlayer && g.mode !== 'ffa')).sort((a, b) => b.score - a.score).slice(0, n);
}
export function rankOf(g, t) { const L = g.tanks.filter(x => x.alive || x === t).sort((a, b) => b.score - a.score); return L.indexOf(t) + 1; }

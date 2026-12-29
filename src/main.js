import { createGame, step, CHASSIS, CHASSIS_IDS, MODES, DIFFS, TIER_NAMES, PICKUPS, TWISTS, TWIST_IDS, MAPS, PARTS, PART_IDS, fitPart, partsOwed, tankStats, rankOf } from './sim.js';
import { drawWorld, drawHud, drawTank, fmt, TEAM_COLORS } from './render.js';
import { loadSave, writeSave, recordRun, PAINTS, ACHIEVEMENTS, paintById, paintUnlocked } from './meta.js';
import { sfx, unlock, setMuted } from './audio.js';

const $ = (id) => document.getElementById(id);
const cv = $('c'), ctx = cv.getContext('2d');
const save = loadSave();
setMuted(save.muted);

let g = null;            // current game (or attract-mode demo)
let state = 'menu';      // menu | play | pause | end
const V = { w: 0, h: 0, dpr: 1, zoom: 1, camX: 0, camY: 0 };
const ui = { time: 0, particles: [], floaters: [], feed: [], marks: [], sticks: [], banner: null, touchMode: !!(window.matchMedia && matchMedia('(pointer: coarse)').matches), showStickHint: true };
const keys = new Set();
const mouse = { x: 0, y: 0, down: false, seen: false };
let autoFire = false;
let roundStats = null;

// ---------- layout ----------
function resize() {
  V.dpr = Math.min(window.devicePixelRatio || 1, 2);
  V.w = window.innerWidth; V.h = window.innerHeight;
  cv.width = Math.round(V.w * V.dpr); cv.height = Math.round(V.h * V.dpr);
}
window.addEventListener('resize', () => { resize(); placeParts(); }); resize();

function targetZoom() {
  const p = g && g.player;
  const tier = p ? p.tier : 1;
  const lancer = (p && p.chassis === 'lancer' ? 1.12 : 1) * (p && p.parts.scope ? 1.12 : 1);
  const m = Math.min(V.w, V.h);
  const base = m < 600 ? m / ((690 + tier * 40) * lancer) : Math.sqrt(V.w * V.h) / ((1000 + tier * 60) * lancer);
  return Math.max(0.32, Math.min(1.2, base));
}

// ---------- daily arena ----------
function todayKey() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
function hashStr(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
// from 2026-12-18 the daily alternates layouts, Fortress first (earlier days keep the open field they were played on)
export function dailyInfo(key = todayKey()) { const h = hashStr('tank-arena:' + key); return { key, seed: h & 0x7fffffff, twist: TWIST_IDS[h % TWIST_IDS.length], map: dailyMap(key) }; }
function dailyMap(key) { const [y, m, d] = key.split('-').map(Number), n = Math.round((Date.UTC(y, m - 1, d) - Date.UTC(2026, 11, 18)) / 864e5); return n < 0 ? 'field' : ['fortress', 'field', 'canyons'][n % 3]; }
let playingDaily = false;

// ---------- menu ----------
function buildMenu() {
  $('name').value = save.name || '';
  const ch = $('chassis'); ch.innerHTML = '';
  const maxS = 275, maxH = 190, maxD = 31 / 0.68, maxR = 640;
  for (const id of CHASSIS_IDS) {
    const c = CHASSIS[id];
    const el = document.createElement('button'); el.className = 'ch' + (save.chassis === id ? ' on' : ''); el.dataset.id = id;
    const pc = document.createElement('canvas'); pc.width = 128; pc.height = 96; el.appendChild(pc);
    el.appendChild(document.createTextNode(c.name));
    const bars = document.createElement('div'); bars.className = 'bars';
    for (const v of [c.speed / maxS, c.hp / maxH, (c.dmg / c.reload) / maxD, c.range / maxR]) { const b = document.createElement('div'); b.className = 'bar'; b.innerHTML = `<i style="width:${Math.round(Math.min(1, v) * 100)}%"></i>`; bars.appendChild(b); }
    el.appendChild(bars);
    el.title = `${c.desc}\nBars: speed, armour, firepower, range`;
    el.onclick = () => { save.chassis = id; writeSave(save); sfx.click(); buildMenu(); };
    ch.appendChild(el);
    previewTank(pc, id, save.paint, 0);
  }
  const m = $('modes'); m.innerHTML = '';
  for (const [id, M] of Object.entries(MODES)) {
    const b = document.createElement('button'); b.className = save.mode === id ? 'on' : ''; b.textContent = M.name;
    b.onclick = () => { save.mode = id; writeSave(save); sfx.click(); buildMenu(); }; m.appendChild(b);
  }
  $('modeDesc').textContent = MODES[save.mode].desc + ' ' + CHASSIS[save.chassis].desc;
  const d = $('diffs'); d.innerHTML = '';
  for (const [id, D] of Object.entries(DIFFS)) {
    const b = document.createElement('button'); b.className = save.diff === id ? 'on' : '';
    b.innerHTML = `${D.name}<small>${D.bots} bots</small>`;
    b.onclick = () => { save.diff = id; writeSave(save); sfx.click(); buildMenu(); }; d.appendChild(b);
  }
  const mp = $('maps'); mp.innerHTML = '';
  if (!MAPS[save.map]) save.map = 'field';
  for (const [id, M] of Object.entries(MAPS)) {
    const b = document.createElement('button'); b.className = save.map === id ? 'on' : '';
    b.innerHTML = `${M.name}<small>${M.desc}</small>`;
    b.onclick = () => { save.map = id; writeSave(save); sfx.click(); buildMenu(); }; mp.appendChild(b);
  }
  const got = ACHIEVEMENTS.filter(a => save.ach[a.id]).length;
  $('achCount').textContent = `${got}/${ACHIEVEMENTS.length}`;
  const di = dailyInfo(), T = TWISTS[di.twist];
  const dBest = save.daily.date === di.key ? save.daily.best : 0;
  $('dailyInfo').textContent = `${T.name}: ${T.desc} Free-for-all, Normal, ${MAPS[di.map].name.toLowerCase()}, same map all day. Strikers adapt: +10% armour, faster reload.${di.map === 'canyons' && (di.twist === 'storm' || di.twist === 'ricochet') ? ' Bulwarks carry 12% less armour here.' : ''}${dBest ? ' Today\'s best ' + fmt(dBest) + '.' : ''}`;
  const best = save.best[save.mode + ':' + save.diff];
  $('bestLine').textContent = best ? `Best here: ${fmt(best)}` + (save.mode !== 'ffa' && save.best['wins:' + save.mode] ? ` · ${save.best['wins:' + save.mode]} wins` : '') : '';
}

function previewTank(pc, chassis, paint, tier, team, parts) {
  const c2 = pc.getContext('2d'); c2.clearRect(0, 0, pc.width, pc.height);
  const fake = { mode: team != null ? 'teams' : 'ffa' };
  const t = { parts, x: pc.width * (parts ? 0.48 : 0.42), y: pc.height * (parts ? 0.54 : 0.5), r: Math.min(pc.width, pc.height) * (parts ? 0.32 : 0.26), chassis, tier, hull: 0, aim: -0.35, fx: { spread: 0, shield: 0, ricochet: 0, speed: 0, pierce: 0 }, vx: 0, vy: 0, isPlayer: true, paint, team: team ?? null, grace: 0, recoilT: 0, barrel: 0, odo: 0 };
  drawTank(c2, fake, t, 0, { preview: true });
}

function buildGarage() {
  const box = $('paints'); box.innerHTML = '';
  for (const p of PAINTS) {
    const el = document.createElement('button'); const un = paintUnlocked(save, p);
    el.className = 'paint' + (save.paint === p.id ? ' on' : '') + (un ? '' : ' lock');
    el.style.background = `linear-gradient(135deg, ${p.body} 55%, ${p.dark})`;
    el.title = p.name;
    el.onclick = () => {
      const a = ACHIEVEMENTS.find(x => x.id === p.ach);
      if (!un) { $('paintInfo').textContent = `${p.name}: locked. Earn the medal "${a.name}" — ${a.desc}`; sfx.click(); return; }
      save.paint = p.id; writeSave(save); sfx.click(); buildGarage();
    };
    box.appendChild(el);
  }
  const cur = paintById(save.paint);
  $('paintInfo').textContent = `${cur.name} paint. ${PAINTS.filter(p => paintUnlocked(save, p)).length}/${PAINTS.length} unlocked. Tap a locked paint to see which medal unlocks it.`;
  previewTank($('preview'), save.chassis, save.paint, 3);
}

function buildAch() {
  const box = $('achList'); box.innerHTML = '';
  for (const a of ACHIEVEMENTS) {
    const p = PAINTS.find(x => x.ach === a.id); const got = !!save.ach[a.id];
    const el = document.createElement('div'); el.className = 'a ' + (got ? 'got' : 'no');
    el.innerHTML = `<div class="sw" style="background:${got ? `linear-gradient(135deg,${p.body} 55%,${p.dark})` : '#2a2025'}"></div><div><b>${got ? '🏅 ' : ''}${a.name}</b><span>${a.desc} Unlocks ${p.name} paint.</span></div>`;
    box.appendChild(el);
  }
  const s = save.stats;
  $('statsLine').textContent = `Games ${s.games} · Kills ${s.kills} · Best hull ${TIER_NAMES[s.bestTier]} · Pickups ${s.pickups} · Time played ${Math.round(s.playSecs / 60)} min`;
}

function buildRecords() {
  const box = $('recDaily'); box.innerHTML = '';
  const today = new Date();
  for (let i = 0; i < 7; i++) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const e = save.dailyLog.find(x => x.date === key), tw = TWISTS[(e && e.twist) || dailyInfo(key).twist];
    const day = i === 0 ? 'Today' : i === 1 ? 'Yesterday' : d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
    const el = document.createElement('div'); el.className = 'rd' + (i === 0 ? ' today' : '') + (e ? '' : ' none');
    el.innerHTML = e ? `<span>${day}</span><span>${tw.name}<br><small>${e.rank ? 'top #' + e.rank + ' · ' : ''}${e.kills != null ? e.kills + ' kills · ' : ''}${e.plays} play${e.plays === 1 ? '' : 's'}</small></span><b>${fmt(e.best)}</b>`
      : `<span>${day}</span><span>${tw.name}<br><small>${i === 0 ? 'Not played yet' : 'Missed'}</small></span><b>–</b>`;
    box.appendChild(el);
  }
  const g2 = $('recBest'); g2.innerHTML = '';
  for (const d of ['easy', 'normal', 'hard']) g2.insertAdjacentHTML('beforeend', `<div><b>${fmt(save.best['ffa:' + d] || 0)}</b>FFA ${DIFFS[d].name}</div>`);
  for (const m of ['teams', 'zones']) g2.insertAdjacentHTML('beforeend', `<div><b>${save.best['wins:' + m] || 0}</b>${MODES[m].name} wins</div>`);
  const db = save.dailyLog.reduce((a, e) => Math.max(a, e.best), 0);
  g2.insertAdjacentHTML('beforeend', `<div><b>${fmt(db)}</b>Best daily</div>`);
}

function show(id) { for (const o of ['menu', 'garage', 'ach', 'rec', 'pause', 'end']) $(o).classList.toggle('hidden', o !== id); }

$('btnPlay').onclick = () => { unlock(); startGame(false); };
$('btnDaily').onclick = () => { unlock(); startGame(true); };
$('name').addEventListener('input', () => { save.name = $('name').value.trim().slice(0, 14); writeSave(save); });
$('name').addEventListener('keydown', (e) => { if (e.key === 'Enter') { unlock(); startGame(false); } e.stopPropagation(); });
$('btnGarage').onclick = () => { unlock(); sfx.click(); buildGarage(); show('garage'); };
$('btnAch').onclick = () => { unlock(); sfx.click(); buildAch(); show('ach'); };
$('btnRec').onclick = () => { unlock(); sfx.click(); buildRecords(); show('rec'); };
for (const b of document.querySelectorAll('.back')) b.onclick = () => { sfx.click(); buildMenu(); show('menu'); };
$('btnResume').onclick = () => resume();
$('btnRestart').onclick = () => { leaveRun(); startGame(playingDaily); };
$('btnQuit').onclick = () => { leaveRun(); toMenu(); };
$('btnAgain').onclick = () => startGame(playingDaily);
$('btnEndMenu').onclick = () => toMenu();
$('btnPause').onclick = () => { if (state === 'play') pause(); else if (state === 'pause') resume(); };
$('btnMute').onclick = () => toggleMute();
$('btnAuto').onclick = () => { autoFire = !autoFire; $('btnAuto').classList.toggle('on', autoFire); };
function toggleMute() { save.muted = !save.muted; setMuted(save.muted); writeSave(save); $('btnMute').textContent = save.muted ? '🔇' : '🔊'; }
$('btnMute').textContent = save.muted ? '🔇' : '🔊';

// ---------- game flow ----------
function startDemo() {
  g = createGame({ mode: 'ffa', diff: 'easy', noPlayer: true, bots: 14 });
  V.camX = g.W / 2; V.camY = g.H / 2; V.zoom = 0.6;
}

function startGame(daily = false, twistOverride = null) {
  sfx.click();
  const name = (save.name || '').trim() || 'You';
  playingDaily = !!daily;
  const di = dailyInfo();
  g = daily ? createGame({ mode: 'ffa', diff: 'normal', seed: di.seed, twist: twistOverride || di.twist, map: di.map, chassis: save.chassis, name, paint: save.paint })
    : createGame({ mode: save.mode, diff: save.diff, map: save.map, chassis: save.chassis, name, paint: save.paint });
  g.dailyKey = daily ? di.key : null;
  ui.particles.length = 0; ui.floaters.length = 0; ui.feed.length = 0; ui.marks.length = 0; ui.banner = null;
  V.camX = g.player.x; V.camY = g.player.y; V.zoom = targetZoom();
  roundStats = { kills: 0, start: 0, topRank: 99, salvage: 0, shapes: 0, pickups: 0, bestScore: 0, killedBy: null, captures: 0, lifeStart: 0, zoneSecs: 0 };
  ui.dmg = []; ui.killcam = null; showParts();
  ui.legendT = save.seenLegend ? 0 : 14; if (!save.seenLegend) { save.seenLegend = true; writeSave(save); }
  save.stats.games++; writeSave(save);
  state = 'play'; show(null); $('hudBtns').classList.remove('hidden');
  const help = ui.touchMode ? 'Left thumb drives · right thumb aims and fires' : 'WASD drive · mouse aims · click or hold to fire · E auto-fire';
  if (daily) banner('★ ' + TWISTS[g.twist].name, TWISTS[g.twist].desc, '#ffcf70', 4); else
  if (g.mode !== 'ffa') banner(MODES[g.mode].name + (g.map !== 'field' ? ' · ' + MAPS[g.map].name : '') + ' · You are Blue', g.mode === 'zones' ? 'Stand inside the three circles to capture them. Zones you hold score for Blue.' + (g.contest ? ' A zone with enemies inside stops scoring.' : '') : `First team to ${g.target} kills wins. Stick with your blue teammates.`, '#7fb0ff', 5); else
  banner(MODES[g.mode].name + (g.map !== 'field' ? ' · ' + MAPS[g.map].name : ''), save.seenHelp ? 'You join a running arena: the bots already have points. Shoot crates and gems to catch up.' : help, '#ff8a6f', save.seenHelp ? 4 : 6);
  if (!save.seenHelp) { save.seenHelp = true; writeSave(save); setTimeout(() => { if (state === 'play') banner('Grow by score', 'Points earn you new parts and heavier hulls. Firing slows you a little, so stop shooting to escape.', '#ffe066', 5); }, 6500); setTimeout(() => { if (state === 'play' && g.mode === 'ffa') banner('A running arena', 'The bots have been playing a while, so they already have points. Shoot crates, gems and tanks to climb.', '#ff8a6f', 5); }, 12000); }
  ui.showStickHint = true;
}

function pause() { if (state !== 'play') return; state = 'pause'; const on = g.player ? PART_IDS.filter(id => g.player.parts[id]) : []; $('fitted').textContent = on.length ? 'Parts: ' + on.map(id => PARTS[id].name).join(', ') : ''; show('pause'); showParts(); }
function resume() { if (state !== 'pause') return; state = 'play'; show(null); last = performance.now(); showParts(); }
function toMenu() { state = 'menu'; showParts(); $('hudBtns').classList.add('hidden'); buildMenu(); show('menu'); startDemo(); }

function runScore() { return g.mode === 'ffa' ? roundStats.bestScore : g.player.bestScore; }
function saveBest(ended) { return recordRun(save, { mode: g.mode, diff: g.diff, dailyKey: g.dailyKey, twist: g.twist, score: runScore(), kills: g.player.kills, topRank: roundStats.topRank, ended }); }
// quitting or restarting from pause still keeps the score reached
function leaveRun() { if (state === 'pause') { saveBest(false); writeSave(save); } }

function endGame() {
  state = 'end';
  const p = g.player;
  const key = g.dailyKey ? 'daily:' + g.dailyKey : g.mode + ':' + g.diff;
  const score = runScore(), isBest = saveBest(true);
  if (g.dailyKey) { unlockAch('daily'); if (roundStats.topRank <= 3) unlockAch('dailyTop3'); }
  let title, sub;
  if (g.mode === 'ffa') {
    title = g.dailyKey ? '★ Daily: destroyed' : 'Destroyed';
    sub = roundStats.killedBy ? `by ${roundStats.killedBy}` : 'Your tank was destroyed';
  } else {
    const r = g.result, my = p.team;
    title = r.winner === -1 ? 'Draw' : r.winner === my ? 'Victory!' : 'Defeat';
    sub = `${TEAM_COLORS[0].name} ${r.score[0]} – ${r.score[1]} ${TEAM_COLORS[1].name}`;
    if (r.winner === my) { save.best['wins:' + g.mode] = (save.best['wins:' + g.mode] || 0) + 1; unlockAch('teamPlayer'); }
  }
  writeSave(save);
  $('endTitle').textContent = title; $('endSub').textContent = sub + (isBest && score > 0 ? ' · New best!' : '');
  const secs = Math.round(g.time - (g.mode === 'ffa' ? roundStats.lifeStart : 0));
  const cells = [[fmt(Math.floor(score)), 'Your peak score'], [p.kills, 'Tanks destroyed'], [g.mode === 'ffa' ? '#' + roundStats.topRank : g.mode === 'zones' ? Math.round(roundStats.zoneSecs) + 's' : g.teamKills[0], g.mode === 'ffa' ? 'Top rank' : g.mode === 'zones' ? 'Time in zones' : 'Blue team kills'], [`${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, 'Time'], [TIER_NAMES[roundStats.maxTier || 0] + ' ' + CHASSIS[p.chassis].name, 'Heaviest hull'], [fmt(save.best[key] || 0), g.dailyKey ? "Today's best" : 'Best here']];
  $('endStats').innerHTML = cells.map(([b, s]) => `<div><b>${b}</b><span>${s}</span></div>`).join('');
  setTimeout(() => { if (state === 'end') show('end'); }, g.mode === 'ffa' ? 1100 : 600);
}

// ---------- part cards ----------
// Three cards wait on screen, without stopping the game, until one is picked.
function showParts() {
  const box = $('parts'), p = g && g.player, offer = state === 'play' && p && p.alive ? p.offer : null;
  box.innerHTML = ''; box.classList.toggle('hidden', !offer); ui.cardsY = 0; $('toasts').style.top = '';
  if (!offer) return;
  offer.forEach((id, i) => {
    const b = document.createElement('button'), pc = document.createElement('canvas'); b.className = 'part'; pc.width = 128; pc.height = 96;
    b.append(pc); b.insertAdjacentHTML('beforeend', `<span><b>${ui.touchMode ? '' : `<i>${i + 1}</i>`}${PARTS[id].name}</b><small>${PARTS[id].desc}</small></span>`);
    b.onclick = () => pickPart(i); box.append(b);
    // a tap while the other thumb holds a stick never becomes a click, so take the finger lifting off the card itself
    b.addEventListener('touchend', (e) => {
      e.preventDefault(); const t = e.changedTouches[0], r = b.getBoundingClientRect();
      if (t.clientX >= r.left && t.clientX <= r.right && t.clientY >= r.top && t.clientY <= r.bottom) pickPart(i);
    }, { passive: false });
    previewTank(pc, p.chassis, p.paint, p.tier, p.team ?? undefined, { ...p.parts, [id]: true });
  });
  placeParts();
}
function placeParts() {
  const box = $('parts'); if (box.classList.contains('hidden')) return;
  const narrow = V.w < 600, short = V.h < 500, team = g.mode !== 'ffa';
  box.className = narrow ? 'narrow' : short ? 'short' : '';
  box.style.top = (narrow ? 172 + (team ? 48 : 0) : short ? (team ? 54 : 8) : team ? 56 : g.twist ? 34 : 12) + 'px';
  ui.cardsY = box.getBoundingClientRect().bottom; $('toasts').style.top = ui.cardsY + (narrow ? 92 : 10) + 'px'; // medals show below the cards, and on phones below the banner too
}
function pickPart(i) { const p = g.player; if (state === 'play' && p && p.offer && fitPart(g, p, p.offer[i])) showParts(); }

// ---------- achievements ----------
function unlockAch(id) {
  if (save.ach[id]) return;
  save.ach[id] = Date.now(); writeSave(save);
  const a = ACHIEVEMENTS.find(x => x.id === id), p = PAINTS.find(x => x.ach === id);
  sfx.achieve();
  const el = document.createElement('div'); el.className = 'toast'; el.innerHTML = `🏅 ${a.name}<small>Unlocked ${p.name} paint in the Garage</small>`;
  $('toasts').appendChild(el); setTimeout(() => el.remove(), 4200);
}

function checkLiveAch() {
  const p = g.player; if (!p || !p.alive) return;
  if (p.score >= 1000) unlockAch('scrapper');
  if (p.tier >= 3) unlockAch('heavy');
  if (p.tier >= 5) unlockAch('juggernaut');
  if (p.lifeKills >= 5) unlockAch('rampage');
  const rank = rankOf(g, p);
  if (g.mode === 'ffa') {
    if (rank < roundStats.topRank) roundStats.topRank = rank;
    if (rank === 1 && p.score > 0) unlockAch('topGun');
    if (rank <= 3 && g.diff === 'hard' && p.score > 0) unlockAch('hardTop3');
    if (g.time - p.born >= 300) unlockAch('survivor');
  }
  if (p.tier > save.stats.bestTier) { save.stats.bestTier = p.tier; }
  if (p.tier > (roundStats.maxTier || 0)) roundStats.maxTier = p.tier;
  if (p.score > roundStats.bestScore) roundStats.bestScore = p.score;
}

// ---------- events → juice ----------
function near(x, y, pad = 200) { return x > V.camX - V.w / 2 / V.zoom - pad && x < V.camX + V.w / 2 / V.zoom + pad && y > V.camY - V.h / 2 / V.zoom - pad && y < V.camY + V.h / 2 / V.zoom + pad; }
function vol(x, y) { const d = Math.hypot(x - V.camX, y - V.camY); return Math.max(0, 1 - d / 1400); }
function burst(x, y, n, c, sp = 200, s = 4, life = 0.5) { for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = sp * (0.3 + Math.random()); ui.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: life * (0.6 + Math.random() * 0.6), max: life, c, s: s * (0.5 + Math.random()) }); } }
function floater(x, y, text, c = '#ffe066', size = 16) { ui.floaters.push({ x, y, text, c, size, life: 1.1 }); }
function feed(text, me) { ui.feed.push({ text, me, life: 6 }); if (ui.feed.length > 8) ui.feed.shift(); }
function banner(text, sub, c, life = 2.5) { ui.banner = { text, sub, c, life }; }

function handleEvents() {
  const p = g.player;
  for (const e of g.events) {
    switch (e.type) {
      case 'fire': {
        const t = e.t; if (!near(t.x, t.y)) break;
        const c = Math.cos(t.aim), s = Math.sin(t.aim);
        burst(t.x + c * t.r * 1.6, t.y + s * t.r * 1.6, 3, '#ffcf70', 120, 3, 0.15);
        if (state === 'play') sfx.fire(t.chassis, t === p ? 1 : vol(t.x, t.y) * 0.5);
        break;
      }
      case 'hit':
        if (e.t === p && e.src && e.src !== p) { ui.dmg.push({ a: Math.atan2(e.src.y - p.y, e.src.x - p.x), life: 1.2 }); if (ui.dmg.length > 6) ui.dmg.shift(); }
        if (near(e.x, e.y)) burst(e.x, e.y, 5, '#ffd0a0', 160, 3, 0.25);
        if (state === 'play') { if (e.t === p) { sfx.hurt(); ui.shake = Math.min(12, (ui.shake || 0) + e.dmg * 0.25); } else if (e.src === p) sfx.hit(); }
        break;
      case 'shieldHit':
        if (e.t === p) { save.stats.shield += e.amount; if (save.stats.shield >= 500) unlockAch('untouchable'); if (state === 'play') sfx.shield(); }
        break;
      case 'spark': if (near(e.x, e.y)) burst(e.x, e.y, 3, '#bbb', 90, 2, 0.2); break;
      case 'ricochet': if (near(e.x, e.y)) { burst(e.x, e.y, 4, '#c38bff', 120, 2.5, 0.25); if (state === 'play') sfx.ricochet(); } break;
      case 'shape':
        if (near(e.x, e.y)) burst(e.x, e.y, e.s.kind === 'relic' ? 40 : 8, { crate: '#a0743f', gem: '#42d6c8', core: '#ff7a3d', relic: '#f2c14e' }[e.s.kind], 150, 4, 0.5);
        if (e.src === p) { floater(e.x, e.y - 10, '+' + { crate: 10, gem: 25, core: 130, relic: 800 }[e.s.kind]); if (state === 'play') sfx.shape(); roundStats.shapes++; if (e.s.kind === 'relic') { unlockAch('relic'); banner('Relic broken!', '+800', '#f2c14e'); } }
        else if (e.s.kind === 'relic' && e.src) feed(`${e.src.name} broke the relic`);
        break;
      case 'kill': {
        const t = e.t, k = e.killer;
        if (near(e.x, e.y)) { burst(e.x, e.y, 30, '#ff7a3d', 300, 6, 0.7); burst(e.x, e.y, 16, '#444', 180, 9, 1.0); ui.particles.push({ x: e.x, y: e.y, vx: 0, vy: 0, life: 0.35, max: 0.35, c: 'rgba(255,220,150,0.6)', s: t.r, grow: true }); if (state === 'play') sfx.boom(vol(e.x, e.y)); }
        const me = t === p || k === p;
        feed(`${k ? k.name : '?'} ✕ ${t.name}${e.bounty ? ' 👑' : ''}`, me);
        if (k === p) {
          roundStats.kills++; save.stats.kills++;
          floater(e.x, e.y - 20, `+${e.reward}`, '#ff9f5a', 22);
          unlockAch('firstBlood');
          if (e.ric) unlockAch('ricochet');
          if (e.bounty) { unlockAch('bountyHunter'); banner('Bounty claimed!', `+${e.reward}`, '#ffd34d'); }
          save.stats.chassisKills[p.chassis] = 1;
          if (CHASSIS_IDS.every(c => save.stats.chassisKills[c])) unlockAch('versatile');
          if (save.stats.kills >= 100) unlockAch('veteran');
          if (p.lifeKills >= 2) banner(['', '', 'Double kill', 'Triple kill', 'Quad kill', 'Rampage!'][Math.min(5, p.lifeKills)] || 'Unstoppable!', null, '#ff7a3d', 1.6);
          writeSave(save);
        }
        if (t === p) {
          showParts();
          save.stats.deaths++; roundStats.killedBy = k ? `${k.name} (${TIER_NAMES[k.tier]} ${CHASSIS[k.chassis].name})` : null;
          ui.shake = 18; writeSave(save);
          // killcam: the camera follows whoever destroyed you for a moment before the end screen / respawn
          ui.banner = null;
          ui.killcam = { k: k && k !== p ? k : null, life: g.mode === 'ffa' ? 2.2 : Math.min(2.5, p.respawnT || 2.5) };
          if (g.mode === 'ffa') checkLiveAch();
        }
        break;
      }
      case 'offer': if (e.t === p && state === 'play') { showParts(); sfx.coin(); } break;
      case 'part': if (e.t === p) { burst(p.x, p.y, 18, '#ffb347', 200, 4, 0.5); floater(p.x, p.y - p.r - 14, PARTS[e.id].name, '#ffb347', 18); if (state === 'play') sfx.tierUp(); } break;
      case 'blast': if (near(e.x, e.y)) ui.particles.push({ x: e.x, y: e.y, vx: 0, vy: 0, life: 0.22, max: 0.22, c: 'rgba(255,120,50,0.4)', s: 34, grow: true }); break;
      case 'tierUp':
        if (e.t === p) { banner(`${TIER_NAMES[e.tier]} hull!`, 'More armour and firepower' + (e.tier === 3 ? ' · twin cannons' : ''), '#ffe066', 2.5); if (state === 'play') sfx.tierUp(); burst(p.x, p.y, 30, '#ffe066', 250, 4, 0.7); }
        break;
      case 'pickup':
        if (e.t === p) { banner(PICKUPS[e.kind].name, e.kind === 'repair' ? 'Armour restored' : e.kind === 'pierce' ? `Shells punch through two targets · ${PICKUPS[e.kind].dur} seconds` : `${PICKUPS[e.kind].dur} seconds`, PICKUPS[e.kind].color, 1.6); if (state === 'play') sfx.pickup(); save.stats.pickups++; if (save.stats.pickups >= 25) unlockAch('collector'); }
        if (near(e.x, e.y)) burst(e.x, e.y, 12, PICKUPS[e.kind].color, 160, 3, 0.4);
        break;
      case 'salvage':
        if (e.t === p) { save.stats.salvage += e.v; if (save.stats.salvage >= 3000) unlockAch('salvager'); floater(e.x, e.y, '+' + e.v, '#ffd34d', 14); if (state === 'play') sfx.coin(); }
        break;
      case 'bounty':
        if (state === 'play') feed(e.t === p ? 'You have a bounty on your head! 👑' : `👑 Bounty on ${e.t.name}`, e.t === p);
        break;
      case 'capture':
        feed(`${TEAM_COLORS[e.team].name} captured zone ${'ABC'[e.z.id]}`, p && e.team === p.team);
        if (p && e.inside.includes(p)) { roundStats.captures++; save.stats.zones++; if (save.stats.zones >= 10) unlockAch('zoneCaptain'); writeSave(save); }
        if (state === 'play') sfx.capture();
        break;
      case 'spawn':
        if (e.t === p) { roundStats.lifeStart = g.time; showParts(); }
        break;
      case 'roundOver':
        if (state === 'play') endGame();
        break;
    }
  }
  g.events.length = 0;
}

// ---------- input ----------
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'escape' || k === 'p') { if (state === 'play') pause(); else if (state === 'pause') resume(); return; }
  if (k === 'm') { toggleMute(); return; }
  if (k === 'e' && state === 'play') { autoFire = !autoFire; $('btnAuto').classList.toggle('on', autoFire); return; }
  if (state === 'play' && (k === '1' || k === '2' || k === '3')) { pickPart(+k - 1); return; }
  if (k === 'enter' && state === 'end') { startGame(playingDaily); return; }
  if (k === ' ' && state === 'play') e.preventDefault();
  keys.add(k);
});
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
window.addEventListener('blur', () => { keys.clear(); mouse.down = false; if (state === 'play') pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') pause(); });
cv.addEventListener('mousemove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.seen = true; });
// moving a real mouse hands aiming back to it after a touch (mouse events that follow a touch aren't pointerType 'mouse')
cv.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && (e.movementX || e.movementY)) ui.touchMode = false; });
cv.addEventListener('mousedown', (e) => { unlock(); mouse.down = true; mouse.x = e.clientX; mouse.y = e.clientY; });
window.addEventListener('mouseup', () => { mouse.down = false; });
cv.addEventListener('contextmenu', (e) => e.preventDefault());

function stickFor(id) { return ui.sticks.find(s => s.id === id); }
cv.addEventListener('touchstart', (e) => {
  e.preventDefault(); unlock(); ui.touchMode = true;
  for (const t of e.changedTouches) {
    const kind = t.clientX < V.w / 2 ? 'move' : 'aim';
    if (ui.sticks.some(s => s.active && s.kind === kind)) continue;
    let s = ui.sticks.find(s => s.kind === kind); if (!s) { s = { kind }; ui.sticks.push(s); }
    Object.assign(s, { id: t.identifier, active: true, ox: t.clientX, oy: t.clientY, dx: 0, dy: 0, t0: performance.now() });
    ui.showStickHint = false;
  }
}, { passive: false });
cv.addEventListener('touchmove', (e) => {
  e.preventDefault();
  for (const t of e.changedTouches) {
    const s = stickFor(t.identifier); if (!s || !s.active) continue;
    let dx = (t.clientX - s.ox) / 56, dy = (t.clientY - s.oy) / 56; const m = Math.hypot(dx, dy);
    if (m > 1) { // drag the stick origin so it follows the thumb
      s.ox += (dx / m) * (m - 1) * 56; s.oy += (dy / m) * (m - 1) * 56; dx /= m; dy /= m;
    }
    s.dx = dx; s.dy = dy;
  }
}, { passive: false });
const endTouch = (e) => {
  for (const t of e.changedTouches) {
    const s = stickFor(t.identifier); if (!s) continue;
    // quick tap on the aim side fires one shot toward the tap direction (last aim)
    if (s.kind === 'aim' && performance.now() - s.t0 < 180 && g && g.player) s.tapFire = 0.12;
    s.active = false; s.id = null;
  }
};
cv.addEventListener('touchend', endTouch); cv.addEventListener('touchcancel', endTouch);

function playerInput() {
  const p = g.player; if (!p) return null;
  let mx = 0, my = 0, aim = null, fire = false;
  if (keys.has('w') || keys.has('arrowup')) my -= 1; if (keys.has('s') || keys.has('arrowdown')) my += 1;
  if (keys.has('a') || keys.has('arrowleft')) mx -= 1; if (keys.has('d') || keys.has('arrowright')) mx += 1;
  if (mouse.seen && !ui.touchMode) {
    const sx = (p.x - V.camX) * V.zoom + V.w / 2, sy = (p.y - V.camY) * V.zoom + V.h / 2;
    aim = Math.atan2(mouse.y - sy, mouse.x - sx);
  }
  fire = mouse.down || keys.has(' ') || autoFire;
  const mv = ui.sticks.find(s => s.kind === 'move' && s.active);
  if (mv) { mx = mv.dx; my = mv.dy; }
  const am = ui.sticks.find(s => s.kind === 'aim');
  if (am && am.active) { const m = Math.hypot(am.dx, am.dy); if (m > 0.2) { aim = Math.atan2(am.dy, am.dx); fire = true; } }
  if (am && am.tapFire > 0) { am.tapFire -= 1 / 60; fire = true; }
  if (ui.touchMode && autoFire) fire = true;
  return { mx, my, aim, fire };
}

// ---------- loop ----------
let last = performance.now(), acc = 0, markT = 0, playSecT = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.1, (now - last) / 1000); last = now;
  ui.time += dt;
  if (state === 'play' || state === 'menu' || state === 'end') {
    acc += dt;
    const fixed = 1 / 60; let n = 0;
    while (acc >= fixed && n < 4) {
      const inp = state === 'play' ? playerInput() : null;
      step(g, fixed, inp); handleEvents(); acc -= fixed; n++;
      if (state === 'play') checkLiveAch();
    }
    if (n === 4) acc = 0;
    // tread marks
    markT -= dt;
    if (markT <= 0) { markT = 0.09; for (const t of g.tanks) if (t.alive && Math.hypot(t.vx, t.vy) > 60 && near(t.x, t.y, 0)) ui.marks.push({ x: t.x, y: t.y, a: t.hull, w: t.r * 0.85, life: 6 }); if (ui.marks.length > 500) ui.marks.splice(0, ui.marks.length - 500); }
    if (state === 'play') { playSecT += dt; if (playSecT > 5) { save.stats.playSecs += playSecT; playSecT = 0; writeSave(save); } }
  }
  // fx update
  for (const p of ui.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - dt * 3; p.vy *= 1 - dt * 3; p.life -= dt; }
  ui.particles = ui.particles.filter(p => p.life > 0); if (ui.particles.length > 900) ui.particles.splice(0, ui.particles.length - 900);
  for (const f of ui.floaters) { f.y -= 40 * dt; f.life -= dt; } ui.floaters = ui.floaters.filter(f => f.life > 0);
  for (const f of ui.feed) f.life -= dt; ui.feed = ui.feed.filter(f => f.life > 0);
  if (ui.killcam && state !== 'pause') { ui.killcam.life -= dt; if (ui.killcam.life <= 0) { ui.killcam = null; if (state === 'play' && g.mode === 'ffa' && g.player && !g.player.alive) endGame(); } }
  if (ui.dmg) { for (const d of ui.dmg) d.life -= dt; ui.dmg = ui.dmg.filter(d => d.life > 0); }
  if (state === 'play' && g && g.player && g.player.alive && g.zones.some(z => (g.player.x - z.x) ** 2 + (g.player.y - z.y) ** 2 < z.r * z.r)) roundStats.zoneSecs += dt;
  for (const m of ui.marks) m.life -= dt; ui.marks = ui.marks.filter(m => m.life > 0);
  if (ui.banner) ui.banner.life -= dt;
  if (ui.legendT > 0 && state === 'play' && !ui.legendWait) ui.legendT -= dt;
  // camera
  const p = g.player;
  const kc = ui.killcam && ui.killcam.k && ui.killcam.k.alive ? ui.killcam.k : null;
  if (kc) { const k = 1 - Math.exp(-dt * 4); V.camX += (kc.x - V.camX) * k; V.camY += (kc.y - V.camY) * k; }
  else if (p && (p.alive || g.mode === 'ffa')) { const k = 1 - Math.exp(-dt * 8); V.camX += (p.x - V.camX) * k; V.camY += (p.y - V.camY) * k; }
  else if (!p) { // attract mode: drift after the leader
    const lead = g.tanks.filter(t => t.alive).sort((a, b) => b.score - a.score)[0];
    if (lead) { const k = 1 - Math.exp(-dt * 1.2); V.camX += (lead.x - V.camX) * k; V.camY += (lead.y - V.camY) * k; }
  }
  const tz = p ? targetZoom() : Math.max(0.35, Math.sqrt(V.w * V.h) / 1500);
  V.zoom += (tz - V.zoom) * (1 - Math.exp(-dt * 2));
  // draw
  ctx.setTransform(V.dpr, 0, 0, V.dpr, 0, 0);
  let sx = 0, sy = 0; if (ui.shake > 0) { sx = (Math.random() - 0.5) * ui.shake; sy = (Math.random() - 0.5) * ui.shake; ui.shake = Math.max(0, ui.shake - dt * 40); }
  ctx.save(); ctx.translate(sx, sy);
  drawWorld(ctx, g, V, ui);
  ctx.restore();
  if (state !== 'menu') drawHud(ctx, g, V, ui);
}

// ---------- boot ----------
buildMenu(); show('menu'); startDemo();
requestAnimationFrame(frame);

// test hook
window.__tank = { get g() { return g; }, get state() { return state; }, save, startGame, V, ui, unlockAch };

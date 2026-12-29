// Canvas renderer for Tank Arena.io
import { CHASSIS, SHAPES, PICKUPS, TIERS, TIER_NAMES, TWISTS, tankStats, leaderboard, rankOf, dronePos } from './sim.js';
import { paintById } from './meta.js';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

const TEAM = [{ body: '#3f86ff', dark: '#1d4aa8', name: 'Blue' }, { body: '#ff4a4a', dark: '#a11d1d', name: 'Red' }];
export const TEAM_COLORS = TEAM;
const BOT_PAINTS = ['#c9a66b', '#7d8a99', '#9a6b4f', '#6f8f62', '#8a7aa8', '#b8865a', '#5f8a8b', '#a3a35c', '#a56a6a', '#6a7fa5'];
const PK_ICON = { spread: '⋔', shield: '◈', ricochet: '↯', speed: '»', repair: '+', pierce: '➹' };

function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  r = Math.round(r * k); g = Math.round(g * k); b = Math.round(b * k);
  return `rgb(${Math.min(255, r)},${Math.min(255, g)},${Math.min(255, b)})`;
}

export function tankColors(g, t) {
  if (g.mode !== 'ffa') { const tc = TEAM[t.team]; const p = t.isPlayer ? paintById(t.paint) : null; return { body: tc.body, dark: tc.dark, turret: p ? p.body : shade(tc.body, 0.8), turretDark: p ? p.dark : tc.dark, pattern: p && p.pattern }; }
  if (t.isPlayer) { const p = paintById(t.paint); return { body: p.body, dark: p.dark, turret: shade(p.body, 0.85), turretDark: p.dark, pattern: p.pattern }; }
  const c = BOT_PAINTS[t.id % BOT_PAINTS.length]; return { body: c, dark: shade(c, 0.55), turret: shade(c, 0.85), turretDark: shade(c, 0.5), pattern: null };
}

function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

export function drawTank(ctx, g, t, time, opts = {}) {
  const col = opts.colors || tankColors(g, t);
  const r = t.r, c = CHASSIS[t.chassis];
  ctx.save(); ctx.translate(t.x, t.y);
  if (t.grace > 0 && !opts.preview) ctx.globalAlpha = 0.6 + 0.3 * Math.sin(time * 18);
  // speed trail
  if (t.fx.speed > 0) { ctx.save(); ctx.rotate(Math.atan2(t.vy, t.vx)); ctx.fillStyle = 'rgba(125,255,138,0.18)'; ctx.beginPath(); ctx.moveTo(-r * 0.6, -r * 0.8); ctx.lineTo(-r * 2.6, 0); ctx.lineTo(-r * 0.6, r * 0.8); ctx.fill(); ctx.restore(); }
  // hull
  ctx.save(); ctx.rotate(t.hull);
  const L = r * 2.1, Wd = r * 1.75, tw = r * 0.46;
  // tracks
  ctx.fillStyle = '#1c1a1f'; rr(ctx, -L / 2, -Wd / 2, L, tw, tw * 0.35); ctx.fill(); rr(ctx, -L / 2, Wd / 2 - tw, L, tw, tw * 0.35); ctx.fill();
  ctx.strokeStyle = '#3a363f'; ctx.lineWidth = Math.max(1, r * 0.07);
  const tread = ((t.odo || 0) % (r * 0.4));
  ctx.beginPath();
  for (let x = -L / 2 + tread; x < L / 2; x += r * 0.4) { ctx.moveTo(x, -Wd / 2 + 2); ctx.lineTo(x, -Wd / 2 + tw - 2); ctx.moveTo(x, Wd / 2 - tw + 2); ctx.lineTo(x, Wd / 2 - 2); }
  ctx.stroke();
  // parts bolted to the hull
  const P = t.parts || {};
  if (P.turbo) { ctx.fillStyle = '#55505c'; for (const y of [-r * 0.36, r * 0.16]) { rr(ctx, -L / 2 - r * 0.26, y, r * 0.5, r * 0.22, r * 0.06); ctx.fill(); } ctx.fillStyle = 'rgba(255,150,60,0.75)'; for (const y of [-r * 0.25, r * 0.27]) { ctx.beginPath(); ctx.moveTo(-L / 2 - r * 0.26, y - r * 0.1); ctx.lineTo(-L / 2 - r * (0.6 + 0.12 * Math.sin(time * 30 + y)), y); ctx.lineTo(-L / 2 - r * 0.26, y + r * 0.1); ctx.fill(); } }
  if (P.blade) { ctx.fillStyle = '#c9a227'; ctx.strokeStyle = '#2a2025'; ctx.lineWidth = Math.max(1, r * 0.06); ctx.beginPath(); ctx.moveTo(L / 2 - r * 0.02, -Wd * 0.56); ctx.lineTo(L / 2 + r * 0.34, -Wd * 0.62); ctx.lineTo(L / 2 + r * 0.2, 0); ctx.lineTo(L / 2 + r * 0.34, Wd * 0.62); ctx.lineTo(L / 2 - r * 0.02, Wd * 0.56); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  // body
  const bw = L * 0.84, bh = Wd - tw * 1.1;
  ctx.fillStyle = col.dark; rr(ctx, -bw / 2, -bh / 2, bw, bh, r * 0.22); ctx.fill();
  ctx.fillStyle = col.body; rr(ctx, -bw / 2 + r * 0.1, -bh / 2 + r * 0.1, bw - r * 0.2, bh - r * 0.2, r * 0.16); ctx.fill();
  drawPattern(ctx, col.pattern, bw - r * 0.2, bh - r * 0.2, r, time);
  // tier rivets
  ctx.fillStyle = col.dark;
  for (let i = 0; i < t.tier; i++) { ctx.beginPath(); ctx.arc(-bw / 2 + r * 0.32 + i * r * 0.28, bh / 2 - r * 0.3, r * 0.075, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
  // turret
  ctx.save(); ctx.rotate(t.aim);
  const recoil = t.recoilT > 0 ? t.recoilT * 40 : 0;
  const twin = t.tier >= 3;
  if (P.side) { ctx.fillStyle = col.turretDark; rr(ctx, -r * 0.13, -r * 1.02, r * 0.26, r * 2.04, r * 0.06); ctx.fill(); ctx.fillStyle = '#ffb347'; ctx.fillRect(-r * 0.13, -r * 1.02, r * 0.26, r * 0.12); ctx.fillRect(-r * 0.13, r * 0.9, r * 0.26, r * 0.12); }
  if (P.tail) { ctx.fillStyle = col.turretDark; rr(ctx, -r * 1.12, -r * 0.16, r * 0.7, r * 0.32, r * 0.06); ctx.fill(); ctx.fillStyle = '#ffb347'; ctx.fillRect(-r * 1.12, -r * 0.16, r * 0.12, r * 0.32); }
  let bl = r * 1.35, bwid = r * 0.36;
  if (c.id === 'lancer') { bl = r * 1.75; bwid = r * 0.26; } else if (c.id === 'bulwark') { bl = r * 1.2; bwid = r * 0.52; } else if (c.id === 'scout') { bl = r * 1.2; bwid = r * 0.26; }
  if (P.scope) bl *= 1.28;
  const tip = t.fx.ricochet > 0 ? '#c38bff' : t.fx.pierce > 0 ? '#ff6fd8' : t.fx.spread > 0 ? '#ffb347' : P.blast ? '#ff5a2a' : null;
  const barrels = twin ? [-r * 0.32, r * 0.32] : [0];
  for (const off of barrels) {
    const rec = twin ? (((t.barrel ? 1 : -1) * off > 0) ? recoil : 0) : recoil;
    ctx.fillStyle = col.turretDark; rr(ctx, -rec, off - bwid / 2, bl, bwid, bwid * 0.25); ctx.fill();
    ctx.fillStyle = shade('#9a9aa2', 1); ctx.globalAlpha *= 1; rr(ctx, -rec + r * 0.2, off - bwid / 2 + bwid * 0.2, bl - r * 0.25, bwid * 0.6, bwid * 0.2); ctx.fillStyle = col.turret; ctx.fill();
    if (c.id === 'lancer') { ctx.fillStyle = col.turretDark; ctx.fillRect(bl * 0.55 - rec, off - bwid * 0.75, r * 0.18, bwid * 1.5); }
    if (tip) { ctx.fillStyle = tip; ctx.fillRect(bl - rec - r * 0.16, off - bwid / 2, r * 0.16, bwid); }
  }
  if (t.fx.spread > 0) { ctx.strokeStyle = 'rgba(255,179,71,0.6)'; ctx.lineWidth = 2; for (const a of [-0.24, 0.24]) { ctx.beginPath(); ctx.moveTo(r * 0.5, 0); ctx.lineTo(Math.cos(a) * bl * 0.9, Math.sin(a) * bl * 0.9); ctx.stroke(); } }
  ctx.fillStyle = col.turretDark; ctx.beginPath(); ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = col.turret; ctx.beginPath(); ctx.arc(0, 0, r * 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = col.turretDark; ctx.beginPath(); ctx.arc(-r * 0.12, 0, r * 0.14, 0, Math.PI * 2); ctx.fill();
  if (P.welder) { ctx.fillStyle = '#5fe08a'; ctx.fillRect(-r * 0.26, -r * 0.075, r * 0.52, r * 0.15); ctx.fillRect(-r * 0.075, -r * 0.26, r * 0.15, r * 0.52); }
  ctx.restore();
  if (P.magnet) { ctx.save(); ctx.rotate(t.hull); ctx.lineCap = 'butt'; ctx.lineWidth = r * 0.2; ctx.strokeStyle = '#e0362e'; ctx.beginPath(); ctx.arc(-r * 0.72, -r * 0.42, r * 0.24, Math.PI / 2, Math.PI * 1.5); ctx.stroke(); ctx.fillStyle = '#eee'; ctx.fillRect(-r * 0.72, -r * 0.76, r * 0.14, r * 0.2); ctx.fillRect(-r * 0.72, -r * 0.28, r * 0.14, r * 0.2); ctx.restore(); }
  if (P.drone) { const [dx, dy] = opts.preview ? [r * 1.05, -r * 1.15] : dronePos({ id: t.id, r, x: 0, y: 0 }, g.time); const q = opts.preview ? r * 0.34 : 9; ctx.save(); ctx.translate(dx, dy); ctx.rotate(t.droneAim || 0); ctx.fillStyle = col.turretDark; ctx.fillRect(0, -q * 0.25, q * 1.5, q * 0.5); ctx.fillStyle = col.body; ctx.strokeStyle = col.dark; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, q, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#6fd3ff'; ctx.beginPath(); ctx.arc(0, 0, q * 0.4, 0, 7); ctx.fill(); ctx.restore(); }
  // shield
  if (t.fx.shield > 0) {
    const a = 0.25 + 0.15 * Math.sin(time * 6);
    ctx.strokeStyle = `rgba(111,211,255,${0.5 + a})`; ctx.lineWidth = 3; ctx.fillStyle = `rgba(111,211,255,${a * 0.4})`;
    ctx.beginPath(); for (let i = 0; i < 6; i++) { const an = i / 6 * Math.PI * 2 + time * 0.5; const R = r * 1.55; i ? ctx.lineTo(Math.cos(an) * R, Math.sin(an) * R) : ctx.moveTo(Math.cos(an) * R, Math.sin(an) * R); } ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

function drawPattern(ctx, p, w, h, r, time) {
  if (!p) return;
  ctx.save(); ctx.beginPath(); ctx.rect(-w / 2, -h / 2, w, h); ctx.clip();
  if (p === 'stripe') { ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.fillRect(-w / 2, -r * 0.12, w, r * 0.24); }
  else if (p === 'camo') { ctx.fillStyle = 'rgba(40,45,20,0.45)'; for (const [x, y, s] of [[-0.5, -0.2, 0.3], [0.3, 0.25, 0.26], [0.1, -0.35, 0.2], [-0.2, 0.35, 0.22]]) { ctx.beginPath(); ctx.ellipse(x * w * 0.8, y * h * 0.9, s * r * 1.3, s * r, 0.6, 0, 7); ctx.fill(); } }
  else if (p === 'glow') { ctx.strokeStyle = `rgba(255,80,60,${0.5 + 0.3 * Math.sin(time * 3)})`; ctx.lineWidth = r * 0.08; ctx.strokeRect(-w / 2 + r * 0.15, -h / 2 + r * 0.15, w - r * 0.3, h - r * 0.3); }
  else if (p === 'shine') { const gr = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.45)'); gr.addColorStop(0.55, 'rgba(255,255,255,0)'); ctx.fillStyle = gr; ctx.fillRect(-w / 2, -h / 2, w, h); }
  else if (p === 'flame') { ctx.fillStyle = 'rgba(255,200,40,0.55)'; ctx.beginPath(); ctx.moveTo(w / 2, -h / 2); for (let i = 0; i <= 6; i++) { ctx.lineTo(w / 2 - (i % 2 ? r * 1.1 : r * 0.5), -h / 2 + h * i / 6); } ctx.lineTo(w / 2, h / 2); ctx.fill(); }
  else if (p === 'prism') { const cols = ['#ff5f5f', '#ffd45f', '#5fff8a', '#5fc8ff', '#c05fff']; cols.forEach((c, i) => { ctx.fillStyle = c; ctx.globalAlpha = 0.45; ctx.fillRect(-w / 2 + (w / 5) * i, -h / 2, w / 5 + 1, h); }); }
  else if (p === 'stars') { ctx.fillStyle = 'rgba(255,255,255,0.8)'; for (const [x, y] of [[-0.3, -0.2], [0.2, 0.15], [0.35, -0.3], [-0.1, 0.3], [0, -0.05]]) { ctx.beginPath(); ctx.arc(x * w, y * h, r * 0.05, 0, 7); ctx.fill(); } }
  else if (p === 'skull') { ctx.fillStyle = 'rgba(230,230,230,0.85)'; ctx.beginPath(); ctx.arc(0, -r * 0.05, r * 0.3, 0, 7); ctx.fill(); ctx.fillRect(-r * 0.18, r * 0.1, r * 0.36, r * 0.22); ctx.fillStyle = '#1a1a1a'; ctx.beginPath(); ctx.arc(-r * 0.12, -r * 0.05, r * 0.08, 0, 7); ctx.arc(r * 0.12, -r * 0.05, r * 0.08, 0, 7); ctx.fill(); }
  ctx.restore();
}

function drawShape(ctx, s) {
  const S = SHAPES[s.kind];
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.rot);
  const flash = s.hitT > 0;
  if (s.kind === 'crate') {
    const a = s.r * 1.4;
    ctx.fillStyle = flash ? '#fff' : '#6b4a2b'; rr(ctx, -a / 2, -a / 2, a, a, 3); ctx.fill();
    ctx.fillStyle = flash ? '#fff' : '#a0743f'; ctx.fillRect(-a / 2 + 3, -a / 2 + 3, a - 6, a - 6);
    ctx.strokeStyle = '#6b4a2b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-a / 2 + 3, -a / 2 + 3); ctx.lineTo(a / 2 - 3, a / 2 - 3); ctx.moveTo(a / 2 - 3, -a / 2 + 3); ctx.lineTo(-a / 2 + 3, a / 2 - 3); ctx.stroke();
  } else {
    const n = S.sides, R = s.r;
    const fill = { gem: '#42d6c8', core: '#ff7a3d', relic: '#f2c14e' }[s.kind], edge = { gem: '#1a7a72', core: '#9e3a12', relic: '#8f6a10' }[s.kind];
    ctx.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; i ? ctx.lineTo(Math.cos(a) * R, Math.sin(a) * R) : ctx.moveTo(Math.cos(a) * R, Math.sin(a) * R); } ctx.closePath();
    ctx.fillStyle = flash ? '#fff' : edge; ctx.fill();
    ctx.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; const r2 = R * 0.78; i ? ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2) : ctx.moveTo(Math.cos(a) * r2, Math.sin(a) * r2); } ctx.closePath();
    ctx.fillStyle = flash ? '#fff' : fill; ctx.fill();
    if (s.kind !== 'gem') { ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.arc(0, 0, R * 0.28, 0, 7); ctx.fill(); }
  }
  ctx.restore();
  if (s.hitT > -3 && s.hp < s.maxHp - 0.5 && s.kind !== 'crate') hpBar(ctx, s.x, s.y + s.r + 8, s.r * 1.6, s.hp / s.maxHp, '#ffd166');
}

function hpBar(ctx, x, y, w, f, col) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; rr(ctx, x - w / 2 - 1.5, y - 1.5, w + 3, 7, 3.5); ctx.fill();
  ctx.fillStyle = col; rr(ctx, x - w / 2, y, Math.max(2, w * Math.max(0, f)), 4, 2); ctx.fill();
}

export function drawWorld(ctx, g, V, ui) {
  const { w, h, zoom, camX, camY } = V, time = ui.time;
  // background
  ctx.fillStyle = '#100d12'; ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.translate(w / 2, h / 2); ctx.scale(zoom, zoom); ctx.translate(-camX, -camY);
  const vx0 = camX - w / 2 / zoom, vy0 = camY - h / 2 / zoom, vx1 = camX + w / 2 / zoom, vy1 = camY + h / 2 / zoom;
  const vis = (x, y, r) => x + r > vx0 && x - r < vx1 && y + r > vy0 && y - r < vy1;
  // arena floor
  ctx.fillStyle = '#1b161d'; ctx.fillRect(0, 0, g.W, g.H);
  if (g.mode !== 'ffa') { ctx.fillStyle = 'rgba(63,134,255,0.07)'; ctx.fillRect(0, 0, 420, g.H); ctx.fillStyle = 'rgba(255,74,74,0.07)'; ctx.fillRect(g.W - 420, 0, 420, g.H); }
  ctx.strokeStyle = '#2a2027'; ctx.lineWidth = 2;
  const gs = 80; ctx.beginPath();
  for (let x = Math.max(0, Math.floor(vx0 / gs) * gs); x <= Math.min(g.W, vx1); x += gs) { ctx.moveTo(x, Math.max(0, vy0)); ctx.lineTo(x, Math.min(g.H, vy1)); }
  for (let y = Math.max(0, Math.floor(vy0 / gs) * gs); y <= Math.min(g.H, vy1); y += gs) { ctx.moveTo(Math.max(0, vx0), y); ctx.lineTo(Math.min(g.W, vx1), y); }
  ctx.stroke();
  // tread marks
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  for (const m of ui.marks) if (vis(m.x, m.y, 10)) { ctx.save(); ctx.translate(m.x, m.y); ctx.rotate(m.a); ctx.fillRect(-3, -m.w, 6, m.w * 0.42); ctx.fillRect(-3, m.w * 0.58, 6, m.w * 0.42); ctx.restore(); }
  // border
  ctx.strokeStyle = '#7a1f2b'; ctx.lineWidth = 8; ctx.strokeRect(-4, -4, g.W + 8, g.H + 8);
  // fortress keep floor
  if (g.keep) { const k = g.keep; ctx.fillStyle = 'rgba(122,31,43,0.10)'; ctx.fillRect(k.x, k.y, k.w, k.h); ctx.strokeStyle = 'rgba(224,54,46,0.18)'; ctx.lineWidth = 2; ctx.setLineDash([18, 14]); ctx.strokeRect(k.x + 30, k.y + 30, k.w - 60, k.h - 60); ctx.setLineDash([]); }
  // canyons: a faint floor tint on the middle lane and arrows through each crossing
  if (g.ridges) { const [r0, r1] = g.ridges, T = g.ridgeT;
    ctx.fillStyle = 'rgba(122,31,43,0.07)'; ctx.fillRect(0, r0 + T, g.W, r1 - r0 - T);
    ctx.strokeStyle = 'rgba(255,200,120,0.22)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    for (const y of [r0 + T / 2, r1 + T / 2]) for (const x of g.crossings) {
      for (const d of [-1, 1]) { const yy = y + d * 70; ctx.beginPath(); ctx.moveTo(x - 26, yy - d * 18); ctx.lineTo(x, yy + d * 6); ctx.lineTo(x + 26, yy - d * 18); ctx.stroke(); } }
    ctx.lineCap = 'butt'; }
  // zones
  for (const z of g.zones) {
    const col = z.owner === 0 ? '63,134,255' : z.owner === 1 ? '255,74,74' : '220,220,220';
    ctx.fillStyle = `rgba(${col},0.10)`; ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, 7); ctx.fill();
    ctx.strokeStyle = `rgba(${col},0.6)`; ctx.lineWidth = 5; ctx.setLineDash([22, 14]); ctx.lineDashOffset = -time * 20; ctx.stroke(); ctx.setLineDash([]);
    // control ring
    const f = Math.abs(z.ctrl) / 100; ctx.strokeStyle = z.ctrl >= 0 ? 'rgba(63,134,255,0.9)' : 'rgba(255,74,74,0.9)'; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.arc(z.x, z.y, z.r + 12, -Math.PI / 2, -Math.PI / 2 + f * Math.PI * 2); ctx.stroke();
    ctx.fillStyle = `rgba(${col},0.75)`; ctx.font = 'bold 64px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('ABC'[z.id], z.x, z.y);
    if (z.contested) { ctx.font = '800 22px system-ui,sans-serif'; ctx.fillStyle = 'rgba(255,224,102,0.95)'; ctx.fillText('CONTESTED', z.x, z.y - z.r - 34); }
  }
  // salvage
  for (const s of g.salvage) if (vis(s.x, s.y, s.r)) {
    const blink = s.life < 5 && Math.sin(time * 14) > 0;
    if (blink) continue;
    ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(time * 2 + s.v);
    ctx.fillStyle = '#ffd34d'; ctx.strokeStyle = '#8a6400'; ctx.lineWidth = 2;
    ctx.beginPath(); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; const R = i % 2 ? s.r * 0.7 : s.r; i ? ctx.lineTo(Math.cos(a) * R, Math.sin(a) * R) : ctx.moveTo(R, 0); } ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  // shapes
  for (const s of g.shapes) if (vis(s.x, s.y, s.r + 10)) drawShape(ctx, s);
  // pickups
  for (const p of g.pickups) if (vis(p.x, p.y, 40)) {
    const P = PICKUPS[p.kind], y = p.y + Math.sin(p.bob) * 4;
    if (p.life < 6 && Math.sin(time * 12) > 0.3) continue;
    ctx.fillStyle = P.color + '33'; ctx.beginPath(); ctx.arc(p.x, y, p.r + 10 + Math.sin(p.bob * 1.3) * 3, 0, 7); ctx.fill();
    ctx.fillStyle = '#1a1420'; ctx.strokeStyle = P.color; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p.x, y, p.r, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = P.color; ctx.font = 'bold 22px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(PK_ICON[p.kind], p.x, y + 1);
  }
  // bullets
  for (const b of g.bullets) if (vis(b.x, b.y, b.r)) {
    const own = b.owner;
    const col = g.mode !== 'ffa' ? TEAM[own.team].body : own.isPlayer ? paintById(own.paint).body : '#ff5d5d';
    ctx.fillStyle = b.ric ? '#c38bff' : col; ctx.strokeStyle = b.pierce > 0 ? '#ff6fd8' : 'rgba(0,0,0,0.5)'; ctx.lineWidth = b.pierce > 0 ? 3 : 2;
    if (b.chassis === 'lancer') { const a = Math.atan2(b.vy, b.vx); ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(a); rr(ctx, -b.r * 2.2, -b.r * 0.6, b.r * 3.2, b.r * 1.2, b.r * 0.5); ctx.fill(); ctx.stroke(); ctx.restore(); }
    else { ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fill(); ctx.stroke(); }
  }
  // tanks
  for (const t of g.tanks) if (t.alive && vis(t.x, t.y, t.r * 2.5)) drawTank(ctx, g, t, time);
  // blocks (over tanks' shadows, under labels)
  for (const k of g.blocks) if (vis(k.x + k.w / 2, k.y + k.h / 2, Math.max(k.w, k.h))) {
    ctx.fillStyle = '#0b090c'; ctx.fillRect(k.x + 6, k.y + 8, k.w, k.h);
    ctx.fillStyle = '#3a3138'; ctx.fillRect(k.x, k.y, k.w, k.h);
    ctx.fillStyle = '#4c4049'; ctx.fillRect(k.x + 5, k.y + 5, k.w - 10, k.h - 10);
    ctx.strokeStyle = '#7a1f2b'; ctx.lineWidth = 3; ctx.strokeRect(k.x + 1.5, k.y + 1.5, k.w - 3, k.h - 3);
  }
  // labels
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  for (const t of g.tanks) if (t.alive && vis(t.x, t.y, t.r * 2.5)) {
    const st = tankStats(t);
    if (!t.isPlayer || g.mode !== 'ffa') {
      ctx.font = `600 ${Math.round(13 / Math.max(0.6, zoom))}px system-ui,sans-serif`;
      ctx.lineWidth = 3 / zoom; ctx.strokeStyle = 'rgba(0,0,0,0.75)';
      ctx.fillStyle = g.mode !== 'ffa' ? (t.team === 0 ? '#9cc3ff' : '#ff9c9c') : '#eee';
      const label = t.isPlayer ? t.name : t.name;
      ctx.strokeText(label, t.x, t.y - t.r * 1.35 - 6); ctx.fillText(label, t.x, t.y - t.r * 1.35 - 6);
    }
    if (g.bountyId === t.id) { ctx.font = `${Math.round(26 / Math.max(0.6, zoom))}px system-ui`; ctx.fillText('👑', t.x, t.y - t.r * 1.35 - 24 / Math.max(0.6, zoom)); }
    if (t.hp < st.maxHp - 0.5 || t.fx.shield > 0) {
      const f = t.hp / st.maxHp; hpBar(ctx, t.x, t.y + t.r * 1.3 + 6, t.r * 2, f, f > 0.5 ? '#6ee06e' : f > 0.25 ? '#ffd166' : '#ff5d5d');
      if (t.fx.shield > 0) hpBar(ctx, t.x, t.y + t.r * 1.3 + 14, t.r * 2, t.shieldHp / (st.maxHp * 0.8), '#6fd3ff');
    }
  }
  // particles
  for (const p of ui.particles) { if (!vis(p.x, p.y, p.s)) continue; ctx.globalAlpha = Math.max(0, p.life / p.max); ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.s * (p.grow ? 1 + (1 - p.life / p.max) * 2 : 1), 0, 7); ctx.fill(); }
  ctx.globalAlpha = 1;
  // floaters
  for (const f of ui.floaters) { ctx.globalAlpha = Math.min(1, f.life * 2); ctx.font = `800 ${Math.round(f.size / Math.max(0.6, zoom))}px system-ui,sans-serif`; ctx.fillStyle = f.c; ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.lineWidth = 3 / zoom; ctx.strokeText(f.text, f.x, f.y); ctx.fillText(f.text, f.x, f.y); }
  ctx.globalAlpha = 1;
  ctx.restore();
}

// screen rectangle the current banner covers (title + wrapped subtitle), or null
// widest the banner may be: on short screens it shares rows with the leaderboard, so wrap before it
function bannerMaxW(w, h, small) {
  const lw = small ? 150 : 200, lbBottom = 10 + 26 + (small ? 5 : 10) * (small ? 17 : 19) + 22;
  return h * 0.3 - (small ? 26 : 34) < lbBottom ? Math.max(160, Math.min(w - 28, 560, w - 2 * (lw + 24))) : Math.min(w - 28, 560);
}
function bannerLines(ctx, sub, w, small, h) {
  ctx.font = `700 ${small ? 13 : 15}px system-ui,sans-serif`;
  const lines = [], maxW = bannerMaxW(w, h, small); let cur = '';
  for (const word of sub.split(' ')) { const tryL = cur ? cur + ' ' + word : word; if (ctx.measureText(tryL).width > maxW && cur) { lines.push(cur); cur = word; } else cur = tryL; }
  if (cur) lines.push(cur);
  return lines;
}
function bannerBox(ctx, ui, w, h, small) {
  if (!ui.banner || ui.banner.life <= 0) return null;
  ctx.font = `900 ${small ? 22 : 30}px system-ui,sans-serif`; let tw = ctx.measureText(ui.banner.text).width, y0 = bannerY(ui, h), y1 = y0 + 8;
  if (ui.banner.sub) { const L = bannerLines(ctx, ui.banner.sub, w, small, h); for (const ln of L) tw = Math.max(tw, ctx.measureText(ln).width); y1 = y0 + 26 + (L.length - 1) * (small ? 17 : 19) + 8; }
  return { x0: w / 2 - tw / 2 - 8, x1: w / 2 + tw / 2 + 8, y0: y0 - (small ? 26 : 34), y1 };
}
// the part cards push the banner down when they are showing
function bannerY(ui, h) { return Math.max(h * 0.3, ui.cardsY ? ui.cardsY + 36 : 0); }
function fmt(n) { return n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e4 ? (n / 1e3).toFixed(1) + 'k' : Math.floor(n).toLocaleString(); }
export { fmt };

export function drawHud(ctx, g, V, ui) {
  const { w, h } = V, p = g.player, narrow = w < 600, short = h < 500, small = narrow || short; // short = sideways phones
  ctx.textBaseline = 'alphabetic';
  // leaderboard
  const L = leaderboard(g, small ? 5 : 10);
  const lw = small ? 150 : 200, lx = w - lw - 10, ly = 10;
  ctx.fillStyle = small ? 'rgba(12,8,12,0.85)' : 'rgba(12,8,12,0.72)'; rr(ctx, lx, ly, lw, 26 + L.length * (small ? 17 : 19) + (p && !L.includes(p) ? 20 : 0), 8); ctx.fill();
  ctx.fillStyle = '#ff8a8a'; ctx.font = `800 ${small ? 12 : 13}px system-ui,sans-serif`; ctx.textAlign = 'center'; ctx.fillText('LEADERBOARD', lx + lw / 2, ly + 18);
  ctx.font = `600 ${small ? 11 : 13}px system-ui,sans-serif`;
  const row = (t, i, y) => {
    ctx.textAlign = 'left'; ctx.fillStyle = t.isPlayer ? '#ffe066' : g.mode !== 'ffa' ? (t.team === 0 ? '#9cc3ff' : '#ff9c9c') : '#ddd';
    const nm = (i + 1) + '. ' + (g.bountyId === t.id ? '👑' : '') + t.name;
    ctx.fillText(nm.length > (small ? 14 : 18) ? nm.slice(0, small ? 13 : 17) + '…' : nm, lx + 8, y);
    ctx.textAlign = 'right'; ctx.fillText(fmt(t.score), lx + lw - 8, y);
  };
  L.forEach((t, i) => row(t, i, ly + 38 + i * (small ? 17 : 19)));
  if (p && !L.includes(p)) row(p, rankOf(g, p) - 1, ly + 38 + L.length * (small ? 17 : 19) + 4);

  // minimap
  const ms = short && !narrow ? 76 : small ? 92 : 140, mh = ms * g.H / g.W;
  const hdr = narrow && g.mode !== 'ffa' ? 48 : 0; // the team score box drops under the buttons only on narrow screens
  const mx = small ? 10 : w - ms - 10, my = small ? 58 + hdr : h - mh - 10;
  ui.hudRects = { lb: [lx, ly, lx + lw, ly + 26 + L.length * (small ? 17 : 19) + (p && !L.includes(p) ? 20 : 0)], mm: [mx, my, mx + ms, my + mh] }; // for layout tests
  ctx.fillStyle = 'rgba(12,8,12,0.65)'; ctx.fillRect(mx, my, ms, mh); ctx.strokeStyle = '#7a1f2b'; ctx.lineWidth = 2; ctx.strokeRect(mx, my, ms, mh);
  const sx = ms / g.W, sy = mh / g.H;
  ctx.fillStyle = '#7d6b77'; for (const k of g.blocks) ctx.fillRect(mx + k.x * sx, my + k.y * sy, Math.max(2, k.w * sx), Math.max(2, k.h * sy));
  for (const z of g.zones) { ctx.fillStyle = z.owner === 0 ? 'rgba(63,134,255,0.6)' : z.owner === 1 ? 'rgba(255,74,74,0.6)' : 'rgba(200,200,200,0.4)'; ctx.beginPath(); ctx.arc(mx + z.x * sx, my + z.y * sy, z.r * sx, 0, 7); ctx.fill(); }
  for (const t of g.tanks) {
    if (!t.alive) continue;
    if (g.mode !== 'ffa') { if (t.team !== (p ? p.team : 0) && !t.isPlayer) { ctx.fillStyle = '#ff5d5d'; } else ctx.fillStyle = '#7fb0ff'; }
    else ctx.fillStyle = g.bountyId === t.id ? '#ffd34d' : 'rgba(255,120,120,0.8)';
    if (t.isPlayer) continue;
    ctx.fillRect(mx + t.x * sx - 1.5, my + t.y * sy - 1.5, 3, 3);
  }
  if (p && p.alive) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(mx + p.x * sx, my + p.y * sy, 3.5, 0, 7); ctx.fill(); }
  // view rectangle
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1;
  ctx.strokeRect(mx + (V.camX - w / 2 / V.zoom) * sx, my + (V.camY - h / 2 / V.zoom) * sy, w / V.zoom * sx, h / V.zoom * sy);

  if (!p) return;
  // zone pointers: an arrow at the screen edge for each zone out of view, '!' when enemies are contesting it
  const placed = [];
  for (const z of g.zones) {
    const zx = (z.x - V.camX) * V.zoom + w / 2, zy = (z.y - V.camY) * V.zoom + h / 2, rz = z.r * V.zoom;
    if (zx > -rz && zx < w + rz && zy > -rz && zy < h + rz) continue;
    const m = 34, top = small ? 110 : 60, ex = clamp(zx, m, w - m);
    // keep clear of the leaderboard (top right) and the minimap (bottom right on desktop)
    const right = ex > w - (small ? 170 : 220), lo = right ? (small ? 140 : 250) : top, hi = h - (right && !small ? 170 : small ? 120 : 110);
    let ey = clamp(zy, lo, hi);
    // two zones in the same direction would stack: nudge the later pointer along the edge
    for (let k = 0; k < 4 && placed.some(([px, py]) => Math.abs(px - ex) < 60 && Math.abs(py - ey) < 44); k++) ey = ey + 46 > hi ? ey - 46 : ey + 46;
    placed.push([ex, ey]);
    const a = Math.atan2(zy - ey, zx - ex);
    const col = z.owner === 0 ? '#5c9bff' : z.owner === 1 ? '#ff5a5a' : '#ddd';
    ctx.save(); ctx.translate(ex, ey); ctx.rotate(a); ctx.fillStyle = col; ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-8, -10); ctx.lineTo(-4, 0); ctx.lineTo(-8, 10); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.restore();
    { const dist = Math.round(Math.hypot(z.x - p.x, z.y - p.y) / 10), lx2 = ex - Math.cos(a) * 30, ly2 = ey - Math.sin(a) * 30 + 4;
      ctx.font = '800 11px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.strokeStyle = 'rgba(0,0,0,0.8)'; ctx.lineWidth = 3; ctx.fillStyle = col;
      const lab = 'ABC'[z.id] + ' ' + dist + 'm'; ctx.strokeText(lab, lx2, ly2); ctx.fillText(lab, lx2, ly2); }
    if (z.contested) { ctx.font = '900 14px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffd34d'; ctx.strokeStyle = 'rgba(0,0,0,0.8)'; ctx.lineWidth = 3; ctx.strokeText('!', ex - Math.cos(a) * 18, ey - Math.sin(a) * 18 + 5); ctx.fillText('!', ex - Math.cos(a) * 18, ey - Math.sin(a) * 18 + 5); }
  }
  // killcam label over whoever destroyed you
  if (ui.killcam && !p.alive) {
    const k = ui.killcam.k, name = k ? k.name : null;
    ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(0,0,0,0.8)'; ctx.lineWidth = 4;
    ctx.font = `900 ${small ? 20 : 26}px system-ui,sans-serif`; ctx.fillStyle = '#ff5d5d';
    const t1 = name ? `Destroyed by ${name}` : 'Destroyed'; ctx.strokeText(t1, w / 2, small ? 150 : 110); ctx.fillText(t1, w / 2, small ? 150 : 110);
    if (k) { ctx.font = `700 ${small ? 12 : 14}px system-ui,sans-serif`; ctx.fillStyle = '#ffd0c0'; const t2 = `${TIER_NAMES[k.tier]} ${CHASSIS[k.chassis].name} · ${fmt(k.score)} points`; ctx.strokeText(t2, w / 2, (small ? 150 : 110) + 22); ctx.fillText(t2, w / 2, (small ? 150 : 110) + 22);
      if (k.alive) { const kx = (k.x - V.camX) * V.zoom + w / 2, ky = (k.y - V.camY) * V.zoom + h / 2 - k.r * V.zoom - 34; ctx.fillStyle = '#ff5d5d'; ctx.beginPath(); ctx.moveTo(kx - 10, ky - 12); ctx.lineTo(kx + 10, ky - 12); ctx.lineTo(kx, ky); ctx.closePath(); ctx.fill(); } }
  }
  // first-run legend: what the shapes are worth and what the gold arrow means
  ui.legendWait = small && ui.cardsY > 0; ui.legendRect = null; // on phones the part cards take its place
  { const b0 = bannerBox(ctx, ui, w, h, small); ui.bbRect = b0 ? [b0.x0, b0.y0, b0.x1, b0.y1] : null; }
  if (ui.legendT > 0 && p.alive && !ui.legendWait) {
    // short screens (sideways phones): a compact card under the leaderboard, same width, so the banner (which wraps clear of that column) never meets it
    const top = short ? 28 : 40, rowH = short ? 19 : small ? 26 : 29;
    const lw = short ? 150 : small ? 168 : 200, lh = top + 4 * rowH + (short ? 22 : 38), lx = short ? w - lw - 10 : 10;
    let ly = short ? Math.round((ui.hudRects ? ui.hudRects.lb[3] : 141) + 10) : small ? 190 : Math.round(h / 2 - lh / 2);
    if (short && ly + lh > h - 84) { ui.legendWait = true; ly = -1; } // never down into the score bar
    // never under the banner: if one is showing and they would overlap, drop the legend below it, or wait if there is no room
    const bb = bannerBox(ctx, ui, w, h, small);
    if (ui.touchMode && ui.showStickHint && h < 500) { ui.legendWait = true; ly = -1; }
    if (ly >= 0 && bb && lx < bb.x1 && lx + lw > bb.x0 && ly < bb.y1 && ly + lh > bb.y0) { ly = Math.round(bb.y1 + 12); if (ly + lh > h - (short ? 84 : small ? 200 : 10)) { ui.legendWait = true; ly = -1; } }
    if (ly >= 0) {
    ui.legendRect = { x0: lx, y0: ly, x1: lx + lw, y1: ly + lh };
    const al = Math.min(1, ui.legendT / 1.5);
    ctx.globalAlpha = al; ctx.fillStyle = 'rgba(12,8,12,0.82)'; rr(ctx, lx, ly, lw, lh, 10); ctx.fill(); ctx.strokeStyle = '#4a1820'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.textAlign = 'left'; ctx.font = `800 ${small ? 11 : 12}px system-ui,sans-serif`; ctx.fillStyle = '#ff8a8a'; ctx.fillText('SHOOT FOR POINTS', lx + 10, ly + (short ? 15 : 18));
    const rows = [['crate', 'Crate', '10'], ['gem', 'Gem', '25'], ['core', 'Core', '130'], ['relic', 'Relic (tough)', '800']];
    rows.forEach(([kind, label, pts], i) => { const y = ly + top + i * rowH;
      drawShape(ctx, { kind, x: lx + 22, y, rot: 0, r: Math.min(short ? 9 : 12, SHAPES[kind].r * 0.6), hitT: -10, hp: 1, maxHp: 1 });
      ctx.font = `700 ${small ? 11 : 12}px system-ui,sans-serif`; ctx.fillStyle = '#eee'; ctx.textAlign = 'left'; ctx.fillText(label, lx + 42, y + 4); ctx.textAlign = 'right'; ctx.fillStyle = '#ffe066'; ctx.fillText(pts, lx + lw - 10, y + 4); });
    const by2 = ly + top + 4 * rowH;
    ctx.fillStyle = '#ffd34d'; ctx.beginPath(); ctx.moveTo(lx + 30, by2 - 2); ctx.lineTo(lx + 14, by2 - 10); ctx.lineTo(lx + 18, by2 - 2); ctx.lineTo(lx + 14, by2 + 6); ctx.closePath(); ctx.fill();
    ctx.textAlign = 'left'; ctx.font = `700 ${small ? 11 : 12}px system-ui,sans-serif`; ctx.fillStyle = '#eee'; ctx.fillText(short ? 'Gold arrow: bounty' : 'Gold arrow: the bounty', lx + 42, by2 + 2);
    ctx.fillStyle = '#b9a3a8'; ctx.font = `600 ${small ? 10 : 11}px system-ui,sans-serif`; if (short) ctx.fillText('top tank, big bonus', lx + 42, by2 + 15); else { ctx.fillText('top tank, big bonus if you', lx + 42, by2 + 17); ctx.fillText('destroy it', lx + 42, by2 + 30); }
    ctx.globalAlpha = 1;
    }
  }
  // damage direction: a red arc around your tank pointing at whoever just hit you
  if (ui.dmg && ui.dmg.length && p.alive) {
    const px = (p.x - V.camX) * V.zoom + w / 2, py = (p.y - V.camY) * V.zoom + h / 2, R0 = p.r * V.zoom + 46;
    for (const d of ui.dmg) { ctx.strokeStyle = `rgba(255,60,50,${Math.min(1, d.life) * 0.85})`; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(px, py, R0, d.a - 0.32, d.a + 0.32); ctx.stroke(); }
    ctx.lineCap = 'butt';
  }
  // score + tier bar
  const bw = Math.min(small ? w - 40 : 420, 420), bx = w / 2 - bw / 2, by = small ? h - 54 : h - 62;
  const next = TIERS[p.tier + 1], prev = TIERS[p.tier];
  const f = next ? (p.score - prev) / (next - prev) : 1;
  ctx.fillStyle = 'rgba(12,8,12,0.7)'; rr(ctx, bx, by, bw, 20, 10); ctx.fill();
  const gr = ctx.createLinearGradient(bx, 0, bx + bw, 0); gr.addColorStop(0, '#a87412'); gr.addColorStop(1, '#ffd34d');
  ctx.fillStyle = gr; rr(ctx, bx + 2, by + 2, Math.max(16, (bw - 4) * f), 16, 8); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = '700 12px system-ui,sans-serif'; ctx.textAlign = 'center';
  ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(0,0,0,0.75)'; ctx.lineWidth = 3; ctx.lineJoin = 'round'; { const tx = `${TIER_NAMES[p.tier]} ${CHASSIS[p.chassis].name}  ·  ${next ? fmt(next) + ' grows to ' + TIER_NAMES[p.tier + 1] : 'heaviest hull'}`; ctx.strokeText(tx, w / 2, by + 14.5); } ctx.fillText(`${TIER_NAMES[p.tier]} ${CHASSIS[p.chassis].name}  ·  ${next ? fmt(next) + ' grows to ' + TIER_NAMES[p.tier + 1] : 'heaviest hull'}`, w / 2, by + 14.5);
  // armour (health) bar under the hull bar, so the two never get confused
  if (p.alive) { const st = tankStats(p), hf = Math.max(0, p.hp / st.maxHp), ay = by + 24;
    ctx.fillStyle = 'rgba(12,8,12,0.7)'; rr(ctx, bx, ay, bw, 12, 6); ctx.fill();
    ctx.fillStyle = hf > 0.5 ? '#5fd36a' : hf > 0.25 ? '#ffc44d' : '#ff4d4d'; rr(ctx, bx + 2, ay + 2, Math.max(8, (bw - 4) * hf), 8, 4); ctx.fill();
    if (p.fx.shield > 0 && p.shieldHp > 0) { ctx.fillStyle = 'rgba(120,200,255,0.85)'; rr(ctx, bx + 2, ay + 2, Math.max(6, (bw - 4) * Math.min(1, p.shieldHp / st.maxHp)), 3, 2); ctx.fill(); }
    ctx.font = '800 9px system-ui,sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#ddd'; ctx.fillText('ARMOUR', bx + 6, ay + 9.5); ctx.textAlign = 'center'; }
  ctx.font = `800 ${small ? 18 : 22}px system-ui,sans-serif`; ctx.fillStyle = '#ffe066';
  ctx.fillText(`${fmt(p.score)}`, w / 2, by - 10);
  // active effects
  const fx = Object.entries(p.fx).filter(([, v]) => v > 0);
  fx.forEach(([k, v], i) => {
    const x = w / 2 + (i - (fx.length - 1) / 2) * 92, y = by - (small ? 52 : 56);
    ctx.fillStyle = 'rgba(12,8,12,0.7)'; rr(ctx, x - 42, y, 84, 22, 11); ctx.fill();
    ctx.fillStyle = PICKUPS[k].color; rr(ctx, x - 40, y + 2, 80 * (v / PICKUPS[k].dur), 18, 9); ctx.globalAlpha = 0.35; ctx.fill(); ctx.globalAlpha = 1;
    ctx.fillStyle = '#fff'; ctx.font = '700 11px system-ui,sans-serif'; ctx.fillText(`${PK_ICON[k]} ${PICKUPS[k].name}`, x, y + 15);
  });

  if (g.twist) {
    const tx = small ? 10 + 60 : w / 2, ty = small ? 58 + mh + 14 : 22;
    ctx.font = '800 12px system-ui,sans-serif'; ctx.textAlign = small ? 'left' : 'center'; ctx.fillStyle = '#ffcf70';
    ctx.fillText('★ DAILY · ' + TWISTS[g.twist].name.toUpperCase(), small ? 10 : tx, ty);
  }
  // mode header
  if (g.mode !== 'ffa') {
    const left = Math.max(0, g.roundLen - g.time), mm = Math.floor(left / 60), ss = Math.floor(left % 60);
    const top = narrow ? 56 : 8, cy = top + (narrow ? 16 : 18);
    const hx = narrow ? 10 + 95 : w / 2;
    ctx.save(); ctx.translate(hx - w / 2, 0);
    ctx.fillStyle = 'rgba(12,8,12,0.7)'; rr(ctx, w / 2 - 95, top, 190, 40, 10); ctx.fill();
    ctx.font = '800 20px system-ui,sans-serif'; ctx.textAlign = 'right'; ctx.fillStyle = '#7fb0ff'; ctx.fillText(Math.floor(g.teamScore[0]), w / 2 - 34, cy + 9);
    ctx.textAlign = 'left'; ctx.fillStyle = '#ff7f7f'; ctx.fillText(Math.floor(g.teamScore[1]), w / 2 + 34, cy + 9);
    ctx.textAlign = 'center'; ctx.font = '700 12px system-ui,sans-serif'; ctx.fillStyle = left < 30 ? '#ff7f7f' : '#ccc'; ctx.fillText(`${mm}:${String(ss).padStart(2, '0')}`, w / 2, cy + 2);
    ctx.fillStyle = '#999'; ctx.font = '600 10px system-ui,sans-serif'; ctx.fillText(`to ${g.target}`, w / 2, cy + 15);
    if (p) { const mine = p.team === 0; ctx.font = '800 9px system-ui,sans-serif'; ctx.fillStyle = mine ? '#7fb0ff' : '#ff7f7f'; ctx.fillText('YOU', mine ? w / 2 - 52 : w / 2 + 52, cy + 19); }
    ctx.restore();
  }
  // kill feed
  ctx.textAlign = small ? 'left' : 'left'; ctx.font = '600 12px system-ui,sans-serif';
  const kx = 10, ky = small ? 58 + hdr + mh + 18 + (g.twist ? 16 : 0) : 64;
  if (!(narrow && (ui.cardsY > 0 || ui.legendRect))) ui.feed.slice(-4).forEach((k, i) => { ctx.globalAlpha = Math.min(1, k.life); ctx.fillStyle = k.me ? '#ffe066' : '#ddd'; ctx.fillText(k.text, kx, ky + i * 16); });
  ctx.globalAlpha = 1;
  // bounty arrow
  const bt = g.tanks.find(t => t.id === g.bountyId);
  if (bt && bt !== p && p.alive) {
    const sx2 = (bt.x - V.camX) * V.zoom + w / 2, sy2 = (bt.y - V.camY) * V.zoom + h / 2;
    if (sx2 < 0 || sx2 > w || sy2 < 0 || sy2 > h) {
      const a = Math.atan2(sy2 - h / 2, sx2 - w / 2), R = Math.min(w, h) / 2 - 40;
      const ax = w / 2 + Math.cos(a) * R, ay = h / 2 + Math.sin(a) * R;
      ctx.save(); ctx.translate(ax, ay); ctx.rotate(a); ctx.fillStyle = '#ffd34d'; ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-8, -9); ctx.lineTo(-8, 9); ctx.fill(); ctx.restore();
      ctx.font = '700 11px system-ui'; ctx.fillStyle = '#ffd34d'; ctx.textAlign = 'center'; ctx.fillText('BOUNTY', ax - Math.cos(a) * 40, ay - Math.sin(a) * 30 + 4);
    }
  }
  // banner (bannerBox below measures the same layout)
  if (ui.banner && ui.banner.life > 0) {
    ctx.globalAlpha = Math.min(1, ui.banner.life * 1.5);
    ctx.font = `900 ${small ? 22 : 30}px system-ui,sans-serif`; ctx.textAlign = 'center';
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(0,0,0,0.8)'; const by0 = bannerY(ui, h); ctx.strokeText(ui.banner.text, w / 2, by0); ctx.fillStyle = ui.banner.c || '#ffe066'; ctx.fillText(ui.banner.text, w / 2, by0);
    if (ui.banner.sub) {
      const lines = bannerLines(ctx, ui.banner.sub, w, small, h); ctx.lineWidth = 4;
      lines.forEach((ln, i) => { const y = bannerY(ui, h) + 26 + i * (small ? 17 : 19); ctx.strokeText(ln, w / 2, y); ctx.fillStyle = '#eee'; ctx.fillText(ln, w / 2, y); });
    }
    ctx.globalAlpha = 1;
  }
  // respawn countdown
  if (!p.alive && g.mode !== 'ffa' && !g.over) {
    ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(0, h * 0.42, w, 60); ctx.fillStyle = '#fff'; ctx.font = '800 22px system-ui'; ctx.textAlign = 'center'; ctx.fillText(`Respawning in ${Math.ceil(Math.max(0, p.respawnT))}…`, w / 2, h * 0.42 + 38);
  }
  // touch sticks
  for (const s of ui.sticks) {
    if (!s.active) continue;
    ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(s.ox, s.oy, 56, 0, 7); ctx.stroke();
    ctx.fillStyle = s.kind === 'aim' ? 'rgba(255,100,90,0.45)' : 'rgba(255,255,255,0.3)'; ctx.beginPath(); ctx.arc(s.ox + s.dx * 56, s.oy + s.dy * 56, 26, 0, 7); ctx.fill();
  }
  if (ui.touchMode && ui.sticks.every(s => !s.active) && ui.showStickHint) {
    ctx.globalAlpha = 0.35; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(90, h - 150, 50, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(w - 90, h - 150, 50, 0, 7); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = '700 12px system-ui'; ctx.textAlign = 'center'; ctx.fillText('MOVE', 90, h - 146); ctx.fillText('AIM + FIRE', w - 90, h - 146); ctx.globalAlpha = 1;
  }
}

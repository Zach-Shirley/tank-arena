// Proxy player: the player's tank is driven by the bot brain at a given skill; measures first-life length and peak score.
import { createGame, step, SKILLS } from '../src/sim.js';
const [diff='normal', lvl='1', runs='6', chassis='striker'] = process.argv.slice(2);
const res = []; const FL = { esc: 0, caught: 0 };
for (let r = 0; r < +runs; r++) {
  const g = createGame({ mode: 'ffa', diff, seed: 1000 + r * 31, chassis, twist: process.env.TWIST, map: process.env.MAP });
  const p = g.player; const donor = g.tanks.find(t => t.bot);
  p.bot = { ...structuredClone({ ...donor.bot, target: null, threat: null, goal: null, shape: null, seen: {}, seenAt: {}, ignore: {} }), skill: SKILLS[+lvl], aggr: SKILLS[+lvl].aggr };
  p.isPlayer = false;
  let peak = 0, kills = 0, t = 0; const cap = +(process.env.CAP || 300);
  let flStart = -1;
  while (t < cap) { step(g, 1/60, null); t += 1/60; for (const e of g.events) if (e.type === 'kill' && e.killer === p) kills++; g.events.length = 0; peak = Math.max(peak, p.score);
    const fl = p.alive && p.bot.mode === 'flee';
    if (fl && flStart < 0) flStart = t;
    if (!fl && flStart >= 0) { if (t - flStart > 1.5) { if (p.alive) FL.esc++; else FL.caught++; } flStart = -1; }
    if (!p.alive) break; }
  res.push({ life: Math.round(t), peak: Math.round(peak), kills, tier: p.tier });
}
const avg = k => (res.reduce((a, b) => a + b[k], 0) / res.length).toFixed(0);
console.log(`${diff} skill${lvl} ${chassis}: long flees escaped ${FL.esc}/${FL.esc + FL.caught}, life ${avg('life')}s, peak ${avg('peak')}, kills ${avg('kills')} |`, res.map(r => r.life + 's/' + r.peak).join(' '));

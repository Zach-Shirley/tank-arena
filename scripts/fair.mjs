// Team fairness sweep: node scripts/fair.mjs <teams|zones> <diff> <seeds> [secs]
import { createGame, step } from '../src/sim.js';
const [mode = 'teams', diff = 'normal', seeds = '10', secs = '300'] = process.argv.slice(2);
let w = [0, 0, 0], margin = [];
for (let s = 1; s <= +seeds; s++) {
  const g = createGame({ mode, diff, seed: s * 104729 + (+process.env.SEED0 || 0), noPlayer: true, map: process.env.MAP });
  if (process.env.REV) g.tanks.reverse();
  for (let i = 0; i < +secs * 60 && !g.over; i++) { step(g, 1 / 60, null); g.events.length = 0; }
  const sc = g.teamScore.map(Math.floor); const r = g.result ? g.result.winner : (sc[0] === sc[1] ? -1 : sc[0] > sc[1] ? 0 : 1);
  w[r === -1 ? 2 : r]++; margin.push(sc[0] - sc[1]);
  console.log(`seed ${s}: blue ${sc[0]} red ${sc[1]} ${g.time.toFixed(0)}s blocks ${g.blocks.length}`);
}
console.log(`${mode}/${diff}: blue wins ${w[0]}, red wins ${w[1]}, draws ${w[2]}, mean margin ${(margin.reduce((a, b) => a + b, 0) / margin.length).toFixed(1)}`);

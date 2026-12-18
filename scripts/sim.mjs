// Headless balance sim: bots only. node scripts/sim.mjs [mode] [diff] [secs] [seeds]
import { createGame, step, CHASSIS_IDS, tierFor } from '../src/sim.js';
const [mode='ffa', diff='normal', secs='180', seeds='3'] = process.argv.slice(2);
const agg = { kills:{}, deaths:{}, score:{}, life:{}, n:{} , skillK:[0,0,0], skillD:[0,0,0]};
for (const c of CHASSIS_IDS) { agg.kills[c]=0; agg.deaths[c]=0; agg.score[c]=0; agg.n[c]=0; }
let moveN=0, stillN=0, ricHits=0, bankAims=0, fleeN=0, fleeEsc=0, fleeDie=0, stepMs=[], totalKills=0, shapes=0, pickups=0, maxTier=0, ric=0, bounty=0, caps=0, flee=0, modeCount={};
for (let s=1; s<=+seeds; s++) {
  const g = createGame({ mode, diff, seed: s*7919 + (+process.env.SEED0 || 0), noPlayer: true, map: process.env.MAP, twist: process.env.TWIST });
  const dt=1/60;
  for (let i=0;i<secs*60;i++) {
    const t0=performance.now(); step(g, dt, null); stepMs.push(performance.now()-t0);
    for (const e of g.events) {
      if (e.type==='kill') { totalKills++; if (e.killer){ agg.kills[e.killer.chassis]++; agg.skillK[e.killer.bot.skill.lvl]++;} agg.deaths[e.t.chassis]++; agg.skillD[e.t.bot.skill.lvl]++; agg.score[e.t.chassis]+=e.t.score; agg.n[e.t.chassis]++; if(e.ric) ric++; if(e.bounty) bounty++; }
      if (e.type==='hit' && e.ric) ricHits++; if (e.type==='shape') shapes++; if (e.type==='pickup') pickups++; if (e.type==='capture') caps++;
    }
    g.events.length=0;
    for (const t of g.tanks) { const was = t._fl; const now = t.alive && t.bot.mode === 'flee'; if (now && !was) fleeN++; if (was && !now) { if (t.alive) fleeEsc++; else fleeDie++; } t._fl = now; }
    if (i%60===0) for (const t of g.tanks) { if (t.alive && t._px!=null && ['farm','pickup','zone','wander','salvage'].includes(t.bot.mode)) { moveN++; if (Math.hypot(t.x-t._px,t.y-t._py)<25) stillN++; } t._px=t.alive?t.x:null; t._py=t.y; }
    if (i%60===0) for (const t of g.tanks) { if (t.alive){ maxTier=Math.max(maxTier,t.tier); modeCount[t.bot.mode]=(modeCount[t.bot.mode]||0)+1; } }
    if (i === secs*60-1 || g.over) bankAims += g.bankAims || 0;
    if (g.over) { console.log('round over', g.time.toFixed(0)+'s', JSON.stringify(g.result)); break; }
  }
  if (mode!=='ffa') console.log('team score', g.teamScore.map(Math.floor), 'kills', g.teamKills);
}
stepMs.sort((a,b)=>a-b);
const mins = secs*seeds/60;
console.log(`${mode}/${diff}: kills/min ${(totalKills/mins).toFixed(1)}, shapes/min ${(shapes/mins).toFixed(0)}, pickups/min ${(pickups/mins).toFixed(1)}, ricochet kills ${ric}, bounty kills ${bounty}, captures ${caps}, max tier ${maxTier}`);
console.log(`bank-shot aim frames ${bankAims}, ricochet hits ${ricHits}`);
console.log(`flee episodes ${fleeN}, escaped ${fleeEsc}, caught ${fleeDie} (escape rate ${(100*fleeEsc/Math.max(1,fleeEsc+fleeDie)).toFixed(0)}%)`);
console.log('step ms p50', stepMs[stepMs.length>>1].toFixed(2), 'p95', stepMs[Math.floor(stepMs.length*.95)].toFixed(2));
for (const c of CHASSIS_IDS) console.log(c.padEnd(8), 'K', agg.kills[c], 'D', agg.deaths[c], 'K/D', (agg.kills[c]/Math.max(1,agg.deaths[c])).toFixed(2), 'avg score at death', Math.round(agg.score[c]/Math.max(1,agg.n[c])));
console.log('by skill K/D', agg.skillK.map((k,i)=>(k/Math.max(1,agg.skillD[i])).toFixed(2)).join(' / '));
const tot=Object.values(modeCount).reduce((a,b)=>a+b,0); console.log('bot modes', Object.entries(modeCount).map(([k,v])=>k+' '+(100*v/tot).toFixed(0)+'%').join(', '));
console.log(`stalled travel-seconds ${(100*stillN/Math.max(1,moveN)).toFixed(1)}% of ${moveN}`);

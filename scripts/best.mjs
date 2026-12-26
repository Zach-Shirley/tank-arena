// Checks how a run's score is kept: finished, quit from pause, and a Daily.
import assert from 'node:assert/strict';
import { defaultSave, recordRun } from '../src/meta.js';
const run = (o) => ({ mode: 'ffa', diff: 'normal', dailyKey: null, twist: null, score: 0, kills: 0, topRank: 9, ended: false, ...o });
let n = 0; const check = (name, fn) => { fn(); n++; console.log('ok', name); };

check('leaving free-for-all keeps a new best', () => { const s = defaultSave(); assert.equal(recordRun(s, run({ score: 900.7 })), true); assert.equal(s.best['ffa:normal'], 900); });
check('leaving with a lower score changes nothing', () => { const s = defaultSave(); s.best['ffa:normal'] = 1000; assert.equal(recordRun(s, run({ score: 900 })), false); assert.equal(s.best['ffa:normal'], 1000); });
check('leaving a Daily keeps its best and logs it', () => {
  const s = defaultSave(), d = { dailyKey: '2026-12-25', twist: 'storm' };
  recordRun(s, run({ ...d, score: 500, kills: 3, topRank: 4 })); recordRun(s, run({ ...d, score: 300, kills: 1, topRank: 6, ended: true }));
  assert.equal(s.daily.best, 500); assert.equal(s.best['daily:2026-12-25'], 500); assert.equal(s.best['ffa:normal'], undefined);
  assert.deepEqual(s.dailyLog, [{ date: '2026-12-25', twist: 'storm', best: 500, rank: 4, kills: 3, plays: 2 }]);
});
check('leaving a Daily before scoring is not logged', () => { const s = defaultSave(); recordRun(s, run({ dailyKey: '2026-12-25', twist: 'storm' })); assert.equal(s.dailyLog.length, 0); });
check('an unfinished team round does not count, a finished one does', () => {
  const s = defaultSave(); recordRun(s, run({ mode: 'teams', score: 700 })); assert.equal(s.best['teams:normal'], undefined);
  recordRun(s, run({ mode: 'teams', score: 700, ended: true })); assert.equal(s.best['teams:normal'], 700);
});
console.log(`${n} passed`);

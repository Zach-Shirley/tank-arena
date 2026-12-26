// Saves, achievements and paints. Storage keys are prefixed with the game id.
export const KEY = 'tank-arena.save';

export const PAINTS = [
  { id: 'sand',     name: 'Sand',      body: '#c9a66b', dark: '#8a6d3e', ach: null },
  { id: 'slate',    name: 'Slate',     body: '#7d8a99', dark: '#4b5562', ach: null },
  { id: 'ember',    name: 'Ember',     body: '#e2683c', dark: '#9c3b1b', ach: 'firstBlood' },
  { id: 'rust',     name: 'Rust',      body: '#a85a32', dark: '#6b3418', ach: 'scrapper' },
  { id: 'steel',    name: 'Steel',     body: '#a9b4bf', dark: '#5f6b77', ach: 'heavy' },
  { id: 'olive',    name: 'Olive Camo',body: '#7a8450', dark: '#4a5230', ach: 'survivor', pattern: 'camo' },
  { id: 'crimson',  name: 'Crimson',   body: '#b3202a', dark: '#6d0f15', ach: 'rampage', pattern: 'stripe' },
  { id: 'gold',     name: 'Gold',      body: '#e8c14a', dark: '#9a7a18', ach: 'topGun' },
  { id: 'obsidian', name: 'Obsidian',  body: '#2a2630', dark: '#121016', ach: 'juggernaut', pattern: 'glow' },
  { id: 'chrome',   name: 'Chrome',    body: '#d8dee6', dark: '#8790a0', ach: 'ricochet', pattern: 'shine' },
  { id: 'glacier',  name: 'Glacier',   body: '#8fd3f0', dark: '#3f8fb3', ach: 'untouchable' },
  { id: 'neon',     name: 'Neon',      body: '#5cff8f', dark: '#1f9e4b', ach: 'collector', pattern: 'glow' },
  { id: 'royal',    name: 'Royal',     body: '#6a4cc9', dark: '#3a2480', ach: 'zoneCaptain', pattern: 'stripe' },
  { id: 'cobalt',   name: 'Cobalt',    body: '#3a6fd8', dark: '#1d3d85', ach: 'teamPlayer' },
  { id: 'inferno',  name: 'Inferno',   body: '#ff4d1f', dark: '#8f1a00', ach: 'hardTop3', pattern: 'flame' },
  { id: 'jade',     name: 'Jade',      body: '#2fae8a', dark: '#16654f', ach: 'relic' },
  { id: 'prism',    name: 'Prism',     body: '#ff7ad9', dark: '#8a2f7a', ach: 'versatile', pattern: 'prism' },
  { id: 'midnight', name: 'Midnight',  body: '#26345c', dark: '#111a33', ach: 'veteran', pattern: 'stars' },
  { id: 'bronze',   name: 'Bronze',    body: '#b9824a', dark: '#6e4620', ach: 'salvager', pattern: 'shine' },
  { id: 'sunrise',  name: 'Sunrise',   body: '#ff9a3c', dark: '#a8431a', ach: 'daily', pattern: 'stripe' },
  { id: 'aurora',   name: 'Aurora',    body: '#43e0c0', dark: '#3a3a9a', ach: 'dailyTop3', pattern: 'prism' },
  { id: 'bounty',   name: 'Wanted',    body: '#3b3b3b', dark: '#1a1a1a', ach: 'bountyHunter', pattern: 'skull' },
];

export const ACHIEVEMENTS = [
  { id: 'firstBlood',   name: 'First Blood',     desc: 'Destroy a tank.' },
  { id: 'scrapper',     name: 'Scrapper',        desc: 'Reach 1,000 score in one life.' },
  { id: 'heavy',        name: 'Heavy Metal',     desc: 'Grow into a Heavy hull (tier 3).' },
  { id: 'juggernaut',   name: 'Juggernaut',      desc: 'Grow into a Siege hull (tier 5).' },
  { id: 'topGun',       name: 'Top Gun',         desc: 'Take #1 on the Free-for-all leaderboard.' },
  { id: 'rampage',      name: 'Rampage',         desc: 'Destroy 5 tanks in one life.' },
  { id: 'bountyHunter', name: 'Bounty Hunter',   desc: 'Destroy the tank with the bounty.' },
  { id: 'survivor',     name: 'Survivor',        desc: 'Survive 5 minutes in Free-for-all.' },
  { id: 'ricochet',     name: 'Bank Shot',       desc: 'Destroy a tank with a ricochet bounce.' },
  { id: 'untouchable',  name: 'Untouchable',     desc: 'Block 500 damage with shields (total).' },
  { id: 'collector',    name: 'Collector',       desc: 'Grab 25 pickups (total).' },
  { id: 'zoneCaptain',  name: 'Zone Captain',    desc: 'Help capture 10 zones (total).' },
  { id: 'teamPlayer',   name: 'Team Player',     desc: 'Win a Teams or Zones match.' },
  { id: 'hardTop3',     name: 'Ace of Aces',     desc: 'Reach the top 3 in Free-for-all on Hard.' },
  { id: 'relic',        name: 'Relic Breaker',   desc: 'Break the giant relic in the arena centre.' },
  { id: 'versatile',    name: 'Versatile',       desc: 'Destroy a tank with every chassis.' },
  { id: 'veteran',      name: 'Veteran',         desc: 'Destroy 100 tanks (total).' },
  { id: 'salvager',     name: 'Salvager',        desc: 'Collect 3,000 score of salvage (total).' },
  { id: 'daily',        name: 'Daily Driver',    desc: 'Play a Daily arena to the end.' },
  { id: 'dailyTop3',    name: 'Daily Podium',    desc: 'Reach the top 3 in a Daily arena.' },
];

export function defaultSave() {
  return {
    v: 1, name: '', chassis: 'striker', mode: 'ffa', diff: 'normal', map: 'field', paint: 'sand', muted: false, seenHelp: false,
    ach: {}, stats: { kills: 0, deaths: 0, games: 0, pickups: 0, shield: 0, zones: 0, salvage: 0, chassisKills: {}, playSecs: 0, bestTier: 0 },
    best: {}, daily: { date: '', best: 0, twist: '' }, dailyLog: [],
  };
}

export function loadSave() {
  const d = defaultSave();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return d;
    const s = JSON.parse(raw);
    // merge so older saves gain new fields
    return { ...d, ...s, stats: { ...d.stats, ...(s.stats || {}), chassisKills: { ...(s.stats && s.stats.chassisKills) } }, ach: { ...(s.ach || {}) }, best: { ...(s.best || {}) }, daily: { ...d.daily, ...(s.daily || {}) }, dailyLog: Array.isArray(s.dailyLog) ? s.dailyLog : (s.daily && s.daily.date && s.daily.best ? [{ date: s.daily.date, twist: s.daily.twist, best: s.daily.best, rank: null, kills: null, plays: 1 }] : []) };
  } catch { return d; }
}

export function writeSave(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage full or blocked */ } }

// Keeps a run's best score (and the Daily's log). A run left early counts too, except team rounds, which only count when finished.
export function recordRun(save, { mode, diff, dailyKey, twist, score, kills, topRank, ended }) {
  if (!ended && (mode !== 'ffa' || !(score > 0))) return false;
  const key = dailyKey ? 'daily:' + dailyKey : mode + ':' + diff;
  const isBest = score > (save.best[key] || 0);
  if (dailyKey) {
    if (save.daily.date !== dailyKey) save.daily = { date: dailyKey, best: 0, twist };
    if (score > save.daily.best) save.daily.best = Math.floor(score);
    save.best[key] = save.daily.best;
    let e = save.dailyLog.find(x => x.date === dailyKey);
    if (!e) { e = { date: dailyKey, twist, best: 0, rank: null, kills: 0, plays: 0 }; save.dailyLog.unshift(e); }
    e.plays++; if (score >= e.best) { e.best = Math.floor(score); e.kills = kills; } if (e.rank == null || topRank < e.rank) e.rank = topRank;
    save.dailyLog.sort((a, b) => (a.date < b.date ? 1 : -1)); save.dailyLog.length = Math.min(save.dailyLog.length, 30);
  } else if (isBest) save.best[key] = Math.floor(score);
  return isBest;
}

export function paintById(id) { return PAINTS.find(p => p.id === id) || PAINTS[0]; }
export function paintUnlocked(save, p) { return !p.ach || !!save.ach[p.ach]; }

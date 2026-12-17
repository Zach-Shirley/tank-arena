// Tiny Web Audio synth. Nothing plays until the first user gesture.
let ctx = null, master = null, noiseBuf = null, muted = false;
const last = {};

export function setMuted(m) { muted = m; if (master) master.gain.value = m ? 0 : 0.5; }
export function unlock() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.5; master.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  } catch { ctx = null; }
}

function ok(name, gap) { if (!ctx || muted) return false; const n = ctx.currentTime; if (last[name] && n - last[name] < gap) return false; last[name] = n; return true; }

function tone(type, f0, f1, dur, vol, delay = 0) {
  const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, vol, freq, q = 1, delay = 0) {
  const t = ctx.currentTime + delay, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; f.type = 'lowpass'; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + dur + 0.02);
}

export const sfx = {
  fire(chassis, vol = 1) {
    if (!ok('fire' + chassis, 0.05)) return;
    if (chassis === 'scout') { tone('square', 700, 260, 0.05, 0.05 * vol); }
    else if (chassis === 'bulwark') { noise(0.22, 0.22 * vol, 500); tone('sine', 120, 45, 0.2, 0.18 * vol); }
    else if (chassis === 'lancer') { tone('sawtooth', 1400, 180, 0.16, 0.06 * vol); noise(0.08, 0.1 * vol, 3000); }
    else { noise(0.12, 0.14 * vol, 1200); tone('triangle', 220, 70, 0.1, 0.12 * vol); }
  },
  hit(vol = 1) { if (ok('hit', 0.04)) { tone('square', 320, 140, 0.06, 0.06 * vol); } },
  hurt() { if (ok('hurt', 0.08)) { noise(0.12, 0.2, 800); tone('sawtooth', 160, 60, 0.12, 0.08); } },
  shape(vol = 1) { if (ok('shape', 0.03)) tone('triangle', 520, 900, 0.07, 0.07 * vol); },
  boom(vol = 1) { if (!ok('boom', 0.06)) return; noise(0.6, 0.35 * vol, 700, 0.7); tone('sine', 90, 30, 0.5, 0.3 * vol); },
  pickup() { if (!ok('pickup', 0.1)) return; [660, 880, 1320].forEach((f, i) => tone('triangle', f, f, 0.12, 0.08, i * 0.06)); },
  tierUp() { if (!ok('tier', 0.3)) return; [330, 440, 554, 660, 880].forEach((f, i) => tone('square', f, f, 0.14, 0.05, i * 0.07)); },
  shield() { if (ok('shield', 0.08)) tone('sine', 1200, 600, 0.08, 0.05); },
  ricochet() { if (ok('ric', 0.05)) tone('sine', 2200, 1400, 0.06, 0.04); },
  coin() { if (ok('coin', 0.05)) { tone('square', 990, 990, 0.05, 0.04); tone('square', 1320, 1320, 0.08, 0.04, 0.05); } },
  achieve() { if (!ok('ach', 0.5)) return; [523, 659, 784, 1046].forEach((f, i) => tone('triangle', f, f, 0.2, 0.09, i * 0.09)); },
  capture() { if (ok('cap', 0.3)) [440, 660].forEach((f, i) => tone('sawtooth', f, f, 0.18, 0.05, i * 0.1)); },
  click() { if (ok('click', 0.03)) tone('square', 600, 600, 0.03, 0.04); },
};

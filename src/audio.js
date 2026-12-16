// All sounds are synthesised, so there are no audio files to load.
let ctx, master, noise;
let on = false;
let travelled = 0;

function init() {
  ctx = new AudioContext();
  master = ctx.createGain();
  master.connect(ctx.destination);
  noise = ctx.createBuffer(1, ctx.sampleRate * 0.09, ctx.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
}

function tone(freq, dur, gain, delay = 0) {
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = 'triangle';
  o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function knock(delay) {
  const src = ctx.createBufferSource();
  const f = ctx.createBiquadFilter();
  const g = ctx.createGain();
  src.buffer = noise;
  f.type = 'lowpass';
  f.frequency.value = 700;
  g.gain.value = 0.35;
  src.connect(f).connect(g).connect(master);
  src.start(ctx.currentTime + delay);
}

export const audio = {
  toggle() {
    if (!ctx) init();
    on = !on;
    if (on) ctx.resume(); else ctx.suspend();
    return on;
  },
  chime() { if (on) [659, 831, 988, 1319].forEach((f, i) => tone(f, 0.9, 0.06, i * 0.17)); },
  // one "ga-tan" for every stretch of track covered
  clack(distance) {
    if (!on) return;
    travelled += distance;
    if (travelled < 14) return;
    travelled = 0;
    knock(0);
    knock(0.13);
  },
};

// All sounds are synthesised, so there are no audio files to load.
let ctx, master, wind;
let on = false;

function init() {
  ctx = new AudioContext();
  master = ctx.createGain();
  master.connect(ctx.destination);
  const buf = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < d.length; i++) d[i] = last = last * 0.98 + (Math.random() * 2 - 1) * 0.02;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  wind = ctx.createGain();
  wind.gain.value = 0.25;
  src.connect(wind).connect(master);
  src.start();
}

function tone(freq, dur, gain, delay = 0, endFreq = freq) {
  if (!on) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.05);
}

export const audio = {
  toggle() {
    if (!ctx) init();
    on = !on;
    if (on) ctx.resume(); else ctx.suspend();
    return on;
  },
  chime() { [1568, 2093, 2637].forEach((f, i) => tone(f, 2.2, 0.07, i * 0.16)); },
  drop() { tone(620, 0.22, 0.12, 0, 240); tone(900, 0.16, 0.06, 0.12, 420); },
  lantern() { tone(392, 1.6, 0.09); tone(588, 1.2, 0.04, 0.05); },
  rustle() { if (!on) return; wind.gain.setTargetAtTime(1.6, ctx.currentTime, 0.05); wind.gain.setTargetAtTime(0.25, ctx.currentTime + 0.35, 0.4); },
};

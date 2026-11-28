// Tiny synth sounds. No files needed.
let ctx = null;
let muted = false;

function ac() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, start, dur, type = 'sine', vol = 0.15) {
  const a = ac();
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(0, a.currentTime + start);
  g.gain.linearRampToValueAtTime(vol, a.currentTime + start + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + start + dur);
  o.connect(g).connect(a.destination);
  o.start(a.currentTime + start);
  o.stop(a.currentTime + start + dur + 0.05);
}

function knock(pitch = 1) {
  const a = ac();
  const len = 0.08;
  const buf = a.createBuffer(1, a.sampleRate * len, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 4);
  const src = a.createBufferSource();
  src.buffer = buf;
  const f = a.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = 700 * pitch;
  f.Q.value = 3;
  const g = a.createGain();
  g.gain.value = 0.5;
  src.connect(f).connect(g).connect(a.destination);
  src.start();
  tone(180 * pitch, 0, 0.12, 'sine', 0.12);
}

export const sfx = {
  place() { if (!muted) knock(1); },
  lift() { if (!muted) knock(1.5); },
  remove() { if (!muted) { knock(0.7); tone(220, 0.02, 0.15, 'triangle', 0.06); } },
  click() { if (!muted) tone(880, 0, 0.06, 'triangle', 0.05); },
  bell() { if (!muted) { tone(660, 0, 1.2, 'sine', 0.12); tone(990, 0, 0.9, 'sine', 0.06); tone(1320, 0.02, 0.6, 'sine', 0.03); } },
  happy() { if (!muted) { tone(784, 0, 0.25, 'triangle', 0.08); tone(1047, 0.1, 0.35, 'triangle', 0.08); } },
  sad() { if (!muted) { tone(330, 0, 0.3, 'sine', 0.06); tone(294, 0.15, 0.35, 'sine', 0.05); } },
  sparkle() { if (!muted) [1568, 1976, 2349, 3136].forEach((f, i) => tone(f, i * 0.06, 0.3, 'sine', 0.04)); },
  fanfare() { if (!muted) [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * 0.16, 0.5, 'triangle', 0.08)); },
  toggle() { muted = !muted; return muted; },
  get muted() { return muted; },
};

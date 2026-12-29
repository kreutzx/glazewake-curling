// GLAZEWAKE sound: tiny synthesized stone rumble, brush swish, collision
// clack and crowd murmur. No audio files, no network.

let ctx = null, muted = false, rumble = null;

export function setMuted(m) { muted = m; if (m) stopRumble(); }
export function isMuted() { return muted; }

function ensure() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slide = 0) {
  if (muted || !ensure()) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), ctx.currentTime + dur);
  g.gain.setValueAtTime(gain, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + dur);
}

function noise(dur, gain, filterFreq) {
  if (muted || !ensure()) return;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = filterFreq;
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(f).connect(g).connect(ctx.destination); src.start();
}

export const sfx = {
  throwStone() { noise(0.5, 0.10, 300); tone(90, 0.4, 'sine', 0.06, -30); },
  clack(power = 1) { tone(1400 + power * 300, 0.09, 'triangle', 0.14); noise(0.06, 0.10, 2600); },
  sweep() { noise(0.16, 0.05, 1800); },
  glaze() { tone(880, 0.18, 'sine', 0.05, 440); },
  called() { tone(660, 0.14, 'triangle', 0.12); setTimeout(() => tone(990, 0.2, 'triangle', 0.12), 110); },
  score() { [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.11), i * 120)); },
  click() { tone(520, 0.06, 'square', 0.04); },
  bad() { tone(180, 0.25, 'sawtooth', 0.06, -60); },
};

export function startRumble() {
  if (muted || rumble || !ensure()) return;
  const len = ctx.sampleRate;
  const buf = ctx.createBuffer(1, len, ctx.currentRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.04 * w) / 1.04; data[i] = last * 3.2; }
  const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
  const g = ctx.createGain(); g.gain.value = 0.05;
  src.connect(g).connect(ctx.destination); src.start();
  rumble = { src, g };
}
export function stopRumble() {
  if (!rumble) return;
  try { rumble.g.gain.linearRampToValueAtTime(0.001, ctx.currentTime + 0.2); rumble.src.stop(ctx.currentTime + 0.25); } catch (e) {}
  rumble = null;
}

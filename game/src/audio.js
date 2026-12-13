// Semua suara disintesis dengan WebAudio — tidak ada berkas audio.
// Konteks dibuat malas (lazy) setelah interaksi pertama pemain,
// sesuai kebijakan autoplay browser.

let ctx = null;
let master = null;
let muted = false;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  return ctx;
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.5;
}

export function isMuted() {
  return muted;
}

function tone({ freq = 440, end = null, type = 'sine', dur = 0.15, gain = 0.2, delay = 0 }) {
  if (!ensureAudio()) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (end !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(30, end), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst({ dur = 0.2, gain = 0.15, freq = 1200, delay = 0 }) {
  if (!ensureAudio()) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  filter.Q.value = 0.8;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

export const sfx = {
  castWhoosh() {
    noiseBurst({ dur: 0.35, gain: 0.12, freq: 900 });
    tone({ freq: 500, end: 900, type: 'sine', dur: 0.25, gain: 0.04 });
  },
  splash(big = false) {
    noiseBurst({ dur: big ? 0.45 : 0.25, gain: big ? 0.22 : 0.13, freq: big ? 700 : 1100 });
    tone({ freq: big ? 220 : 320, end: 90, type: 'sine', dur: 0.22, gain: 0.08 });
  },
  nibble() {
    tone({ freq: 880, end: 660, type: 'triangle', dur: 0.08, gain: 0.08 });
  },
  biteAlert() {
    tone({ freq: 1320, type: 'square', dur: 0.09, gain: 0.07 });
    tone({ freq: 1760, type: 'square', dur: 0.12, gain: 0.07, delay: 0.1 });
  },
  hookSet() {
    tone({ freq: 300, end: 700, type: 'triangle', dur: 0.14, gain: 0.14 });
    noiseBurst({ dur: 0.2, gain: 0.14, freq: 800 });
  },
  reelClick() {
    tone({ freq: 1500 + Math.random() * 500, type: 'square', dur: 0.03, gain: 0.025 });
  },
  strainCreak() {
    tone({ freq: 140, end: 90, type: 'sawtooth', dur: 0.18, gain: 0.05 });
  },
  lineSnap() {
    noiseBurst({ dur: 0.12, gain: 0.2, freq: 2400 });
    tone({ freq: 900, end: 200, type: 'sawtooth', dur: 0.25, gain: 0.1 });
  },
  escape() {
    tone({ freq: 520, end: 260, type: 'triangle', dur: 0.35, gain: 0.1 });
  },
  catchJingle(rarityIndex = 0) {
    const base = [523, 659, 784, 1047];
    base.forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.22, gain: 0.13, delay: i * 0.09 }));
    if (rarityIndex >= 3) {
      [1319, 1568, 2093].forEach((f, i) =>
        tone({ freq: f, type: 'sine', dur: 0.3, gain: 0.1, delay: 0.38 + i * 0.1 }));
    }
  },
  coin() {
    tone({ freq: 1568, type: 'square', dur: 0.07, gain: 0.06 });
    tone({ freq: 2093, type: 'square', dur: 0.16, gain: 0.06, delay: 0.07 });
  },
  denied() {
    tone({ freq: 220, end: 180, type: 'square', dur: 0.16, gain: 0.07 });
  },
  dayEnd() {
    [392, 523, 659, 784].forEach((f, i) =>
      tone({ freq: f, type: 'triangle', dur: 0.4, gain: 0.11, delay: i * 0.16 }));
  },
};

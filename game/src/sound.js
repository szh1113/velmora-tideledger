// Every sound in Velmora Tideledger is synthesized with WebAudio:
// plips, splashes, reel clicks and a small catch fanfare. No audio files.

let ctx = null;
let master = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensure() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return true;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  return true;
}

function tone(freq, dur, type = 'sine', gain = 0.2, slideTo = null, delay = 0) {
  if (muted || !ensure()) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(dur, gain = 0.2, filterFreq = 1200, delay = 0) {
  if (muted || !ensure()) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(filterFreq, t0);
  filter.frequency.exponentialRampToValueAtTime(240, t0 + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

export const sfx = {
  cast() { noise(0.28, 0.10, 2600); tone(620, 0.22, 'sine', 0.05, 240); },
  plip() { tone(880, 0.16, 'sine', 0.16, 320); noise(0.12, 0.08, 900); },
  nibble() { tone(520, 0.09, 'triangle', 0.10, 700); },
  bite() { tone(990, 0.12, 'square', 0.08, 1320); tone(1320, 0.18, 'square', 0.07, 1760, 0.09); },
  hook() { noise(0.2, 0.16, 1600); tone(300, 0.25, 'triangle', 0.16, 520); },
  splash(big = false) { noise(big ? 0.55 : 0.3, big ? 0.28 : 0.16, 1100); },
  reelTick() { tone(1500 + Math.random() * 500, 0.03, 'square', 0.025); },
  strain() { tone(140, 0.16, 'sawtooth', 0.05, 110); },
  snap() { noise(0.14, 0.24, 3400); tone(1200, 0.3, 'sawtooth', 0.10, 180, 0.02); },
  escape() { tone(520, 0.4, 'triangle', 0.12, 220); noise(0.3, 0.1, 800, 0.05); },
  caught(rarity) {
    const base = rarity === 'legendary' ? 660 : rarity === 'epic' ? 587 : 523;
    [0, 4, 7, 12].forEach((step, i) =>
      tone(base * Math.pow(2, step / 12), 0.34, 'triangle', 0.16, null, i * 0.11));
    noise(0.4, 0.12, 1000);
  },
  coin() { tone(1560, 0.1, 'square', 0.06); tone(2090, 0.22, 'square', 0.06, null, 0.08); },
  buy() { tone(740, 0.12, 'triangle', 0.14); tone(1100, 0.2, 'triangle', 0.14, null, 0.1); },
  denied() { tone(220, 0.18, 'square', 0.07, 180); },
  contract() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, 'triangle', 0.14, null, i * 0.1)); },
  dayEnd() { [392, 330, 262].forEach((f, i) => tone(f, 0.5, 'sine', 0.14, null, i * 0.22)); },
};

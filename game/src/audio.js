// audio.js — WebAudio synthesis only. One job: every sound the game
// makes, from oscillators and noise — no audio files, no network.
// Plant plip, water splash, harvest chime, pest squish, day-end arpeggio,
// a gentle night pad. Mute toggle included.
export function newAudio() {
  return { ctx: null, muted: false, padNodes: null, enabled: false };
}

function ensureCtx(audio) {
  if (audio.ctx) return audio.ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audio.ctx = new AC();
    audio.enabled = true;
    return audio.ctx;
  } catch {
    return null;
  }
}

function tone(audio, freq, dur, type = 'sine', vol = 0.12, when = 0, slideTo = null) {
  if (audio.muted) return;
  const ctx = ensureCtx(audio);
  if (!ctx) return;
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain); gain.connect(ctx.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noise(audio, dur, vol = 0.1, when = 0, freq = 1200) {
  if (audio.muted) return;
  const ctx = ensureCtx(audio);
  if (!ctx) return;
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  const t0 = ctx.currentTime + when;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = freq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
  src.start(t0);
}

export const sfx = {
  plant(audio) { tone(audio, 520, 0.12, 'triangle', 0.12, 0, 780); },
  till(audio) { noise(audio, 0.12, 0.12, 0, 900); tone(audio, 180, 0.1, 'square', 0.05); },
  water(audio) { noise(audio, 0.35, 0.1, 0, 2400); tone(audio, 300, 0.25, 'sine', 0.05, 0, 180); },
  harvest(audio) { tone(audio, 660, 0.12, 'triangle', 0.12); tone(audio, 880, 0.16, 'triangle', 0.12, 0.07); tone(audio, 1320, 0.22, 'sine', 0.1, 0.14); },
  coin(audio) { tone(audio, 990, 0.1, 'square', 0.06); tone(audio, 1320, 0.14, 'square', 0.06, 0.06); },
  pest(audio) { tone(audio, 220, 0.12, 'sawtooth', 0.1, 0, 90); noise(audio, 0.1, 0.08, 0, 700); },
  error(audio) { tone(audio, 160, 0.15, 'square', 0.07, 0, 120); },
  contract(audio) { [523, 659, 784, 1047].forEach((f, i) => tone(audio, f, 0.2, 'triangle', 0.11, i * 0.09)); },
  sleep(audio) { [392, 330, 262, 196].forEach((f, i) => tone(audio, f, 0.35, 'sine', 0.09, i * 0.14)); },
  click(audio) { tone(audio, 700, 0.05, 'triangle', 0.06); },
};

// A soft night pad: two detuned sines, started at dusk, stopped at dawn.
export function startNightPad(audio) {
  if (audio.muted || audio.padNodes) return;
  const ctx = ensureCtx(audio);
  if (!ctx) return;
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, ctx.currentTime);
  gain.gain.linearRampToValueAtTime(0.035, ctx.currentTime + 2);
  gain.connect(ctx.destination);
  const oscs = [110, 164.8, 220].map((f) => {
    const o = ctx.createOscillator();
    o.type = 'sine'; o.frequency.value = f; o.connect(gain); o.start();
    return o;
  });
  audio.padNodes = { gain, oscs };
}

export function stopNightPad(audio) {
  if (!audio.padNodes || !audio.ctx) return;
  const { gain, oscs } = audio.padNodes;
  try {
    gain.gain.linearRampToValueAtTime(0, audio.ctx.currentTime + 0.8);
    oscs.forEach((o) => o.stop(audio.ctx.currentTime + 1));
  } catch { /* already stopped */ }
  audio.padNodes = null;
}

export function toggleMute(audio) {
  audio.muted = !audio.muted;
  if (audio.muted) stopNightPad(audio);
  return audio.muted;
}

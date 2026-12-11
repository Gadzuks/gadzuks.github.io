// Small Web Audio synths for the lenses. One shared context, created and
// resumed from a user gesture (primeLensAudio), so sounds triggered later,
// like a hover note, can play. Everything stays quiet: the master gain caps
// the loudest sound well below the pull chain's click.

let ctx = null;
let master = null;
let noise = null;

export function primeLensAudio() {
  if (!ctx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    ctx = new AudioCtx();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    noise = ctx.createBuffer(1, Math.round(ctx.sampleRate * 0.08), ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
}

function ready() {
  return ctx && ctx.state === "running";
}

function bus(volume) {
  const out = ctx.createGain();
  out.gain.value = volume;
  out.connect(master);
  return out;
}

function burst(t, { type = "bandpass", freq, q = 1, gain, decay }, out) {
  const src = ctx.createBufferSource();
  src.buffer = noise;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = freq;
  filter.Q.value = q;
  const env = ctx.createGain();
  env.gain.setValueAtTime(gain, t);
  env.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  src.connect(filter).connect(env).connect(out);
  src.start(t);
  src.stop(t + decay + 0.01);
}

function tone(t, { type = "sine", from, to = from, gain, attack = 0.002, decay }, out) {
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t);
  if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, t + decay * 0.7);
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(gain, t + attack);
  env.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  osc.connect(env).connect(out);
  osc.start(t);
  osc.stop(t + decay + 0.02);
}

// LEGO: two hard plastic ticks a few milliseconds apart, the click-clack of a
// brick seating onto studs
export function playBrickSnap() {
  if (!ready()) return;
  const t = ctx.currentTime + 0.003;
  const out = bus(0.22);
  const pitch = 0.94 + Math.random() * 0.12;
  burst(t, { type: "highpass", freq: 3200, gain: 0.7, decay: 0.012 }, out);
  tone(t, { from: 2600 * pitch, to: 1700 * pitch, gain: 0.35, decay: 0.03 }, out);
  burst(t + 0.026, { type: "bandpass", freq: 2400, q: 2.5, gain: 0.9, decay: 0.018 }, out);
  tone(t + 0.026, { type: "triangle", from: 1500 * pitch, to: 900 * pitch, gain: 0.3, decay: 0.045 }, out);
}

// Board game: a wooden piece knocking the table. Picking up is lighter and
// higher than setting down.
export function playWoodClack(kind = "drop") {
  if (!ready()) return;
  const t = ctx.currentTime + 0.003;
  const drop = kind === "drop";
  const out = bus(drop ? 0.3 : 0.16);
  const pitch = 0.9 + Math.random() * 0.2;
  burst(t, { freq: (drop ? 1300 : 2100) * pitch, q: 3, gain: 1, decay: drop ? 0.035 : 0.02 }, out);
  tone(t, { type: "triangle", from: (drop ? 240 : 380) * pitch, to: (drop ? 150 : 260) * pitch, gain: 0.6, decay: drop ? 0.09 : 0.05 }, out);
}

export function playDieRoll() {
  if (!ready()) return;
  [0, 0.11, 0.2, 0.33, 0.52, 0.66].forEach((delay, i, all) => {
    const t = ctx.currentTime + 0.003 + delay;
    const out = bus(0.12 + (i / all.length) * 0.1);
    const pitch = 0.85 + Math.random() * 0.3;
    burst(t, { freq: 1700 * pitch, q: 3, gain: 1, decay: 0.025 }, out);
    tone(t, { type: "triangle", from: 420 * pitch, to: 260 * pitch, gain: 0.45, decay: 0.045 }, out);
  });
}

// Music: a soft plucked, piano-ish note. A triangle with a couple of sine
// partials through a closing low-pass, so it starts bright and mellows.
export function playNote(freq, { velocity = 1, delay = 0 } = {}) {
  if (!ready()) return;
  const t = ctx.currentTime + 0.003 + delay;
  const out = bus(0.16 * velocity);
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.Q.value = 0.5;
  filter.frequency.setValueAtTime(Math.min(5200, freq * 9), t);
  filter.frequency.exponentialRampToValueAtTime(Math.max(500, freq * 1.6), t + 0.5);
  filter.connect(out);
  tone(t, { type: "triangle", from: freq, gain: 0.6, attack: 0.004, decay: 1.6 }, filter);
  tone(t, { from: freq * 2, gain: 0.16, attack: 0.003, decay: 0.8 }, filter);
  tone(t, { from: freq * 3.01, gain: 0.05, attack: 0.002, decay: 0.35 }, filter);
}

// RTS: a short two-blip radio acknowledgement when the squad takes an order
export function playAcknowledge() {
  if (!ready()) return;
  const t = ctx.currentTime + 0.003;
  const out = bus(0.08);
  tone(t, { type: "square", from: 880, gain: 0.25, decay: 0.05 }, out);
  tone(t + 0.07, { type: "square", from: 1320, gain: 0.2, decay: 0.07 }, out);
}

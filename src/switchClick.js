// A pull-chain switch click, synthesized with Web Audio: a short band-passed
// noise transient (the catch) over a quick pitch-dropping thunk (the body).
// Lights on clicks a little higher than lights off.

let ctx = null;
let noise = null;

// Browsers only start audio from a user gesture, and iOS only unlocks it on a
// touch release. Call this from gestures; it never makes a sound.
export function primeSwitchSound() {
  if (!ctx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    ctx = new AudioCtx();
    noise = ctx.createBuffer(1, Math.round(ctx.sampleRate * 0.04), ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
}

function burst(t, { freq, q, gain, decay }, out) {
  const src = ctx.createBufferSource();
  src.buffer = noise;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = freq;
  filter.Q.value = q;
  const env = ctx.createGain();
  env.gain.setValueAtTime(gain, t);
  env.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  src.connect(filter).connect(env).connect(out);
  src.start(t);
  src.stop(t + decay + 0.01);
}

function thunk(t, { from, to, gain, decay }, out) {
  const osc = ctx.createOscillator();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + decay * 0.8);
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(gain, t + 0.002);
  env.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  osc.connect(env).connect(out);
  osc.start(t);
  osc.stop(t + decay + 0.01);
}

function output(volume) {
  const out = ctx.createGain();
  out.gain.value = volume;
  out.connect(ctx.destination);
  return out;
}

// The detent: the switch giving way
export function playSwitchClick(on) {
  primeSwitchSound();
  if (!ctx) return;
  const t = ctx.currentTime + 0.003;
  const out = output(0.2);
  burst(t, { freq: on ? 4200 : 3100, q: 1.4, gain: 1, decay: 0.022 }, out);
  thunk(t, { from: on ? 300 : 210, to: on ? 150 : 105, gain: 0.55, decay: 0.065 }, out);
}

// The softer clack as the chain is let go and the switch resets
export function playSwitchRelease(on) {
  if (!ctx || ctx.state !== "running") return;
  const t = ctx.currentTime + 0.003;
  const out = output(0.09);
  burst(t, { freq: on ? 5200 : 4000, q: 2, gain: 1, decay: 0.014 }, out);
}

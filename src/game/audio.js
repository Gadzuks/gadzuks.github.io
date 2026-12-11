// Synthesized Web Audio for the colony: no samples, all oscillators and
// filtered noise. One context, unlocked by the first gesture. Busy sounds
// (rifles, thuds) are rate limited so a big firefight stays crisp instead of
// turning to mush.

export function createAudio() {
  let ctx = null;
  let master = null;
  let comp = null;
  let noise = null;
  let muted = false;
  const last = {};

  function unlock() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      ctx = new AudioCtx();
      comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -18;
      comp.ratio.value = 4;
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.55;
      master.connect(comp).connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
  }

  const ready = () => ctx && ctx.state === "running" && !muted;

  function limit(key, gap) {
    const now = performance.now();
    if (now - (last[key] ?? 0) < gap) return false;
    last[key] = now;
    return true;
  }

  function bus(volume, pan = 0) {
    const g = ctx.createGain();
    g.gain.value = volume;
    if (pan && ctx.createStereoPanner) {
      const p = ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, pan));
      g.connect(p).connect(master);
    } else {
      g.connect(master);
    }
    return g;
  }

  function hiss(t, { type = "bandpass", freq, q = 0.8, gain, attack = 0.001, decay, offset = 0 }, out) {
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(gain, t + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
    src.connect(f).connect(env).connect(out);
    src.start(t, offset || Math.random() * 1.2);
    src.stop(t + attack + decay + 0.02);
  }

  function tone(t, { type = "sine", from, to = from, gain, attack = 0.002, hold = 0, decay }, out) {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(from, t);
    if (to !== from) o.frequency.exponentialRampToValueAtTime(to, t + attack + hold + decay * 0.8);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(gain, t + attack);
    if (hold) env.gain.setValueAtTime(gain, t + attack + hold);
    env.gain.exponentialRampToValueAtTime(0.0001, t + attack + hold + decay);
    o.connect(env).connect(out);
    o.start(t);
    o.stop(t + attack + hold + decay + 0.03);
    return o;
  }

  return {
    unlock,
    get muted() {
      return muted;
    },
    setMuted(value) {
      muted = value;
      if (master) master.gain.setTargetAtTime(muted ? 0 : 0.55, ctx.currentTime, 0.02);
    },

    rifle(pan) {
      if (!ready() || !limit("rifle", 38)) return;
      const t = ctx.currentTime + 0.002;
      const out = bus(0.3, pan);
      const p = 0.9 + Math.random() * 0.2;
      hiss(t, { type: "highpass", freq: 1800 * p, q: 0.7, gain: 0.9, decay: 0.07 }, out);
      hiss(t, { type: "bandpass", freq: 700 * p, q: 0.9, gain: 0.7, decay: 0.12 }, out);
      tone(t, { type: "triangle", from: 190 * p, to: 70, gain: 0.7, decay: 0.09 }, out);
    },

    sniper(pan) {
      if (!ready() || !limit("sniper", 70)) return;
      const t = ctx.currentTime + 0.002;
      const out = bus(0.42, pan);
      hiss(t, { type: "highpass", freq: 1200, gain: 1, decay: 0.09 }, out);
      hiss(t, { type: "lowpass", freq: 900, q: 0.5, gain: 0.9, decay: 0.45 }, out);
      tone(t, { from: 120, to: 42, gain: 0.9, decay: 0.32 }, out);
      hiss(t + 0.11, { type: "bandpass", freq: 500, q: 0.6, gain: 0.18, decay: 0.5 }, out);
    },

    thud(stone, pan) {
      if (!ready() || !limit("thud", 85)) return;
      const t = ctx.currentTime + 0.002;
      const out = bus(0.26, pan);
      hiss(t, { type: "lowpass", freq: stone ? 600 : 380, q: 0.7, gain: 0.9, decay: 0.12 }, out);
      tone(t, { type: "triangle", from: stone ? 140 : 105, to: 50, gain: 0.8, decay: 0.12 }, out);
      if (stone) hiss(t, { type: "bandpass", freq: 2600, q: 3, gain: 0.25, decay: 0.03 }, out);
      else hiss(t + 0.01, { type: "bandpass", freq: 1400, q: 2, gain: 0.3, decay: 0.05 }, out);
    },

    breach(pan) {
      if (!ready()) return;
      const t = ctx.currentTime + 0.002;
      const out = bus(0.4, pan);
      hiss(t, { type: "lowpass", freq: 700, gain: 1, decay: 0.6 }, out);
      tone(t, { type: "triangle", from: 90, to: 35, gain: 0.9, decay: 0.5 }, out);
      [0.05, 0.12, 0.2].forEach((d) => hiss(t + d, { type: "bandpass", freq: 1200 + Math.random() * 800, q: 2, gain: 0.35, decay: 0.07 }, out));
    },

    hammer(pan) {
      if (!ready() || !limit("hammer", 120)) return;
      const t = ctx.currentTime + 0.002;
      const out = bus(0.2, pan);
      const p = 0.95 + Math.random() * 0.1;
      tone(t, { from: 1180 * p, gain: 0.5, decay: 0.16 }, out);
      tone(t, { from: 2730 * p, gain: 0.25, decay: 0.09 }, out);
      tone(t, { from: 4100 * p, gain: 0.1, decay: 0.05 }, out);
      hiss(t, { type: "bandpass", freq: 3000, q: 1.5, gain: 0.4, decay: 0.02 }, out);
    },

    horn() {
      if (!ready()) return;
      const t = ctx.currentTime + 0.02;
      const out = bus(0.32);
      const f = ctx.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.setValueAtTime(400, t);
      f.frequency.linearRampToValueAtTime(1400, t + 0.35);
      f.frequency.linearRampToValueAtTime(700, t + 1.8);
      f.Q.value = 3;
      f.connect(out);
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 5.5;
      lfoGain.gain.value = 2.5;
      lfo.connect(lfoGain);
      [98, 147, 196.5].forEach((freq, i) => {
        const o = tone(t, { type: "sawtooth", from: freq * 0.97, to: freq, gain: i === 0 ? 0.5 : 0.32, attack: 0.25, hold: 1.25, decay: 0.6 }, f);
        lfoGain.connect(o.frequency);
      });
      lfo.start(t);
      lfo.stop(t + 2.2);
      hiss(t, { type: "highpass", freq: 3500, gain: 0.12, attack: 0.1, decay: 1.6 }, out);
    },

    chirp() {
      if (!ready() || !limit("chirp", 140)) return;
      const t = ctx.currentTime + 0.002;
      const out = bus(0.12);
      const f = ctx.createBiquadFilter();
      f.type = "bandpass";
      f.frequency.value = 1700;
      f.Q.value = 1.2;
      f.connect(out);
      hiss(t, { type: "bandpass", freq: 2500, q: 0.8, gain: 0.25, decay: 0.05 }, f);
      tone(t + 0.03, { type: "square", from: 920, gain: 0.35, decay: 0.05 }, f);
      tone(t + 0.1, { type: "square", from: 1380, gain: 0.3, decay: 0.07 }, f);
    },

    groan(pan) {
      if (!ready() || !limit("groan", 2600)) return;
      const t = ctx.currentTime + 0.002;
      const out = bus(0.07, pan);
      const f = ctx.createBiquadFilter();
      f.type = "bandpass";
      f.frequency.setValueAtTime(500, t);
      f.frequency.linearRampToValueAtTime(320, t + 0.9);
      f.Q.value = 5;
      f.connect(out);
      const base = 70 + Math.random() * 40;
      tone(t, { type: "sawtooth", from: base * 1.2, to: base * 0.8, gain: 0.6, attack: 0.15, hold: 0.4, decay: 0.5 }, f);
    },

    click() {
      if (!ready() || !limit("click", 40)) return;
      const t = ctx.currentTime + 0.002;
      const out = bus(0.12);
      hiss(t, { type: "bandpass", freq: 3200, q: 2, gain: 0.5, decay: 0.02 }, out);
      tone(t, { from: 1600, gain: 0.25, decay: 0.03 }, out);
    },

    ding() {
      if (!ready() || !limit("ding", 200)) return;
      const t = ctx.currentTime + 0.002;
      const out = bus(0.14);
      tone(t, { from: 1568, gain: 0.4, decay: 0.6 }, out);
      tone(t, { from: 2349, gain: 0.18, decay: 0.4 }, out);
    },

    deny() {
      if (!ready() || !limit("deny", 250)) return;
      const t = ctx.currentTime + 0.002;
      const out = bus(0.12);
      tone(t, { type: "square", from: 220, gain: 0.25, decay: 0.08 }, out);
      tone(t + 0.09, { type: "square", from: 165, gain: 0.25, decay: 0.12 }, out);
    },

    fanfare(win) {
      if (!ready()) return;
      const t = ctx.currentTime + 0.02;
      const out = bus(0.22);
      const notes = win ? [392, 494, 587, 784] : [196, 185, 165, 131];
      notes.forEach((freq, i) => {
        tone(t + i * (win ? 0.16 : 0.32), { type: "sawtooth", from: freq, gain: 0.22, attack: 0.03, hold: win && i === 3 ? 0.6 : 0.15, decay: 0.4 }, out);
        tone(t + i * (win ? 0.16 : 0.32), { from: freq * 2, gain: 0.08, attack: 0.03, hold: 0.1, decay: 0.3 }, out);
      });
    },
  };
}

let ctx: AudioContext | null = null;
export const unlockAudio = () => { ctx ??= new AudioContext(); if (ctx.state === 'suspended') void ctx.resume(); };
function tone(f: number, at: number, len: number, vol: number, type: OscillatorType = 'sine') {
  if (!ctx || ctx.state !== 'running') return;
  const o = ctx.createOscillator(), g = ctx.createGain(); const t = ctx.currentTime + at;
  o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len + 0.05);
}
function noise(len: number, from: number, to: number, vol: number, out: AudioNode) {
  if (!ctx) return; const b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * len), ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = b; f.type = 'bandpass'; f.Q.value = 0.8; f.frequency.setValueAtTime(from, ctx.currentTime); f.frequency.exponentialRampToValueAtTime(to, ctx.currentTime + len); g.gain.value = vol; s.connect(f).connect(g).connect(out); s.start();
}
export const sfx = {
  tick: () => tone(880, 0, 0.08, 0.12, 'triangle'),
  land: (i: number) => { const f = [523, 587, 659, 784, 880, 1047, 1175, 1319][i % 8]; tone(f, 0, 0.9, 0.16, 'triangle'); tone(f * 2, 0.02, 0.6, 0.06); },
  /** нарастающий гул с шумом до взрыва */
  rise: (len: number) => { if (!ctx || ctx.state !== 'running' || len <= 0.2) return; const t = ctx.currentTime, m = ctx.createGain(); m.gain.setValueAtTime(0.0001, t); m.gain.exponentialRampToValueAtTime(0.22, t + len); m.gain.linearRampToValueAtTime(0, t + len + 0.05); m.connect(ctx.destination);
    for (const [a, b] of [[55, 220], [82, 330], [110, 443]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sawtooth'; g.gain.value = 0.16; const l = ctx.createBiquadFilter(); l.type = 'lowpass'; l.frequency.setValueAtTime(200, t); l.frequency.exponentialRampToValueAtTime(2600, t + len); o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + len); o.connect(l).connect(g).connect(m); o.start(t); o.stop(t + len + 0.1); }
    noise(len, 300, 5200, 0.5, m); },
  burst: () => { tone(48, 0, 2.2, 0.5); tone(72, 0, 1.4, 0.3, 'triangle'); if (ctx?.state === 'running') { const m = ctx.createGain(); m.gain.setValueAtTime(0.4, ctx.currentTime); m.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.8); m.connect(ctx.destination); noise(1.8, 4200, 180, 1, m); } [523, 784, 1047, 1568].forEach((f, i) => tone(f, 0.05 + i * 0.05, 1.8, 0.1, 'triangle')); },
  end: () => { tone(196, 0, 1.4, 0.3, 'triangle'); tone(98, 0, 1.8, 0.3); },
  buzz: () => { tone(523, 0, 0.12, 0.2, 'square'); tone(784, 0.1, 0.25, 0.2, 'square'); },
  ok: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.5, 0.18, 'triangle')),
  bad: () => { tone(220, 0, 0.3, 0.16, 'sawtooth'); tone(165, 0.18, 0.5, 0.16, 'sawtooth'); },
  open: () => [392, 587].forEach((f, i) => tone(f, i * 0.08, 0.4, 0.12, 'triangle')),
  win: () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.14, 0.9, 0.2, 'triangle')),
};

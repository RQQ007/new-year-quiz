let ctx: AudioContext | null = null;
export const unlockAudio = () => { ctx ??= new AudioContext(); if (ctx.state === 'suspended') void ctx.resume(); };
function tone(f: number, at: number, len: number, vol: number, type: OscillatorType = 'sine') {
  if (!ctx || ctx.state !== 'running') return;
  const o = ctx.createOscillator(), g = ctx.createGain(); const t = ctx.currentTime + at;
  o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len + 0.05);
}
export const sfx = {
  tick: () => tone(880, 0, 0.08, 0.12, 'triangle'),
  end: () => { tone(196, 0, 1.4, 0.3, 'triangle'); tone(98, 0, 1.8, 0.3); },
  buzz: () => { tone(523, 0, 0.12, 0.2, 'square'); tone(784, 0.1, 0.25, 0.2, 'square'); },
  ok: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.5, 0.18, 'triangle')),
  bad: () => { tone(220, 0, 0.3, 0.16, 'sawtooth'); tone(165, 0.18, 0.5, 0.16, 'sawtooth'); },
  open: () => [392, 587].forEach((f, i) => tone(f, i * 0.08, 0.4, 0.12, 'triangle')),
  win: () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.14, 0.9, 0.2, 'triangle')),
};

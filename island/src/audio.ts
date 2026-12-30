/** Background music from public/audio/, and small synthesized sounds. Browsers stay silent until the first key press or click. */
import { live, on, useGame } from './store';

let ctx: AudioContext | null = null, out: GainNode;
const enabled = () => !!ctx && useGame.getState().sound;

function tone(freq: number, length: number, { type = 'sine' as OscillatorType, to = freq, volume = 0.2, delay = 0 } = {}) {
  if (!enabled()) return;
  const t = ctx!.currentTime + delay, o = ctx!.createOscillator(), g = ctx!.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + length);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(volume, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + length);
  o.connect(g).connect(out); o.start(t); o.stop(t + length + 0.05);
}
let noiseBuffer: AudioBuffer;
function noise(length: number, cutoff: number, volume: number, delay = 0, loop = false) {
  if (!ctx) return;
  const t = ctx.currentTime + delay, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuffer; s.loop = true; f.type = 'lowpass'; f.frequency.value = cutoff; s.connect(f).connect(g).connect(out);
  if (loop) { g.gain.value = volume; const wave = ctx.createOscillator(), depth = ctx.createGain(); wave.frequency.value = 0.13; depth.gain.value = volume * 0.6; wave.connect(depth).connect(g.gain); wave.start(); s.start(); return; }
  g.gain.setValueAtTime(volume, t); g.gain.exponentialRampToValueAtTime(0.0001, t + length); s.start(t); s.stop(t + length);
}

/** Exact length of music-day.wav in seconds: 80 beats at 95 BPM. */
const MUSIC = { file: 'audio/music-day.mp3', length: 2228211 / 44100, volume: 0.5 };
async function playMusic(c: AudioContext) {
  try {
    const r = await fetch(MUSIC.file); if (!r.ok) return;
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = await c.decodeAudioData(await r.arrayBuffer());
    // The file has half a second to spare at both ends (see scripts/music.sh), so this stretch repeats without a gap.
    s.loop = true; s.loopStart = 0.25; s.loopEnd = 0.25 + MUSIC.length;
    g.gain.setValueAtTime(0.0001, c.currentTime); g.gain.exponentialRampToValueAtTime(MUSIC.volume, c.currentTime + 2);
    s.connect(g).connect(out); s.start(0, 0.5);
  } catch { /* the island works without music */ }
}

export async function setSound(sound: boolean) {
  useGame.getState().set({ sound });
  try { localStorage.setItem('sound', sound ? 'on' : 'off'); } catch { /* it just will not be remembered */ }
  if (sound && !ctx) {
    ctx = new AudioContext(); out = ctx.createGain(); out.gain.value = 0; out.connect(ctx.destination);
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noiseBuffer.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    noise(0, 420, 0.05, 0, true); void playMusic(ctx);
  }
  if (!ctx) return;
  await ctx.resume(); out.gain.setTargetAtTime(sound ? 0.7 : 0, ctx.currentTime, 0.1);
  if (sound) [523, 659, 784].forEach((f, i) => tone(f, 0.25, { delay: i * 0.08, volume: 0.12 }));
}

let stride = 0;
export function footsteps(dt: number) {
  if (live.player.speed < 1) { stride = 0.2; return; }
  stride += dt * live.player.speed; if (stride > 2.6) { stride = 0; if (enabled()) noise(0.07, 900, 0.09); }
}

export function connectSounds() {
  const off = [
    on('bell', () => [0, 0.9, 1.8].forEach((delay) => { tone(392, 1.8, { delay, volume: 0.2 }); tone(988, 1.1, { delay, volume: 0.07 }); })),
    on('honk', () => { tone(330, 0.22, { type: 'sawtooth', to: 240, volume: 0.13 }); tone(300, 0.26, { type: 'sawtooth', to: 200, volume: 0.13, delay: 0.24 }); }),
    on('kick', () => { if (enabled()) noise(0.12, 500, 0.25); }),
    on('drives', () => [0, 1, 2, 3].forEach((i) => tone(180 + i * 60, 0.22, { type: 'triangle', delay: i * 0.14, volume: 0.2 }))),
    on('bull', () => tone(130, 0.7, { type: 'sawtooth', to: 75, volume: 0.2 })),
    on('coin', () => { tone(988, 0.09, { type: 'square', volume: 0.07 }); tone(1319, 0.4, { type: 'square', volume: 0.07, delay: 0.09 }); }),
    on('retrain', () => { if (useGame.getState().trained) { [784, 1047].forEach((f, i) => tone(f, 0.2, { delay: i * 0.1, volume: 0.14 })); return; } for (let i = 0; i < 14; i++) tone(300 + ((i * 7) % 5) * 120, 0.08, { type: 'square', volume: 0.04, delay: i * 0.13 }); [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, { delay: 2 + i * 0.1, volume: 0.14 })); }),
    on('launch', () => { for (let i = 0; i < 3; i++) tone(440, 0.2, { delay: i, volume: 0.15 }); tone(880, 0.6, { delay: 3, volume: 0.15 }); if (enabled()) noise(6, 380, 0.7, 3); }),
    on('mail', () => { tone(300, 0.3, { to: 900, volume: 0.13 }); [784, 1175].forEach((f, i) => tone(f, 0.35, { delay: 0.28 + i * 0.1, volume: 0.1 })); }),
    on('fish', () => { if (enabled()) noise(0.3, 900, 0.16); tone(260, 0.3, { to: 520, volume: 0.08 }); tone(420, 0.09, { to: 1100, delay: 0.62, volume: 0.2 }); }),
    on('dress', () => { if (enabled()) noise(0.22, 1600, 0.12); tone(420, 0.28, { to: 980, volume: 0.1, delay: 0.05 }); }),
    on('rattle', (n: number) => { if (enabled()) noise(0.35, 240 + n * 60, 0.3); tone(90 + n * 18, 0.25, { type: 'triangle', to: 60, volume: 0.2 }); if (n === 5) tone(300, 1.45, { to: 1500, volume: 0.12 }); }),
    on('boom', () => { if (enabled()) { noise(2.8, 260, 1.1); noise(0.45, 2200, 0.5); noise(1.4, 700, 0.5, 0.08); } tone(110, 1.4, { to: 28, volume: 0.55 }); }),
    on('rebuilt', () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, { delay: i * 0.07, volume: 0.13 }))),
    on('jump', () => tone(240, 0.3, { to: 720, volume: 0.12 })),
  ];
  // Sound is on by default, but a browser only allows it after the visitor does something.
  const gestures = ['pointerdown', 'pointerup', 'keydown'] as const, forget = () => gestures.forEach((g) => removeEventListener(g, wake, true));
  const wake = (e: Event) => {
    if (navigator.userActivation?.hasBeenActive === false || (e.target instanceof Element && e.target.closest('.sound'))) return;
    forget(); if (!ctx && useGame.getState().sound) void setSound(true);
  };
  gestures.forEach((g) => addEventListener(g, wake, true));
  const pause = () => { if (ctx) void (document.hidden || useGame.getState().game ? ctx.suspend() : ctx.resume()); };
  document.addEventListener('visibilitychange', pause); const stop = useGame.subscribe((s, p) => { if (s.game !== p.game) pause(); });
  return () => { off.forEach((f) => f()); stop(); forget(); document.removeEventListener('visibilitychange', pause); };
}

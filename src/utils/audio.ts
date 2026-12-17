/** Efeitos curtos, sintetizados no momento. Nada soa antes de o visitante ligar o som. */
let ctx: AudioContext | null = null, on = false, noise: AudioBuffer | null = null
export async function setSound(v: boolean) {
  on = v; if (!v) return
  if (!ctx) { ctx = new AudioContext(); noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1 }
  await ctx.resume(); sfx('cap')
}
function hiss(t: number, len: number, type: BiquadFilterType, f0: number, f1: number, q: number, g: number, at = 0.008) {
  const c = ctx!, s = c.createBufferSource(), b = c.createBiquadFilter(), e = c.createGain(); s.buffer = noise; b.type = type; b.Q.value = q
  b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + len); e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(g, t + at); e.gain.exponentialRampToValueAtTime(0.0001, t + len)
  s.connect(b); b.connect(e); e.connect(c.destination); s.start(t, Math.random()); s.stop(t + len + 0.05)
}
function ping(t: number, f: number, f1: number, len: number, g: number) { const c = ctx!, o = c.createOscillator(), e = c.createGain(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f1, t + len); e.gain.setValueAtTime(g, t); e.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(e); e.connect(c.destination); o.start(t); o.stop(t + len + 0.02) }
export function sfx(k: 'cap' | 'spray' | 'water') {
  if (!on || !ctx) return
  const t = ctx.currentTime + 0.01
  if (k === 'cap') { hiss(t, 0.16, 'bandpass', 1800, 700, 1.2, 0.06, 0.05); hiss(t + 0.13, 0.03, 'bandpass', 3200, 2200, 3, 0.22, 0.001); ping(t + 0.13, 900, 420, 0.05, 0.05) }
  if (k === 'spray') { hiss(t, 0.022, 'bandpass', 4200, 2600, 4, 0.2, 0.001); ping(t, 1500, 800, 0.03, 0.04); hiss(t + 0.045, 0.42, 'highpass', 3800, 6200, 0.6, 0.11, 0.03) }
  if (k === 'water') { ping(t, 420, 1150, 0.09, 0.12); ping(t + 0.08, 620, 1500, 0.07, 0.05); hiss(t, 0.7, 'bandpass', 1400, 500, 0.8, 0.05, 0.04) }
}

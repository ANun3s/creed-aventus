/** Estado vivo partilhado entre DOM e WebGL. Mutável de propósito: é lido a cada quadro, sem passar pelo React. */
export interface Focus { x: number; y: number; z: number; theta: number; phi: number; dist: number }
export const live = {
  scrollY: 0, vw: 1, vh: 1, mobile: false, reduced: false, ready: false, paused: false,
  px: 0, py: 0, pointerOn: false,
  intro: 0,
  section: 'inicio', progress: 0,
  /** manipulação direta do frasco */
  user: { yaw: 0, pitch: 0, vy: 0, vp: 0, drag: false, hover: false, idle: 0, zoom: 0, cap: null as number | null, dark: false },
  /** o que está de facto no ecrã (lido por testes e acessibilidade) */
  cap: 0, press: 0, spraying: 0, sprays: 0,
  note: null as string | null, noteHover: null as string | null, explorer: 'saida' as 'saida' | 'coracao' | 'fundo' | 'tudo',
  perf: 0, focus: null as Focus | null, light: null as string | null,
  screen: new Map<string, { x: number; y: number; vis: number; r?: number }>(),
  /** posições na cena, para a câmara se aproximar do que for escolhido */
  world: new Map<string, { x: number; y: number; z: number }>(), yaw: 0,
}
type L = () => void
const ls = new Set<L>()
export const onFrame = (f: L) => { ls.add(f); return () => { ls.delete(f) } }
export const emitFrame = () => ls.forEach((f) => f())
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const damp = (a: number, b: number, l: number, dt: number) => lerp(a, b, 1 - Math.exp(-l * dt))
export const smooth = (t: number) => { t = clamp(t); return t * t * (3 - 2 * t) }
export const span = (v: number, a: number, b: number) => clamp((v - a) / (b - a))

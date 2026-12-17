/** Máquina de estados da experiência: diz quem manda no frasco (o visitante ou a narrativa) e evita animações concorrentes. */
export type Phase = 'LOADING' | 'INTRO' | 'HERO_IDLE' | 'HERO_POINTER_TRACKING' | 'HERO_DRAGGING' | 'SCROLL_TRANSITION' | 'CAP_REMOVING' | 'CAP_OPEN' | 'SPRAY_READY' | 'SPRAYING' | 'SPRAY_DISSIPATING' | 'NOTES_PRESENTATION' | 'NOTES_EXPLORER' | 'PERFORMANCE_EXPLORER' | 'EXPLODED_VIEW' | 'PRODUCT_INSPECTION' | 'CAP_REATTACHING' | 'FINAL_WATER_CONTACT' | 'FINAL_REVEAL'
export interface Ctx { ready: boolean; intro: number; section: string; progress: number; drag: boolean; pointer: boolean; cap: number; capPrev: number; sprayAge: number; dip: number; finale: number }
export const PRESS = 0.3, SPRAY_LIFE = 1.6, COOLDOWN = 0.45
const NOTES = new Set(['origem', 'saida', 'coracao', 'fundo', 'gota'])

export function resolve(c: Ctx): Phase {
  if (!c.ready) return 'LOADING'
  if (c.intro < 1 && c.section === 'inicio') return 'INTRO'
  if (c.sprayAge < PRESS) return 'SPRAYING'
  if (c.drag) return c.section === 'visualizador' ? 'PRODUCT_INSPECTION' : 'HERO_DRAGGING'
  if (c.sprayAge < SPRAY_LIFE) return 'SPRAY_DISSIPATING'
  if (c.section === 'visualizador') return 'PRODUCT_INSPECTION'
  if (Math.abs(c.cap - c.capPrev) > 0.0004 && c.cap > 0.02 && c.cap < 0.98) return c.cap > c.capPrev ? 'CAP_REMOVING' : 'CAP_REATTACHING'
  if (c.section === 'inicio') return c.progress > 0.35 ? 'SCROLL_TRANSITION' : c.pointer ? 'HERO_POINTER_TRACKING' : 'HERO_IDLE'
  if (c.section === 'borrifo' || c.section === 'ritual') return c.cap < 0.98 ? (c.cap < 0.02 ? 'SCROLL_TRANSITION' : 'CAP_OPEN') : 'SPRAY_READY'
  if (NOTES.has(c.section)) return 'NOTES_PRESENTATION'
  if (c.section === 'arquitetura') return 'NOTES_EXPLORER'
  if (c.section === 'performance') return 'PERFORMANCE_EXPLORER'
  if (c.section === 'engenharia') return 'EXPLODED_VIEW'
  if (c.section === 'encerramento') return c.finale > 0.6 ? 'FINAL_REVEAL' : c.dip > 0.05 ? 'FINAL_WATER_CONTACT' : 'SCROLL_TRANSITION'
  return 'SCROLL_TRANSITION'
}
/** Quem escreve a rotação do frasco neste estado. */
export const owner = (p: Phase): 'user' | 'story' => (p === 'HERO_DRAGGING' || p === 'PRODUCT_INSPECTION' ? 'user' : 'story')
/** Só há borrifo com a tampa fora e passado o intervalo mínimo. */
export const canSpray = (cap: number, age: number) => cap > 0.9 && age >= COOLDOWN
/** Volta completa mais próxima: ao largar, o frasco regressa pelo caminho curto, sem desenrolar voltas. */
export const nearestTurn = (yaw: number) => Math.round(yaw / (Math.PI * 2)) * Math.PI * 2

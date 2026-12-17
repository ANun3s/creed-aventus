import { Box3, Matrix4, Ray, Raycaster, Vector2, Vector3, type Camera } from 'three'
import { clamp, damp, live } from '../utils/live'
import { nearestTurn, type Phase } from '../state/machine'
import { spray } from './control'
import { state } from './director'

/** Referências vivas do frasco, preenchidas pela cena. */
export const rig = { phase: 'LOADING' as Phase, inv: new Matrix4(), world: new Matrix4(), nozzle: new Vector3(), dir: new Vector3(0, 0, 1), camera: null as Camera | null, impulses: [] as { x: number; z: number; a: number }[] }
const ray = new Raycaster(), ndc = new Vector2(), body = new Box3(new Vector3(-1.16, -2.07, -0.44), new Vector3(1.16, 2.06, 0.44)), button = new Box3(new Vector3(-0.3, 1.1, -0.3), new Vector3(0.3, 1.72, 0.3)), local = new Ray(), hit = new Vector3()
function pick(x: number, y: number): 'button' | 'body' | null {
  if (!rig.camera || state.show < 0.5) return null
  ndc.set((x / live.vw) * 2 - 1, 1 - (y / live.vh) * 2); ray.setFromCamera(ndc, rig.camera); local.copy(ray.ray).applyMatrix4(rig.inv)
  if (live.cap > 0.8 && local.intersectBox(button, hit)) return 'button'
  return local.intersectBox(body, hit) ? 'body' : null
}

const BLOCK = 'a,button,input,summary,details,label,[data-nodrag]'
let tx = 0, ty = 0
/** Arrasto com inércia. No toque, o gesto vertical continua a ser rolagem (touch-action: pan-y). */
export function bindPointer() {
  const u = live.user, cls = document.documentElement.classList
  let id = -1, lx = 0, ly = 0, sx = 0, sy = 0, moved = 0, target: 'button' | 'body' | null = null, raf = 0, mx = 0, my = 0, over: Element | null = null
  const hover = () => { raf = 0; const h = over?.closest?.(BLOCK) ? null : pick(mx, my); u.hover = !!h; cls.toggle('can-grab', h === 'body'); cls.toggle('can-press', h === 'button') }
  const move = (e: PointerEvent) => {
    if (e.pointerType === 'mouse') { live.pointerOn = true; tx = (e.clientX / innerWidth) * 2 - 1; ty = (e.clientY / innerHeight) * 2 - 1 }
    if (id === e.pointerId) {
      const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY; moved += Math.abs(dx) + Math.abs(dy)
      if (!u.drag && moved > 5 && (e.pointerType === 'mouse' || Math.abs(e.clientX - sx) > Math.abs(e.clientY - sy))) { u.drag = true; cls.add('grabbing'); live.focus = null; live.light = null }
      if (u.drag) { const k = (Math.PI * 1.5) / Math.min(innerWidth, 900); u.yaw += dx * k; u.pitch = clamp(u.pitch + dy * k * 0.7, -0.55, 0.75); u.vy = u.vy * 0.6 + dx * k * 24; u.vp = 0; u.idle = 0 }
    } else if (e.pointerType === 'mouse') { mx = e.clientX; my = e.clientY; over = e.target as Element; if (!raf) raf = requestAnimationFrame(hover) }
  }
  const down = (e: PointerEvent) => {
    if (e.button || id !== -1 || (e.target as Element).closest?.(BLOCK)) return
    target = pick(e.clientX, e.clientY); if (!target) return
    id = e.pointerId; lx = sx = e.clientX; ly = sy = e.clientY; moved = 0; u.vy = 0; if (e.pointerType === 'mouse') e.preventDefault()
  }
  const up = (e: PointerEvent) => { if (id !== e.pointerId) return; id = -1; if (target === 'button' && moved < 8 && e.type === 'pointerup') spray(); u.drag = false; cls.remove('grabbing'); u.idle = 0 }
  const out = () => { live.pointerOn = false; tx = ty = 0 }, root = document.documentElement
  addEventListener('pointermove', move, { passive: true }); addEventListener('pointerdown', down); addEventListener('pointerup', up); addEventListener('pointercancel', up); root.addEventListener('mouseleave', out)
  return () => { removeEventListener('pointermove', move); removeEventListener('pointerdown', down); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); root.removeEventListener('mouseleave', out); cls.remove('can-grab', 'can-press', 'grabbing') }
}
/** Integra inércia, regresso e ponteiro. Só esta função e o arrasto escrevem em live.user. */
export function stepUser(dt: number, stay: boolean) {
  const u = live.user; live.px = damp(live.px, tx, 3.4, dt); live.py = damp(live.py, ty, 3.4, dt)
  if (u.drag) return
  u.yaw += u.vy * dt; u.pitch = clamp(u.pitch + u.vp * dt, -0.55, 0.75); u.vy = damp(u.vy, 0, 2.6, dt); u.vp = damp(u.vp, 0, 3.2, dt); u.idle += dt
  if (u.idle > (stay ? 40 : 2.8)) { const k = Math.min(1, (u.idle - (stay ? 40 : 2.8)) / 1.5) * 2.2; u.yaw = damp(u.yaw, nearestTurn(u.yaw), k, dt); u.pitch = damp(u.pitch, 0, k, dt) }
}

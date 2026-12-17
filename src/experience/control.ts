import { live } from '../utils/live'
import { canSpray, nearestTurn } from '../state/machine'
import { sfx } from '../utils/audio'

/** Comandos que a interface dá ao frasco. Separado da cena para não arrastar o Three.js para o primeiro carregamento. */
export const cmd = { sprayAge: 99, pending: null as null | { slow: boolean } }
export function spray(slow = false) {
  if (!canSpray(live.cap, cmd.sprayAge)) return false
  cmd.pending = { slow }; cmd.sprayAge = 0; live.sprays++; sfx('spray'); return true
}
export function nudge(yaw: number, pitch = 0) { const u = live.user; u.vy += yaw; u.vp += pitch; u.idle = 0 }
export function resetBottle() { const u = live.user; u.yaw -= nearestTurn(u.yaw); u.idle = 99; u.zoom = 0; u.vy = u.vp = 0; live.focus = null; live.light = null }

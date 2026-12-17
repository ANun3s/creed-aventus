import { useSyncExternalStore } from 'react'
import { live } from './live'
/** LOW 0 · MEDIUM 1 · HIGH 2 · ULTRA 3. Primeiro desce a resolução, depois o nível. */
export type Tier = 0 | 1 | 2 | 3
export const TIER_NAMES = ['LOW', 'MEDIUM', 'HIGH', 'ULTRA'] as const
export interface Quality { tier: Tier; dpr: number; maxDpr: number }
let q: Quality = { tier: 2, dpr: 1, maxDpr: 1.5 }
const subs = new Set<() => void>()
export const getQuality = () => q
const set = (n: Partial<Quality>) => { q = { ...q, ...n }; subs.forEach((s) => s()) }
export const useQuality = () => useSyncExternalStore((s) => { subs.add(s); return () => subs.delete(s) }, getQuality, getQuality)
const tierOf = (n: number) => Math.max(0, Math.min(3, n | 0)) as Tier
const forced = () => new URLSearchParams(location.search).get('q')

export function pickTier(gpu: string, mobile: boolean, cores: number): Tier {
  if (/swiftshader|llvmpipe|software|basic render/i.test(gpu)) return 0
  if (mobile) return cores <= 4 ? 0 : 1
  if (/intel.*(hd|uhd)|radeon\(tm\) graphics|radeon.*vega|mali|adreno/i.test(gpu)) return 1
  return /rtx|rx [67]\d{3}|apple m[2-9]/i.test(gpu) ? 3 : 2
}
export function detectQuality(gl: WebGL2RenderingContext | null) {
  const mobile = matchMedia('(pointer: coarse)').matches || innerWidth < 760
  const ext = gl?.getExtension('WEBGL_debug_renderer_info'), gpu = ext ? String(gl!.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : ''
  const f = forced(), tier = f !== null ? tierOf(+f) : pickTier(gpu, mobile, navigator.hardwareConcurrency ?? 8)
  const maxDpr = Math.min(devicePixelRatio || 1, [1, 1.35, 1.6, 2][tier])
  set({ tier, maxDpr, dpr: maxDpr })
}
let acc = 0, n = 0, calm = 0, slow = 0, since = 0
export function sampleFrame(dt: number) {
  if (dt > 0.25 || live.intro < 1) return // a compilação inicial não conta
  since += dt; if (since < 3) return // nem a montagem dos ingredientes, logo a seguir à abertura
  acc += dt; n++
  if (acc < 1.2) return
  const fps = n / acc; acc = n = 0
  if (forced() !== null) return
  if (fps < 42) { calm = 0
    if (++slow < 2) return; slow = 0 // um soluço isolado não baixa a qualidade
    if (q.dpr > 0.9) set({ dpr: Math.max(0.85, q.dpr - 0.15) })
    else if (q.tier > 0) set({ tier: tierOf(q.tier - 1) })
  } else if ((slow = 0), fps > 55 && q.dpr < q.maxDpr && ++calm > 3) { calm = 0; set({ dpr: Math.min(q.maxDpr, q.dpr + 0.1) }) }
}

import { Color } from 'three'
import { clamp, lerp, live, smooth } from '../utils/live'
import { measureMoves, sampleMoves } from './moves'

/**
 * A partitura: um único conjunto de estados ligado à posição real da rolagem.
 * Cada marca diz "quando a secção X estiver em a (0 = topo alinhado, 1 = fim), a cena está assim".
 * top/heart/base/drop são fases: 0 por entrar, 1 em cena, 2 em cena mais adiante, 3 já saiu.
 */
export interface Shot {
  theta: number; phi: number; dist: number; ty: number; sx: number; sy: number
  rot: number; lift: number; cap: number; ex: number
  bg: string; bg2: string; spot: number; dark: number; envRot: number; envI: number; key: number; keyC: string; sweep: number
  water: number; title: number; words: number; year: number; finale: number; dip: number
  drop: number; top: number; heart: number; base: number; explorer: number; ribbon: number; waves: number
  lens: number; flat: number; show: number
}
const BASE: Shot = {
  theta: 0, phi: 0.05, dist: 14.1, ty: 0.02, sx: 0, sy: 0, rot: 0, lift: 0, cap: 0, ex: 0,
  bg: '#F8F8F6', bg2: '#E6E6E2', spot: 0, dark: 0, envRot: 0, envI: 1, key: 1.1, keyC: '#ffffff', sweep: 0,
  water: 0, title: 0, words: 0, year: 0, finale: 0, dip: 0, drop: 0, top: 0, heart: 0, base: 0, explorer: 0, ribbon: 0, waves: 0, lens: 0, flat: 0, show: 1,
}
type S = Partial<Shot>
export interface Cue { id: string; at: number; s: S; m?: S }
const PAST: S = { drop: 3, flat: 1, words: 4 }
const SPRAY: S = { bg: '#c6c6c2', bg2: '#8f8f8c', spot: 0.5, cap: 1, key: 0.9 }
const TOP: S = { ...PAST, bg: '#FBFAF3', bg2: '#E9E9D8', key: 1.5, keyC: '#fff6dc', dist: 13.6 }
const HEART: S = { ...PAST, bg: '#FAF5E8', bg2: '#E9DDC2', key: 1.7, keyC: '#ffeec8', top: 3, ribbon: 2, dist: 13.2 }
const DEEP: S = { ...PAST, bg: '#1c1c1c', bg2: '#060606', dark: 1, key: 1.5, top: 3, heart: 3, ribbon: 2, spot: 0.35 }
const AFTER: S = { ...PAST, top: 3, heart: 3, base: 3, ribbon: 2 }
const OG: S[] = [{ bg: '#F7F9EF', bg2: '#DFE4D0', dist: 14.4 }, { bg: '#FBF6E6', bg2: '#EADFBF', dist: 14.2, keyC: '#fff4d8' }, { bg: '#F4EEE6', bg2: '#DAD0C4', dist: 14.4, keyC: '#fff1e0' }], OM: S = { dist: 22, sy: 0.012 }
const MS: S = { sx: 0, sy: 0.2, dist: 22 }

export const CUES: Cue[] = [
  { id: 'inicio', at: 0, s: { water: 1, title: 1, lift: 0.16, ty: -0.02 }, m: { dist: 18.5, sy: 0.03 } },
  { id: 'descoberta', at: 0, s: { bg: '#FFFFFF', bg2: '#ECECEA', sx: 0.2, dist: 12.2, rot: 0.42 }, m: { sx: 0, sy: 0.225, dist: 22 } },
  { id: 'descoberta', at: 0.32, s: { bg: '#FFFFFF', bg2: '#ECECEA', sx: 0.21, dist: 8.6, ty: 0.42, rot: 0.62, envRot: 0.35 }, m: { sx: 0, sy: 0.225, dist: 20, ty: 0.02 } },
  { id: 'descoberta', at: 0.72, s: { bg: '#FFFFFF', bg2: '#E8E8E5', sx: 0.21, dist: 11.2, rot: -0.68, phi: 0.16, sweep: 1, envRot: -0.2 }, m: { sx: 0, sy: 0.225, dist: 22.5 } },
  { id: 'descoberta', at: 1, s: { bg: '#F6F6F4', bg2: '#E0E0DC', sweep: 2 }, m: { dist: 19 } },
  { id: 'borrifo', at: 0, s: { bg: '#E8E8E5', bg2: '#CFCFCB', dist: 12.6 }, m: { dist: 18 } },
  { id: 'borrifo', at: 0.26, s: { ...SPRAY, bg: '#DCDCD8', bg2: '#B4B4B0', dist: 10.4, ty: 1.0, phi: 0.1 }, m: { dist: 14 } },
  { id: 'borrifo', at: 0.44, s: { ...SPRAY, dist: 4.5, ty: 1.36, rot: -0.72, phi: 0.12, sx: 0.12 }, m: { sx: 0.1, sy: 0.06, dist: 6.4 } },
  { id: 'borrifo', at: 0.74, s: { ...SPRAY, dist: 5.2, ty: 1.42, rot: -0.98, phi: 0.03, sx: 0.2 }, m: { sx: 0.18, sy: 0.06, dist: 7.4 } },
  { id: 'borrifo', at: 1, s: { ...SPRAY, dist: 5.8, ty: 1.42, rot: -1.15, phi: 0, sx: 0.26 }, m: { sx: 0.24, sy: 0.04, dist: 8 } },
  { id: 'gota', at: 0, s: { ...SPRAY, dist: 5.6, ty: 1.42, rot: -1.2, sx: 0.34, lens: 0.12, drop: 0.9 }, m: { sx: 0.32, dist: 8 } },
  { id: 'gota', at: 0.4, s: { ...SPRAY, dist: 5.6, ty: 1.36, rot: -1.2, sx: 0.38, lens: 0.8, drop: 1.2 }, m: { sx: 0.34, dist: 8 } },
  { id: 'gota', at: 0.58, s: { ...SPRAY, bg: '#F6F6EC', bg2: '#DEDECB', spot: 0, dist: 6.4, ty: 1.2, rot: -1.2, sx: 0.4, lens: 1, drop: 1.5 }, m: { dist: 9 } },
  { id: 'gota', at: 0.585, s: { bg: '#F6F6EC', bg2: '#DEDECB', dist: 6.4, ty: 1.2, sx: 0.4, lens: 1, show: 0, drop: 1.51, lift: -6.2, rot: -1.2 }, m: { dist: 9 } },
  { id: 'gota', at: 0.86, s: { bg: '#FCFBF6', bg2: '#ECECE4', lens: 1, flat: 0.75, show: 0.02, drop: 2.3, lift: -5.4, rot: -0.9 }, m: { dist: 18.5 } },
  { id: 'gota', at: 1, s: { bg: '#FCFBF6', bg2: '#ECECE4', lens: 1, flat: 1, drop: 2.7, lift: -3.4, rot: -0.7 }, m: { dist: 18.5 } },
  // cada palavra chega, fica um tempo em cena e só então a roda avança
  { id: 'origem', at: 0, s: { ...PAST, words: 0.05, dist: 15 }, m: OM },
  { id: 'origem', at: 0.13, s: { ...PAST, ...OG[0], words: 1 }, m: OM }, { id: 'origem', at: 0.25, s: { ...PAST, ...OG[0], words: 1 }, m: OM },
  { id: 'origem', at: 0.41, s: { ...PAST, ...OG[1], words: 2 }, m: OM }, { id: 'origem', at: 0.52, s: { ...PAST, ...OG[1], words: 2 }, m: OM },
  { id: 'origem', at: 0.68, s: { ...PAST, ...OG[2], words: 3 }, m: OM }, { id: 'origem', at: 0.84, s: { ...PAST, ...OG[2], words: 3.5 }, m: OM }, { id: 'origem', at: 1, s: { ...PAST, ...OG[2], words: 3.5 }, m: OM },
  { id: 'saida', at: 0, s: { ...TOP, top: 0.35, sx: -0.01, rot: 0.1 }, m: MS },
  { id: 'saida', at: 0.34, s: { ...TOP, top: 1, sx: -0.035, rot: 0.38, ribbon: 0.1 }, m: MS },
  { id: 'saida', at: 0.78, s: { ...TOP, top: 2, sx: -0.035, rot: 0.1, ribbon: 1, phi: 0.1 }, m: MS },
  { id: 'saida', at: 1, s: { ...TOP, top: 2.3, sx: -0.01, rot: -0.1, ribbon: 1.6, bg: '#FAF6E9', bg2: '#E9E0C6' }, m: MS },
  { id: 'coracao', at: 0, s: { ...HEART, heart: 0.35, rot: -0.3 }, m: MS },
  { id: 'coracao', at: 0.3, s: { ...HEART, heart: 1, rot: 0.1, phi: 0.02 }, m: MS },
  { id: 'coracao', at: 0.82, s: { ...HEART, heart: 2, rot: 0.95, phi: 0.12 }, m: MS },
  { id: 'coracao', at: 1, s: { ...HEART, heart: 2.3, rot: 1.2, bg: '#D9D2C4', bg2: '#A79F90', dark: 0.15 }, m: MS },
  { id: 'fundo', at: 0, s: { ...DEEP, base: 0.4, rot: 0.9, dist: 12.6, bg: '#3a3937', bg2: '#151515', dark: 0.85 }, m: { ...MS } },
  { id: 'fundo', at: 0.36, s: { ...DEEP, base: 1, rot: 0.5, dist: 12.4, sx: -0.05, theta: 0.22, envRot: 0.3 }, m: { ...MS, dist: 21 } },
  { id: 'fundo', at: 0.82, s: { ...DEEP, base: 2, rot: -0.1, dist: 12, sx: -0.05, theta: -0.16, envRot: -0.5, sweep: 1 }, m: { ...MS, dist: 21 } },
  { id: 'fundo', at: 1, s: { ...DEEP, base: 2.35, rot: -0.1, dist: 12.6, bg: '#4a4947', bg2: '#1c1c1b', dark: 0.7, sweep: 2 }, m: MS },
  { id: 'arquitetura', at: 0, s: { ...AFTER, explorer: 1, dist: 15.4 }, m: { ...MS, dist: 24 } },
  { id: 'arquitetura', at: 1, s: { ...AFTER, explorer: 1, dist: 15.4 }, m: { ...MS, dist: 24 } },
  { id: 'performance', at: 0, s: { ...AFTER, waves: 1, sx: -0.2, dist: 14.4, rot: 0.3 }, m: { sx: 0, sy: 0.23, dist: 25 } },
  { id: 'performance', at: 1, s: { ...AFTER, waves: 1, sx: -0.2, dist: 14.4, rot: -0.2 }, m: { sx: 0, sy: 0.23, dist: 25 } },
  { id: 'engenharia', at: 0, s: { ...AFTER, bg: '#EDEDEA', bg2: '#D2D2CE', rot: 0.5, dist: 13.4, sx: 0.16 }, m: { sx: 0, dist: 20, sy: 0.08 } },
  { id: 'engenharia', at: 0.34, s: { ...AFTER, bg: '#E8E8E5', bg2: '#CACAC6', rot: 0.72, ex: 1, sx: 0.06, dist: 16, ty: 0.82, phi: 0.14 }, m: { dist: 25, sy: 0.08, sx: -0.12 } },
  { id: 'engenharia', at: 0.66, s: { ...AFTER, bg: '#E8E8E5', bg2: '#CACAC6', rot: 0.5, ex: 1, sx: 0.06, dist: 16, ty: 0.82, phi: 0.08 }, m: { dist: 25, sy: 0.08, sx: -0.12 } },
  { id: 'engenharia', at: 1, s: { ...AFTER, bg: '#F4F4F2', bg2: '#DADAD6', dist: 13.6, sweep: 1 }, m: { dist: 19, sy: 0.04 } },
  { id: 'visualizador', at: 0, s: { ...AFTER, bg: '#FFFFFF', bg2: '#EFEFED', dist: 12.8, sweep: 2 }, m: { dist: 19.5, sy: 0.03 } },
  { id: 'visualizador', at: 1, s: { ...AFTER, bg: '#FFFFFF', bg2: '#EFEFED', dist: 12.8 }, m: { dist: 19.5, sy: 0.03 } },
  { id: 'ritual', at: 0, s: { ...AFTER, bg: '#EFEFEC', bg2: '#C9C9C4', sx: 0.22, rot: -0.75, cap: 1, dist: 12.8, ty: 0.42 }, m: { sx: -0.06, sy: 0.22, dist: 24 } },
  { id: 'ritual', at: 1, s: { ...AFTER, bg: '#EFEFEC', bg2: '#C9C9C4', sx: 0.22, rot: -0.95, cap: 1, dist: 12.6, ty: 0.42 }, m: { sx: -0.06, sy: 0.22, dist: 24 } },
  { id: 'historia', at: 0, s: { ...AFTER, year: 1, sx: -0.16, rot: 0.35, dist: 13 }, m: { ...MS, dist: 24.5, sy: 0.175 } },
  { id: 'historia', at: 1, s: { ...AFTER, year: 1, sx: -0.16, rot: 0.05, dist: 13 }, m: { ...MS, dist: 24.5, sy: 0.175 } },
  { id: 'ficha', at: 0, s: { ...AFTER, bg: '#FFFFFF', bg2: '#FFFFFF', dist: 18, lift: 3 } },
  { id: 'ficha', at: 1, s: { ...AFTER, bg: '#FFFFFF', bg2: '#F2F2F0', dist: 17, lift: 2.1 } },
  { id: 'encerramento', at: 0, s: { ...AFTER, bg: '#FFFFFF', bg2: '#EAEAE7', dist: 17, lift: 1.1, water: 1, phi: 0.12, rot: -0.35, ty: 0.1 }, m: { dist: 20 } },
  { id: 'encerramento', at: 0.42, s: { ...AFTER, bg: '#FBFBFA', bg2: '#E2E2DE', dist: 15.4, lift: 0.5, water: 1, phi: 0.17, rot: -0.18, ty: 0.1 }, m: { dist: 15 } },
  { id: 'encerramento', at: 0.62, s: { ...AFTER, bg2: '#DADAD6', dist: 14, lift: -0.04, water: 1, phi: 0.19, theta: 0.3, ty: -0.2, dip: 1 }, m: { dist: 14 } },
  { id: 'encerramento', at: 1, s: { ...AFTER, dist: 16, lift: -0.04, water: 1, phi: 0.07, ty: 0.12, sy: 0.1, dip: 1, finale: 1, sweep: 1 }, m: { dist: 20, sy: 0.13 } },
]
type Num = { [K in keyof Shot]: Shot[K] extends number ? K : never }[keyof Shot]
type Col = Exclude<keyof Shot, Num>
const KEYS = Object.keys(BASE) as (keyof Shot)[], NUM = KEYS.filter((k) => typeof BASE[k] === 'number') as Num[], COL = KEYS.filter((k) => typeof BASE[k] === 'string') as Col[]
export type State = { [K in Num]: number } & { [K in Col]: Color }
interface Mark { y: number; n: number[]; c: Color[] }
let marks: Mark[] = [], secs: { id: string; top: number; h: number }[] = []
export const state = Object.fromEntries([...NUM.map((k) => [k, BASE[k]]), ...COL.map((k) => [k, new Color(BASE[k])])]) as State
export const FLOOR = -2.06
/**
 * No telemóvel estas secções são mais altas do que o ecrã e o texto corre. O frasco corre com ele, preso à página,
 * em vez de ficar parado por trás das letras. A secção seguinte traz o frasco consigo, de baixo.
 */
const FLOWS = ['performance', 'ritual', 'historia']
export function flowOffset(y: number) {
  if (!live.mobile) return 0
  for (let i = 0; i < secs.length; i++) {
    const s = secs[i], end = s.top + s.h, out = s.top + Math.max(0.56 * live.vh, s.h - live.vh)
    if (!FLOWS.includes(s.id) || y < s.top || y >= end || s.h < live.vh * 1.4) continue
    // depois da história vem a ficha, opaca: aí o frasco só precisa de sair por cima
    return y > out && s.id !== 'historia' ? (y - end) / live.vh : (y - s.top) / live.vh
  }
  return 0
}

export function measure() {
  live.vw = innerWidth; live.vh = innerHeight; live.mobile = innerWidth / innerHeight < 0.85 || innerWidth < 760
  const box = new Map<string, { id: string; top: number; h: number }>(), out: Mark[] = []
  for (const c of CUES) {
    let b = box.get(c.id); if (!b) { const el = document.getElementById(c.id); if (!el) continue; b = { id: c.id, top: el.getBoundingClientRect().top + scrollY, h: el.offsetHeight }; box.set(c.id, b) }
    const s = { ...BASE, ...c.s, ...(live.mobile ? c.m : null) }
    out.push({ y: b.top + c.at * Math.max(0, b.h - live.vh), n: NUM.map((k) => s[k]), c: COL.map((k) => new Color(s[k])) })
  }
  marks = out.sort((a, b) => a.y - b.y); secs = [...box.values()]; measureMoves(box, live.vh)
}
export function sample(y: number) {
  sampleMoves(y)
  if (marks.length) {
    let i = 0; while (i < marks.length - 2 && y > marks[i + 1].y) i++
    const a = marks[i], b = marks[i + 1] ?? a, t = smooth((y - a.y) / Math.max(1, b.y - a.y))
    NUM.forEach((k, j) => { state[k] = lerp(a.n[j], b.n[j], t) }); COL.forEach((k, j) => { state[k].copy(a.c[j]).lerp(b.c[j], t) })
  }
  const mid = y + live.vh * 0.5; for (const s of secs) if (mid >= s.top && mid < s.top + s.h) { live.section = s.id; live.progress = clamp((y - s.top) / Math.max(1, s.h - live.vh)) }
}

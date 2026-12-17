import { live } from '../utils/live'

/**
 * Coreografia do frasco: voltas, cambalhota, inclinação e subida, por cima da partitura.
 * As marcas ficam nos momentos de leitura, sempre com voltas inteiras: o frasco dança entre capítulos e chega direito a cada um.
 * A curva é contínua (Hermite monótona), para não haver pára-arranca entre marcas.
 * at = posição na secção (0 a 1); dy = desvio em alturas de ecrã; yaw e tip em voltas; roll em radianos.
 */
interface Key { id: string; at: number; dy?: number; yaw: number; tip?: number; roll?: number; y?: number }
const KEYS: Key[] = [
  { id: 'inicio', at: 0, yaw: 0, tip: 0 },
  { id: 'descoberta', at: 0, dy: -0.42, yaw: 0.45, tip: 0.5, roll: 0.42, y: 0.5 }, // cambalhota: mostra o topo da tampa e a base
  { id: 'descoberta', at: 0.14, yaw: 1 }, { id: 'descoberta', at: 0.36, yaw: 1 },
  { id: 'descoberta', at: 0.95, yaw: 1.28, roll: -0.12 },
  { id: 'borrifo', at: 0.16, yaw: 2 }, { id: 'gota', at: 1, yaw: 2 },
  // origem: uma volta por palavra, inclinando-se para ela
  { id: 'origem', at: 0.1, yaw: 2.04, roll: 0.13 }, { id: 'origem', at: 0.24, yaw: 2.06, roll: 0.12 },
  { id: 'origem', at: 0.42, yaw: 2.95, roll: -0.14 }, { id: 'origem', at: 0.48, yaw: 2.95, roll: -0.13 },
  { id: 'origem', at: 0.7, yaw: 4.05, roll: 0.13 }, { id: 'origem', at: 0.8, yaw: 4.03, roll: 0.1 }, { id: 'origem', at: 0.94, yaw: 4 },
  { id: 'saida', at: 0, yaw: 4.1, roll: -0.3, tip: 1.03 }, { id: 'saida', at: 0.3, yaw: 4, roll: 0.06 }, { id: 'saida', at: 0.78, yaw: 4, roll: -0.08 },
  { id: 'coracao', at: 0, yaw: 4.6, roll: 0.24, tip: 0.97 }, { id: 'coracao', at: 0.28, yaw: 5, roll: -0.05 }, { id: 'coracao', at: 0.8, yaw: 5, roll: 0.07 },
  { id: 'fundo', at: 0, yaw: 5.6, roll: -0.26, tip: 1.05 }, { id: 'fundo', at: 0.34, yaw: 6, roll: 0.09 }, { id: 'fundo', at: 0.82, yaw: 6, roll: -0.09 },
  { id: 'arquitetura', at: 0, yaw: 6.85, roll: 0.1 }, { id: 'arquitetura', at: 0.3, yaw: 7 }, { id: 'arquitetura', at: 1, yaw: 7 },
  { id: 'performance', at: 0, yaw: 7, roll: 0.12 }, { id: 'performance', at: 1, yaw: 7, roll: -0.05 },
  { id: 'engenharia', at: 0.06, yaw: 8 }, { id: 'engenharia', at: 0.76, yaw: 8 }, 
  { id: 'visualizador', at: 0, yaw: 9 }, { id: 'visualizador', at: 1, yaw: 9 },
  { id: 'ritual', at: 0, dy: -0.5, yaw: 9.1, roll: 0.16 }, { id: 'ritual', at: 0.15, yaw: 9, roll: -0.06 }, { id: 'ritual', at: 1, yaw: 9, roll: -0.03 },
  { id: 'historia', at: 0.1, yaw: 10, roll: 0.05 }, { id: 'historia', at: 1, yaw: 10, roll: -0.04 },
  { id: 'ficha', at: 1, yaw: 10, roll: 0.3, tip: 0.94 },
  // encerramento: uma última volta a descer, e direito antes de tocar na água
  { id: 'encerramento', at: 0.1, yaw: 10.25, roll: 0.22, tip: 0.96 }, { id: 'encerramento', at: 0.46, yaw: 11, roll: 0.03 }, { id: 'encerramento', at: 0.58, yaw: 11 }, { id: 'encerramento', at: 1, yaw: 11 },
]
const T = Math.PI * 2
export const move = { yaw: 0, tip: 0, roll: 0, y: 0 }
let ys: number[] = [], vs: number[][] = [], ms: number[][] = []
export function measureMoves(box: Map<string, { top: number; h: number }>, vh: number) {
  const k = KEYS.filter((q) => box.has(q.id)).map((q) => { const b = box.get(q.id)!; return { y: b.top + q.at * Math.max(0, b.h - vh) + (q.dy ?? 0) * vh, v: [q.yaw * T, (q.tip ?? (q.id === 'inicio' ? 0 : 1)) * T, q.roll ?? 0, q.y ?? 0] } }).sort((a, b) => a.y - b.y)
  ys = k.map((q) => q.y); vs = [0, 1, 2, 3].map((c) => k.map((q) => q.v[c]))
  ms = vs.map((v) => { // declives de Fritsch-Carlson: passa pelas marcas sem as ultrapassar
    const d = v.slice(1).map((x, i) => (x - v[i]) / Math.max(1, ys[i + 1] - ys[i]))
    return v.map((_, i) => (i === 0 || i === v.length - 1 || d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i])))
  })
}
export function sampleMoves(y: number) {
  if (ys.length < 2) return
  let i = 0; while (i < ys.length - 2 && y > ys[i + 1]) i++
  const h = Math.max(1, ys[i + 1] - ys[i]), t = Math.min(1, Math.max(0, (y - ys[i]) / h)), t2 = t * t, t3 = t2 * t
  const at = (c: number) => (2 * t3 - 3 * t2 + 1) * vs[c][i] + (t3 - 2 * t2 + t) * h * ms[c][i] + (3 * t2 - 2 * t3) * vs[c][i + 1] + (t3 - t2) * h * ms[c][i + 1]
  if (live.reduced) { move.yaw = move.tip = move.roll = move.y = 0; return }
  move.yaw = at(0); move.tip = at(1); move.roll = at(2); move.y = at(3)
}
/** Aproxima um ângulo do alvo por voltas inteiras: numa viagem longa pela página o frasco não gira dezenas de vezes. */
export const nearTurns = (cur: number, goal: number) => { const d = goal - cur; return Math.abs(d) > T * 1.2 ? cur + Math.sign(d) * Math.floor(Math.abs(d) / T) * T : cur }

import { describe, expect, it } from 'vitest'
import { measureMoves, move, nearTurns, sampleMoves } from '../src/experience/moves'
import { fillHeight } from '../src/experience/fill'
const T = Math.PI * 2, VH = 900
// alturas reais das secções, em centésimos do ecrã
const H = { inicio: 100, descoberta: 175, borrifo: 270, gota: 190, origem: 400, saida: 215, coracao: 230, fundo: 210, arquitetura: 135, performance: 150, engenharia: 240, visualizador: 115, ritual: 125, historia: 135, ficha: 330, encerramento: 230 }
let top = 0; const box = new Map(Object.entries(H).map(([id, h]) => { const b = { top, h: h * VH / 100 }; top += b.h; return [id, b] })); measureMoves(box, VH)
describe('coreografia', () => {
  it('é contínua: sem saltos em toda a página', () => { let p = { ...move }; sampleMoves(0); p = { ...move }; for (let y = 5; y < top - VH; y += 5) { sampleMoves(y); expect(Math.abs(move.yaw - p.yaw)).toBeLessThan(0.1); expect(Math.abs(move.tip - p.tip)).toBeLessThan(0.1); p = { ...move } } })
  it('chega direito aos momentos de leitura', () => { for (const [id, at] of [['inicio', 0], ['descoberta', 0.36], ['borrifo', 0.6], ['engenharia', 0.5], ['visualizador', 0.5], ['encerramento', 1]] as const) { const b = box.get(id)!; sampleMoves(b.top + at * Math.max(0, b.h - 900)); expect(Math.cos(move.yaw)).toBeGreaterThan(0.999); expect(Math.cos(move.tip)).toBeGreaterThan(0.999); expect(Math.abs(move.roll)).toBeLessThan(0.02) } })
  it('corta voltas inteiras nas viagens longas', () => { const c = nearTurns(0, 11 * T); expect(Math.abs(11 * T - c)).toBeLessThan(T * 1.21); expect(Math.cos(c)).toBeCloseTo(1) })
  it('o líquido mantém-se dentro do frasco em qualquer ângulo', () => { for (let a = 0; a < T; a += 0.2) expect(Math.abs(fillHeight(Math.sin(a), Math.cos(a), 0))).toBeLessThan(1.7); expect(fillHeight(0, 1, 0)).toBeGreaterThan(0.2) })
})

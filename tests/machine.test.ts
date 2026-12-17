import { describe, expect, it } from 'vitest'
import { canSpray, COOLDOWN, nearestTurn, owner, resolve, type Ctx } from '../src/state/machine'
import { pickTier } from '../src/utils/quality'
import { NOTES, SHEET, SOURCES, HISTORY, REPORTS } from '../src/data/aventus'
import { CUES } from '../src/experience/director'

const base: Ctx = { ready: true, intro: 1, section: 'inicio', progress: 0, drag: false, pointer: false, cap: 0, capPrev: 0, sprayAge: 99, dip: 0, finale: 0 }
const r = (o: Partial<Ctx>) => resolve({ ...base, ...o })

describe('máquina de estados', () => {
  it('abre: LOADING, INTRO, HERO_IDLE', () => {
    expect(r({ ready: false })).toBe('LOADING')
    expect(r({ intro: 0.4 })).toBe('INTRO')
    expect(r({})).toBe('HERO_IDLE')
  })
  it('hero distingue ponteiro, arrasto e saída por rolagem', () => {
    expect(r({ pointer: true })).toBe('HERO_POINTER_TRACKING')
    expect(r({ drag: true, pointer: true })).toBe('HERO_DRAGGING')
    expect(r({ progress: 0.8 })).toBe('SCROLL_TRANSITION')
  })
  it('tampa: remoção, pronta a borrifar e recolocação', () => {
    expect(r({ section: 'borrifo', cap: 0.5, capPrev: 0.45 })).toBe('CAP_REMOVING')
    expect(r({ section: 'borrifo', cap: 1, capPrev: 1 })).toBe('SPRAY_READY')
    expect(r({ section: 'borrifo', cap: 0.5, capPrev: 0.55 })).toBe('CAP_REATTACHING')
    expect(r({ section: 'borrifo', cap: 0.5, capPrev: 0.5 })).toBe('CAP_OPEN')
  })
  it('borrifo tem prioridade sobre o arrasto e depois dissipa', () => {
    expect(r({ section: 'borrifo', cap: 1, capPrev: 1, sprayAge: 0.05, drag: true })).toBe('SPRAYING')
    expect(r({ section: 'borrifo', cap: 1, capPrev: 1, sprayAge: 0.9 })).toBe('SPRAY_DISSIPATING')
  })
  it('cada capítulo tem o seu estado', () => {
    expect(r({ section: 'saida' })).toBe('NOTES_PRESENTATION')
    expect(r({ section: 'arquitetura' })).toBe('NOTES_EXPLORER')
    expect(r({ section: 'performance' })).toBe('PERFORMANCE_EXPLORER')
    expect(r({ section: 'engenharia' })).toBe('EXPLODED_VIEW')
    expect(r({ section: 'visualizador' })).toBe('PRODUCT_INSPECTION')
    expect(r({ section: 'encerramento', dip: 0.4 })).toBe('FINAL_WATER_CONTACT')
    expect(r({ section: 'encerramento', dip: 1, finale: 1 })).toBe('FINAL_REVEAL')
  })
  it('só o visitante manda quando segura o frasco', () => {
    expect(owner('HERO_DRAGGING')).toBe('user')
    expect(owner('PRODUCT_INSPECTION')).toBe('user')
    expect(owner('SCROLL_TRANSITION')).toBe('story')
  })
})

describe('borrifador', () => {
  it('não borrifa com a tampa posta nem durante o intervalo', () => {
    expect(canSpray(0, 99)).toBe(false)
    expect(canSpray(1, COOLDOWN / 2)).toBe(false)
    expect(canSpray(1, COOLDOWN)).toBe(true)
  })
})

describe('regresso do frasco', () => {
  it('escolhe a volta mais próxima', () => {
    expect(nearestTurn(0.4)).toBeCloseTo(0)
    expect(nearestTurn(6)).toBeCloseTo(Math.PI * 2)
    expect(nearestTurn(-12)).toBeCloseTo(-Math.PI * 4)
  })
})

describe('qualidade', () => {
  it('classifica o aparelho', () => {
    expect(pickTier('Google SwiftShader', false, 8)).toBe(0)
    expect(pickTier('Adreno 740', true, 8)).toBe(1)
    expect(pickTier('AMD Radeon(TM) Graphics', false, 16)).toBe(1)
    expect(pickTier('NVIDIA GeForce RTX 4070', false, 16)).toBe(3)
  })
})

describe('dados', () => {
  it('nove notas, três por etapa', () => {
    expect(NOTES).toHaveLength(9)
    for (const s of ['saida', 'coracao', 'fundo']) expect(NOTES.filter((n) => n.stage === s)).toHaveLength(3)
  })
  it('toda a referência aponta para uma fonte', () => {
    for (const s of [...SHEET.flatMap((x) => x.src ?? []), ...HISTORY.map((x) => x.s), ...REPORTS.map((x) => x.s)]) expect(SOURCES[s]?.url).toMatch(/^https:\/\//)
  })
  it('sem percentagens inventadas', () => {
    expect(JSON.stringify([NOTES, REPORTS])).not.toMatch(/\d\s?%/)
  })
})

describe('partitura', () => {
  it('cada secção avança no tempo', () => {
    const last = new Map<string, number>()
    for (const c of CUES) { expect(c.at).toBeGreaterThanOrEqual(last.get(c.id) ?? 0); last.set(c.id, c.at) }
    expect(last.size).toBeGreaterThanOrEqual(15)
  })
})

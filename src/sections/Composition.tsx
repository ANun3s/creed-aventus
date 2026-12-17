import { useCallback, useEffect, useState, type CSSProperties } from 'react'
import { Beat, Mark, Pins, Words, noteLabel } from '../components/ui'
import { FACTORS, NOTE, NOTES, ORDER, REPORTS, SOURCES, STAGES, STEPS, notesOf, type Stage } from '../data/aventus'
import { useActive, useScrollAway } from '../hooks/useScroll'
import { live } from '../utils/live'

const IDS = Object.fromEntries(ORDER.map((s) => [s, notesOf(s).map((n) => n.id)])) as Record<Stage, string[]>
const ALL = NOTES.map((n) => n.id)
const H: Record<Stage, number> = { saida: 215, coracao: 230, fundo: 210 }
const shown = () => live.progress > 0.16 && live.progress < 0.9

/** Uma etapa da composição. Apontar para um ingrediente mostra o resumo; escolher aproxima a câmera e abre a descrição. */
export function StageSection({ stage }: { stage: Stage }) {
  const S = STAGES[stage], on = useActive(stage), [sel, setSel] = useState<string | null>(null), [hov, setHov] = useState<string | null>(null)
  const close = useCallback(() => { setSel(null); live.focus = null; live.note = null }, [])
  useEffect(() => { if (!on) { setSel(null); setHov(null); if (live.note && IDS[stage].includes(live.note)) { live.note = null; live.focus = null } } }, [on, stage])
  useEffect(() => { if (on) live.noteHover = hov }, [hov, on])
  useScrollAway(!!sel, close)
  useEffect(() => { if (!sel) return; const k = (e: KeyboardEvent) => { if (e.key === 'Escape') close() }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [sel, close])
  const pick = (id: string) => { if (sel === id) return close(); setSel(id); live.note = id; const w = live.world.get('n:' + id); if (w) live.focus = { x: w.x * 0.72, y: w.y * 0.8, z: w.z * 0.5, theta: 0, phi: 0.04, dist: live.mobile ? 11 : 8.6 } }
  const n = sel ? NOTE[sel] : hov ? NOTE[hov] : null
  return <section id={stage} className={`stage-${stage}`} aria-labelledby={`h-${stage}`} style={{ '--h': H[stage] } as CSSProperties}><div className="pin">
    <Pins s={stage} ids={IDS[stage]} k="n" sel={sel} onPick={pick} onHover={setHov} label={noteLabel} ready={shown} />
    <Beat s={stage} a={0.1} b={0.94} className={`${stage === 'fundo' ? 'col-r' : 'col-l'} low notes-text`} sel={!!sel}>
      <Mark n={S.n}>{S.en}</Mark>
      <Words id={`h-${stage}`} className="t1">{S.title}</Words>
      <div className="note-tabs">{notesOf(stage).map((x) => <button key={x.id} type="button" aria-pressed={sel === x.id} onClick={() => pick(x.id)}>{x.short}</button>)}</div>
      <div className="swap" aria-live="polite">
        {n ? <div key={n.id} className="note-in"><h3>{n.name}</h3><p>{n.profile} {n.role}</p>{sel && <><p>{n.text}</p>{n.accord && <p className="fine">Acorde: o objeto é uma interpretação visual, não prova de que o ingrediente exista na fórmula.</p>}<button type="button" className="txt" onClick={close}>Voltar à composição</button></>}</div>
          : <div key="t" className="note-in"><p>{S.text}</p></div>}
      </div>
      <ul className="sr">{notesOf(stage).map((x) => <li key={x.id}>{x.name}. {x.profile}</li>)}</ul>
      {stage === 'coracao' && !n && <p className="fine">Abacaxi e jasmim são acordes. As imagens interpretam o cheiro, não comprovam a presença da matéria-prima.</p>}
    </Beat>
  </div></section>
}

/* ------------------------------------------------ explorador */
export function Explorer() {
  const on = useActive('arquitetura'), [view, setView] = useState<Stage | 'tudo'>('saida'), [sel, setSel] = useState<string | null>('bergamota')
  useEffect(() => { live.explorer = view }, [view])
  useEffect(() => { if (on) live.note = sel; return () => { if (on) live.note = null } }, [sel, on])
  const go = (v: Stage | 'tudo') => { setView(v); setSel(v === 'tudo' ? null : IDS[v][0]) }
  const pick = (id: string) => { if (view !== 'tudo') setView(NOTE[id].stage); setSel(id) }
  const keys = (e: React.KeyboardEvent) => {
    const i = ALL.indexOf((e.target as HTMLElement).dataset.note ?? ''); if (i < 0) return
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return
    e.preventDefault(); const id = ALL[(i + d + ALL.length) % ALL.length]; pick(id); e.currentTarget.querySelector<HTMLElement>(`[data-note=${id}]`)?.focus()
  }
  const n = sel ? NOTE[sel] : null, vis = view === 'tudo' ? ALL : IDS[view]
  return <section id="arquitetura" aria-labelledby="h-arq" style={{ '--h': 135 } as CSSProperties}><div className={`pin arch ${view === 'tudo' ? 'all' : ''}`}>
    <Pins s="arquitetura" ids={ALL} k="n" sel={sel} onPick={pick} onHover={(id) => { live.noteHover = id }} label={noteLabel} focusable={false} />
    <div className="arch-l" onKeyDown={keys}>
      <Mark n="08">The Olfactive Architecture</Mark><Words id="h-arq" className="t2">Nove notas, três tempos.</Words>
      {ORDER.map((s) => <div key={s} className={`cat ${view === s ? 'on' : ''}`}>
        <button type="button" className="cat-b" aria-pressed={view === s} onClick={() => go(s)}><span>{STAGES[s].n}</span>{STAGES[s].name}</button>
        <div className="cat-n">{notesOf(s).map((x) => <button key={x.id} type="button" data-note={x.id} aria-pressed={sel === x.id} onClick={() => pick(x.id)}>{x.short}</button>)}</div>
      </div>)}
      <button type="button" className="cat-all" aria-pressed={view === 'tudo'} onClick={() => go(view === 'tudo' ? 'saida' : 'tudo')}>{view === 'tudo' ? 'Ver por etapa' : 'Ver a composição completa'}</button>
    </div>
    <div className="arch-r" aria-live="polite">{n
      ? <div key={n.id} className="note-in"><p className="cap">{STAGES[n.stage].name}{n.accord ? ', acorde' : ''}</p><h3 className="t3">{n.name}</h3><dl><div><dt>Perfil</dt><dd>{n.profile}</dd></div><div><dt>Contribuição</dt><dd>{n.role}</dd></div></dl><p>{n.text}</p>{n.accord && <p className="fine">Acorde aromático: a imagem é uma interpretação visual.</p>}</div>
      : <div key="all" className="note-in"><p className="cap">Composição completa</p><h3 className="t3">Tudo ao mesmo tempo.</h3><p>Saída ao fundo e no alto, coração na altura do frasco, fundo à frente e embaixo. Escolha uma nota para lê-la.</p><p className="fine">A Creed não divulga proporções. Aqui também não há.</p></div>}
    </div>
    <span className="sr">{vis.length} notas em cena.</span>
  </div></section>
}

/* ------------------------------------------------ performance */
export function Performance() {
  const [v, setV] = useState(0), i = Math.round((v / 100) * (STEPS.length - 1)), st = STEPS[i]
  const set = (x: number) => { setV(x); live.perf = x / 100 }
  return <section id="performance" aria-labelledby="h-perf" style={{ '--h': 150 } as CSSProperties}><div className="pin perf">
    <div className="perf-t"><Mark n="09">A Presence That Endures</Mark><Words id="h-perf" className="t2">Uma presença que muda com quem a usa.</Words>
      <dl className="reports">{REPORTS.map((r) => <div key={r.k}><dt>{r.k}</dt><dd>{r.t} <a href={SOURCES[r.s].url} target="_blank" rel="noopener noreferrer">{SOURCES[r.s].name.split(',')[0]}<span className="sr"> (fonte, abre em nova aba)</span></a></dd></div>)}</dl>
      <p className="fine">O desempenho varia com {FACTORS.slice(0, -1).join(', ')} e {FACTORS.at(-1)}. Relatos individuais não são garantia de duração.</p></div>
    <div className="line">
      <div className="line-now" aria-live="polite"><h3 key={i}>{st.name}</h3><p>{st.text}</p></div>
      <input type="range" min={0} max={100} value={v} onChange={(e) => set(+e.target.value)} onKeyDown={(e) => { const d = { ArrowRight: 25, ArrowUp: 25, ArrowLeft: -25, ArrowDown: -25 }[e.key]; if (d) { e.preventDefault(); set(Math.max(0, Math.min(100, Math.round(v / 25) * 25 + d))) } }} aria-label="Etapas da fragrância" aria-valuetext={st.name} style={{ '--v': `${v}%` } as CSSProperties} />
      <ol aria-hidden="true">{STEPS.map((s, k) => <li key={s.name} className={k === i ? 'on' : ''}><button type="button" tabIndex={-1} onClick={() => set(k * 25)}>{s.name}</button></li>)}</ol>
      <p className="fine gl-only">As ondas são representação artística, não medição.</p>
    </div>
  </div></section>
}

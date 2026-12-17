import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { goTo, lockScroll, useCurrent } from '../hooks/useScroll'
import { live, onFrame } from '../utils/live'
import { setSound } from '../utils/audio'

const NAV = [
  { id: 'descoberta', at: 0.3, label: 'A experiência', has: ['descoberta', 'borrifo'] },
  { id: 'origem', at: 0.1, label: 'Composição', has: ['gota', 'origem', 'saida', 'coracao', 'fundo', 'arquitetura'] },
  { id: 'performance', at: 0.2, label: 'Performance', has: ['performance'] },
  { id: 'engenharia', at: 0.36, label: 'O frasco', has: ['engenharia', 'visualizador', 'ritual'] },
  { id: 'historia', at: 0.2, label: 'História', has: ['historia', 'ficha'] },
]
/** Treze capítulos. Algumas secções partilham capítulo. */
export const CHAPTERS = [
  { id: 'inicio', at: 0, label: 'A primeira impressão', has: ['inicio'] }, { id: 'descoberta', at: 0.3, label: 'A descoberta do frasco', has: ['descoberta'] },
  { id: 'borrifo', at: 0.5, label: 'O primeiro borrifo', has: ['borrifo', 'gota'] }, { id: 'origem', at: 0.1, label: 'A origem da fragrância', has: ['origem'] },
  { id: 'saida', at: 0.36, label: 'A abertura cítrica', has: ['saida'] }, { id: 'coracao', at: 0.36, label: 'O coração frutado', has: ['coracao'] },
  { id: 'fundo', at: 0.38, label: 'A profundidade amadeirada', has: ['fundo'] }, { id: 'arquitetura', at: 0.2, label: 'A composição completa', has: ['arquitetura'] },
  { id: 'performance', at: 0.2, label: 'A performance', has: ['performance'] }, { id: 'engenharia', at: 0.36, label: 'A engenharia do frasco', has: ['engenharia', 'visualizador'] },
  { id: 'ritual', at: 0.2, label: 'O ritual de aplicação', has: ['ritual'] }, { id: 'historia', at: 0.2, label: 'A história', has: ['historia', 'ficha'] },
  { id: 'encerramento', at: 1, label: 'A revelação final', has: ['encerramento'] },
]
function Sound() {
  const [on, set] = useState(false)
  return <button type="button" className="snd" aria-pressed={on} onClick={() => { void setSound(!on); set(!on) }}>Som <span>{on ? 'ligado' : 'desligado'}</span></button>
}
export function Header() {
  const cur = useCurrent(), [open, setOpen] = useState(false), btn = useRef<HTMLButtonElement>(null), menu = useRef<HTMLDivElement>(null)
  const jump = (id: string, at = 0) => (e: React.MouseEvent) => { e.preventDefault(); if (open) { setOpen(false); lockScroll(false) } goTo(id, at) }
  useEffect(() => {
    if (!open) return
    lockScroll(true); menu.current?.querySelector('a')?.focus()
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setOpen(false); btn.current?.focus() }
      if (e.key === 'Tab') { const f = [btn.current!, ...menu.current!.querySelectorAll('a')], i = f.indexOf(document.activeElement as HTMLAnchorElement); e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus() }
    }
    addEventListener('keydown', k); return () => { removeEventListener('keydown', k); lockScroll(false) }
  }, [open])
  return <header className={`top ${cur === 'ficha' ? 'solid' : ['performance', 'ritual', 'historia'].includes(cur) ? 'flow' : ''} ${open ? 'open' : ''}`}>
    <a className="brand" href="#inicio" onClick={jump('inicio')} ><b>CREED</b> <small>1760</small><span className="sr">, voltar ao início</span></a>
    <nav aria-label="Principal"><ul>{NAV.map((n) => <li key={n.id}><a href={`#${n.id}`} onClick={jump(n.id, n.at)} aria-current={n.has.includes(cur) ? 'true' : undefined}>{n.label}</a></li>)}</ul></nav>
    <div className="acts"><Sound /><a className="cta go" href="#descoberta" onClick={jump('descoberta', 0.3)}><span>Descobrir Aventus</span><i data-a="↗" aria-hidden="true">↗</i></a>
      <button ref={btn} type="button" className="burger" aria-expanded={open} aria-controls="menu" aria-label={open ? 'Fechar menu' : 'Abrir menu'} onClick={() => setOpen(!open)}><i /><i /></button></div>
    <div id="menu" ref={menu} className="menu" hidden={!open}><ul>{NAV.map((n, i) => <li key={n.id} style={{ '--i': i } as CSSProperties}><a href={`#${n.id}`} onClick={jump(n.id, n.at)}>{n.label}</a></li>)}</ul></div>
  </header>
}
/** Linha vertical de progresso com o número do capítulo. */
export function Rail() {
  const cur = useCurrent(), i = Math.max(0, CHAPTERS.findIndex((c) => c.has.includes(cur))), bar = useRef<HTMLElement>(null)
  useEffect(() => onFrame(() => { const m = document.documentElement.scrollHeight - live.vh; if (bar.current) bar.current.style.transform = `scaleY(${m > 0 ? Math.min(1, live.scrollY / m).toFixed(4) : 0})` }), [])
  return <nav className="rail" aria-label="Capítulos"><span className="rail-line" aria-hidden="true"><i ref={bar} /></span>
    <ol>{CHAPTERS.map((c, k) => <li key={c.id}><a href={`#${c.id}`} aria-current={k === i ? 'step' : undefined} onClick={(e) => { e.preventDefault(); goTo(c.id, c.at) }}><em>{c.label}</em><span>{String(k + 1).padStart(2, '0')}</span></a></li>)}</ol></nav>
}

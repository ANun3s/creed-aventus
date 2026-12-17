import { createElement, useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { goTo } from '../hooks/useScroll'
import { live, onFrame } from '../utils/live'
import { NOTE } from '../data/aventus'

/** Texto preso a um trecho da rolagem. Continua sempre no documento: só a opacidade muda. Receber foco leva a página até ele. */
export function Beat({ s, a = 0, b = 1, className = '', sel, children }: { s: string; a?: number; b?: number; className?: string; sel?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => { let on: boolean | null = null; return onFrame(() => { const n = live.section === s && live.progress >= a - 0.0001 && live.progress <= b + 0.0001; if (n !== on) { on = n; ref.current?.classList.toggle('on', n) } }) }, [s, a, b])
  return <div ref={ref} data-sel={sel || undefined} className={`beat ${className}`} onFocus={(e) => { if (!ref.current!.classList.contains('on') && (e.target as HTMLElement).matches(':focus-visible')) goTo(s, (Math.max(a, 0) + Math.min(b, 1)) / 2, false) }}>{children}</div>
}
/** Identificador de capítulo: número e título original em inglês. */
export const Mark = ({ n, children }: { n?: string; children: string }) => <p className="mark">{n && <><span>{n}</span><span aria-hidden="true"> — </span></>}<span lang="en">{children}</span></p>

/** Título que sobe palavra a palavra por trás de uma máscara. O leitor de ecrã recebe a frase inteira. */
export function Words({ as = 'h2', children, className = '', id }: { as?: 'h1' | 'h2' | 'h3' | 'p'; children: string; className?: string; id?: string }) {
  const w = children.split(' ')
  return createElement(as, { id, className: `words ${className}` }, <span className="sr">{children}</span>,
    <span aria-hidden="true">{w.map((x, i) => <span key={i}><span className="mask"><span className="w" style={{ '--i': i } as CSSProperties}>{x}</span></span>{i < w.length - 1 ? ' ' : ''}</span>)}</span>)
}
export function Go({ to, at = 0, href, arrow, children, className = '' }: { to?: string; at?: number; href?: string; arrow: '↓' | '↑' | '↗'; children: ReactNode; className?: string }) {
  return <a className={`go ${className}`} href={href ?? `#${to}`} {...(href ? { target: '_blank', rel: 'noopener noreferrer' } : { onClick: (e) => { e.preventDefault(); goTo(to!, at) } })}>
    <span>{children}{href && <span className="sr"> (abre em nova aba)</span>}</span><i data-a={arrow} aria-hidden="true">{arrow}</i></a>
}
/** Etiquetas presas aos objetos 3D. */
export function Pins({ s, ids, k, sel, onPick, onHover, label, focusable = true, ready }: { s: string; ids: string[]; k: 'n' | 'p'; sel: string | null; onPick: (id: string) => void; onHover?: (id: string | null) => void; label: (id: string) => ReactNode; focusable?: boolean; ready?: () => boolean }) {
  const refs = useRef<Record<string, HTMLButtonElement | null>>({}), wide: Record<string, number> = useRef({}).current
  useEffect(() => onFrame(() => {
    if (live.section !== s) return
    const open = !ready || ready()
    for (const id of ids) {
      const el = refs.current[id], p = live.screen.get(`${k}:${id}`); if (!el) continue
      const ok = open && !!p && p.vis > 0 && p.x > 24 && p.x < live.vw - 24 && p.y > 70 && p.y < live.vh - 30
      el.classList.toggle('vis', ok); if (p) { const flip = p.x > live.vw - (live.mobile ? 122 : 170); el.classList.toggle('flip', flip); el.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`; if (p.r) { const sp = el.firstElementChild as HTMLElement, w = (wide[id] ??= sp.offsetWidth / 2 + 12); el.style.setProperty('--r', `${Math.min(p.r, live.vh * 0.2).toFixed(0)}px`); el.style.setProperty('--s', `${(Math.max(w, Math.min(live.vw - w, p.x)) - p.x).toFixed(0)}px`) } }
    }
  }), [s, ids, k, ready])
  return <div className={`pins pins-${k}`}>{ids.map((id) => <button key={id} type="button" data-pin={id} tabIndex={focusable ? 0 : -1} aria-hidden={focusable ? undefined : true} aria-pressed={sel === id} ref={(r) => { refs.current[id] = r }}
    onPointerEnter={(e) => { if (e.pointerType === 'mouse') onHover?.(id) }} onPointerLeave={() => onHover?.(null)} onFocus={() => onHover?.(id)} onBlur={() => onHover?.(null)} onClick={() => onPick(id)}><span>{label(id)}</span></button>)}</div>
}
export const noteLabel = (id: string) => NOTE[id].short
/** Zona focável que deixa girar o frasco com as setas. */
export function Pad({ label, onKey }: { label: string; onKey: (k: string) => boolean }) {
  return <div className="pad" role="application" tabIndex={0} aria-label={label} onKeyDown={(e) => { if (onKey(e.key)) e.preventDefault() }}><span aria-hidden="true">Setas para girar</span></div>
}

import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { Beat, Go, Mark, Pad, Pins, Words } from '../components/ui'
import { CONSULTED, HISTORY, INGREDIENTS, OCCASIONS, OFFICIAL_URL, PARTS, RITUAL, SHEET, SOURCES } from '../data/aventus'
import { useActive, useScrollAway } from '../hooks/useScroll'
import { nudge, resetBottle, spray } from '../experience/control'
import { live, onFrame } from '../utils/live'
import { SprayButton, turnKeys } from './Opening'

const PIDS = PARTS.map((p) => p.id), opened = () => live.progress > 0.26 && live.progress < 0.76
const Src = ({ ids }: { ids: string[] }) => <span className="src">{ids.map((i) => <a key={i} href={SOURCES[i].url} target="_blank" rel="noopener noreferrer">{SOURCES[i].name}<span className="sr"> (abre em nova aba)</span></a>)}</span>

/* ------------------------------------------------ engenharia */
export function Exploded() {
  const on = useActive('engenharia'), [sel, setSel] = useState<string | null>(null), p = PARTS.find((x) => x.id === sel)
  const close = useCallback(() => { setSel(null); live.focus = null; live.light = null }, [])
  useEffect(() => { if (!on) { setSel(null); live.light = null; live.focus = null } }, [on])
  useScrollAway(!!sel, close)
  useEffect(() => { if (!sel) return; const k = (e: KeyboardEvent) => { if (e.key === 'Escape') close() }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [sel, close])
  const pick = (id: string) => {
    if (id === sel) return close()
    const q = PARTS.find((x) => x.id === id)!, w = live.world.get('p:' + id); setSel(id); live.light = id
    if (w) live.focus = { x: w.x, y: w.y, z: w.z * 0.6, theta: q.view.theta + live.yaw * 0.6, phi: q.view.phi, dist: q.view.dist }
  }
  return <section id="engenharia" aria-labelledby="h-eng" style={{ '--h': 240 } as CSSProperties}><div className="pin">
    <Pins s="engenharia" ids={PIDS} k="p" sel={sel} onPick={pick} label={(id) => PARTS.find((x) => x.id === id)!.name} ready={opened} />
    <Beat s="engenharia" a={0} b={0.24} className="col-l mid"><Mark n="10">Crafted to Be Remembered</Mark><Words id="h-eng" className="t1">Feito para ser lembrado.</Words></Beat>
    <Beat s="engenharia" a={0.26} b={0.76} className="col-l low eng" sel={!!p}>
      <div className="swap" aria-live="polite">{p
        ? <div key={p.id} className="note-in"><h3 className="t3">{p.name}</h3><p>{p.text}</p>{p.concept && <p className="fine">Representação conceitual.</p>}<button type="button" className="txt" onClick={close}>Voltar ao conjunto</button></div>
        : <div key="0" className="note-in"><h3 className="t3">Sete partes, um objeto.</h3><p>Escolha um componente para vê-lo de perto.</p><p className="fine">Desmontagem conceitual. Reproduz o exterior do frasco, não a engenharia interna.</p></div>}</div>
    </Beat>
    <ul className="flat-only plain-list">{PARTS.map((x) => <li key={x.id}><b>{x.name}.</b> {x.text}</li>)}</ul>
  </div></section>
}

/* ------------------------------------------------ visualizador */
export function Viewer() {
  const on = useActive('visualizador'), [cap, setCap] = useState(false), [dark, setDark] = useState(false), t = useRef(0), box = useRef<HTMLDivElement>(null)
  // ao sair da secção os controlos apagam-se, para não atravessarem o frasco
  useEffect(() => { let was = false; return onFrame(() => { const e = box.current, gone = !!e && live.section !== 'inicio' && e.getBoundingClientRect().bottom < live.vh * 0.94; if (gone !== was) { was = gone; e?.classList.toggle('gone', gone) } }) }, [])
  useEffect(() => { live.user.zoom = 0; live.user.dark = false; live.user.cap = null; setCap(false); setDark(false); if (on) live.user.cap = 0; return () => { clearInterval(t.current); live.user.cap = null } }, [on])
  const lid = (v: boolean) => { setCap(v); live.user.cap = v ? 1 : 0 }
  const zoom = (d: number) => { live.user.zoom = Math.max(-0.3, Math.min(1, live.user.zoom + d)); live.user.idle = 0 }
  // a tampa sai primeiro; o borrifo só acontece quando há saída livre
  const mist = () => { clearInterval(t.current); if (spray()) return; lid(true); t.current = window.setInterval(() => { if (spray() || live.user.cap !== 1) clearInterval(t.current) }, 60) }
  const key = (k: string) => { if (k === '+' || k === '=') zoom(0.25); else if (k === '-') zoom(-0.25); else if (k === 't' || k === 'T') lid(!cap); else if (k === ' ') mist(); else if (k === 'Home') reset(); else return turnKeys(k); return true }
  const reset = () => { resetBottle(); lid(false) }
  return <section id="visualizador" aria-labelledby="h-view" style={{ '--h': 115 } as CSSProperties}><div ref={box} className="pin viewer">
    <div className="top-l"><Mark>Every Angle. Every Detail.</Mark><Words id="h-view" className="t2">Todos os ângulos. Todos os detalhes.</Words></div>
    <Pad label="Frasco em 3D. Setas giram, mais e menos aproximam, T abre a tampa, espaço borrifa, Home restaura." onKey={key} />
    <div className="bar gl-only" role="toolbar" aria-label="Controles do frasco">
      <div><button type="button" onClick={() => nudge(-2.4)}>Girar à esquerda</button><button type="button" onClick={() => nudge(2.4)}>Girar à direita</button></div>
      <div><button type="button" onClick={() => zoom(0.25)}>Aproximar</button><button type="button" onClick={() => zoom(-0.25)}>Afastar</button><button type="button" onClick={reset}>Restaurar</button></div>
      <div><button type="button" aria-pressed={cap} onClick={() => lid(!cap)}>{cap ? 'Fechar a tampa' : 'Abrir a tampa'}</button><button type="button" onClick={mist}>Borrifar</button></div>
      <div><button type="button" aria-pressed={dark} onClick={() => { setDark(!dark); live.user.dark = !dark }}>{dark ? 'Luz clara' : 'Luz escura'}</button></div>
    </div>
  </div></section>
}

/* ------------------------------------------------ ritual */
export function Ritual() {
  return <section id="ritual" aria-labelledby="h-rit" style={{ '--h': 125 } as CSSProperties}><div className="pin rit">
    <div className="col-l mid wide"><Mark n="11">Make It Your Signature</Mark><Words id="h-rit" className="t2">Faça dele a sua assinatura.</Words>
      <ol className="steps">{RITUAL.map((r) => <li key={r.t}><h3>{r.t}</h3><p>{r.d}</p></li>)}</ol>
      <p className="occ"><b>Onde usar</b> {OCCASIONS.join(', ')}. São sugestões: a escolha é pessoal.</p>
      <div className="rit-a"><SprayButton>Experimentar uma borrifada</SprayButton><Src ids={['aplicacao']} /></div>
    </div>
  </div></section>
}

/* ------------------------------------------------ história */
export function History() {
  return <section id="historia" aria-labelledby="h-hist" style={{ '--h': 135 } as CSSProperties}><div className="pin hist">
    <div className="top-l"><Mark n="12">The Legacy of Aventus</Mark></div>
    <p className="year-flat flat-only" aria-hidden="true">2010</p>
    <div className="hist-t"><Words id="h-hist" className="t2">O legado começa em 2010.</Words>
      <dl>{HISTORY.map((h) => <div key={h.t}><dt>{h.t}</dt><dd>{h.d} <a href={SOURCES[h.s].url} target="_blank" rel="noopener noreferrer">{SOURCES[h.s].name.split(',')[0]}<span className="sr"> (fonte, abre em nova aba)</span></a></dd></div>)}</dl></div>
  </div></section>
}

/* ------------------------------------------------ ficha técnica */
export function Sheet() {
  useEffect(() => { // sob a ficha opaca a cena descansa
    const el = document.getElementById('ficha')!, f = () => { const r = el.getBoundingClientRect(); live.paused = r.top <= 0 && r.bottom >= innerHeight; const t = Math.min(1, Math.max(0, r.top / innerHeight)); el.style.setProperty('--arc', (4 * t * (1 - t)).toFixed(3)) }
    f(); addEventListener('scroll', f, { passive: true }); addEventListener('resize', f); return () => { removeEventListener('scroll', f); removeEventListener('resize', f); live.paused = false }
  }, [])
  return <section id="ficha" className="sheet" aria-labelledby="h-ficha"><div className="wrap">
    <Words id="h-ficha" className="t1">Ficha técnica</Words>
    <dl className="rows">{SHEET.map((r) => <div key={r.k}><dt>{r.k}</dt><dd>{r.v}{(r.more || r.src) && <details><summary>{r.more ? 'Detalhes e fontes' : 'Fonte'}<span className="sr"> de {r.k.toLowerCase()}</span></summary>{r.more && <p>{r.more}</p>}{r.src && <Src ids={r.src} />}</details>}</dd></div>)}</dl>
    <div className="four">
      <h3 className="t3">Quatro coisas que se confundem</h3>
      <dl>
        <div><dt>Notas olfativas</dt><dd>O que se percebe ao cheirar. Descrevem uma sensação, não uma lista de matérias-primas.</dd></div>
        <div><dt>Acordes aromáticos</dt><dd>Combinações que, juntas, lembram uma coisa só. Aqui: folha de groselha-preta, abacaxi, jasmim e almíscar.</dd></div>
        <div><dt>Ingredientes declarados</dt><dd>{INGREDIENTS.join(', ')}. <Src ids={['produto']} /><br />A lista pode ser atualizada. Vale sempre a da embalagem que você tem na mão.</dd></div>
        <div><dt>Fórmula</dt><dd>É propriedade da Creed e não é pública. Não apresentamos moléculas, proporções nem percentuais.</dd></div>
      </dl>
    </div>
    <div className="four"><h3 className="t3">Fontes</h3>
      <ul className="sources">{Object.values(SOURCES).map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.name}<span className="sr"> (abre em nova aba)</span></a><span>{s.use}</span></li>)}</ul>
      <p className="fine">Consultadas em {CONSULTED}.</p></div>
  </div></section>
}

/* ------------------------------------------------ encerramento */
export function Finale() {
  return <section id="encerramento" aria-labelledby="h-fim" style={{ '--h': 230 } as CSSProperties}><div className="pin fin">
    <Beat s="encerramento" a={0} b={0.3} className="top-l"><Mark n="13">Leave Your Mark</Mark></Beat>
    <p className="year-flat flat-only" aria-hidden="true">AVENTUS</p>
    <Beat s="encerramento" a={0.86} b={1} className="fin-t"><Words id="h-fim" className="t2">A presença se torna assinatura.</Words>
      <div className="fin-a"><Go href={OFFICIAL_URL} arrow="↗">Conhecer na Creed</Go><Go to="inicio" arrow="↑">Explorar novamente</Go></div></Beat>
  </div></section>
}
export const Footer = () => <footer className="foot"><div className="wrap"><p>Projeto conceitual independente. Não é um site da House of Creed, não tem vínculo com a marca e não vende nada.</p><p>Creed, Aventus e os elementos do rótulo pertencem aos seus titulares. Frasco e ingredientes modelados para este projeto. Modelos de base dos citrinos: Poly Haven, CC0.</p></div></footer>

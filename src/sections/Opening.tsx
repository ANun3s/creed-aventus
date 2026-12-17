import { useEffect, useRef, useState } from 'react'
import { Beat, Go, Mark, Pad, Words } from '../components/ui'
import { SPECS } from '../data/aventus'
import { nudge, resetBottle, spray } from '../experience/control'
import { live, onFrame } from '../utils/live'

export const turnKeys = (k: string) => { const d = { ArrowLeft: [-2.1, 0], ArrowRight: [2.1, 0], ArrowUp: [0, -0.9], ArrowDown: [0, 0.9] }[k]; if (k === 'Home') { resetBottle(); return true } if (!d) return false; nudge(d[0], d[1]); return true }

export function Hero() {
  const [turned, set] = useState(false), pin = useRef<HTMLDivElement>(null)
  // os textos da abertura saem de cena antes de o frasco rodar por cima deles
  useEffect(() => { let last = -1; return onFrame(() => { const o = document.documentElement.classList.contains('flat') ? 1 : Math.max(0, 1 - Math.max(0, live.scrollY / live.vh - 0.06) / 0.3); if (o !== last) { last = o; pin.current?.style.setProperty('--out', o.toFixed(3)); pin.current?.classList.toggle('gone', o === 0) } }) }, [])
  useEffect(() => { let t = false; return onFrame(() => { const u = live.user, n = live.section === 'inicio' && (Math.abs(u.yaw) > 0.25 || Math.abs(u.pitch) > 0.12); if (n !== t) { t = n; set(n) } }) }, [])
  return <section id="inicio" aria-labelledby="h-hero"><div ref={pin} className="pin hero">
    <h1 id="h-hero" className="hero-flat"><span className="sr">Creed </span>Aventus<span className="sr"> Eau de Parfum</span></h1>
    <div className="ed hero-tl"><Mark n="01">The First Impression</Mark></div>
    <div className="ed hero-bl"><p className="hero-name">Creed Aventus</p><p>Eau de Parfum · 100 ml</p></div>
    <div className="ed hero-br"><p className="hero-line">Uma fragrância que transforma presença em assinatura.</p><Go to="descoberta" at={0.3} arrow="↓">Explorar a fragrância</Go></div>
    <div className="ed hero-drag gl-only"><Pad label="Frasco em 3D. Use as setas para girar e Home para voltar à frente." onKey={turnKeys} />
      <p className={turned ? 'off' : ''}>Arraste para explorar</p><button type="button" className={`txt ${turned ? 'on' : ''}`} tabIndex={turned ? 0 : -1} aria-hidden={!turned} onClick={resetBottle}>Voltar à frente</button></div>
  </div></section>
}

export function Discovery() {
  return <section id="descoberta" aria-labelledby="h-desc" style={{ '--h': '175' } as React.CSSProperties}><div className="pin disc">
    <Beat s="descoberta" a={0.12} b={0.82} className="col-l mid">
      <Mark n="02">An Icon in Every Detail</Mark>
      <Words id="h-desc" className="t1">Uma assinatura inconfundível.</Words>
      <p className="lead">Criado para traduzir confiança e presença, Aventus equilibra luminosidade frutada, frescor cítrico e profundidade amadeirada.</p>
      <Beat s="descoberta" a={0.4} b={0.82} className="specs"><dl>{SPECS.map(([k, v], i) => <div key={k} style={{ '--i': i } as React.CSSProperties}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></Beat>
    </Beat>
  </div></section>
}

export function SprayButton({ children = 'Pressione para borrifar' }: { children?: string }) {
  return <button type="button" className="press gl-only" onClick={() => spray()}><i aria-hidden="true" /><span>{children}</span></button>
}
export function FirstSpray() {
  return <section id="borrifo" aria-labelledby="h-spray" style={{ '--h': '270' } as React.CSSProperties}><div className="pin">
    <Beat s="borrifo" a={0} b={0.24} className="top-l"><Mark n="03">The Moment of Release</Mark></Beat>
    <Beat s="borrifo" a={0.4} b={1} className="col-l low">
      <Words id="h-spray" className="t2">Uma única borrifada. Uma primeira impressão.</Words>
      <SprayButton />
    </Beat>
  </div></section>
}
/** Passagem por dentro da gota: não tem conteúdo próprio além da transição. */
export const Drop = () => <section id="gota" aria-hidden="true" className="gl-only" style={{ '--h': '190' } as React.CSSProperties} />

export function Origin() {
  return <section id="origem" aria-labelledby="h-orig" style={{ '--h': '400' } as React.CSSProperties}><div className="pin">
    <Beat s="origem" a={0} b={1} className="top-l"><Mark n="04">Composed to Leave a Mark</Mark></Beat>
    {[['cw0', 0.12, 'Bergamota, limão e folha de groselha'], ['cw1', 0.4, 'Abacaxi, pimenta rosa e jasmim'], ['cw2', 0.67, 'Bétula, patchouli e almíscar']].map(([c, a, t]) => <Beat key={c as string} s="origem" a={a as number} b={1} className={`cw ${c}`}><p>{t}</p></Beat>)}
    <Beat s="origem" a={0.74} b={1} className="orig">
      <Words id="h-orig" className="t3">Três expressões. Uma única assinatura.</Words>
      <p>A luminosidade dos cítricos encontra um coração frutado e uma base amadeirada de caráter marcante.</p>
      <p className="sr">Fresca, frutada e amadeirada.</p>
    </Beat>
  </div></section>
}

import { useEffect, useRef, useState, type CSSProperties } from 'react'
import gsap from 'gsap'
import { live } from '../utils/live'
import { lockScroll } from '../hooks/useScroll'

/** Uma linha, um nome e o progresso real dos recursos. Nada é retido de propósito. */
export function Preloader({ progress, ready }: { progress: number; ready: boolean }) {
  const root = useRef<HTMLDivElement>(null), left = useRef(false), [gone, setGone] = useState(false)
  const leave = (fast = false) => {
    if (left.current) return
    left.current = true; lockScroll(false)
    const still = fast || live.reduced || scrollY > innerHeight * 0.5, de = document.documentElement
    if (still) { live.intro = 1; de.classList.add('still') } else gsap.to(live, { intro: 1, duration: 2.4, ease: 'none' })
    de.classList.add('revealed')
    gsap.to(root.current, { autoAlpha: 0, duration: still ? 0.3 : 0.9, ease: 'power1.inOut', onComplete: () => setGone(true) })
  }
  useEffect(() => { if (scrollY < 40) lockScroll(true); const k = (e: KeyboardEvent) => { if (e.key === 'Escape') leave(true) }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, []) // eslint-disable-line
  useEffect(() => { if (ready) { live.ready = true; leave() } }, [ready]) // eslint-disable-line
  if (gone) return null
  return <div ref={root} className="pre">
    <p className="pre-name" role="img" aria-label="Creed">{[...'CREED'].map((c, i) => <span key={i} aria-hidden="true" style={{ '--i': i } as CSSProperties}>{c}</span>)}</p>
    <div className="pre-bar" role="progressbar" aria-label="Carregando a experiência" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}><i style={{ transform: `scaleX(${progress})` }} /></div>
    <p className="pre-n" aria-hidden="true">{Math.round(progress * 100)}</p>
    <button type="button" className="pre-skip" onClick={() => leave(true)}>Pular introdução</button>
  </div>
}

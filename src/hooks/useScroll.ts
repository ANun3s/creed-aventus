import { useEffect, useState, useSyncExternalStore } from 'react'
import Lenis from 'lenis'
import gsap from 'gsap'
import { clamp, emitFrame, live } from '../utils/live'

let lenis: Lenis | null = null
const yOf = (id: string, at: number) => { const r = document.getElementById(id)!.getBoundingClientRect(); return r.top + scrollY + Math.max(0, r.height - innerHeight) * at }
/** Vai até um ponto de uma secção e leva o foco junto, para quem navega por teclado. */
export function goTo(id: string, at = 0, focus = true) {
  const el = document.getElementById(id); if (!el) return
  const y = document.documentElement.classList.contains('flat') ? yOf(id, 0) : yOf(id, at), done = () => { if (focus) { el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }) } }
  if (lenis && !live.reduced) lenis.scrollTo(y, { duration: Math.min(3.4, 1.1 + Math.abs(y - scrollY) / 9000), easing: (t) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2), onComplete: done, force: true })
  else { scrollTo({ top: y, behavior: 'instant' }); done() }
}
export const lockScroll = (on: boolean) => { if (on) lenis?.stop(); else lenis?.start(); document.documentElement.classList.toggle('locked', on) }

/** Secção e progresso atuais: alimentam textos e navegação mesmo antes de a cena 3D existir. */
let secs: { id: string; top: number; h: number }[] = [], current = 'inicio'
const subs = new Set<() => void>()
const measureDom = () => { live.vw = innerWidth; live.vh = innerHeight; live.mobile = innerWidth / innerHeight < 0.85 || innerWidth < 760; secs = [...document.querySelectorAll<HTMLElement>('main > section')].map((e) => ({ id: e.id, top: e.getBoundingClientRect().top + scrollY, h: e.offsetHeight })) }
export const useCurrent = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => current, () => 'inicio')

export function useScrollEngine() {
  useEffect(() => {
    const mq = matchMedia('(prefers-reduced-motion: reduce)'), root = document.documentElement
    live.reduced = mq.matches; live.scrollY = scrollY
    const onMq = () => { live.reduced = mq.matches }
    if (!mq.matches) lenis = new Lenis({ lerp: 0.062, wheelMultiplier: 0.95, autoRaf: false })
    measureDom()
    const ro = new ResizeObserver(measureDom); ro.observe(document.getElementById('conteudo')!); addEventListener('resize', measureDom)
    const tick = (t: number) => {
      lenis?.raf(t * 1000); live.scrollY = scrollY
      const mid = scrollY + live.vh * 0.5
      for (const s of secs) if (mid >= s.top && mid < s.top + s.h) {
        live.section = s.id; live.progress = clamp((scrollY - s.top) / Math.max(1, s.h - live.vh))
        if (s.id !== current) { current = s.id; subs.forEach((f) => f()) }
      }
      const dark = live.section === 'fundo' || (live.section === 'visualizador' && live.user.dark); root.classList.toggle('dark', dark)
      emitFrame()
    }
    gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0); mq.addEventListener('change', onMq)
    return () => { gsap.ticker.remove(tick); ro.disconnect(); removeEventListener('resize', measureDom); mq.removeEventListener('change', onMq); lenis?.destroy(); lenis = null }
  }, [])
}
/** Verdadeiro enquanto a secção ocupa o meio do ecrã. */
export const useActive = (id: string) => useCurrent() === id
/** Executa quando o visitante rola mais do que um pouco a partir do momento em que algo foi aberto. */
export function useScrollAway(open: boolean, close: () => void) {
  useEffect(() => { if (!open) return; const y = scrollY, f = () => { if (Math.abs(scrollY - y) > innerHeight * 0.16) close() }; addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f) }, [open]) // eslint-disable-line
}
export function useClient() { const [c, set] = useState(false); useEffect(() => set(true), []); return c }

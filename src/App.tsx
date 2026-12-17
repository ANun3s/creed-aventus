import { Component, lazy, Suspense, useCallback, useEffect, useState, type ReactNode } from 'react'
import { useScrollEngine } from './hooks/useScroll'
import { Header, Rail } from './components/Header'
import { Preloader } from './components/Preloader'
import { Discovery, Drop, FirstSpray, Hero, Origin } from './sections/Opening'
import { Explorer, Performance, StageSection } from './sections/Composition'
import { Exploded, Finale, Footer, History, Ritual, Sheet, Viewer } from './sections/Product'
import { live } from './utils/live'
import { detectQuality } from './utils/quality'

const Experience = lazy(() => import('./experience/Experience'))
class Guard extends Component<{ onFail: () => void; children: ReactNode }, { bad: boolean }> {
  state = { bad: false }
  static getDerivedStateFromError() { return { bad: true } }
  componentDidCatch(e: unknown) { console.error(e); this.props.onFail() }
  render() { return this.state.bad ? null : this.props.children }
}
const hasWebGL = () => { try { if (new URLSearchParams(location.search).has('nogl')) return false; const c = document.createElement('canvas'), g = c.getContext('webgl2'); detectQuality(g); g?.getExtension('WEBGL_lose_context')?.loseContext(); return !!g } catch { return false } }

export default function App() {
  const [mode, setMode] = useState<'wait' | 'gl' | 'lost' | 'flat'>('wait'), [progress, setProgress] = useState(0), [ready, setReady] = useState(false), [run, setRun] = useState(0)
  useScrollEngine()
  const onReady = useCallback(() => { setProgress(1); setReady(true) }, [])
  const onFail = useCallback(() => { setMode('flat'); setReady(true); live.intro = 1; live.screen.clear() }, [])
  // perda de contexto: a versão editorial segura a página enquanto a cena é reconstruída
  const onLost = useCallback(() => { live.intro = 1; live.focus = null; live.screen.clear(); setMode('lost'); setRun((r) => { if (r >= 3) onFail(); else setTimeout(() => setMode((m) => (m === 'lost' ? 'gl' : m)), 900); return r + 1 }) }, [onFail])
  useEffect(() => { if (hasWebGL()) setMode('gl'); else onFail() }, [onFail])
  useEffect(() => { document.documentElement.classList.toggle('flat', mode === 'flat') }, [mode])
  return <>
    <a className="skip" href="#conteudo">Ir para o conteúdo</a>
    <Preloader progress={progress} ready={ready} />
    <div className="stage" aria-hidden="true">
      {mode === 'gl' && <Guard key={run} onFail={onFail}><Suspense fallback={null}><Experience onProgress={setProgress} onReady={onReady} onFail={onFail} onLost={onLost} /></Suspense></Guard>}
      {(mode === 'flat' || mode === 'lost') && <img src={`${import.meta.env.BASE_URL}images/aventus-fallback.webp`} alt="" />}
    </div>
    <Header /><Rail />
    <main id="conteudo">
      <Hero /><Discovery /><FirstSpray /><Drop /><Origin />
      <StageSection stage="saida" /><StageSection stage="coracao" /><StageSection stage="fundo" />
      <Explorer /><Performance /><Exploded /><Viewer /><Ritual /><History /><Sheet /><Finale />
    </main>
    <Footer />
  </>
}

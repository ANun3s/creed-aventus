import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import { HalfFloatType, NeutralToneMapping, WebGLRenderTarget } from 'three'
import { essentials, loadBotanicals, loadBottle, type Pack } from './assets'
import { makeStudio, type Studio } from './environment'
import { Bottle } from './Bottle'
import { Notes } from './Notes'
import { BackgroundPass, Backdrop, Lights, Rig, Titles, Water } from './Stage'
import { Lens, Ribbon, Splash, Spray, Waves } from './Effects'
import { measure, sample, state } from './director'
import { bindPointer, rig } from './interaction'
import { clamp, live } from '../utils/live'
import { getQuality, sampleFrame, useQuality } from '../utils/quality'

/** Primeiro a correr em cada quadro: lê a rolagem e amostra a partitura. */
function Conductor() {
  // a resolução muda dentro do próprio quadro, antes de desenhar: mudá-la depois deixava o ecrã em branco por um instante
  useFrame(({ viewport, setDpr }, dt) => { sample(live.scrollY); sampleFrame(dt); const d = getQuality().dpr; if (Math.abs(viewport.dpr - d) > 0.001) setDpr(d) }, -4)
  return null
}
/** Compila tudo em paralelo antes do primeiro desenho, para a página não bloquear. */
function Warm({ onDone }: { onDone?: () => void }) {
  const { gl, scene, camera } = useThree()
  useEffect(() => {
    let dead = false
    const id = setTimeout(async () => {
      const hid: any[] = []; scene.traverse((o) => { if (!o.visible) { hid.push(o); o.visible = true } })
      // o reflexo e a refração desenham para uma textura, com outra variante de cada shader: compilam-se as duas
      const was = gl.getRenderTarget(), rt = new WebGLRenderTarget(4, 4, { type: HalfFloatType })
      const a = gl.compileAsync(scene, camera); gl.setRenderTarget(rt); const b = a.then(() => {}), c = gl.compileAsync(scene, camera); gl.setRenderTarget(was)
      const p = Promise.all([b, c]).finally(() => rt.dispose()); for (const o of hid) o.visible = false
      await Promise.race([p, new Promise((r) => setTimeout(r, 12000))]).catch(() => {}); if (!dead) onDone?.()
    }, 0)
    return () => { dead = true; clearTimeout(id) }
  }, []) // eslint-disable-line
  return null
}
function Ready({ onReady }: { onReady: () => void }) { const n = useRef(0); useFrame(() => { if (++n.current === 3) onReady() }); return null }

function World({ onReady, onHot, hot }: { onReady: () => void; onHot: () => void; hot: boolean }) {
  const q = useQuality(), gl = useThree((s) => s.gl), [bottle, setBottle] = useState<Pack | null>(null), [bot, setBot] = useState<Pack | null>(null), [studio, setStudio] = useState<Studio | null>(null)
  const bg = useMemo(() => new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples: q.tier ? 4 : 0 }), [q.tier])
  useEffect(() => { let s: Studio | null = null, dead = false; makeStudio(gl).then((x) => { if (dead) x.dispose(); else setStudio((s = x)) }).catch(() => {}); return () => { dead = true; s?.dispose() } }, [gl])
  useEffect(() => { let dead = false; loadBottle().then((b) => { if (!dead) setBottle(b) }).catch(() => {}); return () => { dead = true } }, [])
  useEffect(() => () => bg.dispose(), [bg])
  const d = [0.4, 0.7, 1, 1.25][q.tier] * (live.mobile ? 0.6 : 1)
  if (!studio || !bottle) return null
  return <>
    <Conductor /><Rig /><Lights studio={studio} /><Backdrop /><Titles /><BackgroundPass target={bg} />
    <Water studio={studio} size={[256, 512, 768, 1024][q.tier]} />
    <Bottle pack={bottle} studio={studio} bg={bg} />
    <Spray count={[1300, 2800, 5200, 8000][q.tier]} /><Lens bg={bg} studio={studio} /><Ribbon bg={bg} studio={studio} /><Waves /><Splash count={Math.round(90 * d)} studio={studio} />
    <Warm onDone={onHot} />
    {hot && <Ready onReady={() => { onReady(); loadBotanicals().then((b) => { // monta depois da abertura, para não disputar a GPU com ela; rolar antecipa
      const go = () => { if (live.intro >= 1 || live.scrollY > live.vh * 0.4) setBot(b); else setTimeout(go, 150) }; go()
    }).catch(() => {}) }} />}
    {bot && <><Notes pack={bot} studio={studio} density={d} /><Warm /></>}
  </>
}

export default function Experience({ onProgress, onReady, onFail, onLost }: { onProgress: (p: number) => void; onReady: () => void; onFail: () => void; onLost: () => void }) {
  const q = useQuality(), [run, setRun] = useState(true), [hot, setHot] = useState(false)
  useEffect(() => { essentials.onProgress = (_, l, t) => onProgress(clamp(l / Math.max(t, 7))); loadBottle().catch(onFail) }, [onFail, onProgress])
  useEffect(() => { const m = document.getElementById('conteudo')!, ro = new ResizeObserver(() => measure()); ro.observe(m); const f = () => measure(); addEventListener('resize', f); document.fonts.ready.then(f); const un = bindPointer(); return () => { ro.disconnect(); removeEventListener('resize', f); un() } }, [])
  useEffect(() => { const id = setInterval(() => { const r = !(live.paused || document.hidden); setRun((x) => (x === r ? x : r)) }, 120); return () => clearInterval(id) }, [])
  return <Canvas dpr={q.dpr} frameloop={run && hot ? 'always' : 'never'}
    gl={{ antialias: true, powerPreference: 'high-performance', alpha: false, stencil: false, toneMapping: NeutralToneMapping }} camera={{ fov: 26, near: 1, far: 60, position: [0, 0.4, 18] }}
    onCreated={({ gl }) => {
      gl.debug.checkShaderErrors = import.meta.env.DEV
      measure(); gl.domElement.setAttribute('aria-hidden', 'true'); gl.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (gl.domElement.isConnected) onLost() })
      Object.assign(window as any, { __gl: gl, __live: live, __state: state, __rig: rig })
    }}>
    <World onReady={onReady} hot={hot} onHot={() => setHot(true)} />
  </Canvas>
}

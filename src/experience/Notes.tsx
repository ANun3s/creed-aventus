import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { Color, DoubleSide, Group, InstancedMesh, Matrix4, MeshPhysicalMaterial, MeshStandardMaterial, Quaternion, Vector2, Vector3, Euler, type Material, type PerspectiveCamera } from 'three'
import type { Pack, Part, TexSet } from './assets'
import { ENV, NOISE, OUT } from './glsl'
import { ShaderMaterial } from 'three'
import type { Studio } from './environment'
import { state } from './director'
import { NOTES, type Stage } from '../data/aventus'
import { clamp, damp, live, lerp, smooth } from '../utils/live'

const v = (n: number) => new Vector2(n, n)
function materials(t: TexSet, studio: Studio) {
  const cache = new Map<string, Material>(), S = (o: object) => new MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: DoubleSide, envMapIntensity: 0.8, ...o }), P = (o: object) => new MeshPhysicalMaterial({ vertexColors: true, side: DoubleSide, envMapIntensity: 0.8, ...o })
  const make = (p: Part): Material => {
    switch (p.mat) {
      case 'cut_bergamot': case 'cut_lemon': return P({ map: t[p.mat], normalMap: t.cutN, normalScale: v(0.8), roughness: 0.34, clearcoat: 0.35, clearcoatRoughness: 0.22, color: '#ececec' })
      case 'cut_pineapple': return P({ map: t.cut_pineapple, normalMap: t.pineN, normalScale: v(0.9), roughness: 0.36, clearcoat: 0.4, clearcoatRoughness: 0.25, color: '#ececec' })
      case 'peel': return S({ color: '#e6d79a', normalMap: t.peelN, normalScale: v(0.6), roughness: 0.4 })
      case 'limao': return P({ map: p.map, normalMap: p.nmap, roughness: 0.4, clearcoat: 0.15, color: new Color(1.5, 1.62, 1.1), vertexColors: false })
      case 'bergamota': return P({ map: p.map, normalMap: p.nmap, normalScale: v(1.3), roughness: 0.38, clearcoat: 0.15, color: new Color(2.3, 1.95, 0.75), vertexColors: false })
      case 'currant': return S({ map: t.currant, normalMap: t.currantN, normalScale: v(0.8), roughness: 0.52 })
      case 'leaf': return S({ map: t.leaf, normalMap: t.leafN, normalScale: v(0.9), roughness: 0.58 })
      case 'pineskin': return S({ roughness: 0.55, normalMap: t.peelN, normalScale: v(0.3) })
      case 'pineleaf': return S({ roughness: 0.48 })
      case 'pepper': return P({ roughness: 0.42, clearcoat: 0.3, clearcoatRoughness: 0.3, normalMap: t.peelN, normalScale: v(0.5) })
      case 'jasmine': return S({ map: t.jasmine, normalMap: t.petalN, normalScale: v(0.4), roughness: 0.55, emissive: '#fffdf4', emissiveIntensity: 0.07 })
      case 'birch': return S({ map: t.birch, normalMap: t.birchN, normalScale: v(1), roughness: 0.78 })
      case 'wood': return S({ map: t.wood, normalMap: t.woodN, normalScale: v(0.9), roughness: 0.75 })
      case 'musk': return new ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uCubeL: { value: studio.cubeL }, uCubeD: { value: studio.cubeD }, uDark: { value: 0 }, uEnvRot: { value: 0 }, uEnvI: { value: 1 } },
        vertexShader: `uniform float uT;varying vec3 n,w,o;${NOISE}
          void main(){o=position;float d=sin(position.y*7.+uT*.6+sin(position.x*5.))*.018+sin(position.x*9.-uT*.4)*.012;vec4 k=modelMatrix*vec4(position+normal*d,1.);w=k.xyz;n=normalize(mat3(modelMatrix)*(normal+vec3(cos(position.x*9.-uT*.4)*.10,cos(position.y*7.+uT*.6)*.13,0.)));gl_Position=projectionMatrix*viewMatrix*k;}`,
        fragmentShader: `varying vec3 n,w,o;uniform float uT;${ENV}${NOISE}
          void main(){vec3 N=normalize(n),V=normalize(cameraPosition-w);float f=1.-max(dot(N,V),0.);float s=fbm3(vec3(o.x*2.+sin(o.y*5.+uT*.2)*.4,o.y*6.,o.z*2.))*1.14;vec3 c=mix(vec3(.93,.90,.85),vec3(1.),s);c=mix(c,vec3(.72,.66,.60),pow(f,2.)*.55*(1.-uDark));c+=env(reflect(-V,N),4.)*.08;
            gl_FragColor=vec4(min(c,1.),smoothstep(.0,.65,(1.-f))*(.50+.45*s));${OUT}
          }` })
      default: return S({ roughness: 0.7 })
    }
  }
  return (p: Part) => { let m = cache.get(p.mat); if (!m) { m = make(p); cache.set(p.mat, m) } return m }
}

type V3 = [number, number, number]
interface Item { id: string; m: string; g: 0 | 1 | 2 | 3; note?: string; a: V3; h: V3; k?: V3; z: V3; s: number; r: V3; w: V3; d?: number }
/**
 * Coreografia. a = entrada, h = em cena, k = deriva no fim da cena, z = saída, s = escala, r = rotação, w = velocidade de rotação, d = atraso.
 * As trajetórias são independentes de propósito: nada orbita em círculo.
 */
const ITEMS: Item[] = [
  // saída: frasco à esquerda, cítricos à direita
  { id: 'bergamota', m: 'bergamota', g: 0, note: 'bergamota', a: [9, 2.4, -1], h: [2.35, 0.75, 0.2], k: [2.15, 0.9, 0.4], z: [1.2, 3.8, 2.5], s: 1.25, r: [0.2, 0.4, 0.3], w: [0.05, 0.2, 0] },
  { id: 'bergamota_meia', m: 'bergamota_meia', g: 0, a: [8.5, -1.2, 1.5], h: [3.85, -0.35, 0.8], k: [3.6, -0.5, 1], z: [5.5, -4, 4], s: 1.1, r: [0.95, 0.2, -0.35], w: [0.03, 0.05, 0.08], d: 0.12 },
  { id: 'limao', m: 'limao', g: 0, note: 'limao', a: [7.5, -5, -2], h: [4.75, 1.05, -1], k: [4.5, 1.2, -0.7], z: [8, 4, -3], s: 1.15, r: [0.3, 1.0, 1.1], w: [0.08, 0.12, 0.05], d: 0.2 },
  { id: 'limao_fatia', m: 'limao_fatia', g: 0, a: [6, -5, 3], h: [2.2, -1.25, 1.2], k: [2, -1.35, 1.35], z: [0.6, -4.5, 3.5], s: 0.9, r: [1.15, 0.35, 0.15], w: [0.04, 0.18, 0.02], d: 0.28 },
  { id: 'groselha', m: 'groselha', g: 0, note: 'groselha', a: [8, 5, -3], h: [3.3, 2.3, -2.2], k: [3.15, 2.25, -2], z: [4, 6, -3], s: 1, r: [0.25, -0.5, -0.7], w: [0.02, 0.05, 0.03], d: 0.3 },
  { id: 'folha1', m: 'folha_groselha', g: 0, a: [-7, 3, 3], h: [-2.2, 2, -0.7], k: [-1.95, 1.75, -0.4], z: [-5, -3, 3], s: 0.85, r: [0.9, 0.5, 0.8], w: [0.12, 0.08, 0.05], d: 0.34 },
  { id: 'folha2', m: 'folha_groselha', g: 0, a: [5, -6, -2], h: [4.9, -1.1, -0.4], k: [4.7, -0.95, -0.2], z: [7, -4, 1], s: 0.85, r: [0.5, -0.9, -0.4], w: [0.1, 0.06, 0.09], d: 0.4 },
  // coração: a fatia atravessa o primeiro plano e revela o frasco
  { id: 'fatia', m: 'abacaxi_fatia', g: 1, a: [-1.6, 0.4, 8.2], h: [2.35, -1.55, 1.15], k: [2.15, -1.45, 1.3], z: [5, -4, 4], s: 1.2, r: [1.15, 0.35, 0.1], w: [0.03, 0.2, 0.02] },
  { id: 'abacaxi', m: 'abacaxi', g: 1, note: 'abacaxi', a: [9, -3, -4], h: [3.1, 0.5, -1.5], k: [2.85, 0.6, -1.3], z: [6, 4, 1], s: 1.6, r: [0.12, 0.3, -0.2], w: [0, 0.12, 0], d: 0.1 },
  { id: 'quarto', m: 'abacaxi_quarto', g: 1, a: [8, -5, 3], h: [3.95, -1.75, 0.2], k: [3.85, -1.6, 0.35], z: [7, -5, 3], s: 0.9, r: [1.1, 0.7, 0.5], w: [0.08, 0.1, 0.04], d: 0.22 },
  { id: 'pimenta', m: 'pimenta_cacho', g: 1, note: 'pimenta', a: [-4, 6, 1], h: [-1.95, 1.75, 0.5], k: [-2.15, 1.6, 0.6], z: [-3, 5, 2], s: 1.05, r: [0.1, 0.2, 0.35], w: [0.02, 0.1, 0.02], d: 0.26 },
  { id: 'jasmim', m: 'jasmim_ramo', g: 1, note: 'jasmim', a: [-8, 3, -4], h: [-3.65, 1.55, -1.1], k: [-3.2, 1.75, -1.4], z: [4, 4.5, -3], s: 1.35, r: [0.35, -0.5, -0.25], w: [0.02, 0.05, 0.02], d: 0.18 },
  { id: 'flor', m: 'jasmim', g: 1, a: [-4, 6, -3], h: [1.75, 2.35, -1.5], k: [1.2, 2.5, -1.8], z: [1, 5, -3], s: 0.85, r: [0.9, 0.3, 0.2], w: [0.05, 0.06, 0.1], d: 0.32 },
  // fundo: fragmentos suspensos que se afastam à passagem do frasco
  { id: 'casca', m: 'casca', g: 2, note: 'betula', a: [-1.5, -0.4, 3.2], h: [-2.75, 0.75, 0.3], k: [-3.1, 0.9, 0.1], z: [-7, 1, -1], s: 1.6, r: [0.1, 0.5, 0.16], w: [0.02, 0.04, 0.01] },
  { id: 'rolo', m: 'casca_rolo', g: 2, a: [2, 5, 2], h: [-1.55, 2.1, -1.3], k: [-1.9, 2.3, -1.5], z: [-4, 5, -2], s: 1.15, r: [0.5, 0.3, 1.2], w: [0.05, 0.04, 0.03], d: 0.12 },
  { id: 'lenho', m: 'lenho', g: 2, a: [1.2, -4, 3], h: [2.1, 1.75, -0.4], k: [2.5, 1.95, -0.5], z: [6, -4, 2], s: 1.15, r: [0.35, 0.3, -1.05], w: [0.04, 0.05, 0.03], d: 0.06 },
  { id: 'fino1', m: 'lenho_fino', g: 2, a: [-1, 4, 3], h: [-3.9, 2, 0.4], k: [-4.3, 2.2, 0.4], z: [-7, 6, 2], s: 1, r: [0.6, 0.2, 0.9], w: [0.1, 0.06, 0.08], d: 0.2 },
  { id: 'fino2', m: 'lenho_fino', g: 2, a: [-2, -5, 2], h: [-1.7, -1.75, 1.2], k: [-2.2, -1.95, 1.3], z: [-5, -5, 3], s: 1.0, r: [0.2, 0.8, 1.9], w: [0.07, 0.09, 0.05], d: 0.26 },
  { id: 'lasca', m: 'casca_lasca', g: 2, a: [-6, 3, 3], h: [-4.3, -0.6, -0.6], k: [-4.5, -0.5, -0.6], z: [-9, 2, 1], s: 0.8, r: [0.4, -0.7, 0.8], w: [0.06, 0.1, 0.05], d: 0.16 },
  { id: 'patchouli', m: 'patchouli', g: 2, note: 'patchouli', a: [7, -4, -3], h: [3.3, 1.35, -1.2], k: [3.5, 1.45, -1], z: [7, 2, -2], s: 1.3, r: [0.3, -0.4, -0.35], w: [0.02, 0.05, 0.02], d: 0.2 },
  { id: 'almiscar', m: 'almiscar', g: 2, note: 'almiscar', a: [0, -6, -4], h: [-3.1, -1.7, -0.6], k: [-3, -1.6, -0.5], z: [-6, -5, -2], s: 0.95, r: [0, 0, 0], w: [0.02, 0.04, 0.02], d: 0.3 },
  // dentro da gota: só o passe de fundo os vê
  { id: 'd1', m: 'bergamota_fatia', g: 3, a: [-1.6, 0.9, -6], h: [-1.5, 0.9, -5], k: [-1.7, 0.9, 1], z: [-12, 5, 3], s: 3.0, r: [1.3, 0.2, 0.1], w: [0.02, 0.12, 0.01] },
  { id: 'd2', m: 'limao_fatia', g: 3, a: [1.9, -1.3, -6], h: [2.0, -1.2, -5], k: [2.3, -1.0, 0.4], z: [13, -5, 2], s: 2.6, r: [1.15, -0.3, 0.1], w: [0.02, 0.12, 0.01] },
  { id: 'd3', m: 'folha_groselha', g: 3, a: [1.6, 2.2, -7], h: [1.8, 2.1, -6], k: [2.4, 1.9, -0.5], z: [9, 8, 0], s: 2.6, r: [0.5, 0.2, -0.5], w: [0.05, 0.05, 0.03] },
  { id: 'd4', m: 'folha_groselha', g: 3, a: [-2.6, -2.2, -7], h: [-2.8, -2.1, -6], k: [-3.2, -1.9, 0.2], z: [-11, -7, 1], s: 2.2, r: [0.7, 0.4, 2.2], w: [0.05, 0.05, 0.03] },
]
const STAGE: Record<Stage, number> = { saida: 0, coracao: 1, fundo: 2 }
/** Explorador: três em destaque, ou os nove em três níveis de profundidade. */
const TRIO: V3[] = [[-1.85, 1.2, 0.3], [1.95, 0.35, 0.4], [-1.8, -1.3, 0.6]]
const ALL: Record<string, V3> = { bergamota: [-2.0, 2.15, -1.4], limao: [-1.05, 2.65, -1.6], groselha: [1.5, 2.2, -1.4], abacaxi: [-2.0, 0.05, -0.3], pimenta: [1.65, -0.1, 0.7], jasmim: [2.35, 0.95, -0.6], betula: [-1.75, -1.75, 0.6], patchouli: [1.85, -1.75, 0.5], almiscar: [0.0, -2.5, 0.5] }
const UNIT: Record<string, number> = { bergamota: 1.15, limao: 1.0, groselha: 0.95, abacaxi: 0.98, pimenta: 1.1, jasmim: 1.0, betula: 1.0, patchouli: 1.0, almiscar: 1.05 }

const tmp = new Vector3(), tgt = new Vector3(), q = new Quaternion(), e = new Euler(), mx = new Matrix4(), q2 = new Quaternion()
const mixV = (o: Vector3, a: V3, b: V3, t: number) => o.set(lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t))

/** Objetos pequenos e repetidos (grãos, gotas, pétalas) por instância. */
function Swarm({ geo, mat, n, phase, size, seed, spread, water, clear }: { geo: Part; mat: Material; n: number; phase: () => number; size: [number, number]; seed: number; spread: V3; water?: boolean; clear: 1 | -1 }) {
  const ref = useRef<InstancedMesh>(null)
  const d = useMemo(() => { let s = seed; const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; return Array.from({ length: n }, () => { const a = r() * 6.283, R = 0.45 + r() * 0.55; let x = Math.cos(a) * R * spread[0]; const y = (r() - 0.5) * 2 * spread[1], z = (Math.sin(a) * R + 0.1) * spread[2]; if (x * clear < -1.1 && y < 0.55) x = -x /* a coluna de texto fica livre */; return { x, y, z: Math.abs(x) < 1.5 ? -Math.abs(z) - 0.6 : z, s: size[0] + (size[1] - size[0]) * r() ** 2, a: r() * 6, b: r() * 6, v: 0.2 + r() * 0.6, d: r() * 0.3 } }) }, [n, seed, size, spread, clear])
  useFrame(({ clock }) => {
    const m = ref.current!, p = phase(), t = clock.elapsedTime * (live.reduced ? 0.15 : 1); m.visible = p > 0.02 && p < 2.98; if (!m.visible) return
    d.forEach((o, i) => { const k = p < 1 ? smooth(clamp((p - o.d) / (1 - o.d))) : p > 2 ? 1 - smooth(p - 2) : 1, f = p > 2 ? 1 + (p - 2) * 1.5 : 2 - k; tmp.set(o.x * f * (live.mobile ? 0.5 : 1), o.y * f + Math.sin(t * o.v * 0.6 + o.a) * 0.1 - (p - 1) * 0.25, o.z * f); q.setFromEuler(e.set(o.a + t * o.v * 0.3, o.b + t * o.v * 0.22, 0)); const s = o.s * k; m.setMatrixAt(i, mx.compose(tmp, q, tgt.set(s, s, s))) }); m.instanceMatrix.needsUpdate = true
  })
  return <instancedMesh ref={ref} args={[geo.geo, mat, n]} frustumCulled={false} renderOrder={water ? 8 : 0} userData={{ noReflect: true }} />
}
const SP: Record<string, V3> = { grain: [3.4, 2.1, 2], drops: [4.2, 2.2, 2.4], petal: [3.8, 2.3, 1.8], chips: [3.9, 2.3, 2] }
const SZ: Record<string, [number, number]> = { grain: [0.07, 0.14], drops: [0.03, 0.13], petal: [0.35, 0.7], chips: [0.16, 0.5] }

export function Notes({ pack, studio, density }: { pack: Pack; studio: Studio; density: number }) {
  const mat = useMemo(() => materials(pack.tex, studio), [pack, studio])
  const drop = useMemo(() => new ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uCubeL: { value: studio.cubeL }, uCubeD: { value: studio.cubeD }, uDark: { value: 0 }, uEnvRot: { value: 0 }, uEnvI: { value: 1 } },
    vertexShader: 'varying vec3 n,w;void main(){n=normalize(mat3(modelMatrix*instanceMatrix)*normal);vec4 k=modelMatrix*instanceMatrix*vec4(position,1.);w=k.xyz;gl_Position=projectionMatrix*viewMatrix*k;}',
    fragmentShader: `varying vec3 n,w;${ENV}void main(){vec3 N=normalize(n),V=normalize(cameraPosition-w);float c=max(dot(N,V),0.),r=1.-c;vec3 R=env(refract(-V,N,1./1.33),1.),o=mix(R*.97,env(reflect(-V,N),.5),.03+.97*pow(r,4.));o*=1.-.5*smoothstep(.55,.95,r);float h=pow(max(dot(reflect(-V,N),normalize(vec3(-.5,.8,.6))),0.),60.);gl_FragColor=vec4(min(o+h,1.),clamp(.18+pow(r,1.5)*.8+h,0.,.95));${OUT}
    }` }), [studio])
  const cur = useRef(new Map<string, { p: Vector3; s: number; on: boolean }>()), refs = useRef(new Map<string, Group>())
  useEffect(() => () => { drop.dispose() }, [drop])
  // raio aparente de cada peça, para a etiqueta ficar por baixo dela e nunca em cima
  const rad = useMemo(() => new Map(Object.entries(pack.model).map(([k, l]) => [k, Math.max(...l.map((p) => { const b = p.geo.boundingBox!; return ['abacaxi', 'casca', 'pimenta_cacho'].includes(k) ? -b.min.y * 0.96 : k === 'groselha' ? 0.28 : Math.max(-b.min.y, b.max.x, -b.min.x) * 0.9 }))])), [pack])
  useFrame(({ camera, clock }, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05), t = clock.elapsedTime * (live.reduced ? 0.15 : 1), cam = camera as PerspectiveCamera, asp = live.vw / live.vh, kx = live.mobile ? 0.41 : clamp(asp / 1.78, 0.62, 1.15), ex = state.explorer
    const phase = [state.top, state.heart, state.base, state.drop]
    for (const it of ITEMS) {
      const g = refs.current.get(it.id); if (!g) continue
      let c = cur.current.get(it.id); if (!c) { c = { p: new Vector3(...it.a), s: 0, on: false }; cur.current.set(it.id, c) }
      const P = phase[it.g]; let s = 0, fast = 10
      if (ex > 0.02 && it.note) { // explorador
        const st = live.explorer, n = NOTES.find((x) => x.id === it.note)!, list = NOTES.filter((x) => x.stage === n.stage), i = list.indexOf(n), sel = live.note === it.note
        if (st === 'tudo') { const p = ALL[it.note]; tgt.set(p[0] * (live.mobile ? 0.88 : 1), p[1] * (live.mobile ? 0.9 : 1), p[2]); s = UNIT[it.note] * 0.72 * (sel ? 1.2 : 1) }
        else if (st === n.stage) { const p = TRIO[i]; tgt.set(p[0] * (live.mobile ? 0.92 : 1), p[1], p[2] + (sel ? 0.5 : 0)); s = UNIT[it.note] * (sel ? 1.12 : 0.82) }
        else { const p = TRIO[i]; tgt.set(p[0] * 2.4, p[1] * 1.6 + (STAGE[n.stage] > (st === 'saida' ? 0 : st === 'coracao' ? 1 : 2) ? -2 : 2), -3); s = 0 }
        s *= smooth(ex * 1.6); tgt.y += Math.sin(t * 0.6 + i * 2) * 0.05; fast = 3.6
      } else if (state.waves > 0.02 && it.note) { // performance: cada tempo da pele puxa a sua família para a frente
        const st = NOTES.find((x) => x.id === it.note)!.stage, w = Math.exp(-(((live.perf - { saida: 0.16, coracao: 0.5, fundo: 0.9 }[st]) / 0.23) ** 2)), p = ALL[it.note]
        tgt.set(p[0] * (live.mobile ? 0.6 : 0.82) * (1.1 - w * 0.1), p[1] * (p[1] < 0 ? 0.72 : live.mobile ? 0.76 : 0.92) + Math.sin(t * 0.5 + p[0]) * 0.05, p[2]); s = UNIT[it.note] * 0.62 * smooth(w * 1.3) * state.waves; if (s < 0.02) s = 0; fast = 4
      } else if (P > 0.01 && P < 2.99 && ex < 0.98) {
        const d = it.d ?? 0, k = it.k ?? it.h
        if (P < 1) mixV(tgt, it.a, it.h, smooth(clamp((P - d) / (1 - d)))); else if (P < 2) mixV(tgt, it.h, k, P - 1); else mixV(tgt, k, it.z, (P - 2) ** 1.6)
        if (it.g !== 3) { tgt.x *= kx; if (live.mobile) tgt.y *= 0.78 }
        tgt.y += Math.sin(t * 0.5 + it.h[0] * 3) * 0.06; s = it.s * (it.g === 3 ? clamp(P * 2) : 1) * (live.mobile && it.g !== 3 ? 0.68 : 1)
        if (it.note && (live.noteHover === it.note || live.note === it.note)) { s *= 1.14; tgt.z += 0.45 }
      }
      const far = s === 0 && c.s < 0.004; g.visible = !far; if (far) { c.on = false; continue }
      if (!c.on) { c.p.copy(s ? tgt : c.p); c.on = true; if (ex > 0.02) c.p.multiplyScalar(1.5) }
      c.p.lerp(tgt, 1 - Math.exp(-fast * dt)); c.s = damp(c.s, s, fast, dt); g.position.copy(c.p); g.scale.setScalar(Math.max(c.s, 0.0001))
      const still = live.noteHover && live.noteHover !== it.note ? 0.35 : 1
      q.setFromEuler(e.set(it.r[0] + Math.sin(t * it.w[0] * 2) * 0.25, it.r[1] + (it.id === 'fatia' && P < 1 ? (1 - P) * 3 : 0) + (it.w[1] >= 0.12 ? t * it.w[1] : Math.sin(t * it.w[1] * 3) * 0.4), it.r[2] + (it.w[2] >= 0.1 ? t * it.w[2] * 0.6 : Math.sin(t * 0.3 + it.r[0]) * it.w[2]))); g.quaternion.slerp(q, 1 - Math.exp(-(6 * still) * dt)); void q2
      if (it.note) { live.world.set('n:' + it.note, { x: c.p.x, y: c.p.y, z: c.p.z }); tmp.copy(c.p); tmp.project(cam); live.screen.set('n:' + it.note, { x: (tmp.x * 0.5 + 0.5) * live.vw, y: (0.5 - tmp.y * 0.5) * live.vh, r: (rad.get(it.m)! * c.s * live.vh) / (0.4617 * cam.position.distanceTo(c.p)), vis: c.s > 0.25 && Math.abs(tmp.x) < 0.97 && Math.abs(tmp.y) < 0.9 ? 1 : 0 }) }
    }
    const mm = mat({ mat: 'musk' } as Part) as ShaderMaterial; mm.uniforms.uT.value = t; mm.uniforms.uDark.value = state.dark
  }, -1.8)
  const node = (it: Item) => <group key={it.id} visible={false} ref={(g) => { if (g) refs.current.set(it.id, g); else refs.current.delete(it.id) }} userData={{ noReflect: true }}>{pack.model[it.m].map((p, i) => <mesh key={i} geometry={p.geo} material={mat(p)} renderOrder={p.mat === 'musk' ? 6 : 0} />)}</group>
  const one = (m: string) => pack.model[m][0], N = (n: number) => Math.max(3, Math.round(n * density))
  return <>
    {ITEMS.filter((i) => i.g !== 3).map(node)}
    <group name="lens-only" visible={false}>{ITEMS.filter((i) => i.g === 3).map(node)}</group>
    <Swarm geo={one('gota')} mat={drop} n={N(46)} phase={() => state.top} clear={1} size={SZ.drops} seed={11} spread={SP.drops} water />
    <Swarm geo={one('pimenta')} mat={mat(one('pimenta'))} n={N(15)} phase={() => state.heart} clear={1} size={SZ.grain} seed={23} spread={SP.grain} />
    <Swarm geo={one('gota')} mat={drop} n={N(20)} phase={() => state.heart} clear={1} size={SZ.drops} seed={31} spread={SP.drops} water />
    <Swarm geo={one('petala')} mat={mat(one('petala'))} n={N(11)} phase={() => state.heart} clear={1} size={SZ.petal} seed={47} spread={SP.petal} />
    <Swarm geo={one('lenho_fino')} mat={mat(one('lenho_fino'))} n={N(16)} phase={() => state.base} clear={-1} size={SZ.chips} seed={59} spread={SP.chips} />
  </>
}

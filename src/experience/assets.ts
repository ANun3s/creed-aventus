import { BufferAttribute, BufferGeometry, LoadingManager, Mesh, NoColorSpace, RepeatWrapping, SRGBColorSpace, TextureLoader, type Object3D, type Texture } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
const base = import.meta.env.BASE_URL
export interface Part { geo: BufferGeometry; mat: string; map?: Texture | null; nmap?: Texture | null; rmap?: Texture | null }
export type Model = Record<string, Part[]>
/** Converte a malha quantizada em float, com a transformação do nó já aplicada. */
function bake(m: Mesh) {
  const g = m.geometry, out = new BufferGeometry()
  for (const [n, a] of Object.entries(g.attributes)) { if (!['position', 'normal', 'uv', 'color'].includes(n)) continue
    const s = n === 'color' ? 3 : a.itemSize, f = new Float32Array(a.count * s); for (let i = 0; i < a.count; i++) for (let k = 0; k < s; k++) f[i * s + k] = a.getComponent(i, k)
    out.setAttribute(n, new BufferAttribute(f, s)) }
  out.setIndex(g.index); m.updateWorldMatrix(true, false); out.applyMatrix4(m.matrixWorld); out.computeBoundingSphere(); out.computeBoundingBox(); g.dispose(); return out
}
function collect(root: Object3D): Model {
  const out: Model = {}; root.updateMatrixWorld(true)
  root.children.forEach((c) => { const key = c.name.replace(/[._]?\d{3}$/, ''), parts: Part[] = []
    c.traverse((o) => { const m = o as Mesh; if (m.isMesh) { const t = m.material as any; parts.push({ geo: bake(m), mat: t.name, map: t.map, nmap: t.normalMap, rmap: t.roughnessMap }) } }); out[key] = parts })
  return out
}
/** Só o indispensável conta para o preloader. */
export const essentials = new LoadingManager()
const later = new LoadingManager()
const tex = (mgr: LoadingManager, n: string, srgb = false, repeat = false, flip = false) => { const t = new TextureLoader(mgr).load(`${base}textures/${n}.webp`); t.colorSpace = srgb ? SRGBColorSpace : NoColorSpace; t.flipY = flip; t.anisotropy = 8; if (repeat) t.wrapS = t.wrapT = RepeatWrapping; return t }
const gltf = (mgr: LoadingManager, n: string) => new GLTFLoader(mgr).setMeshoptDecoder(MeshoptDecoder).loadAsync(`${base}models/${n}.glb`).then((g) => collect(g.scene))
export type TexSet = Record<string, Texture>
export interface Pack { model: Model; tex: TexSet }
let a: Promise<Pack> | null = null, b: Promise<Pack> | null = null
export const loadBottle = () => (a ??= (async () => {
  const ready = new Promise<void>((r) => { essentials.onLoad = () => r() })
  const t: TexSet = { labelC: tex(essentials, 'label_color', true), labelO: tex(essentials, 'label_orm'), labelN: tex(essentials, 'label_normal'), wrapN: tex(essentials, 'wrap_normal', false, true), crestN: tex(essentials, 'crest_normal'), logo: tex(essentials, 'logo_mask', false, false, true) }
  const model = await gltf(essentials, 'bottle'); await ready; return { model, tex: t }
})())
export const loadBotanicals = () => (b ??= (async () => {
  const s = (n: string, r = false) => tex(later, n, true, r), n = (k: string, r = false) => tex(later, k, false, r)
  const t: TexSet = { cut_bergamot: s('bergamot_color'), cut_lemon: s('lemon_color'), cutN: n('lemon_normal'), cut_pineapple: s('pineapple_color'), pineN: n('pineapple_normal'), peelN: n('peel_normal', true), birch: s('birch_color', true), birchN: n('birch_normal', true), wood: s('wood_color', true), woodN: n('wood_normal', true), jasmine: s('jasmine_color'), petalN: n('jasmine_normal'), currant: s('currant_color'), currantN: n('currant_normal'), leaf: s('leaf_color'), leafN: n('leaf_normal') }
  return { model: await gltf(later, 'botanicals'), tex: t }
})())

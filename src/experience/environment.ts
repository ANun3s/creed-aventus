import { AdditiveBlending, BackSide, BoxGeometry, Color, CubeCamera, DoubleSide, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Mesh, NoBlending, NormalBlending, PlaneGeometry, PMREMGenerator, Scene, ShaderMaterial, SphereGeometry, WebGLCubeRenderTarget, type Texture, type WebGLRenderer } from 'three'

/** Estúdio virtual. Claro: ciclorama branco com bandeiras pretas que desenham a aresta do vidro. Escuro: só tiras de luz. */
function studio(dark: boolean) {
  const s = new Scene(), trash: { dispose(): void }[] = []
  const add = (g: any, m: any) => { const o = new Mesh(g, m); s.add(o); trash.push(g, m); return o }
  add(new SphereGeometry(20, 48, 32), new ShaderMaterial({ side: BackSide, uniforms: { a: { value: new Color(dark ? '#0a0a0b' : '#d6d6d2') }, b: { value: new Color(dark ? '#1c1c1e' : '#ffffff') }, c: { value: new Color(dark ? '#050505' : '#c9c9c5') } },
    vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec3 a,b,c;varying vec3 p;void main(){float y=normalize(p).y;gl_FragColor=vec4(y>0.?mix(a,b,smoothstep(0.,.8,y)):mix(a,c,smoothstep(0.,-.6,y)),1.);}' }))
  const box = (x: number, y: number, z: number, w: number, h: number, c: string, i: number, soft = 0.18, black = false) => {
    const m = new ShaderMaterial({ side: DoubleSide, transparent: true, depthWrite: false, blending: black ? NormalBlending : AdditiveBlending, uniforms: { c: { value: new Color(c).multiplyScalar(i) }, s: { value: soft }, k: { value: black ? 1 : 0 } },
      vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform vec3 c;uniform float s,k;varying vec2 u;void main(){vec2 q=min(u,1.-u);float a=smoothstep(0.,s,q.x)*smoothstep(0.,s*.5,q.y);gl_FragColor=vec4(c*mix(a,1.,k),a);}' })
    const o = add(new PlaneGeometry(w, h), m); o.position.set(x, y, z); o.lookAt(0, 0, 0); o.renderOrder = black ? 1 : 2
  }
  if (dark) {
    box(-8, 2, 5, 2.2, 12, '#ffffff', 9); box(8.5, 1, 2.5, 1.1, 12, '#f4f6ff', 7); box(-7, 1, -7.5, 1.6, 12, '#ffffff', 6); box(7, 2, -7.5, 1.6, 12, '#fff4e4', 6); box(0, 11, 1, 6, 3, '#ffffff', 2.4); box(1.2, 3, 11, 4.4, 8, '#ffffff', 1.5, 0.48)
  } else {
    box(-9, 1, -3.5, 4.4, 17, '#0a0a0a', 1, 0.3, true); box(9, 1, -3.5, 4.4, 17, '#0a0a0a', 1, 0.3, true)      // bandeiras atrás: contorno do vidro
    box(-4.2, 0, 10.5, 2.2, 18, '#101010', 1, 0.35, true); box(6.4, 0, 9, 3.2, 18, '#0c0c0c', 1, 0.35, true)      // bandeiras à frente: contraste na tampa e na placa
    box(0, -10, 3, 12, 8, '#8f8f8b', 1, 0.4, true)
    box(-8.4, 2, 6, 2.8, 11, '#ffffff', 5); box(9.6, 1.5, 4, 1.4, 11, '#ffffff', 4); box(0, 11, 1, 10, 5, '#ffffff', 1.6); box(1.4, 4, 11, 4.4, 9, '#ffffff', 2.4, 0.48)
  }
  return { s, done: () => trash.forEach((t) => t.dispose()) }
}

export interface Studio { cubeL: Texture; cubeD: Texture; env: Texture; blend(gl: WebGLRenderer, k: number): void; dispose(): void }
const breathe = () => new Promise<void>((r) => setTimeout(r, 0))
/** Em passos, para a página continuar a responder entre eles. */
export async function makeStudio(gl: WebGLRenderer): Promise<Studio> {
  const pm = new PMREMGenerator(gl), make = (d: boolean) => {
    const { s, done } = studio(d), rt = new WebGLCubeRenderTarget(512, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter })
    new CubeCamera(0.1, 60, rt).update(gl, s); const p = pm.fromScene(s, 0.008, 0.1, 60); return { rt, p, done, s }
  }
  await breathe(); const l0 = make(false); await breathe(); const d0 = make(true); await breathe(); const all = [l0, d0]
  // um terceiro cubo recebe a mistura, nível a nível: os materiais PBR acompanham a passagem do claro ao escuro sem saltos
  const [L, D] = all, out = pm.fromScene(L.s, 0.008, 0.1, 60) as WebGLCubeRenderTarget, levels = (out.texture.mipmaps as unknown[]).length
  all.forEach((x) => x.done()); pm.dispose()
  const mat = new ShaderMaterial({ side: BackSide, depthTest: false, depthWrite: false, blending: NoBlending, uniforms: { a: { value: L.p.texture }, b: { value: D.p.texture }, k: { value: 0 }, l: { value: 0 } },
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform samplerCube a,b;uniform float k,l;varying vec3 d;void main(){gl_FragColor=vec4(mix(textureLod(a,d,l).rgb,textureLod(b,d,l).rgb,k),1.);}' })
  const box = new Mesh(new BoxGeometry(2, 2, 2), mat), cam = new CubeCamera(0.1, 10, out); box.frustumCulled = false
  let last = 0
  return { cubeL: L.rt.texture, cubeD: D.rt.texture, env: out.texture,
    blend(g, k) {
      k = Math.round(k * 24) / 24; if (k === last) return
      last = k; mat.uniforms.k.value = k; const ac = g.autoClear; g.autoClear = false
      for (let l = 0; l < levels; l++) { const z = out.width >> l; mat.uniforms.l.value = l; cam.activeMipmapLevel = l; out.viewport.set(0, 0, z, z); cam.update(g, box) }
      out.viewport.set(0, 0, out.width, out.width); g.autoClear = ac
    },
    dispose() { all.forEach((x) => { x.rt.dispose(); x.p.dispose() }); out.dispose(); mat.dispose(); box.geometry.dispose() } }
}

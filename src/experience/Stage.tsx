import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { CanvasTexture, Color, DirectionalLight, Group, HalfFloatType, Matrix4, Mesh, Object3D, PerspectiveCamera, PlaneGeometry, PointLight, ShaderMaterial, Vector3, Vector4, WebGLRenderTarget } from 'three'
import { NOISE, OUT } from './glsl'
import type { Studio } from './environment'
import { FLOOR, flowOffset, state } from './director'
import { rig } from './interaction'
import { clamp, damp, lerp, live, smooth } from '../utils/live'

const look = new Vector3(), c1 = new Color(), c2 = new Color(), hue = new Color('#E6E6E2')
const night = () => live.user.dark && live.section === 'visualizador'

/** Câmara esférica com deslocamento de lente: o enquadramento muda sem distorcer o frasco. */
export function Rig() {
  const s = useRef({ th: 0, ph: 0, d: 18, x: 0, y: 0, z: 0, sx: 0, sy: 0, f: 0, init: false })
  useFrame(({ camera }, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05), c = s.current, cam = camera as PerspectiveCamera, f = live.focus, calm = live.reduced ? 0.15 : 1, intro = smooth(live.intro)
    c.f = damp(c.f, f ? 1 : 0, 3, dt)
    const view = live.section === 'visualizador'
    let th = state.theta - live.px * 0.045 * calm, ph = state.phi + live.py * 0.03 * calm, d = (state.dist + (1 - intro) * 4) * (view ? 1 - live.user.zoom * 0.5 : 1)
    let x = 0, y = state.ty + (view ? live.user.zoom * 0.25 : 0), z = 0, sx = state.sx, sy = state.sy
    if (f) { th = f.theta; ph = f.phi; d = f.dist * (live.mobile ? 1.6 : 1.18); x = f.x; y = f.y; z = f.z; sx = live.mobile ? 0 : 0.2; sy = live.mobile ? 0.19 : 0 }
    const k = f || c.f > 0.03 ? 4 : 6
    if (!c.init) Object.assign(c, { th, ph, d, x, y, z, sx, sy, init: true })
    c.th = damp(c.th, th, k, dt); c.ph = damp(c.ph, ph, k, dt); c.d = damp(c.d, d, k, dt)
    c.x = damp(c.x, x, k, dt); c.y = damp(c.y, y, k, dt); c.z = damp(c.z, z, k, dt); c.sx = damp(c.sx, sx, k, dt); c.sy = damp(c.sy, sy, k, dt)
    const cp = Math.cos(c.ph); look.set(c.x, c.y, c.z)
    cam.position.set(c.x + Math.sin(c.th) * cp * c.d, Math.max(FLOOR + 0.12, c.y + Math.sin(c.ph) * c.d), c.z + Math.cos(c.th) * cp * c.d); cam.lookAt(look)
    cam.aspect = live.vw / live.vh; cam.setViewOffset(live.vw, live.vh, -c.sx * live.vw, (c.sy + flowOffset(live.scrollY)) * live.vh, live.vw, live.vh)
    cam.near = clamp(c.d * 0.12, 0.15, 1.2); cam.far = 60; cam.updateProjectionMatrix(); cam.updateMatrixWorld()
  }, -3)
  return null
}

export function Lights({ studio }: { studio: Studio }) {
  const { gl, scene } = useThree(), key = useRef<DirectionalLight>(null), back = useRef<DirectionalLight>(null), d = useRef(0)
  useEffect(() => { scene.environment = studio.env; studio.blend(gl, 0); return () => { scene.environment = null } }, [gl, scene, studio])
  const spot = useRef<PointLight>(null)
  useFrame((_, dt) => {
    const f = live.focus, sp = spot.current!; sp.intensity = damp(sp.intensity, f && live.light ? 9 : 0, 4, Math.min(dt, 0.05)); if (f) sp.position.set(f.x + Math.sin(f.theta) * 1.8 - 0.9, f.y + 1.1, f.z + 1.9)
    d.current = damp(d.current, Math.max(state.dark, night() ? 1 : 0), 4, Math.min(dt, 0.05)); studio.blend(gl, d.current)
    key.current!.intensity = state.key * smooth(live.intro * 1.4) * 1.5; key.current!.color.copy(state.keyC); key.current!.position.set(-5 + live.px * 1.6, 6, 7)
    back.current!.intensity = 0.7 + d.current * 1.4; scene.environmentIntensity = state.envI; scene.environmentRotation.y = state.envRot + live.px * 0.14
  }, -2)
  return <><directionalLight ref={key} /><directionalLight ref={back} position={[5, 3, -6]} /><pointLight ref={spot} intensity={0} distance={7} /></>
}

/** Ciclorama: ecrã inteiro com queda de luz suave. Segue o frasco e não passa por tone mapping. */
export function Backdrop() {
  const mat = useMemo(() => new ShaderMaterial({
    depthTest: false, depthWrite: false, uniforms: { a: { value: new Color('#F8F8F6') }, b: { value: new Color('#E6E6E2') }, c: { value: new Vector3(0.5, 0.5, 1) }, s: { value: 0 } },
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy*2.,1.,1.);}',
    fragmentShader: `uniform vec3 a,b,c;uniform float s;varying vec2 u;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      void main(){vec2 d=(u-c.xy)*vec2(c.z,1.);float r=length(d*vec2(.8,1.));float k=mix(smoothstep(.12,1.05,r),smoothstep(0.,.75,r),s);vec3 o=mix(a,b,k);o=mix(o,b,.5*smoothstep(.34,0.,u.y)*(1.-s));
        gl_FragColor=vec4(o,1.);${OUT}
        gl_FragColor.rgb+=(h(gl_FragCoord.xy)-.5)/255.;}`,
  }), [])
  const warm = useRef(0)
  useFrame((_, dt) => {
    const u = mat.uniforms, n = night(), k = live.section === 'visualizador' ? 0.12 : 1
    u.a.value.lerp(n ? c1.set('#262627') : c1.copy(state.bg), k); u.b.value.lerp(n ? c2.set('#070707') : c2.copy(state.bg2), k)
    warm.current = damp(warm.current, live.section === 'performance' ? live.perf : 0, 4, Math.min(dt, 0.05)); if (warm.current > 0.004) u.b.value.lerp(c2.set('#D9C3A4'), warm.current * 0.75 * state.waves)
    if (state.explorer > 0.01) { hue.lerp(c1.set({ saida: '#E7EAD6', coracao: '#F0E2BE', fundo: '#CFC6BC', tudo: '#E6E6E2' }[live.explorer]), 1 - Math.exp(-3 * Math.min(dt, 0.05))); u.b.value.lerp(hue, state.explorer) }
    u.c.value.set(0.5 + state.sx, 0.54 + state.sy, live.vw / live.vh); u.s.value = state.spot
  }, -2)
  return <mesh material={mat} frustumCulled={false} renderOrder={-100} userData={{ backdrop: true }}><planeGeometry args={[1, 1]} /></mesh>
}

/** Textos monumentais atrás do frasco: vivem na cena para o vidro os refratar. */
const WORDS = [['AVENTUS', 'title'], ['FRESH', 'w0'], ['FRUITY', 'w1'], ['WOODY', 'w2'], ['2010', 'year'], ['AVENTUS', 'finale']] as const
function word(t: string) {
  const c = document.createElement('canvas'), g = c.getContext('2d') as CanvasRenderingContext2D & { letterSpacing: string }, f = '500 400px "Bodoni Moda Variable", "Bodoni MT", Didot, serif'
  const set = () => { g.font = f; g.letterSpacing = '-8px' }
  set(); c.width = Math.ceil(g.measureText(t).width) + 24; c.height = 330; set(); g.fillStyle = '#fff'; g.textBaseline = 'alphabetic'; g.fillText(t, 8, 308)
  const x = new CanvasTexture(c); x.anisotropy = 8; return { x, a: c.width / c.height }
}
/** Roda das três palavras. x, y, largura: em frações do ecrã a partir do frasco. */
const WHEEL = [[-0.285, 0.235, 0.3], [0.285, 0.0, 0.315], [-0.285, -0.255, 0.3]], WHEEL_M = [[-0.2, 0.325, 0.5], [0.2, 0.255, 0.5], [0, -0.285, 0.6]]
const START = '2.49' // ângulo do anel junto a FRESH
const arc = (w: number) => { const m = [[0, 0], [1, 0.03], [2, 0.395], [3, 0.79], [3.4, 1]]; let i = 0; while (i < 3 && w > m[i + 1][0]) i++; return lerp(m[i][1], m[i + 1][1], clamp((w - m[i][0]) / (m[i + 1][0] - m[i][0]))) }
export function Titles() {
  const grp = useRef<Group>(null)
  const items = useMemo(() => WORDS.map(([t, k]) => ({ t, k, a: 4, mesh: new Mesh(new PlaneGeometry(1, 1), new ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { m: { value: null }, c: { value: new Color('#101010') }, o: { value: 0 }, r: { value: 0 } },
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D m;uniform vec3 c;uniform float o,r;varying vec2 u;void main(){float a=texture2D(m,u).a*o;a*=smoothstep(r*1.25,r*1.25-.25,u.x*.75+(1.-u.y)*.25);if(a<.004)discard;gl_FragColor=vec4(c,a);${OUT}
    }`,
  })) })), [])
  useEffect(() => {
    let dead = false
    document.fonts.load('500 400px "Bodoni Moda Variable"', 'AVENTUS2010').catch(() => {}).finally(() => { if (!dead) for (const i of items) { const { x, a } = word(i.t); (i.mesh.material as ShaderMaterial).uniforms.m.value = x; i.a = a } })
    return () => { dead = true; for (const i of items) { const m = i.mesh.material as ShaderMaterial; i.mesh.geometry.dispose(); m.uniforms.m.value?.dispose(); m.dispose() } }
  }, [items])
  // anel perfeito à volta do frasco: desenha-se com a rolagem e interrompe-se onde há letras
  const ring = useMemo(() => new Mesh(new PlaneGeometry(1, 1), new ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { r: { value: 0.385 }, p: { value: 0 }, o: { value: 0 }, b: { value: [new Vector4(), new Vector4(), new Vector4()] }, k: { value: new Vector3() } },
    vertexShader: 'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float r,p,o;uniform vec4 b[3];uniform vec3 k;varying vec2 q;
      void main(){float l=length(q),f=max(fwidth(l),1e-5),a=(1.-smoothstep(.55*f,1.45*f,abs(l-r)))*.62;
        float t=fract((${START}-atan(q.y,q.x))/6.2831853+1.),e=fwidth(t);a*=1.-smoothstep(p-.0015,p+.0005,t);
        for(int i=0;i<3;i++){vec2 d=abs(q-b[i].xy)-b[i].zw;a*=mix(1.,smoothstep(0.,.03,max(d.x,d.y)),k[i]);}
        float g=${START}-p*6.2831853,s=length(q-r*vec2(cos(g),sin(g))),z=fwidth(s);a=max(a,(1.-smoothstep(.0052-z,.0052+z,s))*smoothstep(0.,.02,p)*(1.-smoothstep(.97,1.,p)));
        a*=o;if(a<.003)discard;gl_FragColor=vec4(vec3(.10,.10,.09),a);${OUT}
      }`,
  })), [])
  useEffect(() => () => { ring.geometry.dispose(); (ring.material as ShaderMaterial).dispose() }, [ring])
  useFrame(({ camera }) => {
    const g = grp.current!, cam = camera as PerspectiveCamera, dz = cam.position.length(), h = 2 * Math.tan((cam.fov * Math.PI) / 360), asp = live.vw / live.vh, mob = live.mobile, drift = live.px * -0.006
    g.quaternion.copy(cam.quaternion)
    const w = state.words, L = mob ? WHEEL_M : WHEEL, ru = (ring.material as ShaderMaterial).uniforms; ring.visible = w > 0.02 && w < 3.99
    if (ring.visible) { const D = dz + 6; ring.position.z = -6; ring.scale.setScalar(h * D); ru.r.value = mob ? Math.min(0.44 * asp, 0.26) : Math.min(0.385, 0.2405 * asp); ru.p.value = arc(w); ru.o.value = clamp((4 - w) * 2.2) }
    for (const it of items) {
      const u = (it.mesh.material as ShaderMaterial).uniforms
      // x, y em fração do ecrã a partir do frasco; recuo em unidades da cena
      const set = (o: number, r: number, width: number, x: number, y: number, back: number, col: string, tilt = 0) => {
        it.mesh.visible = o > 0.004 && !!u.m.value; if (!it.mesh.visible) return
        const D = dz + back, W = h * D * asp * width; it.mesh.scale.set(W, W / it.a, 1); it.mesh.position.set(x * h * D * asp, y * h * D, -back); it.mesh.rotation.z = tilt; u.o.value = o; u.r.value = r; u.c.value.set(col)
      }
      if (it.k === 'title') set(state.title, smooth((live.intro - 0.42) / 0.42) * state.title, mob ? 0.94 : 0.85, drift, mob ? 0.275 : 0.075, 2.4, '#c9c9c4')
      else if (it.k === 'finale') set(smooth(state.finale), smooth(state.finale), mob ? 0.94 : 0.8, drift, mob ? 0.215 : 0.11, 2.4, '#bcbcb7')
      else if (it.k === 'year') set(state.year, state.year, mob ? 0.96 : 0.72, (mob ? 0 : 0.19) + drift, mob ? 0.12 : 0.19, 2.6, '#d9d9d4')
      else {
        // chega em arco, como numa roda à volta do frasco; a palavra da vez fica em pleno e as outras recuam
        const n = +it.k[1], a = clamp(w - n), g = smooth(a), th = (1 - g) * (mob ? 0.28 : 0.5) * (n === 1 ? 1 : -1), [x0, y0, W] = L[n], X = x0 * asp, c = Math.cos(th), sn = Math.sin(th), past = clamp(w - n - 1.15) * clamp((3.35 - w) * 3)
        set(smooth(a * 1.5) * clamp((4 - w) * 2.2) * (1 - 0.62 * past), g * 1.02, W, (X * c - y0 * sn) / asp + drift * (n + 1), X * sn + y0 * c, [5.5, 3.6, 2][n], ['#a9b192', '#cdb473', '#9a8673'][n], th)
        const hh = (W * asp) / it.a / 2; (ru.b.value as Vector4[])[n].set(X, y0 - (mob ? 0 : 0.02), (W * asp) / 2 - 0.005, hh + (mob ? 0 : 0.03)); (ru.k.value as Vector3).setComponent(n, g)
      }
    }
  }, -1)
  return <group ref={grp}>{items.map((i) => <primitive key={i.k} object={i.mesh} renderOrder={-50} userData={{ noReflect: true }} />)}<primitive object={ring} renderOrder={-51} frustumCulled={false} userData={{ noReflect: true }} /></group>
}

/** Película de água sobre base branca: reflexo planar, ondas por impulso, sombra de contacto e cáusticas. */
const bias = new Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1), dir = new Vector3()
export function Water({ studio, size }: { studio: Studio; size: number }) {
  const ref = useRef<Mesh>(null), last = useRef({ yaw: 0, n: 0, acc: 0 }), hid = useRef<Object3D[]>([])
  const { rt, cam, mat, tm } = useMemo(() => {
    const rt = new WebGLRenderTarget(size, size, { type: HalfFloatType }), tm = new Matrix4()
    const mat = new ShaderMaterial({
      transparent: true, depthWrite: false, premultipliedAlpha: true,
      uniforms: { uMap: { value: rt.texture }, uM: { value: tm }, uT: { value: 0 }, uO: { value: 0 }, uI: { value: Array.from({ length: 6 }, () => new Vector4(0, 0, -99, 0)) }, uH: { value: 1 }, uRot: { value: 0 }, uCubeL: { value: studio.cubeL }, uCubeD: { value: studio.cubeD }, uDark: { value: 0 }, uEnvRot: { value: 0 }, uEnvI: { value: 1 } },
      vertexShader: 'uniform mat4 uM;varying vec4 vP;varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vP=uM*w;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: `uniform sampler2D uMap;uniform float uT,uO,uH,uRot;uniform vec4 uI[6];varying vec4 vP;varying vec3 vW;${NOISE}
        float H(vec2 q){float h=((n3(vec3(q*1.1,uT*.22))-.5)*.034+(n3(vec3(q*2.7+5.,uT*.35))-.5)*.010)*exp(-dot(q,q)*.03);
          for(int i=0;i<6;i++){float a=uT-uI[i].z;if(a<0.||a>7.)continue;float r=length(q-uI[i].xy),f=r-a*1.15;h+=uI[i].w*exp(-a*.55)*exp(-f*f*2.2)*cos(f*11.)*(1.-exp(-r*3.))/(1.+r*.5);}return h;}
        void main(){vec2 q=vW.xz;float e=.02,h=H(q);vec2 g=vec2(H(q+vec2(e,0.))-h,H(q+vec2(0.,e))-h)/e;vec3 n=normalize(vec3(-g.x*.22,1.,-g.y*.22)),v=normalize(cameraPosition-vW);
          float fr=.045+.955*pow(1.-max(dot(n,v),0.),4.2);vec2 uv=vP.xy/vP.w+n.xz*vec2(.22,.5);
          vec4 R=(texture2D(uMap,uv)+texture2D(uMap,uv+vec2(0.,.004))+texture2D(uMap,uv-vec2(0.,.004))+texture2D(uMap,uv+vec2(.003,0.)))*.25;
          // sombra de contacto: aperta e escurece quando a base se aproxima
          float c=cos(uRot),s=sin(uRot);vec2 k=mat2(c,-s,s,c)*q;float w=1.+uH*.9;float sh=exp(-pow(abs(k.x)/1.18,3.)/w-pow(abs(k.y)/.44,2.)/w)*mix(.60,.14,clamp(uH*1.6,0.,1.));
          float m=uO*smoothstep(9.,2.2,length(q*vec2(.75,1.)))*smoothstep(6.5,1.6,q.y),refl=clamp(fr*1.7+.18,0.,.92)*R.a;
          float lap=H(q+vec2(.09,0.))+H(q-vec2(.09,0.))+H(q+vec2(0.,.09))+H(q-vec2(0.,.09))-4.*h,ca=smoothstep(.012,.06,lap)-smoothstep(.012,.07,-lap)*.6;
          vec3 l=normalize(vec3(-.45,.7,-.9));float sp=pow(max(dot(reflect(-v,n),l),0.),220.),tilt=clamp(dot(n.xz,vec2(.5,.85))*6.,-1.,1.);
          vec3 col=min(R.rgb,1.)*min(R.rgb,1.)*refl*.88;float al=refl;al+=(1.-al)*sh;al+=(1.-al)*(max(-tilt,0.)*.30+max(-ca,0.)*.12);
          float li=sp*.9+max(ca,0.)*.20+max(tilt,0.)*.16;col+=vec3(li);al=min(1.,al+li*.8);
          gl_FragColor=vec4(col,al);${OUT}
          gl_FragColor*=m;}`,
    })
    return { rt, mat, tm, cam: new PerspectiveCamera() }
  }, [size, studio])
  useEffect(() => () => { rt.dispose(); mat.dispose() }, [rt, mat])
  useFrame(({ gl, scene, camera, clock }, dt) => {
    const m = ref.current!, u = mat.uniforms, o = state.water * smooth(live.intro * 1.6), c = camera as PerspectiveCamera, t = clock.elapsedTime, b = scene.getObjectByName('bottle'), l = last.current
    m.visible = o > 0.01; if (!m.visible) { rig.impulses.length = 0; return }
    u.uT.value = t; u.uO.value = o
    if (b) { // girar o frasco agita a película por baixo
      u.uH.value = Math.max(0, b.position.y); u.uRot.value = b.rotation.y
      l.acc += Math.min(Math.abs(b.rotation.y - l.yaw) / Math.max(dt, 0.004), 6) * Math.min(dt, 0.05) * (live.reduced ? 0.2 : 1); l.yaw = b.rotation.y
      if (l.acc > 0.5 && live.intro >= 1) { l.acc = 0; rig.impulses.push({ x: (Math.random() - 0.5) * 1.4, z: (Math.random() - 0.5) * 0.5, a: 0.12 }) }
    }
    for (const i of rig.impulses.splice(0)) u.uI.value[l.n++ % 6].set(i.x, i.z, t, i.a)
    c.getWorldDirection(dir); cam.position.set(c.position.x, 2 * FLOOR - c.position.y, c.position.z); cam.up.set(0, -1, 0); cam.lookAt(cam.position.x + dir.x, cam.position.y - dir.y, cam.position.z + dir.z); cam.updateMatrixWorld()
    cam.projectionMatrix.copy(c.projectionMatrix); cam.projectionMatrix.elements[8] *= -1; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); tm.copy(bias).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse)
    const list = hid.current; list.length = 0; scene.traverse((x) => { if ((x.userData.noReflect || x.userData.backdrop) && x.visible) { x.visible = false; list.push(x) } })
    const p = gl.getRenderTarget(), a = gl.getClearAlpha(); // no reflexo basta o vidro simples
    const glass = scene.getObjectByName('glass') as Mesh | undefined, fine = glass?.material; if (glass) glass.material = glass.userData.plain
    gl.setRenderTarget(rt); gl.setClearAlpha(0); gl.clear(); gl.render(scene, cam); if (glass) glass.material = fine!; gl.setRenderTarget(p); gl.setClearAlpha(a); for (const x of list) x.visible = true
  }, -0.5)
  return <mesh ref={ref} material={mat} rotation-x={-Math.PI / 2} position-y={FLOOR} renderOrder={-20} userData={{ noReflect: true }}><planeGeometry args={[26, 26]} /></mesh>
}

/** Fundo sem o frasco, a meia resolução: é o que o vidro, a gota e a corrente líquida refratam. */
export function BackgroundPass({ target }: { target: WebGLRenderTarget }) {
  const hid = useRef<Object3D[]>([])
  useFrame(({ gl, scene, camera, size, viewport }) => {
    const k = viewport.dpr * 0.5, w = Math.max(2, Math.round(size.width * k)), h = Math.max(2, Math.round(size.height * k)); if (target.width !== w || target.height !== h) target.setSize(w, h)
    const l = hid.current, only = scene.getObjectByName('lens-only'); l.length = 0
    scene.traverse((x) => { if ((x.name === 'bottle' || x.userData.noBg) && x.visible) { x.visible = false; l.push(x) } })
    if (only) only.visible = state.lens > 0.01 && state.flat < 0.999
    const p = gl.getRenderTarget(); gl.setRenderTarget(target); gl.clear(); gl.render(scene, camera); gl.setRenderTarget(p); for (const x of l) x.visible = true; if (only) only.visible = false
  }, -0.8)
  return null
}

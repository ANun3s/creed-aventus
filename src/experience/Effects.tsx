import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, DoubleSide, Group, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh, PlaneGeometry, Points, ShaderMaterial, TubeGeometry, Vector2, Vector3, type Texture } from 'three'
import { ENV, NOISE, OUT } from './glsl'
import type { Studio } from './environment'
import { FLOOR, state } from './director'
import { rig } from './interaction'
import { cmd, spray } from './control'
import { damp, live, smooth } from '../utils/live'
import { sfx } from '../utils/audio'

interface FxProps { bg: { texture: Texture }; studio: Studio }
const envU = (s: Studio) => ({ uCubeL: { value: s.cubeL }, uCubeD: { value: s.cubeD }, uDark: { value: 0 }, uEnvRot: { value: 0 }, uEnvI: { value: 1 } })

/**
 * Atomização. Cada gota tem atributos fixos e a posição é calculada no shader a partir da idade: cone, arrasto, turbulência, gravidade.
 * Quatro emissões reutilizadas em anel; nada é criado durante o borrifo.
 */
const POOL = 4
export function Spray({ count }: { count: number }) {
  const geo = useMemo(() => {
    const g = new BufferGeometry(), a = new Float32Array(count * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random()
    g.setAttribute('position', new BufferAttribute(new Float32Array(count * 3), 3)); g.setAttribute('seed', new BufferAttribute(a, 4)); return g
  }, [count])
  const pts = useMemo(() => Array.from({ length: POOL }, () => {
    const m = new ShaderMaterial({
      transparent: true, depthWrite: false, premultipliedAlpha: true, uniforms: { uO: { value: new Vector3() }, uD: { value: new Vector3(0, 0, 1) }, uA: { value: 99 }, uPx: { value: 1 }, uInk: { value: 0 }, uN: { value: 1 } },
      vertexShader: `attribute vec4 seed;uniform vec3 uO,uD;uniform float uA,uPx,uN;varying float vA,vK,vL;${NOISE}
        void main(){float b=seed.x*seed.x*.24,a=uA-b,t=max(a,0.),big=step(.962,seed.w),life=mix(.75+seed.z*.95,1.1+seed.z*.5,big);vK=big;
          vec3 x=normalize(cross(uD,vec3(0.,1.,.01))),y=cross(x,uD);float th=(.015+.30*pow(seed.y,1.15))*mix(1.,.75,big),ph=seed.z*91.7+seed.w*40.;vec3 d=normalize(uD+(x*cos(ph)+y*sin(ph))*tan(th));
          float v=mix(12.2,5.5,pow(fract(seed.x*7.31+seed.y),1.4))*mix(1.-.35*seed.y,.95,big),k=mix(5.2,3.6,big)*(.8+.5*seed.w);vec3 p=uO+d*v/k*(1.-exp(-k*t))+uD*.16*t;
          vec3 q=p*1.5+vec3(0.,-uA*.5,uA*.3),tb=vec3(n3(q),n3(q+17.),n3(q+31.))-.5,t2=vec3(n3(q*2.7+4.),n3(q*2.7+9.),n3(q*2.7+13.))-.5;
          p+=(tb*1.15+t2*.42)*smoothstep(.05,1.2,t)*mix(1.,.3,big);p.y-=mix(.10,.62,big)*t*t;
          vec4 m=modelViewMatrix*vec4(p,1.);float u=clamp(t/life,0.,1.),sz=mix(.016+.25*(1.-exp(-t*2.1))*(.25+.9*seed.w),mix(.005,.015,seed.y*seed.y),big);
          vA=a<0.||u>=1.?0.:(1.-u)*(1.-u)*smoothstep(0.,.04,t)*mix(.100/(1.+t*2.6),.8,big)*mix(uN,1.,big);vL=.5+.5*dot(normalize(p-uO+1e-4),normalize(vec3(.4,.8,-.6)));
          gl_Position=projectionMatrix*m;gl_PointSize=vA<.001?0.:min(sz*uPx/-m.z,260.);}`,
      fragmentShader: `uniform float uInk;varying float vA,vK,vL;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;
        float soft=exp(-r*2.6)-.074,rim=smoothstep(.35,.95,r);vec2 hq=q-vec2(-.32,-.35);float hi=exp(-dot(hq,hq)*9.);float a=clamp(mix(soft,.28+.5*rim+hi,vK)*vA,0.,1.);
        vec3 c=mix(mix(vec3(1.),vec3(.50,.53,.55),uInk*(1.1-vL*.6)),mix(vec3(.96),vec3(.30,.32,.33),rim*(1.-hi)*(.35+.5*uInk)),vK);gl_FragColor=vec4(c,a);${OUT}
        gl_FragColor.rgb*=a;}`,
    })
    const p = new Points(geo, m); p.frustumCulled = false; p.visible = false; p.renderOrder = 20; p.userData = { noBg: true, noReflect: true, rate: 1 }; return p
  }), [geo])
  useEffect(() => () => { geo.dispose(); pts.forEach((p) => (p.material as ShaderMaterial).dispose()) }, [geo, pts])
  const n = useRef(0), prev = useRef(0)
  useFrame((st, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05)
    // a primeira borrifada é da narrativa: dispara ao cruzar o ponto da rolagem, para a frente, com o tempo abrandado
    const p = live.section === 'borrifo' ? live.progress : live.section === 'gota' ? 1.2 : 0
    if (prev.current < 0.6 && p >= 0.6 && p < 1.1) spray(true)
    prev.current = p
    if (cmd.pending) {
      const o = pts[n.current++ % POOL], u = (o.material as ShaderMaterial).uniforms
      u.uA.value = -0.045; u.uO.value.copy(rig.nozzle); u.uD.value.copy(rig.dir); o.userData.rate = cmd.pending.slow && !live.reduced ? 0.3 : 0.85; o.visible = true; cmd.pending = null
    }
    const lum = state.bg.r * 0.3 + state.bg.g * 0.6 + state.bg.b * 0.1, ink = live.user.dark && live.section === 'visualizador' ? 0 : smooth((lum - 0.5) / 0.35)
    for (const o of pts) {
      if (!o.visible) continue
      const u = (o.material as ShaderMaterial).uniforms; u.uA.value += dt * o.userData.rate; u.uPx.value = (st.size.height * st.viewport.dpr) / (2 * Math.tan(0.2269)); u.uInk.value = ink; u.uN.value = Math.min(2.6, 5200 / count); if (u.uA.value > 2.1) o.visible = false
    }
  }, -1.5)
  return <>{pts.map((p, i) => <primitive key={i} object={p} />)}</>
}

/** A gota que cresce até engolir o ecrã: lente esférica sobre o mundo seguinte, que depois se aplana e desaparece. */
export function Lens({ bg, studio }: FxProps) {
  const ref = useRef<Mesh>(null)
  const mat = useMemo(() => new ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false, uniforms: { uBg: { value: null }, uC: { value: new Vector2(0.5, 0.5) }, uR: { value: 0 }, uF: { value: 0 }, uA: { value: 1 }, uT: { value: 0 }, ...envU(studio) },
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy*2.,0.,1.);}',
    fragmentShader: `uniform sampler2D uBg;uniform vec2 uC;uniform float uR,uF,uA,uT;varying vec2 u;${ENV}${NOISE}
      vec3 bgs(vec2 q){return textureLod(uBg,clamp(q,.002,.998),0.).rgb;}
      void main(){vec2 d=(u-uC)*vec2(uA,1.);float k=1.-uF,wob=(n3(vec3(d*3.,uT*.5))-.5)*.05*k,r=length(d)/(uR*(1.+wob));if(r>1.)discard;float z=sqrt(max(1.-r*r,0.));vec3 n=normalize(vec3(d/uR,z+.02));
        float big=smoothstep(.35,1.1,uR);vec2 inv=vec2(.5)-(u-uC)*mix(.9,1.7,r*r)*.5/max(uR,.06)*mix(.45,1.,big),w=mix(mix(inv,u-n.xy*.16*r,big),u,uF*uF*(3.-2.*uF));
        w+=(vec2(n3(vec3(d*5.,uT*.3)),n3(vec3(d*5.+9.,uT*.3)))-.5)*.022*k*big;vec2 s=n.xy*.0045*k*r;vec3 c=vec3(bgs(w+s).r,bgs(w).g,bgs(w-s).b);
        float f=pow(1.-z,3.);c=mix(c,env(reflect(vec3(0.,0.,-1.),n),1.)*.8,f*.55*k);c*=1.-.45*k*smoothstep(.80,.985,r)*(1.-.5*smoothstep(-.4,.8,n.y));c+=k*pow(max(dot(n,normalize(vec3(-.45,.6,.62))),0.),70.)*.9;
        gl_FragColor=vec4(min(c,1.),smoothstep(1.,.992,r));${OUT}
      }`,
  }), [studio])
  useFrame(({ clock }) => {
    const on = state.lens > 0.002 && state.flat < 0.999 && ['borrifo', 'gota', 'origem'].includes(live.section); ref.current!.visible = on; if (!on) return
    const u = mat.uniforms, l = state.lens, asp = live.vw / live.vh; u.uBg.value = bg.texture; u.uA.value = asp; u.uT.value = clock.elapsedTime; u.uF.value = state.flat
    u.uR.value = 0.004 + 0.05 * smooth(l / 0.14) + Math.pow(l, 2.6) * Math.hypot(asp, 1) * 0.82; u.uC.value.set(0.5 - (1 - l) * 0.16, 0.5 + (1 - l) * 0.1)
  })
  return <mesh ref={ref} material={mat} frustumCulled={false} renderOrder={60} userData={{ noBg: true, noReflect: true }}><planeGeometry args={[1, 1]} /></mesh>
}

/** Corrente de líquido cristalino que atravessa as notas de saída. */
export function Ribbon({ bg, studio }: FxProps) {
  const ref = useRef<Mesh>(null)
  const { geo, mat } = useMemo(() => {
    const c = new CatmullRomCurve3([[-7.5, -2.5, 0.2], [-4.6, -1.5, 1], [-2.2, -1.95, 1.35], [0.2, -1.75, 1.1], [2.3, -1.05, 0.2], [3.6, -1.3, -0.5], [5.4, -0.6, 0.1], [8, 0.8, 0.4]].map(([x, y, z]) => new Vector3(x, y, z)))
    return { geo: new TubeGeometry(c, 420, 0.17, 28), mat: new ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uBg: { value: null }, uP: { value: 0 }, uT: { value: 0 }, uRes: { value: new Vector2() }, ...envU(studio) },
      vertexShader: `varying vec3 vN,vW;varying float vE;uniform float uT,uP;${NOISE}
        void main(){float h=uP*1.25,tail=max(0.,uP-.9)*1.9,e=smoothstep(tail-.02,tail+.22,uv.x)*smoothstep(h,h-.16,uv.x);vE=e;
          vec3 q=position*1.2+vec3(-uT*.9,0.,uT*.2);float n=n3(q)*1.3+n3(q*2.6+3.)*.5,lump=.55+.75*n3(vec3(uv.x*22.-uT*1.2,3.,1.));
          vec3 c=position-normal*.17,p=c+normal*(.17*e*lump*(.55+.6*n))+vec3(0.,(n3(vec3(uv.x*9.-uT*.6,1.,7.))-.5)*.5,0.);vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;
          vec3 g=vec3(n3(q+vec3(.1,0.,0.)),n3(q+vec3(0.,.1,0.)),n3(q+vec3(0.,0.,.1)))-n3(q);vN=normalize(normal-g*5.);gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: `uniform sampler2D uBg;uniform vec2 uRes;varying vec3 vN,vW;varying float vE;${ENV}
        void main(){if(vE<.03)discard;vec3 v=normalize(cameraPosition-vW),n=normalize(vN);float c=max(dot(n,v),0.),f=.02+.98*pow(1.-c,4.);vec2 u=gl_FragCoord.xy/uRes;vec3 nv=(viewMatrix*vec4(n,0.)).xyz;
          vec3 o=texture2D(uBg,clamp(u-nv.xy*.075*(1.1-c),.002,.998)).rgb*vec3(.985,.99,.965);o*=1.-.34*pow(1.-c,2.2);o=mix(o,env(reflect(-v,n),.5),f*.85);o+=pow(max(dot(reflect(-v,n),normalize(vec3(-.5,.8,.6))),0.),90.)*.9;
          gl_FragColor=vec4(min(o,1.),smoothstep(.03,.12,vE)*.97);${OUT}
        }`,
    }) }
  }, [studio])
  useEffect(() => () => { geo.dispose(); mat.dispose() }, [geo, mat])
  useFrame(({ clock, gl }) => {
    const p = state.ribbon, m = ref.current!; m.visible = p > 0.02 && p < 1.98; if (!m.visible) return
    const u = mat.uniforms; u.uBg.value = bg.texture; u.uP.value = p * 0.8; u.uT.value = clock.elapsedTime * (live.reduced ? 0.2 : 1); gl.getDrawingBufferSize(u.uRes.value)
  })
  return <mesh ref={ref} geometry={geo} material={mat} renderOrder={10} userData={{ noBg: true }} />
}

/** Ondas de projeção: cascas finas que se expandem. Representação artística. */
const warmC = new Color('#9a6d45')
export function Waves({ count = 5 }: { count?: number }) {
  const grp = useRef<Group>(null), s = useRef({ t: 0, k: 0 })
  const { geo, mats } = useMemo(() => ({ geo: new IcosahedronGeometry(1, 24), mats: Array.from({ length: count }, () => new ShaderMaterial({
    transparent: true, depthWrite: false, side: DoubleSide, uniforms: { o: { value: 0 }, c: { value: new Color() }, t: { value: 0 }, e: { value: 0 } },
    vertexShader: `uniform float t;varying vec3 n,w,p;${NOISE}
      void main(){p=position;vec3 q=position*(1.+.06*(n3(position*2.2+t*.25)-.5));n=normalize(mat3(modelMatrix)*normal);vec4 k=modelMatrix*vec4(q,1.);w=k.xyz;gl_Position=projectionMatrix*viewMatrix*k;}`,
    fragmentShader: `uniform float o,e;uniform vec3 c;varying vec3 n,w,p;void main(){float f=1.-abs(dot(normalize(n),normalize(cameraPosition-w))),a=(pow(f,7.)*.9+pow(f,2.5)*.10+smoothstep(.96,1.,abs(sin(p.y*16.)))*.10*f)*o*(1.-e*smoothstep(1.1,2.3,w.x));gl_FragColor=vec4(c,a);${OUT}
    }`,
  })) }), [count])
  useEffect(() => () => { geo.dispose(); mats.forEach((m) => m.dispose()) }, [geo, mats])
  useFrame((_, dtRaw) => {
    const g = grp.current!, dt = Math.min(dtRaw, 0.05), r = s.current; g.visible = state.waves > 0.01; if (!g.visible) return
    r.k = damp(r.k, live.perf, 3, dt); const k = r.k; r.t += dt * (live.reduced ? 0.02 : 0.17) * (1.15 - k * 0.75)
    mats.forEach((m, i) => {
      const f = (r.t + i / count) % 1, R = 1.6 + f * (1.9 * (1 - k) + 0.45); g.children[i].scale.set(R, R * 1.12, R)
      m.uniforms.o.value = state.waves * Math.sin(Math.PI * f) * (0.42 - 0.16 * k); m.uniforms.c.value.set('#8d938f').lerp(warmC, k); m.uniforms.t.value = r.t * 6 + i * 4; m.uniforms.e.value = live.mobile ? 0 : 0.94
    })
  })
  return <group ref={grp} userData={{ noReflect: true }}>{mats.map((m, i) => <mesh key={i} geometry={geo} material={m} renderOrder={-10 + i} />)}</group>
}

/** Contacto com a água: coroa, gotas balísticas e anéis. Dispara uma vez por descida e corre em câmara lenta. */
export function Splash({ count, studio }: { count: number; studio: Studio }) {
  const crown = useRef<Mesh>(null), inst = useRef<InstancedMesh>(null), st = useRef({ age: 99, prev: 0, r2: false, r3: false })
  const { cm, dm, geo, ico, env } = useMemo(() => {
    const env = envU(studio)
    const frag = (fade: string, rim = '0.') => `varying vec3 vN,vW;varying float vA,vR;${ENV}
      void main(){vec3 v=normalize(cameraPosition-vW),n=normalize(vN);if(dot(n,v)<0.)n=-n;float c=max(dot(n,v),0.),f=.03+.97*pow(1.-c,3.),edge=pow(1.-c,1.6);vec3 o=mix(vec3(.62,.64,.65),env(reflect(-v,n),.5),clamp(f*1.4,0.,1.));
        o+=pow(max(dot(reflect(-v,n),normalize(vec3(-.4,.8,.5))),0.),60.);float rm=${rim};o=mix(o,env(reflect(-v,n),.3)*.8+.12,rm*.6);gl_FragColor=vec4(min(o,1.),clamp(.16+edge*.6+f*.3+rm*.45,0.,.97)*${fade});${OUT}
      }`
    const cm = new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, uniforms: { ...env, t: { value: 0 } }, fragmentShader: frag('vA', 'vR'),
      vertexShader: `uniform float t;varying vec3 vN,vW;varying float vA,vR;${NOISE}
        vec3 P(vec2 u){float a=u.x*6.28318,v=u.y,sp=.5+.5*sin(a*9.+sin(a*2.+1.)*2.2+sin(a*5.)*.7),big=n3(vec3(cos(a)*2.+4.,sin(a)*2.,2.));
          float H=(.12+.34*big+.17*sp*(.3+big))*sin(clamp(t/1.5,0.,1.)*3.14159)*exp(-t*.25),R=1.+t*.34+v*v*(.16+.14*t),w=(n3(vec3(cos(a)*4.,v*4.,sin(a)*4.+t*2.))-.5)*.07*v;
          vec2 e=vec2(cos(a)*1.17,sin(a)*.47),nn=normalize(vec2(cos(a)*.5,sin(a)*1.1)),q=e+nn*((R-1.)*.95+w);return vec3(q.x,v*H-.015,q.y);}
        void main(){vec3 p=P(uv),a=P(uv+vec2(.004,0.)),b=P(uv+vec2(0.,.03));vN=normalize(mat3(modelMatrix)*cross(b-p,a-p));vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;vA=smoothstep(1.55,1.,t)*smoothstep(0.,.06,t)*smoothstep(1.,.97,uv.y);vR=smoothstep(.72,.93,uv.y);gl_Position=projectionMatrix*viewMatrix*w;}` })
    const dm = new ShaderMaterial({ transparent: true, depthWrite: false, uniforms: env, fragmentShader: frag('1.'), vertexShader: 'varying vec3 vN,vW;varying float vA,vR;void main(){vA=1.;vR=0.;vN=normalize(mat3(modelMatrix*instanceMatrix)*normal);vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}' })
    return { cm, dm, env, geo: new PlaneGeometry(1, 1, 360, 16), ico: new IcosahedronGeometry(1, 2) }
  }, [studio])
  const seeds = useMemo(() => Array.from({ length: count }, () => { const a = Math.random() * Math.PI * 2, f = Math.random(); return { x: Math.cos(a) * 1.2, z: Math.sin(a) * 0.5, vx: Math.cos(a) * (0.25 + f * 0.75), vz: Math.sin(a) * (0.35 + f * 0.8), vy: 0.9 + Math.random() * 1.9, r: 0.008 + Math.pow(Math.random(), 3) * 0.034, d: Math.random() * 0.22 } }), [count])
  const m = useMemo(() => new Matrix4(), [])
  useFrame((_, dt) => {
    const s = st.current, d = state.dip
    if (s.prev < 0.55 && d >= 0.55 && live.section === 'encerramento') { s.age = 0; s.r2 = s.r3 = false; sfx('water'); rig.impulses.push({ x: 0, z: 0, a: 0.6 }) }
    s.prev = d; s.age += Math.min(dt, 0.05) * (live.reduced ? 1.4 : 0.62); const t = s.age, on = t < 2.2
    crown.current!.visible = on && t < 1.6; inst.current!.visible = on; if (!on) return
    if (t > 0.26 && !s.r2) { s.r2 = true; rig.impulses.push({ x: 0, z: 0, a: 0.34 }) } if (t > 0.6 && !s.r3) { s.r3 = true; rig.impulses.push({ x: 0.1, z: 0, a: 0.2 }) }
    cm.uniforms.t.value = t; env.uEnvRot.value = state.envRot
    seeds.forEach((q, i) => { const k = t - q.d, y = q.vy * k - 1.9 * k * k, r = k > 0 && y > -0.02 ? q.r * Math.min(1, k * 9) : 0; m.makeScale(r, r * (1 + Math.abs(q.vy - 3.8 * k) * 0.12), r); m.setPosition(q.x + q.vx * k * 0.8, y, q.z + q.vz * k * 0.8); inst.current!.setMatrixAt(i, m) }); inst.current!.instanceMatrix.needsUpdate = true
  })
  return <group position-y={FLOOR + 0.01} userData={{ noBg: true }}><mesh ref={crown} geometry={geo} material={cm} frustumCulled={false} renderOrder={12} /><instancedMesh ref={inst} args={[ico, dm, count]} frustumCulled={false} renderOrder={13} /></group>
}

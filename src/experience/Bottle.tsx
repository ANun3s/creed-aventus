import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import { BufferAttribute, BufferGeometry, Group, HalfFloatType, Matrix4, Mesh, Scene, WebGLRenderTarget, type ShaderMaterial, MeshPhysicalMaterial, MeshStandardMaterial, Quaternion, Vector2, Vector3, type Material, type PerspectiveCamera } from 'three'
import type { Pack } from './assets'
import { glassMaterial, U } from './glass'
import type { Studio } from './environment'
import { state } from './director'
import { move, nearTurns } from './moves'
import { fillHeight } from './fill'
import { rig, stepUser } from './interaction'
import { cmd } from './control'
import { resolve } from '../state/machine'
import { clamp, damp, live, smooth, span } from '../utils/live'
import { sfx } from '../utils/audio'
import { PARTS } from '../data/aventus'
import { useQuality } from '../utils/quality'

/** Divide a capa em duas meias-conchas, para a vista explodida a abrir sem atravessar o vidro. */
function half(g: BufferGeometry, front: boolean) {
  const p = g.attributes.position as BufferAttribute, ix = g.index!, out: number[] = []
  for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i), b = ix.getX(i + 1), c = ix.getX(i + 2); if ((p.getZ(a) + p.getZ(b) + p.getZ(c) >= 0) === front) out.push(a, b, c) }
  const o = g.clone(); o.setIndex(out); return o
}
const up = new Vector3(), q = new Quaternion(), v = new Vector3(), vp = new Matrix4()

export function Bottle({ pack, studio, bg }: { pack: Pack; studio: Studio; bg: { texture: any } }) {
  const { tier } = useQuality()
  const root = useRef<Group>(null), cap = useRef<Group>(null), collar = useRef<Group>(null), btn = useRef<Group>(null), pump = useRef<Group>(null), wf = useRef<Group>(null), wb = useRef<Group>(null), lab = useRef<Group>(null)
  const { model, tex } = pack
  const { gl, camera: eye } = useThree(), [fine, setFine] = useState<ShaderMaterial | null>(null)
  const plain = useMemo(() => glassMaterial(tex.logo, studio.cubeL, studio.cubeD, tier), [tex, studio, tier])
  const glass = fine ?? plain
  useEffect(() => () => plain.dispose(), [plain])
  // o vidro com arestas suavizadas é mais pesado de compilar: prepara-se em segundo plano depois da abertura e só então entra
  useEffect(() => {
    const m = glassMaterial(tex.logo, studio.cubeL, studio.cubeD, tier, plain.uniforms), rt = new WebGLRenderTarget(4, 4, { type: HalfFloatType }), s = new Scene(); s.add(new Mesh(model.glass[0].geo, m))
    let dead = false, id = 0
    const go = async () => {
      if (live.intro < 1) { id = window.setTimeout(go, 200); return }
      const was = gl.getRenderTarget(), a = gl.compileAsync(s, eye); gl.setRenderTarget(rt); const b = gl.compileAsync(s, eye); gl.setRenderTarget(was)
      await Promise.all([a, b]).then(() => { if (!dead) setFine(m) }).catch(() => {})
    }
    id = window.setTimeout(go, 200)
    return () => { dead = true; clearTimeout(id); setFine(null); m.dispose(); rt.dispose() }
  }, [tier, tex, studio, model, gl, eye, plain])
  const M = useMemo(() => {
    tex.wrapN.repeat.set(1, 1)
    const std = (o: object) => new MeshStandardMaterial({ envMapIntensity: 1, ...o })
    const wrap = std({ color: '#0b0b0c', roughness: 0.4, normalMap: tex.wrapN, normalScale: new Vector2(0.9, 0.9) })
    // brilho que percorre tampa e rótulo: a mesma varredura do vidro
    const sweep = { value: new Vector2(-9, 0) }
    const lit = <T extends Material>(m: T, bend = 0, mid = 0) => { m.onBeforeCompile = (s) => { s.uniforms.uSweep = sweep; m.customProgramCacheKey = () => `lit${bend}_${mid}`; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOb;varying mat3 vM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOb=position;vM=mat3(modelViewMatrix);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOb;varying mat3 vM;uniform vec2 uSweep;').replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
${bend ? `vec3 bd=mat3(vM)*vec3(vOb.x,(vOb.y-(${mid.toFixed(2)}))*.55,0.)*${bend.toFixed(2)};normal=normalize(normal+bd);nonPerturbedNormal=normalize(nonPerturbedNormal+bd);` : ''}`).replace('#include <opaque_fragment>', 'outgoingLight+=uSweep.y*exp(-pow((vOb.x*.8+vOb.y*.35-uSweep.x)*3.2,2.))*(.05+.35*diffuseColor.rgb);\n#include <opaque_fragment>') }; return m }
    return { sweep, mats: {
      wrap: lit(wrap),
      label: lit(std({ map: tex.labelC, roughnessMap: tex.labelO, metalnessMap: tex.labelO, metalness: 0.92, roughness: 0.95, normalMap: tex.labelN, normalScale: new Vector2(0.35, 0.35) }), 0.42, -0.9),
      logo: std({ color: '#050505', roughness: 0.12 }),
      cap: lit(new MeshPhysicalMaterial({ color: '#070708', roughness: 0.16, clearcoat: 0.6, clearcoatRoughness: 0.05 }), 0.55, 1.7),
      cap_top: lit(new MeshPhysicalMaterial({ color: '#0a0a0b', roughness: 0.2, clearcoat: 0.4, clearcoatRoughness: 0.08, normalMap: tex.crestN, normalScale: new Vector2(1.1, 1.1) })),
      steel: std({ color: '#d4d5d7', metalness: 1, roughness: 0.16 }), steel_soft: std({ color: '#c8c9cb', metalness: 1, roughness: 0.24 }),
      nozzle: std({ color: '#1a1a1c', metalness: 0.3, roughness: 0.35 }), plastic: new MeshPhysicalMaterial({ color: '#eceeed', roughness: 0.22, transmission: 0, clearcoat: 0.5 }),
    } as Record<string, Material> }
  }, [tex])
  const W = useMemo(() => ({ f: half(model.wrap[0].geo, true), b: half(model.wrap[0].geo, false) }), [model])
  const s = useRef({ yaw: 0, pitch: 0, y: 0, slx: 0, slz: 0, vx: 0, vz: 0, pyaw: 0, ppitch: 0, pvy: 0, pvp: 0, cap: 0, capPrev: 0, ex: 0, press: 0, pulse: 0, roll: 0, sy: 0, sv: 0, turn: 0, view: '', x: 0, pz: 0, pvr: 0, init: false, opened: false })

  useFrame(({ camera, clock }, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05), c = s.current, u = live.user, g = root.current!, t = clock.elapsedTime, calm = live.reduced ? 0.2 : 1, intro = smooth(live.intro)
    rig.camera = camera; cmd.sprayAge += dt
    stepUser(dt, live.section === 'visualizador')
    // quem manda na rotação: narrativa + inclinação do ponteiro + manipulação do visitante, sempre somadas e amortecidas
    const free = live.focus ? 0 : clamp(1 - Math.abs(state.ex) * 0.7) * (1 - state.lens)
    live.yaw = Math.atan2(Math.sin(c.yaw), Math.cos(c.yaw))
    // trocar de família no explorador dá uma volta ao frasco; a linha da performance roda-o à medida que o tempo passa
    if (c.view !== live.explorer) { if (c.view && live.section === 'arquitetura' && !live.reduced) c.turn++; c.view = live.explorer }
    const look = live.section === 'arquitetura' ? { saida: -0.28, coracao: 0.06, fundo: 0.42, tudo: 0 }[live.explorer] * state.explorer : 0
    const spin = calm === 1 ? (1 - smooth(live.intro * 1.05)) : 0, yaw = state.rot + look + (move.yaw + c.turn * Math.PI * 2) + live.perf * Math.PI * 2 * state.waves * (calm === 1 ? 1 : 0) + live.px * 0.21 * free * calm + u.yaw - spin * 5
    // a velocidade da rolagem inclina o frasco, como um objeto com peso que fica para trás
    c.sv = damp(c.sv, clamp((live.scrollY - c.sy) / Math.max(dt, 0.004) / live.vh, -3, 3), 5, dt); c.sy = live.scrollY; const drag = live.reduced ? 0 : c.sv * free
    const pitch = move.tip + live.py * 0.12 * free * calm + u.pitch + spin * 0.55 + drag * 0.05 * (1 - state.dip), roll = move.roll + (Math.sin(t * 0.43) * 0.016 - live.px * 0.045) * free * calm * (1 - state.dip) + spin * 0.4
    const bob = (1 - state.dip) * (1 - clamp(state.ex * 2)) * Math.sin(t * 0.7) * 0.045 * calm
    if (!c.init) { c.yaw = c.pyaw = yaw; c.pitch = c.ppitch = pitch; c.roll = c.pz = roll; c.y = state.lift - 0.5; c.sy = live.scrollY; c.init = true }
    const stiff = u.drag ? 18 : 5; let k0 = c.yaw; c.yaw = nearTurns(c.yaw, yaw); c.pyaw += c.yaw - k0; k0 = c.pitch; c.pitch = nearTurns(c.pitch, pitch); c.ppitch += c.pitch - k0
    const max = (u.drag ? 60 : 13) * dt // nem numa rolagem brusca o frasco vira um pião
    c.yaw += clamp(damp(c.yaw, yaw, stiff, dt) - c.yaw, -max, max); c.pitch += clamp(damp(c.pitch, pitch, stiff, dt) - c.pitch, -max, max); c.roll = damp(c.roll, roll, 5, dt); c.x = damp(c.x, live.px * 0.09 * free * calm, 3, dt); c.y = damp(c.y, state.lift + move.y - (1 - intro) * 0.55 - live.py * 0.05 * free * calm * (1 - state.water), 6, dt)
    g.rotation.set(c.pitch, c.yaw, c.roll, 'ZXY'); g.position.set(c.x, c.y + bob, 0); g.visible = state.show > 0.01; g.updateMatrixWorld(true)
    rig.world.copy(g.matrixWorld); rig.inv.copy(g.matrixWorld).invert()

    // líquido: massa-mola amortecida puxada pela aceleração angular; a superfície nunca se afasta muito da horizontal
    const vy = (c.yaw - c.pyaw) / dt, vpt = (c.pitch - c.ppitch) / dt, ay = clamp((vy - c.pvy) / dt, -60, 60), ap = clamp((vpt - c.pvp) / dt, -60, 60); c.pyaw = c.yaw; c.ppitch = c.pitch; c.pvy = vy; c.pvp = vpt; const vr = (c.roll - c.pz) / dt, ar = clamp((vr - c.pvr) / dt, -60, 60); c.pz = c.roll; c.pvr = vr
    const K = 58, D = 2.6; c.vx += (-K * c.slx - D * c.vx - ay * 0.55 + ar * 0.5) * dt; c.vz += (-K * c.slz - D * c.vz + ap * 0.5) * dt
    c.slx = clamp(c.slx + c.vx * dt, -0.2, 0.2); c.slz = clamp(c.slz + c.vz * dt, -0.2, 0.2)
    up.set(0, 1, 0).applyQuaternion(q.copy(g.quaternion).invert()); up.x += c.slx; up.z += c.slz; up.normalize()

    // tampa: sobe até desencaixar e só depois se afasta
    const goal = u.cap !== null && (live.section === 'visualizador' || live.section === 'ritual') ? u.cap : state.cap
    c.capPrev = c.cap; c.cap = u.cap !== null ? damp(c.cap, goal, 3.4, dt) : damp(c.cap, goal, 9, dt); live.cap = c.cap
    if ((c.cap > 0.12) !== c.opened) { c.opened = c.cap > 0.12; sfx('cap') }
    const ex = (c.ex = damp(c.ex, state.ex, 9, dt)), e = (a: number, b: number) => smooth(span(ex, a, b)), lift = smooth(c.cap / 0.62), side = smooth((c.cap - 0.5) / 0.5)
    cap.current!.position.set(side * 1.45, lift * 0.98 - side * side * 0.42 + e(0, 0.6) * 1.75, -side * 0.35); cap.current!.rotation.set(side * 0.18, lift * 0.5, -side * 0.34)
    // botão: desce depressa, fica, volta devagar
    const a = cmd.sprayAge, target = a < 0.1 ? smooth(a / 0.07) : a < 0.24 ? 1 : 1 - smooth((a - 0.24) / 0.3); c.press = target; live.press = c.press
    const exB = e(0.08, 0.72) * 1.14, exC = e(0.16, 0.82) * 0.72, exP = e(0.22, 0.95) * 0.34, exW = e(0.1, 0.8)
    btn.current!.position.y = exB - c.press * 0.048; collar.current!.position.y = exC; pump.current!.position.y = exP
    wf.current!.position.z = exW * 0.62; wb.current!.position.z = -exW * 0.62; lab.current!.position.z = exW * 1.12
    rig.nozzle.set(0, U(1056) + btn.current!.position.y, 0.152).applyMatrix4(g.matrixWorld); rig.dir.set(0, 0.06, 1).transformDirection(g.matrixWorld)

    const k = glass.uniforms, cam = camera as PerspectiveCamera
    k.uBg.value = bg.texture; k.uVP.value.copy(vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); k.uInv.value.copy(rig.inv); k.uCam.value.copy(cam.position); cam.getWorldDirection(k.uView.value)
    k.uLiqN.value.copy(up); k.uLiqH.value = fillHeight(up.x, up.y, up.z); k.uSlosh.value = Math.min(0.5, Math.hypot(c.vx, c.vz) * 0.5 + Math.hypot(c.slx, c.slz)); k.uT.value = t; k.uWrap.value = 1 - smooth(exW / 0.3); k.uPump.value = exP
    const sw = state.sweep % 2; k.uSweep.value.set(-2.4 + sw * 2.4, Math.sin(Math.min(1, sw / 2) * Math.PI) * 1.2); M.sweep.value.copy(k.uSweep.value)
    const dark = Math.max(state.dark, u.dark && live.section === 'visualizador' ? 1 : 0); c.pulse = damp(c.pulse, dark, 4, dt)
    k.uDark.value = c.pulse; k.uEnvRot.value = state.envRot + live.px * 0.14; k.uEnvI.value = state.envI
    live.spraying = a < 0.5 ? 1 : 0
    rig.phase = resolve({ ready: live.ready, intro: live.intro, section: live.section, progress: live.progress, drag: u.drag, pointer: live.pointerOn, cap: c.cap, capPrev: c.capPrev, sprayAge: cmd.sprayAge, dip: state.dip, finale: state.finale })
    // âncoras dos componentes, com a vista explodida incluída
    if (live.section === 'engenharia') for (const p of PARTS) {
      const o = { tampa: cap, atomizador: btn, revestimento: wf, rotulo: lab }[p.id as 'tampa']; v.set(p.pos[0], p.pos[1], p.pos[2]); if (o) v.add(o.current!.position); v.applyMatrix4(g.matrixWorld); live.world.set('p:' + p.id, { x: v.x, y: v.y, z: v.z })
      v.project(cam); live.screen.set('p:' + p.id, { x: (v.x * 0.5 + 0.5) * live.vw, y: (0.5 - v.y * 0.5) * live.vh, vis: 1 })
    }
  }, -2)
  const mesh = (n: string, i = 0) => { const p = model[n][i]; return <mesh key={n + i} geometry={p.geo} material={M.mats[p.mat]} renderOrder={-5} /> }
  return <group ref={root} name="bottle">
    <group ref={cap}>{model.cap.map((_, i) => mesh('cap', i))}</group>
    <group ref={btn}>{mesh('button')}{mesh('nozzle')}</group>
    <group ref={collar}>{mesh('collar')}</group>
    <group ref={pump}>{mesh('pump')}</group>
    <group ref={wf}><mesh geometry={W.f} material={M.mats.wrap} renderOrder={-5} /></group>
    <group ref={wb}><mesh geometry={W.b} material={M.mats.wrap} renderOrder={-5} /></group>
    <group ref={lab}>{mesh('label')}</group>
    {mesh('logo')}
    <mesh name="glass" geometry={model.glass[0].geo} material={glass} renderOrder={5} userData={{ plain }} />
  </group>
}

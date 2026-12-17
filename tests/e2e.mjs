// Testes de ponta a ponta no Chrome real: npm run build && npm run preview & npm run e2e [filtro]
import { chromium } from 'playwright-core'

const URL_ = process.env.URL ?? 'http://localhost:4180/', only = process.argv[2]
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] })
let pass = 0, fail = 0
const ok = (c, n, x = '') => { c ? pass++ : fail++; console.log(`${c ? '  ok  ' : ' FALHA'} ${n}${x !== '' ? ' · ' + x : ''}`) }
const open = async (o = {}, q = '?q=1') => {
  const p = await b.newPage({ viewport: { width: 1440, height: 900 }, ...o })
  p.errs = []
  p.on('console', (m) => { if (m.type() === 'error') p.errs.push(m.text().slice(0, 200)) })
  p.on('pageerror', (e) => p.errs.push(String(e).slice(0, 200)))
  p.on('response', (r) => { if (r.status() >= 400) p.errs.push(r.status() + ' ' + r.url()) })
  p.setDefaultTimeout(12000)
  await p.goto(URL_ + q)
  await p.waitForFunction(() => document.documentElement.classList.contains('revealed'), null, { timeout: 60000 })
  await p.waitForTimeout(3200)
  return p
}
const to = async (p, id, f = 0.5, w = 1800) => {
  await p.evaluate(([id, f]) => { const r = document.getElementById(id).getBoundingClientRect(); scrollTo({ top: r.top + scrollY + (r.height - innerHeight) * f, behavior: 'instant' }) }, [id, f])
  await p.waitForTimeout(w)
}
const L = (p, f) => p.evaluate(`(()=>{const l=window.__live,s=window.__state,r=window.__rig;return ${f}})()`)
const clean = (p) => ok(p.errs.length === 0, 'consola sem erros', p.errs.join(' | '))
const suite = async (n, f) => { if (only && !n.includes(only)) return; console.log('\n' + n); try { await f() } catch (e) { ok(false, n + ' interrompido', String(e).slice(0, 500)) } }

await suite('hero', async () => {
  const p = await open()
  ok(await p.locator('h1').count() === 1, 'um único h1')
  ok(await p.evaluate(() => !document.querySelector('.pre')), 'a abertura sai sozinha')
  ok(await L(p, 'r.phase') === 'HERO_IDLE', 'estado HERO_IDLE', await L(p, 'r.phase'))
  await p.mouse.move(1300, 200); await p.waitForTimeout(900)
  const yaw = await L(p, 'l.yaw')
  ok(await L(p, 'r.phase') === 'HERO_POINTER_TRACKING' && yaw > 0.08 && yaw < 0.22, 'o frasco inclina-se para o cursor dentro de ±12°', yaw.toFixed(3))
  await p.mouse.move(720, 560); await p.waitForTimeout(500)
  ok(await p.evaluate(() => document.documentElement.classList.contains('can-grab')), 'cursor indica que se pode agarrar')
  await p.mouse.down(); await p.mouse.move(1000, 560, { steps: 10 })
  ok(await L(p, 'r.phase') === 'HERO_DRAGGING', 'estado HERO_DRAGGING')
  const y0 = await L(p, 'l.user.yaw'); await p.mouse.up(); await p.waitForTimeout(350)
  ok(y0 > 1 && await L(p, 'l.user.yaw') > y0 + 0.02, 'gira com arrasto e tem inércia', y0.toFixed(2))
  ok(await p.locator('.hero-drag .txt.on').count() === 1, 'botão de repor aparece')
  for (let i = 0; i < 3; i++) { await p.mouse.move(500, 560); await p.mouse.move(720, 560); await p.mouse.down(); await p.mouse.move(1150, 700, { steps: 8 }); await p.mouse.up() }
  ok(Math.abs(await L(p, 'l.user.yaw')) > Math.PI * 1.5, 'mais do que uma volta, costas incluídas')
  ok(await L(p, 'l.user.pitch') <= 0.751, 'rotação vertical limitada')
  await p.locator('.hero-drag .txt').click(); await p.waitForTimeout(2600)
  ok(Math.cos(await L(p, 'l.user.yaw')) > 0.985, 'repor volta à frente pelo caminho curto')
  await p.mouse.move(720, 560); await p.mouse.down(); await p.mouse.move(900, 560, { steps: 5 }); await p.mouse.up(); await p.waitForTimeout(8000)
  ok(Math.cos(await L(p, 'l.user.yaw')) > 0.98, 'regressa sozinho após inatividade')
  await p.locator('#inicio .pad').focus(); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(500)
  ok(await L(p, 'l.user.yaw') > 0.3, 'gira com as setas')
  await p.mouse.move(720, 560); await p.mouse.down(); await p.mouse.move(900, 560, { steps: 4 }); await p.mouse.wheel(0, 700); await p.waitForTimeout(700); await p.mouse.up()
  ok(await p.evaluate(() => scrollY) > 100, 'rolar durante o arrasto não prende a página')
  clean(p); await p.close()
})

await suite('borrifo', async () => {
  const p = await open()
  await to(p, 'borrifo', 0.12); const c0 = await L(p, 'l.cap'); await to(p, 'borrifo', 0.5)
  ok(c0 > 0.02 && c0 < 0.98 && await L(p, 'l.cap') > 0.98, 'a tampa sai com a rolagem', c0.toFixed(2))
  ok(await L(p, 'r.phase') === 'SPRAY_READY', 'estado SPRAY_READY', await L(p, 'r.phase'))
  const n0 = await L(p, 'l.sprays')
  await p.locator('#borrifo .press').click(); await p.waitForTimeout(80)
  ok(await L(p, 'l.press') > 0.5, 'o botão do atomizador desce'); ok(await L(p, 'r.phase') === 'SPRAYING', 'estado SPRAYING', await L(p, 'r.phase'))
  await p.waitForTimeout(700)
  ok(await L(p, 'l.press') < 0.02 && await L(p, 'r.phase') === 'SPRAY_DISSIPATING', 'o botão volta e a névoa dissipa')
  const t0 = Date.now(), nb = await L(p, 'l.sprays')
  for (let i = 0; i < 25; i++) await p.evaluate(() => document.querySelector('#borrifo .press').click())
  await p.waitForTimeout(150)
  const burst = await L(p, 'l.sprays') - nb
  ok(burst >= 1 && burst <= 1 + Math.ceil((Date.now() - t0) / 400), 'cliques em rajada respeitam o intervalo', burst)
  const nr = await L(p, 'l.sprays')
  for (let i = 0; i < 8; i++) { await p.waitForTimeout(480); await p.locator('#borrifo .press').click() }
  ok(await L(p, 'l.sprays') >= nr + 8, 'borrifa as vezes que se quiser', await L(p, 'l.sprays') - nr)
  await p.waitForTimeout(600)
  const a = await p.evaluate(() => { const r = window.__rig, v = r.nozzle.clone().project(r.camera); return [(v.x * 0.5 + 0.5) * innerWidth, (0.5 - v.y * 0.5) * innerHeight] })
  const n1 = await L(p, 'l.sprays'); await p.mouse.move(a[0] + 20, a[1] + 8); await p.waitForTimeout(200); await p.mouse.down(); await p.mouse.up(); await p.waitForTimeout(100)
  ok(await L(p, 'l.sprays') === n1 + 1, 'clicar no próprio atomizador borrifa')
  await p.locator('#borrifo .press').focus(); await p.waitForTimeout(600); await p.keyboard.press('Enter'); await p.waitForTimeout(80)
  ok(await L(p, 'l.sprays') === n1 + 2, 'Enter borrifa')
  await to(p, 'inicio', 0); ok(await L(p, 'l.cap') < 0.02, 'voltar atrás recoloca a tampa')
  clean(p); await p.close()
})

await suite('navegação', async () => {
  const p = await open()
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'sem rolagem horizontal')
  for (const t of ['A experiência', 'Composição', 'Performance', 'O frasco', 'História']) {
    await p.locator('.top nav a', { hasText: t }).click(); await p.waitForTimeout(4200)
    ok(await p.locator('.top nav a', { hasText: t }).getAttribute('aria-current') === 'true', 'menu leva a ' + t)
  }
  await p.locator('.rail a').nth(6).click(); await p.waitForTimeout(4200)
  ok(await L(p, 'l.section') === 'fundo', 'linha de capítulos leva ao 07', await L(p, 'l.section'))
  ok(await p.evaluate(() => document.documentElement.classList.contains('dark')), 'texto claro sobre fundo escuro')
  clean(p); await p.close()
})

await suite('composição', async () => {
  const p = await open()
  await to(p, 'saida', 0.45, 2600)
  const t = p.locator('#saida [data-pin=bergamota]'), bx = await t.locator('span').boundingBox()
  await p.mouse.move(bx.x + bx.width / 2, bx.y - 12); await p.waitForTimeout(500)
  ok(await L(p, 'l.noteHover') === 'bergamota', 'apontar para a fruta mostra a nota')
  await p.mouse.down(); await p.mouse.up(); await p.waitForTimeout(900)
  ok(!!await L(p, 'l.focus'), 'clicar aproxima a câmera'); ok(await p.locator('#saida .beat.on').innerText().then((t) => /Bergamota/.test(t)), 'e o texto da nota fica visível'); await p.keyboard.press('Escape'); ok(!await L(p, 'l.focus'), 'Escape afasta')
  await t.focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(300); await to(p, 'coracao', 0.4)
  ok(!await L(p, 'l.focus'), 'rolar liberta a câmera')
  await to(p, 'arquitetura', 0.4)
  for (const [i, s] of [['Coração', 'coracao'], ['Fundo', 'fundo'], ['Saída', 'saida']]) { await p.locator('.cat-b', { hasText: i }).click(); ok(await L(p, 'l.explorer') === s, 'explorador: ' + i) }
  let all = true
  for (const [s, n] of [['Saída', 'bergamota'], ['Saída', 'limao'], ['Saída', 'groselha'], ['Coração', 'abacaxi'], ['Coração', 'pimenta'], ['Coração', 'jasmim'], ['Fundo', 'betula'], ['Fundo', 'patchouli'], ['Fundo', 'almiscar']]) {
    await p.locator('.cat-b', { hasText: s }).click(); await p.locator(`[data-note=${n}]`).click(); if (await L(p, 'l.note') !== n) { all = false; console.log('       ', n) }
  }
  ok(all, 'nove notas selecionáveis')
  await p.locator('.cat-all').click(); ok(await L(p, 'l.explorer') === 'tudo', 'modo composição completa')
  await to(p, 'performance', 0.3); await p.locator('.line input').focus(); for (let i = 0; i < 4; i++) await p.keyboard.press('ArrowRight')
  ok(await p.locator('.line-now h3').innerText() === 'Rastro residual' && await L(p, 'l.perf') === 1, 'linha do tempo por teclado')
  await p.locator('.line li button', { hasText: 'Abertura' }).click(); ok(await L(p, 'l.perf') === 0.25, 'linha do tempo por clique')
  clean(p); await p.close()
})

await suite('frasco', async () => {
  const p = await open()
  await to(p, 'engenharia', 0.5, 2600)
  for (const h of ['tampa', 'atomizador', 'vidro', 'revestimento', 'rotulo', 'base', 'liquido']) {
    await p.locator(`[data-pin=${h}]`).focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(250)
    ok(await L(p, 'l.light') === h && !!await L(p, 'l.focus') && await p.locator('#engenharia .eng.on').count() === 1, 'componente ' + h); await p.keyboard.press('Escape'); await p.waitForTimeout(700)
  }
  await to(p, 'engenharia', 1); ok(await L(p, 's.ex') < 0.01, 'o frasco volta a fechar')
  await to(p, 'visualizador')
  const B = (t) => p.locator('.bar button', { hasText: t }), a = await L(p, 'l.user.yaw')
  await B('Girar à direita').click(); await p.waitForTimeout(600); ok(Math.abs(await L(p, 'l.user.yaw') - a) > 0.3, 'girar')
  await B('Aproximar').click(); ok(await L(p, 'l.user.zoom') > 0, 'aproximar'); await B('Afastar').click(); ok(await L(p, 'l.user.zoom') === 0, 'afastar')
  const n = await L(p, 'l.sprays')
  await B('Borrifar').click(); await p.waitForTimeout(2200); ok(await L(p, 'l.cap') > 0.9 && await L(p, 'l.sprays') === n + 1, 'borrifar abre a tampa primeiro')
  await B('Fechar a tampa').click(); await p.waitForTimeout(2200); ok(await L(p, 'l.cap') < 0.02, 'fechar a tampa')
  await B('Luz escura').click(); ok(await L(p, 'l.user.dark'), 'luz escura')
  await B('Restaurar').click(); await p.waitForTimeout(1800); ok(Math.abs(await L(p, 'l.user.yaw')) < 0.2, 'restaurar')
  await p.locator('#visualizador .pad').focus(); await p.keyboard.press('t'); await p.waitForTimeout(1800); ok(await L(p, 'l.cap') > 0.9, 'T abre a tampa')
  await p.keyboard.press(' '); await p.waitForTimeout(100); ok(await L(p, 'l.sprays') === n + 2, 'espaço borrifa')
  await to(p, 'ritual', 0.5, 2600); ok(!await L(p, 'l.user.dark'), 'sair do visualizador repõe a luz')
  const m = await L(p, 'l.sprays'); await p.locator('#ritual .press').click(); ok(await L(p, 'l.sprays') === m + 1, 'borrifada no ritual')
  await to(p, 'ficha', 0.5); ok(await L(p, 'l.paused'), 'a cena descansa sob a ficha')
  await p.locator('#ficha details').first().locator('summary').click(); ok(await p.locator('#ficha details[open]').count() >= 1, 'detalhes abrem')
  await to(p, 'encerramento', 1, 2600); ok(await L(p, 'r.phase') === 'FINAL_REVEAL', 'estado FINAL_REVEAL', await L(p, 'r.phase'))
  ok((await p.locator('.fin-a a').first().getAttribute('href')).startsWith('https://www.creed'), 'ligação oficial', await p.locator('.fin-a a').first().getAttribute('href'))
  await p.locator('.fin-a a, .fin-a button').last().click(); await p.waitForTimeout(4500); ok(await p.evaluate(() => scrollY) < 5, 'explorar novamente volta ao início')
  clean(p); await p.close()
})

await suite('robustez', async () => {
  const p = await open()
  const jump = await p.evaluate(async () => { // varre a página depressa para baixo e para cima, à procura de saltos
    const H = document.documentElement.scrollHeight - innerHeight
    let last = null, worst = 0, bad = 0
    for (const dir of [1, -1]) for (let i = 0; i <= 240; i++) {
      scrollTo({ top: dir > 0 ? (H * i) / 240 : H * (1 - i / 240), behavior: 'instant' }); await new Promise(requestAnimationFrame)
      const v = window.__live.yaw; if (!isFinite(v)) bad++; if (last !== null) worst = Math.max(worst, Math.abs(Math.atan2(Math.sin(v - last), Math.cos(v - last)))); last = v
    }
    return { worst: +worst.toFixed(3), bad }
  })
  ok(jump.bad === 0 && jump.worst < 0.75, 'rolagem rápida nos dois sentidos sem saltos de rotação', JSON.stringify(jump))
  await to(p, 'inicio', 0, 2500)
  ok(await L(p, 'l.cap') < 0.02 && ['HERO_IDLE', 'HERO_POINTER_TRACKING'].includes(await L(p, 'r.phase')), 'volta ao estado inicial', await L(p, 'r.phase'))
  for (const [w, h] of [[900, 700], [420, 900], [900, 420], [1600, 900]]) {
    await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(600)
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && Math.abs(window.__gl.domElement.clientWidth - innerWidth) < 20), `redimensionar ${w}×${h}`)
  }
  await p.evaluate(() => window.__gl.forceContextLoss()); await p.waitForTimeout(400)
  ok(await p.locator('.stage img').count() === 1, 'perda de contexto mostra a imagem editorial'); await p.waitForTimeout(7000)
  ok(await p.locator('.stage canvas').count() === 1 && await p.evaluate(() => !window.__gl.getContext().isContextLost() && window.__gl.info.render.frame > 10), 'a cena reconstrói-se sozinha')
  await to(p, 'borrifo', 0.55); await p.locator('#borrifo .press').click(); await p.waitForTimeout(60); ok(await L(p, 'l.press') > 0.3, 'e continua interativa'); await p.close()
  for (const q of [0, 2, 3]) { const o = await open({}, '?q=' + q); ok(await o.evaluate(() => window.__gl.info.render.frame > 30) && o.errs.length === 0, 'nível de qualidade ' + ['LOW', 'MEDIUM', 'HIGH', 'ULTRA'][q], o.errs.join('|')); await o.close() }
})

await suite('telemóvel', async () => {
  const p = await open({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && innerWidth === 390), 'sem rolagem horizontal')
  const cdp = await p.context().newCDPSession(p), touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts })
  const swipe = async (x0, y0, x1, y1) => { await touch('touchStart', [{ x: x0, y: y0 }]); for (let i = 1; i <= 10; i++) { await touch('touchMove', [{ x: x0 + ((x1 - x0) * i) / 10, y: y0 + ((y1 - y0) * i) / 10 }]); await p.waitForTimeout(16) } await touch('touchEnd', []) }
  await swipe(150, 480, 320, 484); await p.waitForTimeout(200)
  const y = await L(p, 'l.user.yaw'); ok(Math.abs(y) > 0.8 && await p.evaluate(() => scrollY) < 5, 'gesto horizontal gira o frasco', y.toFixed(2))
  await swipe(195, 560, 195, 260); await p.waitForTimeout(900); const sy = await p.evaluate(() => Math.round(scrollY)); ok(sy > 120, 'gesto vertical rola a página', sy)
  await p.locator('.burger').tap(); ok(await p.locator('#menu').isVisible(), 'menu abre'); await p.keyboard.press('Escape'); await p.waitForTimeout(700); ok(!await p.locator('#menu').isVisible(), 'menu fecha com Escape')
  await p.locator('.burger').tap(); await p.locator('#menu a', { hasText: 'O frasco' }).tap(); await p.waitForTimeout(4300); ok(await L(p, 'l.section') === 'engenharia', 'menu leva ao frasco', await L(p, 'l.section'))
  await to(p, 'borrifo', 0.55, 2500); const n = await L(p, 'l.sprays'); await p.locator('#borrifo .press').tap(); await p.waitForTimeout(100); ok(await L(p, 'l.sprays') === n + 1, 'borrifa por toque')
  for (const id of ['inicio', 'descoberta', 'borrifo', 'origem', 'saida', 'coracao', 'fundo', 'arquitetura', 'engenharia', 'visualizador', 'encerramento']) {
    await to(p, id, id === 'encerramento' ? 1 : id === 'inicio' ? 0 : 0.6, 1400)
    const c = await p.evaluate((id) => [...document.querySelectorAll(`#${id} .pin :is(h1,h2,h3,p,button,a,dd)`)].filter((e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 1 && s.visibility !== 'hidden' && !e.closest('.pins,.beat:not(.on),.sr,.hero-flat') && (r.bottom > innerHeight + 1 || r.right > innerWidth + 1 || r.left < -1) }).map((e) => e.textContent.slice(0, 24)), id)
    ok(c.length === 0, id + ': nada cortado', c.join(', '))
  }
  // o texto que corre nunca passa por cima do frasco: compara a base do frasco no ecrã com o topo do texto
  for (const [id, sel] of [['performance', '.line-now'], ['ritual', '.mark'], ['historia', '.hist-t']]) for (const px of [0, 150, 300]) {
    await p.evaluate(([id, px]) => scrollTo({ top: document.getElementById(id).getBoundingClientRect().top + scrollY + px, behavior: 'instant' }), [id, px]); await p.waitForTimeout(1500)
    const g = await p.evaluate(([id, sel]) => { const c = window.__rig.camera, v = window.__rig.nozzle.clone().set(0, -2.06, 0).applyMatrix4(window.__rig.world).project(c); return Math.round(document.querySelector(`#${id} ${sel}`).getBoundingClientRect().top - (0.5 - v.y * 0.5) * innerHeight) }, [id, sel]); ok(g > -14, `${id}+${px}: texto abaixo do frasco`, g)
  }
  await p.setViewportSize({ width: 844, height: 390 }); await to(p, 'inicio', 0, 1500); ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'telemóvel deitado sem rolagem horizontal'); await p.screenshot({ path: 'tests/output/deitado.png' })
  clean(p); await p.close()
})

await suite('acesso', async () => {
  let p = await b.newPage({ viewport: { width: 1280, height: 720 } })
  await p.route('**/*.glb', async (r) => { await new Promise((k) => setTimeout(k, 4000)); r.continue().catch(() => {}) })
  await p.goto(URL_, { waitUntil: 'commit' }); await p.locator('.pre-skip').click({ timeout: 8000 })
  ok(await p.waitForSelector('.pre', { state: 'detached', timeout: 3000 }).then(() => true, () => false), 'a introdução pode ser saltada antes de carregar')
  await p.waitForTimeout(9000); ok(await p.evaluate(() => window.__gl?.info.render.frame > 5), 'o frasco entra depois'); await p.close()
  p = await open({ reducedMotion: 'reduce' }); ok(await L(p, 'l.reduced && l.intro === 1'), 'movimento reduzido: sem animação de abertura'); await p.close()
  p = await open({}, '?nogl'); ok(await p.locator('canvas').count() === 0 && await p.evaluate(() => document.documentElement.classList.contains('flat')), 'sem WebGL: versão editorial')
  ok(await p.evaluate(() => [...document.querySelectorAll('main h2')].every((e) => getComputedStyle(e.closest('.beat') ?? e).opacity === '1')), 'todos os títulos visíveis'); clean(p); await p.close()
  p = await b.newPage({ javaScriptEnabled: false }); await p.goto(URL_); const t = await p.locator('body').textContent(); ok(t.includes('Olivier Creed') && /limonene|limoneno/i.test(t), 'sem JavaScript o texto continua na página'); await p.close()
  p = await open(); await p.locator('.snd').click(); ok(await p.locator('.snd').getAttribute('aria-pressed') === 'true', 'som só liga a pedido'); await p.locator('.snd').click(); ok(await p.locator('.snd').getAttribute('aria-pressed') === 'false', 'e desliga'); await p.close()
})

await b.close()
console.log(`\n${pass} passaram, ${fail} falharam`)
process.exit(fail ? 1 : 0)

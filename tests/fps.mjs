// Quadros por segundo por secção, durante rolagem contínua: node tests/fps.mjs [q]
import { chromium } from 'playwright-core'
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] })
const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); await p.goto('http://localhost:4180/' + (process.argv[2] ? '?q=' + process.argv[2] : '')); await p.waitForTimeout(12000)
for (const id of ['inicio','descoberta','borrifo','gota','origem','saida','coracao','fundo','arquitetura','performance','engenharia','visualizador','ritual','historia','encerramento']) {
  const r = await p.evaluate(async (id) => { const e = document.getElementById(id), r = e.getBoundingClientRect(), y0 = r.top + scrollY, d = Math.max(200, r.height - innerHeight); scrollTo({ top: y0, behavior: 'instant' }); await new Promise((k) => setTimeout(k, 700)); const t = []; let l = performance.now(), s = l; await new Promise((k) => { const f = (n) => { t.push(n - l); l = n; scrollTo({ top: y0 + d * Math.min(1, (n - s) / 3000), behavior: 'instant' }); n - s < 3000 ? requestAnimationFrame(f) : k() }; requestAnimationFrame(f) }); t.shift(); t.sort((a, b) => a - b); return { fps: Math.round(1000 * t.length / t.reduce((a, b) => a + b)), p95: Math.round(t[Math.floor(t.length * 0.95)]), dpr: window.__gl.getPixelRatio() } }, id)
  console.log(id.padEnd(14), r.fps, 'fps  p95', r.p95, 'ms  dpr', r.dpr)
}
console.log(await p.evaluate(() => JSON.stringify(window.__gl.info.memory))); await b.close()

// Instantes que dependem do tempo: abertura e contacto com a água. node tests/moments.mjs [intro|agua|borrifo]
import { chromium } from 'playwright-core'
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] }), what = process.argv[2] ?? 'agua'
const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); await p.goto('http://localhost:4180/?q=2')
const at = (id, f) => p.evaluate(([id, f]) => { const r = document.getElementById(id).getBoundingClientRect(); scrollTo({ top: r.top + scrollY + (r.height - innerHeight) * f, behavior: 'instant' }) }, [id, f])
if (what === 'intro') { let i = 0; await p.waitForTimeout(250); await p.screenshot({ path: 'tests/output/i0.png' }); await p.waitForFunction(() => document.documentElement.classList.contains('revealed')); for (const t of [0.25, 0.5, 0.75]) { await p.waitForFunction((t) => window.__live.intro >= t, t); await p.screenshot({ path: `tests/output/i${++i}.png` }) } }
else { await p.waitForTimeout(9000); const [id, a, c] = what === 'agua' ? ['encerramento', 0.45, 0.62] : ['borrifo', 0.5, 0.72]; await at(id, a); await p.waitForTimeout(2500); await at(id, c); for (let i = 0; i < 5; i++) { await p.waitForTimeout(i ? 260 : 420); await p.screenshot({ path: `tests/output/${what}${i}.png` }) } }
await b.close()

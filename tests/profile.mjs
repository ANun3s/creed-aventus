// Onde se gasta o fio principal no arranque: node tests/profile.mjs [segundos]
import { chromium } from 'playwright-core'
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] })
const p = await b.newPage({ viewport: { width: 1350, height: 940 } }), c = await p.context().newCDPSession(p)
await p.addInitScript(() => { window.__long = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__long.push([Math.round(e.startTime), Math.round(e.duration)]) }).observe({ type: 'longtask', buffered: true }); new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lcp = [Math.round(e.startTime), e.element?.className] }).observe({ type: 'largest-contentful-paint', buffered: true }) })
await c.send('Profiler.enable'); await c.send('Profiler.setSamplingInterval', { interval: 500 }); await c.send('Profiler.start')
await p.goto('http://localhost:4180/'); await p.waitForTimeout((+process.argv[2] || 7) * 1000)
const { profile } = await c.send('Profiler.stop'), by = new Map(profile.nodes.map((n) => [n.id, n])), par = new Map(); profile.nodes.forEach((n) => n.children?.forEach((k) => par.set(k, n.id)))
const self = new Map(), tot = new Map(), name = (n) => `${n.callFrame.functionName || '(anon)'} ${n.callFrame.url.split('/').pop().slice(0, 12)}:${n.callFrame.lineNumber}:${n.callFrame.columnNumber}`
profile.samples.forEach((id, i) => { const d = (profile.timeDeltas[i] ?? 0) / 1000, seen = new Set(); self.set(name(by.get(id)), (self.get(name(by.get(id))) ?? 0) + d); for (let k = id; k; k = par.get(k)) { const n = name(by.get(k)); if (!seen.has(n)) { seen.add(n); tot.set(n, (tot.get(n) ?? 0) + d) } } })
const top = (m, k) => [...m].filter(([n]) => !/\((idle|program|root)\)/.test(n)).sort((a, b) => b[1] - a[1]).slice(0, k).map(([n, v]) => `  ${v.toFixed(0).padStart(5)} ms  ${n}`).join('\n')
console.log('próprio\n' + top(self, 18)); console.log('total\n' + top(tot, 34)); console.log('tarefas longas', JSON.stringify(await p.evaluate(() => window.__long)), 'LCP', JSON.stringify(await p.evaluate(() => window.__lcp)))
await b.close()

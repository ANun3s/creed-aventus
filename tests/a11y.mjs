// Auditoria axe-core: npm i --no-save axe-core && node tests/a11y.mjs
import { chromium } from 'playwright-core'
const b = await chromium.launch({ channel: 'chrome', headless: true })
for (const [n, o] of [['desktop', { viewport: { width: 1440, height: 900 } }], ['telemóvel', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }]]) {
  const p = await b.newPage({ ...o, reducedMotion: 'reduce' }); await p.goto('http://localhost:4180/' + (process.argv[2] ?? '?nogl')); await p.waitForTimeout(2500); await p.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' })
  const r = await p.evaluate(() => axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'] }))
  console.log(n, 'violações:', r.violations.length, 'por rever:', r.incomplete.map((i) => i.id + '×' + i.nodes.length).join(' ')); for (const v of r.violations) console.log(' ', v.impact, v.id, v.nodes.length, v.nodes.slice(0, 4).map((x) => x.target + ' ' + (x.any[0]?.message ?? '').slice(0, 130)).join('\n     '))
  await p.close()
}
await b.close()

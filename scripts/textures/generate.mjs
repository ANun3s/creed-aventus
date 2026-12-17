// Gera todas as texturas procedurais (Canvas 2D no Chrome instalado) para assets-src/textures.
import { chromium } from 'playwright-core'
import sharp from 'sharp'
import fs from 'node:fs'
import { painters } from './painters.mjs'

const out = 'assets-src/textures'
fs.mkdirSync(out, { recursive: true })
const only = process.argv.slice(2)
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const page = await browser.newPage()
await page.setContent('<!doctype html><body></body>')
await page.evaluate((u) => { window.__rider = u }, 'data:image/png;base64,' + fs.readFileSync('assets-src/art/rider-mask.png').toString('base64'))
await page.evaluate(async (u) => { const f = new FontFace('CG', 'url(' + u + ')'); await f.load(); document.fonts.add(f) }, 'data:font/ttf;base64,' + fs.readFileSync('C:/Windows/Fonts/COPRGTB.TTF').toString('base64'))
const names = await page.evaluate(`(${painters.toString()})(); Object.keys(window.__paint)`)
for (const n of names) {
  if (only.length && !only.includes(n)) continue
  const res = await page.evaluate((k) => window.__paint[k](), n)
  for (const [suffix, url] of Object.entries(res)) {
    const buf = Buffer.from(url.split(',')[1], 'base64')
    await sharp(buf).removeAlpha().png().toFile(`${out}/${n}_${suffix}.png`)
    console.log(`${n}_${suffix}.png`)
  }
}
await browser.close()

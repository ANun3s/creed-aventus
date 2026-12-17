// Gera a imagem da versão sem WebGL e a de partilha a partir da própria cena: npm run preview & node scripts/stills.mjs
import { chromium } from 'playwright-core'
import sharp from 'sharp'
import fs from 'node:fs'

const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] })
fs.mkdirSync('public/images', { recursive: true })
const shot = async (w, h, d) => {
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: d })
  await p.goto('http://localhost:4180/?q=3')
  await p.waitForTimeout(12000)
  await p.addStyleTag({ content: '.top,.rail,main,.foot{visibility:hidden!important}' })
  const s = await p.screenshot()
  await p.close()
  return s
}
await sharp(await shot(1600, 1000, 1)).webp({ quality: 82 }).toFile('public/images/aventus-fallback.webp')
await sharp(await shot(1200, 630, 2)).resize(1200).jpeg({ quality: 88 }).toFile('public/images/og.jpg')
await b.close()

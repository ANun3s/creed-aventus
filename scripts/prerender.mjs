// Injeta o HTML completo na página: buscadores e leitores de ecrã recebem tudo sem depender do canvas.
import fs from 'node:fs'
const { render } = await import('../dist-ssr/entry-server.js')
const f = 'dist/index.html', html = fs.readFileSync(f, 'utf8')
const font = fs.readdirSync('dist/assets').filter((n) => /bodoni-moda-latin-opsz.*woff2|manrope-latin-wght.*woff2/.test(n)).map((n) => `<link rel="preload" as="font" type="font/woff2" crossorigin href="./assets/${n}">`).join('')
fs.writeFileSync(f, html.replace('<!--app-->', () => render()).replace('</title>', `</title>${font}`))
fs.rmSync('dist-ssr', { recursive: true, force: true })
console.log('pré-renderização concluída')
process.exit(0)

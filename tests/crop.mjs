// recorta e junta: node tests/crop.mjs saida.png largura ficheiro:x:y:w:h ...
import sharp from 'sharp'
const [out, W, ...l] = process.argv.slice(2), im = []
for (const s of l) { const [f, x, y, w, h] = s.split(':'); let q = sharp(`tests/output/${f}.png`); if (w) q = q.extract({ left: +x, top: +y, width: +w, height: +h }); im.push(await q.resize({ width: +W }).png().toBuffer({ resolveWithObject: true })) }
const H = Math.max(...im.map((i) => i.info.height)); await sharp({ create: { width: +W * im.length + 8 * (im.length - 1), height: H, channels: 3, background: '#f0f' } }).composite(im.map((i, k) => ({ input: i.data, left: k * (+W + 8), top: 0 }))).png().toFile('tests/output/' + out)

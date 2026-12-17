// Endireita a ilustração da embalagem (fotografia de referência) e devolve uma máscara de traço. Uso: node rectify.mjs <box.png>
import sharp from 'sharp'
const { data, info } = await sharp(process.argv[2]).greyscale().raw().toBuffer({ resolveWithObject: true }), W = info.width
const src = [[275, 655], [1060, 455], [1440, 880], [600, 1105]], OW = 1960, OH = 1226, dst = [[0, 0], [OW, 0], [OW, OH], [0, OH]]
const A = [], b = []; dst.forEach(([x, y], i) => { const [u, v] = src[i]; A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u); A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v) })
for (let i = 0; i < 8; i++) { let p = i; for (let r = i; r < 8; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r; [A[i], A[p]] = [A[p], A[i]]; [b[i], b[p]] = [b[p], b[i]]; for (let r = 0; r < 8; r++) if (r !== i) { const f = A[r][i] / A[i][i]; for (let c = i; c < 8; c++) A[r][c] -= f * A[i][c]; b[r] -= f * b[i] } }
const h = b.map((v, i) => v / A[i][i]), o = Buffer.alloc(OW * OH)
for (let y = 0; y < OH; y++) for (let x = 0; x < OW; x++) { const w = h[6] * x + h[7] * y + 1, u = (h[0] * x + h[1] * y + h[2]) / w, v = (h[3] * x + h[4] * y + h[5]) / w, i = u | 0, j = v | 0, fu = u - i, fv = v - j, k = j * W + i
  o[y * OW + x] = (data[k] * (1 - fu) + data[k + 1] * fu) * (1 - fv) + (data[k + W] * (1 - fu) + data[k + W + 1] * fu) * fv }
const raw = { raw: { width: OW, height: OH, channels: 1 } }
await sharp(o, raw).png().toFile(process.argv[3] + '/rect.png')
// traço = mais escuro que a média local
const bg = await sharp(o, raw).blur(34).raw().toBuffer(), m = Buffer.alloc(OW * OH); for (let i = 0; i < m.length; i++) m[i] = Math.max(0, Math.min(255, (bg[i] - o[i] - 26) * 5))
await sharp(m, raw).png().toFile(process.argv[3] + '/mask.png')

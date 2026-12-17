import P from '../data/bottle-profile.json'

/** Altura da superfície do líquido para qualquer orientação, com o mesmo volume. Tabela feita uma vez a partir do perfil interior. */
const UY = 17, AZ = 5
let table: Float32Array | null = null
function build() {
  const pts: [number, number, number][] = [], t = P.inner; let s = 7
  const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
  while (pts.length < 1400) {
    const y = t[0][0] + r() * (t[t.length - 1][0] - t[0][0]); let k = t.findIndex((q) => q[0] >= y); if (k < 1) k = 1
    const a = t[k - 1], b = t[k], f = (y - a[0]) / (b[0] - a[0]), ax = a[1] + (b[1] - a[1]) * f, az = a[2] + (b[2] - a[2]) * f, w = a[3] + (b[3] - a[3]) * f, x = (r() * 2 - 1) * 298, z = (r() * 2 - 1) * 90, u = (x / ax) ** 2, v = (z / az) ** 2
    if (Math.sqrt(Math.sqrt(u * u + v * v)) * (1 - w) + Math.sqrt(u + v) * w < 1) pts.push([x / P.scale, (y - P.center) / P.scale, z / P.scale])
  }
  const H = (P.fill - P.center) / P.scale, n = Math.round(pts.filter((p) => p[1] < H).length), out = new Float32Array(UY * AZ), d = new Float32Array(pts.length)
  for (let i = 0; i < UY; i++) for (let j = 0; j < AZ; j++) {
    const uy = (i / (UY - 1)) * 2 - 1, q = Math.sqrt(1 - uy * uy), a = (j / (AZ - 1)) * Math.PI / 2, ux = q * Math.cos(a), uz = q * Math.sin(a)
    pts.forEach((p, m) => { d[m] = p[0] * ux + p[1] * uy + p[2] * uz }); d.sort(); out[i * AZ + j] = d[Math.min(n, d.length - 1)]
  }
  for (let j = 0; j < AZ; j++) out[(UY - 1) * AZ + j] = H
  return out
}
export function fillHeight(x: number, y: number, z: number) {
  const t = (table ??= build()), i = (Math.min(1, Math.max(-1, y)) * 0.5 + 0.5) * (UY - 1), j = (Math.atan2(Math.abs(z), Math.abs(x)) / (Math.PI / 2)) * (AZ - 1), a = Math.min(UY - 2, Math.floor(i)), b = Math.min(AZ - 2, Math.floor(j)), f = i - a, g = j - b
  const row = (k: number) => t[k * AZ + b] * (1 - g) + t[k * AZ + b + 1] * g
  return row(a) * (1 - f) + row(a + 1) * f
}

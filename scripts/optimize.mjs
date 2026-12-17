// Comprime modelos (meshopt) e texturas (WebP) para public/.
import { execFileSync } from 'node:child_process'
import sharp from 'sharp'
import fs from 'node:fs'
const cli = 'node_modules/@gltf-transform/cli/bin/cli.js'
for (const d of ['models', 'textures', 'images']) fs.mkdirSync('public/' + d, { recursive: true })
for (const n of ['bottle', 'botanicals']) {
  execFileSync(process.execPath, [cli, 'optimize', `assets-src/${n}.glb`, `public/models/${n}.glb`, '--compress', 'meshopt', '--texture-compress', 'webp', '--texture-size', '1024', '--simplify', 'false', '--join', 'false', '--flatten', 'false', '--instance', 'false', '--palette', 'false', '--prune-attributes', 'false'], { stdio: ['ignore', 'ignore', 'inherit'] })
  console.log(n, (fs.statSync(`public/models/${n}.glb`).size / 1024) | 0, 'KB')
}
const T = { label_color: [2048, 88], label_orm: [1024, 84], label_normal: [1024, 80], wrap_normal: [1024, 86], crest_normal: [512, 86], logo_mask: [512, 80], peel_normal: [512, 80], bergamot_color: [768, 84], lemon_color: [768, 84], lemon_normal: [512, 80], pineapple_color: [1024, 84], pineapple_normal: [768, 82], birch_color: [1024, 82], birch_normal: [1024, 82], wood_color: [512, 80], wood_normal: [512, 80], jasmine_color: [512, 84], jasmine_normal: [512, 80], currant_color: [768, 82], currant_normal: [768, 80], leaf_color: [768, 82], leaf_normal: [512, 80] }
let tot = 0
for (const [n, [w, q]] of Object.entries(T)) tot += (await sharp(`assets-src/textures/${n}.png`).resize({ width: w }).webp({ quality: q, effort: 6 }).toFile(`public/textures/${n}.webp`)).size
console.log('texturas', (tot / 1024) | 0, 'KB')

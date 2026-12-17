#!/bin/bash
# npm i --no-save lighthouse && bash tests/lighthouse.sh   (com npm run preview ativo)
mkdir -p tests/output
for m in desktop mobile; do F=""; [ $m = desktop ] && F="--preset=desktop"
npx lighthouse http://localhost:4180/ $F --quiet --output=json --output-path=tests/output/lh-$m.json --chrome-flags="--headless=new --use-angle=d3d11 --enable-gpu --ignore-gpu-blocklist" >/dev/null 2>&1
node -e "const r=require('./tests/output/lh-$m.json');console.log('$m',['performance','accessibility','best-practices','seo'].map(c=>c+' '+Math.round(r.categories[c].score*100)).join(' | '),'|',['largest-contentful-paint','total-blocking-time','cumulative-layout-shift','speed-index'].map(k=>k+' '+r.audits[k].displayValue).join(' | '),'|',Object.values(r.audits).filter(a=>a.score===0).map(a=>a.id).join(' '))"; done

/* Executado dentro da página. Cada pintor devolve { sufixo: dataURL }. */
export function painters() {
  let seed = 7
  const R = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
  const rr = (a, b) => a + (b - a) * R()
  const TAU = Math.PI * 2
  const mk = (w, h = w, fill) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h
    const g = c.getContext('2d', { willReadFrequently: true })
    if (fill) { g.fillStyle = fill; g.fillRect(0, 0, w, h) }
    return [c, g]
  }
  const png = (c) => c.toDataURL('image/png')
  // height (cinza) -> normal map tangente (OpenGL, +Y para cima)
  const normal = (c, strength, wrap = false) => {
    const { width: w, height: h } = c
    const s = c.getContext('2d').getImageData(0, 0, w, h).data
    const [o, g] = mk(w, h); const im = g.createImageData(w, h)
    const at = (x, y) => {
      if (wrap) { x = (x + w) % w; y = (y + h) % h } else { x = Math.min(w - 1, Math.max(0, x)); y = Math.min(h - 1, Math.max(0, y)) }
      return s[(y * w + x) * 4] / 255
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength, dy = (at(x, y - 1) - at(x, y + 1)) * strength
      const l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4
      im.data[i] = (-dx / l * .5 + .5) * 255; im.data[i + 1] = (-dy / l * .5 + .5) * 255; im.data[i + 2] = (1 / l * .5 + .5) * 255; im.data[i + 3] = 255
    }
    g.putImageData(im, 0, 0); return o
  }
  const blur = (c, px) => { const [o, g] = mk(c.width, c.height); g.drawImage(c, 0, 0); g.filter = `blur(${px}px)`; g.drawImage(c, 0, 0); return o }
  const tiled = (w, n, draw) => { // desenha com repetição nas margens
    return (g) => { for (let i = 0; i < n; i++) { const x = R() * w, y = R() * w, st = seed
      for (const ox of [-w, 0, w]) for (const oy of [-w, 0, w]) { if (x + ox < -90 || x + ox > w + 90 || y + oy < -90 || y + oy > w + 90) continue; seed = st; g.save(); g.translate(x + ox, y + oy); draw(g); g.restore() } } }
  }

  const P = (window.__paint = {})

  // ---------- Microimperfeições do metal ----------
  P.metal = () => {
    const w = 512, [c, g] = mk(w, w, '#808080')
    tiled(w, 500, (q) => { const r = rr(4, 60); const k = q.createRadialGradient(0, 0, 0, 0, 0, r), a = rr(.01, .06), v = R() > .5 ? 255 : 0; k.addColorStop(0, `rgba(${v},${v},${v},${a})`); k.addColorStop(1, `rgba(${v},${v},${v},0)`); q.fillStyle = k; q.fillRect(-r, -r, 2 * r, 2 * r) })(g)
    tiled(w, 160, (q) => { q.rotate(R() * TAU); q.strokeStyle = `rgba(255,255,255,${rr(.02, .12)})`; q.lineWidth = rr(.4, .9); q.beginPath(); q.moveTo(0, 0); q.quadraticCurveTo(rr(10, 40), rr(-6, 6), rr(30, 80), rr(-8, 8)); q.stroke() })(g)
    const im = g.getImageData(0, 0, w, w); for (let i = 0; i < im.data.length; i += 4) { const v = im.data[i]; im.data[i] = 255; im.data[i + 1] = Math.max(0, Math.min(255, 128 + (v - 128) * 1.6)); im.data[i + 2] = 255 } g.putImageData(im, 0, 0)
    return { orm: png(c) }
  }

  // ---------- Citrinos cortados ----------
  const citrus = (o) => () => {
    const W = 1024, C = W / 2, RO = W * .492
    const [c, g] = mk(W, W, o.rind), [h, q] = mk(W, W, '#8a8a8a')
    const disc = (ctx, r, f) => { ctx.fillStyle = f; ctx.beginPath(); ctx.arc(C, C, r, 0, TAU); ctx.fill() }
    let gr = g.createRadialGradient(C, C, RO * .9, C, C, RO); gr.addColorStop(0, o.pith2); gr.addColorStop(.45, o.rind2); gr.addColorStop(1, o.rind)
    disc(g, RO, gr); const pr = RO * (1 - o.pithW * .35)
    gr = g.createRadialGradient(C, C, RO * .5, C, C, pr); gr.addColorStop(0, o.pith); gr.addColorStop(1, o.pith2); disc(g, pr, gr)
    for (let i = 0; i < 2600; i++) { const a = R() * TAU, r = rr(.86, .99) * pr; g.fillStyle = `rgba(255,255,255,${rr(.02, .12)})`; g.beginPath(); g.arc(C + Math.cos(a) * r, C + Math.sin(a) * r, rr(1, 5), 0, TAU); g.fill() }
    const ri = RO * (1 - o.pithW), r0 = RO * .065, n = o.n; let a0 = .2; const ws = Array.from({ length: n }, () => rr(.86, 1.14)), sum = ws.reduce((a, b) => a + b)
    for (let s = 0; s < n; s++) {
      const da = ws[s] / sum * TAU, m = a0 + da / 2, half = da / 2; a0 += da
      const gapW = RO * .011, rOut = ri * rr(.975, 1.01)
      const path = (ctx) => { // gomo com cantos arredondados
        const e = half - gapW / rOut, p = (r, a) => [C + Math.cos(m + a) * r, C + Math.sin(m + a) * r]
        ctx.beginPath(); ctx.moveTo(...p(r0 + RO * .035, 0)); ctx.lineTo(...p(rOut * .86, -e * .985))
        ctx.quadraticCurveTo(...p(rOut * 1.0, -e), ...p(rOut, -e * .62)); ctx.arc(C, C, rOut, m - e * .62, m + e * .62); ctx.quadraticCurveTo(...p(rOut, e), ...p(rOut * .86, e * .985)); ctx.closePath()
      }
      g.save(); path(g); g.clip()
      gr = g.createRadialGradient(C, C, r0, C, C, rOut); gr.addColorStop(0, o.in); gr.addColorStop(.55, o.mid); gr.addColorStop(1, o.out); g.fillStyle = gr; g.fillRect(0, 0, W, W)
      q.save(); path(q); q.fillStyle = '#707070'; q.fill(); q.clip()
      for (let k = 0; k < o.ves; k++) { // vesículas de sumo
        const t = Math.pow(R(), .62), a = m + rr(-half, half), r = r0 + (rOut - r0) * t, len = RO * rr(.09, .2) * (.5 + t * .6), wd = RO * rr(.011, .024) * (.5 + t)
        const bend = rr(-.12, .12), x = C + Math.cos(a) * r, y = C + Math.sin(a) * r
        const cell = (ctx) => { ctx.beginPath(); ctx.moveTo(-len, 0); ctx.quadraticCurveTo(-len * .2, -wd * 1.3, len * .1, -wd); ctx.quadraticCurveTo(len * .32, 0, len * .1, wd); ctx.quadraticCurveTo(-len * .2, wd * 1.3, -len, 0) }
        g.save(); g.translate(x, y); g.rotate(a + bend); cell(g); const z = g.createLinearGradient(0, -wd, 0, wd); const col = o.cells[(R() * o.cells.length) | 0]
        z.addColorStop(0, `rgba(${col},.05)`); z.addColorStop(.5, `rgba(${col},${rr(.25, .6)})`); z.addColorStop(1, `rgba(${o.deep},.28)`); g.fillStyle = z; g.fill(); g.strokeStyle = `rgba(255,244,225,${rr(.03, .16)})`; g.lineWidth = .8; g.stroke()
        if (R() > .72) { g.strokeStyle = `rgba(255,255,255,${rr(.12, .4)})`; g.lineWidth = rr(.8, 2); g.beginPath(); g.moveTo(-len * .3, -wd * .35); g.lineTo(0, -wd * .3); g.stroke() } g.restore()
        q.save(); q.translate(x, y); q.rotate(a + bend); cell(q); const v = q.createLinearGradient(0, -wd, 0, wd); v.addColorStop(0, '#3c3c3c'); v.addColorStop(.5, '#b8b8b8'); v.addColorStop(1, '#3c3c3c'); q.fillStyle = v; q.globalAlpha = .7; q.fill(); q.restore()
      }
      g.restore(); q.restore()
      g.save(); path(g); g.strokeStyle = o.memb; g.globalAlpha = .55; g.lineWidth = 3; g.stroke(); g.restore()
    }
    gr = g.createRadialGradient(C, C, 0, C, C, r0 * 1.6); gr.addColorStop(0, o.pith); gr.addColorStop(.6, o.pith); gr.addColorStop(1, 'rgba(255,255,255,0)'); disc(g, r0 * 1.6, gr)
    return { color: png(c), normal: png(normal(blur(h, 1.2), 4)) }
  }
  P.bergamot = citrus({ n: 12, pithW: .17, ves: 170, rind: '#9aa83a', rind2: '#c3c65a', pith: '#f4f2da', pith2: '#eef0c9', in: '#dcd98a', mid: '#ced072', out: '#d8d982', memb: '#fafae6', deep: '110,118,30', cells: ['246,246,178', '222,224,130', '236,232,150', '200,204,96'] })
  P.lemon = citrus({ n: 10, pithW: .13, ves: 185, rind: '#e8c52c', rind2: '#f0d859', pith: '#fbf8e6', pith2: '#f8f1cb', in: '#f3e48e', mid: '#eed86a', out: '#f2df7c', memb: '#fffbe8', deep: '170,130,10', cells: ['255,248,190', '246,226,120', '252,238,158', '232,206,84'] })
  P.peel = () => {
    const w = 512, [c, g] = mk(w, w, '#909090')
    tiled(w, 1500, (q) => { const r = rr(3, 8), k = q.createRadialGradient(0, 0, 0, 0, 0, r); k.addColorStop(0, `rgba(20,20,20,${rr(.3, .75)})`); k.addColorStop(1, 'rgba(20,20,20,0)'); q.fillStyle = k; q.fillRect(-r, -r, 2 * r, 2 * r) })(g)
    tiled(w, 90, (q) => { const r = rr(30, 80), k = q.createRadialGradient(0, 0, 0, 0, 0, r); k.addColorStop(0, `rgba(255,255,255,.12)`); k.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = k; q.fillRect(-r, -r, 2 * r, 2 * r) })(g)
    return { normal: png(normal(c, 2.4, true)) }
  }

  // ---------- Pétalas (v: 0 base, 1 ponta -> no canvas a base fica em baixo) ----------
  const petal = (o) => () => {
    const w = 512, [c, g] = mk(w), [h, q] = mk(w, w, '#808080')
    let k = g.createLinearGradient(0, w, 0, 0); o.stops.forEach(([p, v]) => k.addColorStop(p, v)); g.fillStyle = k; g.fillRect(0, 0, w, w)
    for (let i = 0; i < 46; i++) { const t = (i / 45 - .5) * 2, al = rr(.04, .13)
      for (const [ctx, st] of [[g, `rgba(${o.vein},${al})`], [q, `rgba(30,30,30,${al * 2.2})`]]) { ctx.strokeStyle = st; ctx.lineWidth = rr(1, 2.6); ctx.beginPath(); ctx.moveTo(w / 2 + t * w * .07, w); ctx.bezierCurveTo(w / 2 + t * w * .3, w * .66, w / 2 + t * w * .56, w * .4, w / 2 + t * w * .62, -10); ctx.stroke() } }
    for (let i = 0; i < 260; i++) { const r = rr(8, 60), x = R() * w, y = R() * w, z = g.createRadialGradient(x, y, 0, x, y, r), v = R() > .5 ? o.hi : o.lo; z.addColorStop(0, `rgba(${v},${rr(.02, .08)})`); z.addColorStop(1, `rgba(${v},0)`); g.fillStyle = z; g.fillRect(x - r, y - r, 2 * r, 2 * r) }
    return { color: png(c), normal: png(normal(blur(h, 1), 2.4)) }
  }
  P.leaf = () => {
    const w = 1024, [c, g] = mk(w), [h, q] = mk(w, w, '#787878')
    let k = g.createLinearGradient(0, 0, w, 0); k.addColorStop(0, '#35562c'); k.addColorStop(.5, '#4f7a3c'); k.addColorStop(1, '#31512a'); g.fillStyle = k; g.fillRect(0, 0, w, w)
    for (let i = 0; i < 5000; i++) { const r = rr(3, 16), x = R() * w, y = R() * w, v = R() > .5; for (const [ctx, s] of [[g, v ? 'rgba(150,180,96,.07)' : 'rgba(16,36,14,.09)'], [q, v ? 'rgba(230,230,230,.16)' : 'rgba(20,20,20,.16)']]) { ctx.fillStyle = s; ctx.beginPath(); ctx.ellipse(x, y, r, r * rr(.4, 1), R() * 3, 0, TAU); ctx.fill() } }
    const vein = (x0, y0, x1, y1, lw, d) => { const mx = (x0 + x1) / 2 + (y1 - y0) * .08, my = (y0 + y1) / 2 - Math.abs(x1 - x0) * .1
      for (const [ctx, s, f] of [[g, 'rgba(176,196,120,.75)', 1], [q, 'rgba(12,12,12,.8)', 1.6]]) { ctx.strokeStyle = s; ctx.lineWidth = lw * f; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(mx, my, x1, y1); ctx.stroke() }
      if (d) for (let i = 1; i < 8; i++) { const t = i / 8, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; const s = i % 2 ? 1 : -1; vein(x, y, x + (x1 - x0) * .16 * (s > 0 ? 1 : .5), y - s * 46 - 22, lw * .32, 0) } }
    vein(w / 2, w, w / 2, 10, 11, 0); for (let i = 0; i < 8; i++) for (const s of [-1, 1]) { const y = w * (.93 - i * .112); vein(w / 2, y, w / 2 + s * w * .47, y - w * .19, 5.4, 1) }
    return { color: png(c), normal: png(normal(blur(h, 2), 5)) }
  }

  P.bean = () => { // rugas longitudinais da fava-tonka
    const w = 512, [c, g] = mk(w, w, '#808080')
    tiled(w, 420, (q) => { q.rotate(Math.PI / 2 + rr(-.35, .35)); const l = rr(40, 130), v = R() > .5 ? 235 : 15; q.strokeStyle = `rgba(${v},${v},${v},${rr(.08, .35)})`; q.lineWidth = rr(1, 5); q.beginPath(); q.moveTo(-l / 2, 0); q.bezierCurveTo(-l / 4, rr(-14, 14), l / 4, rr(-14, 14), l / 2, rr(-6, 6)); q.stroke() })(g)
    return { normal: png(normal(blur(c, 1.4), 4.5, true)) }
  }
  // ---------- Placa metálica: 430 x 269 px de referência ----------
  P.label = async () => {
    const K = 2048 / 430, W = 2048, H = Math.round(269 * K), im = new Image(); im.src = window.__rider; await im.decode()
    const [m, mg] = mk(im.width, im.height); mg.drawImage(im, 0, 0); const d = mg.getImageData(0, 0, im.width, im.height); for (let i = 0; i < d.data.length; i += 4) { d.data[i + 3] = d.data[i]; d.data[i] = d.data[i + 1] = d.data[i + 2] = 14 } mg.putImageData(d, 0, 0)
    const art = (g, ink) => { g.save(); g.scale(K, K); g.strokeStyle = ink; g.lineWidth = 1.9; g.strokeRect(12, 11.5, 406, 246); g.lineWidth = 1; g.strokeRect(17.5, 17, 395, 235)
      g.drawImage(m, 143, 31, 146, 146 * im.height / im.width + 30)
      g.font = '29px CG'; g.textBaseline = 'alphabetic'; const t = 'AVENTUS', wd = [...t].map((c) => g.measureText(c).width), T = 214, gap = (T - wd.reduce((a, b) => a + b)) / 6; let x = 108; g.fillStyle = ink; [...t].forEach((c, i) => { g.fillText(c, x, 172); x += wd[i] + gap }); g.restore() }
    const [c, g] = mk(W, H, '#d3d5d6'); for (let i = 0; i < 26000; i++) { const v = R() > .5 ? 255 : 120; g.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',' + rr(.02, .07) + ')'; g.fillRect(R() * W, R() * H, rr(2, 22), rr(1, 2)) } art(g, '#0d0d0d')
    const [o, og] = mk(W, H, 'rgb(255,92,255)'); art(og, 'rgb(255,120,10)')
    // a máscara do cavaleiro é escura; repõe verde (rugosidade) e zera metal
    const [h, hg] = mk(W, H, '#909090'); for (let i = 0; i < 30000; i++) { const v = R() > .5 ? 255 : 0; hg.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',' + rr(.02, .08) + ')'; const r = rr(2, 7); hg.beginPath(); hg.ellipse(R() * W, R() * H, r, r * rr(.5, 1), R() * 3, 0, TAU); hg.fill() } art(hg, '#585858')
    return { color: png(c), orm: png(o), normal: png(normal(blur(h, 1.4), 2.2)) }
  }
  // ---------- Silhueta do emblema, vista através do vidro por trás (x -330..330 px, y 500..710) ----------
  P.logo = () => { const [c, g] = mk(1320, 420, '#000'); g.setTransform(2, 0, 0, 2, 660, 1420); g.strokeStyle = '#fff'; g.lineWidth = 11.8; g.lineCap = g.lineJoin = 'round'
    const Z = (X, Y) => [170 + X / 3 - 399, -(1378 - (670 + Y / 3))]
    const L = (...q) => { g.beginPath(); q.forEach((v, i) => (i ? g.lineTo(...Z(...v)) : g.moveTo(...Z(...v)))); g.stroke() }
    L([236, 97], [205, 83], [160, 79], [120, 94], [96, 128], [88, 165], [97, 206], [128, 240], [182, 262], [1240, 545]); L([1097, 236], [1097, 72], [1180, 70], [1236, 80], [1275, 108], [1291, 150], [1284, 196], [1252, 234], [1198, 260], [140, 545])
    for (const x of [610, 845]) { L([x, 230], [x, 78], [x + 160, 78]); L([x, 150], [x + 145, 150]); L([x, 227], [x + 160, 227]) } L([350, 240], [350, 79], [472, 79], [505, 105], [505, 135], [472, 162], [350, 163]); L([452, 164], [506, 238]); return { mask: png(blur(c, 1)) } }
  // ---------- Capa: estrias horizontais onduladas, 1 repetição = 300 px ----------
  P.wrap = () => {
    const w = 1024, [c, g] = mk(w, w, '#8a8a8a'), n = 38
    for (let i = 0; i < n; i++) { let x = R() * w; const y0 = (i + .5) / n * w
      for (let k = 0; k < 4; k++) { const L = rr(.28, .62) * w, x0 = x, ph = R() * 9, dy = rr(-6, 6), lw = rr(5, 9), a = rr(.55, .95); x += L * rr(.8, 1.02)
        for (const ox of [-w, 0, w]) for (const oy of [-w, 0, w]) { g.beginPath(); for (let s = 0; s <= 24; s++) { const t = s / 24, X = x0 + L * t, Y = y0 + dy * t + Math.sin(X / w * TAU * 2 + ph) * 3.2 + Math.sin(X / w * TAU * 5 + i) * 1.5; s ? g.lineTo(X + ox, Y + oy) : g.moveTo(X + ox, Y + oy) } g.lineCap = 'round'; g.strokeStyle = 'rgba(10,10,10,' + a + ')'; g.lineWidth = lw; g.stroke() } } }
    const b = blur(c, 2.2), q = b.getContext('2d'); tiled(w, 9000, (z) => { const v = R() > .5 ? 255 : 0; z.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',' + rr(.02, .07) + ')'; z.fillRect(0, 0, rr(1, 4), rr(1, 2)) })(q)
    return { normal: png(normal(b, 3.4, true)), height: png(b) }
  }
  // ---------- Emblema do topo da tampa: três plumas, coroa e fita (interpretação do relevo) ----------
  P.crest = () => {
    const w = 1024, [c, g] = mk(w, w, '#808080'); g.translate(w / 2, w / 2 + 20); g.lineCap = g.lineJoin = 'round'
    const S = (p, lw, v) => { g.strokeStyle = v; g.lineWidth = lw; g.stroke(new Path2D(p)) }
    const plume = (a, s) => { g.save(); g.rotate(a); g.scale(s, s); for (let i = -4; i <= 4; i++) S('M0 20 C' + i * 5 + ' -40 ' + i * 11 + ' -86 ' + (i * 9 + (i > 0 ? 8 : -8)) + ' ' + (-118 + Math.abs(i) * 11), 7, '#f0f0f0'); S('M-38 -78 C-46 -132 46 -132 40 -84 C36 -66 18 -72 22 -86', 8, '#ffffff'); g.restore() }
    plume(-.72, .92); plume(.72, .92); plume(0, 1.1)
    S('M-66 26 C-30 38 30 38 66 26', 13, '#ffffff'); S('M-62 44 C-30 54 30 54 62 44', 6, '#f4f4f4'); for (let i = -3; i <= 3; i++) { g.fillStyle = '#fff'; g.beginPath(); g.arc(i * 20, 14 - Math.abs(i) * 1.5, 6, 0, TAU); g.fill() }
    for (const s of [-1, 1]) for (let k = 0; k < 5; k++) S('M' + s * 70 + ' ' + (34 + k * 7) + ' C' + s * 110 + ' ' + (70 + k * 6) + ' ' + s * 130 + ' ' + (22 + k * 7) + ' ' + s * 176 + ' ' + (40 + k * 7), 4, '#ffffff')
    return { normal: png(normal(blur(c, 1.6), 5)) }
  }
  // ---------- Abacaxi ----------
  P.pineapple = () => { // rodela
    const W = 1024, C = W / 2, RO = W * .49, [c, g] = mk(W, W, '#c98a1c'), [h, q] = mk(W, W, '#808080'); const disc = (x, r, f) => { x.fillStyle = f; x.beginPath(); x.arc(C, C, r, 0, TAU); x.fill() }
    let k = g.createRadialGradient(C, C, RO * .1, C, C, RO); k.addColorStop(0, '#f8eaa6'); k.addColorStop(.24, '#f6df86'); k.addColorStop(.3, '#f2cc55'); k.addColorStop(.75, '#efc140'); k.addColorStop(.93, '#e9b02d'); k.addColorStop(1, '#a8651a'); disc(g, RO, k)
    for (let i = 0; i < 5200; i++) { const a = R() * TAU, t = R(), r = RO * (.27 + .68 * t), len = RO * rr(.03, .13), lw = rr(1, 4.5), v = R() > .48, A = [C + Math.cos(a) * r, C + Math.sin(a) * r], a2 = a + rr(-.05, .05), B = [C + Math.cos(a2) * (r + len), C + Math.sin(a2) * (r + len)]
      for (const [x, s] of [[g, v ? 'rgba(255,246,186,' + rr(.06, .3) + ')' : 'rgba(176,108,6,' + rr(.05, .22) + ')'], [q, v ? 'rgba(255,255,255,.28)' : 'rgba(0,0,0,.3)']]) { x.strokeStyle = s; x.lineWidth = lw; x.lineCap = 'round'; x.beginPath(); x.moveTo(...A); x.lineTo(...B); x.stroke() } }
    for (let i = 0; i < 26; i++) { const a = i / 26 * TAU + rr(-.06, .06), r = RO * rr(.83, .9), X = C + Math.cos(a) * r, Y = C + Math.sin(a) * r; for (const [x, s, e] of [[g, '136,76,14', '136,76,14'], [q, '0,0,0', '0,0,0']]) { const z = x.createRadialGradient(X, Y, 0, X, Y, RO * .06); z.addColorStop(0, 'rgba(' + s + ',.75)'); z.addColorStop(1, 'rgba(' + e + ',0)'); x.fillStyle = z; x.fillRect(X - 60, Y - 60, 120, 120) } }
    for (let i = 0; i < 500; i++) { const a = R() * TAU, r = RO * .25 * Math.sqrt(R()); g.fillStyle = 'rgba(255,255,230,' + rr(.06, .3) + ')'; g.beginPath(); g.arc(C + Math.cos(a) * r, C + Math.sin(a) * r, rr(1, 4), 0, TAU); g.fill() }
    return { color: png(c), normal: png(normal(blur(h, 1.2), 4.2)) }
  }
  // ---------- Bétula: casca branca com lenticelas ----------
  P.birch = () => {
    const w = 1024, [c, g] = mk(w, w, '#dcd6ca'), [h, q] = mk(w, w, '#8c8c8c')
    const both = (n, f) => tiled(w, n, (x) => f(x))
    const st = seed; for (const [x, i] of [[g, 0], [q, 1]]) { seed = st
      both(420, (z) => { const r = rr(30, 130), k = z.createRadialGradient(0, 0, 0, 0, 0, r), v = [['255,252,244', '176,160,138'], ['255,255,255', '70,70,70']][i][R() > .5 ? 0 : 1]; k.addColorStop(0, 'rgba(' + v + ',' + (i ? .07 : .16) + ')'); k.addColorStop(1, 'rgba(' + v + ',0)'); z.fillStyle = k; z.scale(1.8, .5); z.fillRect(-r, -r, 2 * r, 2 * r) })(x)
      both(230, (z) => { const l = rr(14, 120), t = rr(2, 8); z.fillStyle = i ? 'rgba(20,20,20,.8)' : 'rgba(' + (R() > .4 ? '62,48,38' : '120,92,70') + ',' + rr(.5, .95) + ')'; z.beginPath(); z.moveTo(-l / 2, 0); z.quadraticCurveTo(0, -t, l / 2, rr(-2, 2)); z.quadraticCurveTo(0, t, -l / 2, 0); z.fill() })(x)
      both(260, (z) => { const l = rr(60, 300); z.strokeStyle = i ? 'rgba(255,255,255,.35)' : 'rgba(150,130,106,.28)'; z.lineWidth = rr(.6, 2); z.beginPath(); z.moveTo(-l / 2, 0); z.quadraticCurveTo(0, rr(-7, 7), l / 2, rr(-3, 3)); z.stroke() })(x)
      both(7, (z) => { for (let k = 0; k < 60; k++) { z.fillStyle = i ? 'rgba(10,10,10,.5)' : 'rgba(38,30,26,' + rr(.2, .6) + ')'; z.beginPath(); z.ellipse(rr(-60, 60) , rr(-22, 22), rr(4, 26), rr(2, 8), rr(-.2, .2), 0, TAU); z.fill() } })(x) }
    return { color: png(c), normal: png(normal(blur(h, 1.3), 5, true)) }
  }
  P.wood = () => { // lenho claro
    const w = 512, [c, g] = mk(w, w, '#c9a77c'), [h, q] = mk(w, w, '#808080')
    for (let i = 0; i < 420; i++) { const x = R() * w, a = rr(.05, .3), v = R() > .5; for (const [z, s] of [[g, v ? 'rgba(240,214,170,' + a + ')' : 'rgba(120,80,46,' + a + ')'], [q, v ? 'rgba(255,255,255,' + a + ')' : 'rgba(0,0,0,' + a + ')']]) { z.strokeStyle = s; z.lineWidth = rr(.8, 5); for (const o of [-w, 0, w]) { z.beginPath(); z.moveTo(x + o, 0); z.bezierCurveTo(x + o + 9, w * .3, x + o - 9, w * .7, x + o, w); z.stroke() } } }
    return { color: png(c), normal: png(normal(h, 2.4, true)) }
  }
  P.jasmine = petal({ stops: [[0, '#e9e6b4'], [.14, '#f6f3e2'], [.5, '#fbfaf4'], [1, '#fdfcf8']], vein: '190,186,150', hi: '255,255,255', lo: '214,214,190' })
  // ---------- Folha de groselheira: cinco nervuras a partir do pecíolo ----------
  P.currant = () => {
    const w = 1024, [c, g] = mk(w), [h, q] = mk(w, w, '#7c7c7c'); let k = g.createRadialGradient(w / 2, w * .9, 40, w / 2, w * .5, w * .75); k.addColorStop(0, '#6f9446'); k.addColorStop(.5, '#4f7a35'); k.addColorStop(1, '#3d652c'); g.fillStyle = k; g.fillRect(0, 0, w, w)
    for (let i = 0; i < 6000; i++) { const r = rr(3, 14), x = R() * w, y = R() * w, v = R() > .5; for (const [z, s] of [[g, v ? 'rgba(160,190,96,.07)' : 'rgba(20,44,14,.08)'], [q, v ? 'rgba(255,255,255,.14)' : 'rgba(0,0,0,.14)']]) { z.fillStyle = s; z.beginPath(); z.ellipse(x, y, r, r * rr(.4, 1), R() * 3, 0, TAU); z.fill() } }
    const line = (x0, y0, a, L, lw, d) => { const x1 = x0 + Math.sin(a) * L, y1 = y0 - Math.cos(a) * L; for (const [z, s, f] of [[g, 'rgba(150,178,96,.6)', 1], [q, 'rgba(10,10,10,.8)', 1.6]]) { z.strokeStyle = s; z.lineWidth = lw * f; z.lineCap = 'round'; z.beginPath(); z.moveTo(x0, y0); z.quadraticCurveTo(x0 + Math.sin(a) * L * .5 + 8, y0 - Math.cos(a) * L * .5, x1, y1); z.stroke() } if (d) for (let i = 1; i < 8; i++) for (const s of [-1, 1]) line(x0 + (x1 - x0) * i / 8, y0 + (y1 - y0) * i / 8, a + s * .75, L * .28 * (1.1 - i / 10), lw * .42, d - 1) }
    for (const [a, L] of [[0, .86], [-.72, .74], [.72, .74], [-1.45, .5], [1.45, .5]]) line(w / 2, w * .94, a, L * w, 9, 2)
    return { color: png(c), normal: png(normal(blur(h, 1.8), 5)) }
  }
}

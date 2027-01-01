/* Turns the HTML card into pictures for the 3D card (see card3d.js).
   The card is laid out once, off screen, by the real CSS. Every box and line of text is then drawn on a canvas at exactly
   the place the browser gave it, so the 3D card always matches the CSS card. No baked light: the 3D light does that.
   Snow, rays, glitter and everything else that moves is not painted here, see card3d-fx.js. paintFace returns three canvases:
     color - the artwork
     mask  - what each spot is made of: red = iridescence, green = roughness, blue = metal
     zone  - half size, where moving effects may go: red = bare background, green = everything but the cat, blue = whole picture but the tags */
export const TW = 1024;                       // texture width; the off-screen card is this wide, so 1 css px = 1 texture px

const code = ([irid, rough, metal]) => `rgb(${[irid, rough, metal].map(v => Math.round(v * 255)).join()})`;

/* ---- ornaments on the card (look.marks, made in the workshop): emoji, shapes and short texts at any place.
   {k:'emoji' | 'shape' | 'text', v, x, y, s: middle and size in cqw (the card is 100 x 140), turn: degrees, flip, a, b: colours of a shape or text, op: 0..1,
    line: width of the sticker border, lc: its colour, drop: shadow, fin: key of FINISH, at: 'top' (default), 'print' (under the letters) or 'cat' (behind the cat), back: on the back of the card} */
export const FINISH = {paper:['Kâğıt', [0, .62, 0]], gloss:['Parlak', [0, .1, 0]], metal:['Metal', [.1, .2, 1]], holo:['Holo', [1, .16, .75]]};
// own shapes, in a box of 100 x 100; the ones of the sleeves (SHAPES) can be used as well
export const MARK_SHAPES = {
  circle:['Daire', 'M50 4A46 46 0 1 1 49.9 4z'], ring:['Halka', 'M50 4A46 46 0 1 1 49.9 4zM50 20A30 30 0 1 0 50.1 20z'], square:['Kare', 'M14 6H86Q94 6 94 14V86Q94 94 86 94H14Q6 94 6 86V14Q6 6 14 6z'], triangle:['Üçgen', 'M50 8L95 88H5z'], diamond:['Elmas', 'M26 14H74L95 40L50 92L5 40z', 'M26 14L36 40L50 92L64 40L74 14M5 40H95M36 40L50 14L64 40'],
  moon:['Ay', 'M64 5A46 46 0 1 0 95 64A38 38 0 1 1 64 5z'], sparkle:['Işıltı', 'M50 2Q54 46 98 50Q54 54 50 98Q46 54 2 50Q46 46 50 2z'], bolt:['Şimşek', 'M58 2L16 56H44L36 98L84 40H54z'], drop:['Damla', 'M50 4C66 32 82 46 82 65A32 32 0 0 1 18 65C18 46 34 32 50 4z'], cloud:['Bulut', 'M26 80A20 20 0 0 1 22 41A26 26 0 0 1 70 32A22 22 0 0 1 78 80z'], fire:['Alev', 'M52 3C56 24 82 36 82 64A32 32 0 0 1 18 64C18 48 28 42 32 28C38 36 42 38 44 42C52 32 54 20 52 3z', 'M50 92C36 88 36 72 50 60C64 72 64 88 50 92'],
  cat:['Kedi başı', 'M12 8L36 24Q50 20 64 24L88 8L90 52Q90 90 50 92Q10 90 10 52z', 'M34 50V58M66 50V58M50 66L45 62H55zM50 66Q48 74 40 72M50 66Q52 74 60 72M4 60L24 62M4 74L24 70M96 60L76 62M96 74L76 70'], fish:['Balık', 'M4 50Q30 14 68 42L94 20V80L68 58Q30 86 4 50z', 'M26 44V48M44 36Q52 50 44 64'], bone:['Kemik', 'M30 38H70A13 13 0 1 1 86 50A13 13 0 1 1 70 62H30A13 13 0 1 1 14 50A13 13 0 1 1 30 38z'], leaf:['Yaprak', 'M10 90C2 40 40 6 94 8C96 62 60 98 10 90z', 'M10 90L68 34M34 67L34 46M34 67L56 68M50 51L50 30M50 51L72 51'],
  arrow:['Ok', 'M4 38H54V14L96 50L54 86V62H4z'], check:['Tik', 'M6 52L20 38L40 58L80 14L94 28L40 84z'], cross:['Artı', 'M36 6H64V36H94V64H64V94H36V64H6V36H36z'], infinity:['Sonsuz', 'M50 50C36 24 4 26 4 50S36 76 50 50S96 26 96 50S64 76 50 50zM50 50C62 32 82 34 82 50S62 68 50 50S18 34 18 50S38 68 50 50z'], music:['Nota', 'M34 12L88 4V70A15 13 0 1 1 76 57V28L46 33V80A15 13 0 1 1 34 67z'], ribbon:['Kurdele', 'M2 30H20V22H80V30H98L88 48L98 66H76V74H24V66H2L12 48z'], bubble:['Konuşma balonu', 'M16 8H84Q96 8 96 20V58Q96 70 84 70H46L24 92V70H16Q4 70 4 58V20Q4 8 16 8z'], burst:['Patlama', 'M50 2L60 24L82 10L78 34L98 42L80 56L92 78L68 74L60 98L48 78L26 92L28 68L2 62L22 48L8 26L34 28z'],
  seal:['Mühür', Array.from({length:32}, (_, i) => { const r = i % 2 ? 41 : 48, a = i * Math.PI / 16; return (i ? 'L' : 'M') + (50 + r * Math.sin(a)).toFixed(1) + ' ' + (50 - r * Math.cos(a)).toFixed(1); }).join('') + 'z', 'M50 18A32 32 0 1 1 49.9 18'], hex:['Altıgen', 'M50 3L91 26V74L50 97L9 74V26z'], corner:['Köşe süsü', 'M4 4H96Q96 14 84 14H40Q14 14 14 40V84Q14 96 4 96zM24 24H62Q62 34 50 34Q34 34 34 50Q34 62 24 62z'], line:['İnce çizgi', 'M2 46H98V54H2z'], dots:['Noktalar', 'M12 42A8 8 0 1 1 11.9 42zM37 42A8 8 0 1 1 36.9 42zM62 42A8 8 0 1 1 61.9 42zM87 42A8 8 0 1 1 86.9 42z'], wing:['Kanat', 'M4 84C6 40 40 8 96 8C94 22 86 28 76 31C88 32 88 42 70 48C80 50 78 60 58 63C66 66 60 76 44 76C30 78 16 78 4 84z'], sword:['Kılıç', 'M94 4L90 26L44 72L54 82L46 90L33 77L14 96L4 86L23 67L10 54L18 46L28 56L74 10z'], eye:['Göz', 'M2 50Q50 2 98 50Q50 98 2 50z', 'M50 30A20 20 0 1 1 49.9 30M50 42A8 8 0 1 1 49.9 42'], anchor:['Çapa', 'M50 4A12 12 0 0 1 56 26V34H70V44H56V82Q78 78 82 60L74 62L86 46L96 62L90 61Q86 94 50 96Q14 94 10 61L4 62L14 46L26 62L18 60Q22 78 44 82V44H30V34H44V26A12 12 0 0 1 50 4z'], key:['Anahtar', 'M28 24A26 26 0 0 1 53 43H96V57H88V72H76V57H53A26 26 0 1 1 28 24zM28 39A11 11 0 1 0 28.1 39z']
};
/* one ornament without its turn and place; q: pixels for 1cqw → {cv, w, h: size of the drawing in cqw} */
export function markCanvas(mk, q, SHAPES){
  const s = Math.max(4, mk.s * q), pad = Math.ceil(((mk.line || 0) + .6) * q), cv = document.createElement('canvas'), text = mk.k === 'text', font = text ? `800 ${s * .8}px Grandstander, Quicksand, sans-serif` : `${s * .8}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
  let g = cv.getContext('2d'), w = s; if (mk.k !== 'shape') { g.font = font; w = Math.max(text ? 1 : s, g.measureText(mk.v).width + s * .1); }
  cv.width = Math.min(4096, Math.ceil(w) + pad * 2); cv.height = Math.ceil(s) + pad * 2; g = cv.getContext('2d'); g.translate(pad, pad);
  const fill = (() => { const f = g.createLinearGradient(0, 0, w * .35, s); f.addColorStop(0, mk.a || '#ff5d92'); f.addColorStop(1, mk.b || mk.a || '#ff5d92'); return f; })();
  if (mk.k !== 'shape') { g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = text ? fill : '#000'; const m = g.measureText(mk.v); g.fillText(mk.v, w / 2, s / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); }
  else if (MARK_SHAPES[mk.v]) {
    const [, d, ink] = MARK_SHAPES[mk.v]; g.scale(s / 100, s / 100); const f = g.createLinearGradient(0, 0, 35, 100); f.addColorStop(0, mk.a || '#ff5d92'); f.addColorStop(1, mk.b || mk.a || '#ff5d92'); g.fillStyle = f; g.fill(new Path2D(d), 'evenodd');
    if (ink) { g.strokeStyle = 'rgba(40,16,50,.6)'; g.lineWidth = 4; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(ink)); }
  } else for (const p of SHAPES?.[mk.v] || []) {   // the same outlines as on the sleeves
    g.save(); g.translate(s / 2, s / 2); g.scale(s / 2.3, s / 2.3); const near = '#' + (mk.b || '#ffffff').slice(1, 7);
    if (p.ring) { g.strokeStyle = near; g.lineWidth = .13; g.lineCap = 'round'; g.beginPath(); if (p.half) { g.moveTo(-.66, -.06); g.bezierCurveTo(-1.3, .1, -1.1, .36, 0, .36); g.bezierCurveTo(1.1, .36, 1.3, .1, .66, -.06); } else g.ellipse(0, 0, 1.05, .3, 0, 0, 7); g.stroke(); }
    else { g.beginPath(); p.p.forEach(([u, v]) => g.lineTo(u, -v)); g.closePath(); g.fillStyle = p.col || (p.c ? near : mk.a || '#ff5d92'); g.fill(); g.strokeStyle = 'rgba(60,20,60,.28)'; g.lineWidth = .05; g.lineJoin = 'round'; g.stroke(); }
    g.restore();
  }
  if (mk.line > 0) {   // a border like a sticker
    const under = tint(cv, mk.lc || '#ffffff'), out = document.createElement('canvas'), o = out.getContext('2d'), r = mk.line * q; out.width = cv.width; out.height = cv.height;
    for (let i = 0; i < 28; i++) o.drawImage(under, Math.cos(i * .2244) * r, Math.sin(i * .2244) * r); o.drawImage(under, 0, 0); o.drawImage(cv, 0, 0); return {cv:out, w:w / q, h:mk.s};
  }
  return {cv, w:w / q, h:mk.s};
}
const tint = (src, fill) => { const cv = document.createElement('canvas'); cv.width = src.width; cv.height = src.height; const g = cv.getContext('2d'); g.drawImage(src, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = fill; g.fillRect(0, 0, cv.width, cv.height); return cv; };

export async function layOut(html){
  const host = document.createElement('div');
  host.className = 'scene'; host.setAttribute('aria-hidden', 'true');
  host.style.cssText = `position:fixed;left:-${TW * 3}px;top:0;width:${TW}px;max-width:none;perspective:none;pointer-events:none;contain:layout style`;
  host.innerHTML = html;
  const st = document.createElement('style');
  st.textContent = '.flat3d,.flat3d *,.flat3d *::before,.flat3d *::after{animation:none!important;transition:none!important}.flat3d .back{transform:none!important}';
  host.classList.add('flat3d'); host.prepend(st);
  document.body.append(host); void host.offsetWidth;
  await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 3000))]);   // the handwriting font only loads when a letter needs it
  const name = host.querySelector('.name');   // the CSS card cuts a long name with …; here it gets smaller instead
  if (name) for (let s = 7.6; s > 4 && name.scrollWidth > name.clientWidth; s -= .3) name.style.fontSize = s + 'cqw';
  const letter = host.querySelector('.letter');   // the CSS letter scrolls; a printed one has to fit
  if (letter) for (let s = 7; s > 2.6 && letter.scrollHeight > letter.clientHeight + 1; s -= .3) { letter.style.fontSize = s + 'cqw'; letter.style.lineHeight = s * 1.25 + 'cqw'; letter.style.background = 'none'; }
  return host;
}

/* look (card3d-looks.js): own pictures, and whether a fourth canvas is needed that says which part of the card each spot is:
   red = frame (inside the plate: letters of the name), green = inner border (on the frame: badge), blue = plate / paper of the back */
export async function paintFace(host, side, c, kit, parts, look, needPart){
  const {CV, BGS, grad, loadImg, svgURL, fxOff, fxOn} = kit;
  const face = host.querySelector('.' + side), base = face.getBoundingClientRect(), W = TW, H = Math.round(base.height), q = W / 100;   // q = 1cqw
  const T = CV[c.rarity] || CV.common, shiny = !!T.flat, B = BGS[c.bg]?.stops ? BGS[c.bg] : null;
  const on = k => shiny && !fxOff(c, k);
  const make = () => { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; return cv; };
  const zone = make(); zone.width = W / 2; zone.height = Math.round(H / 2);
  const zx = zone.getContext('2d'); zx.fillStyle = '#000'; zx.fillRect(0, 0, W, H); zx.scale(.5, .5);
  const silhouette = (img, w, h, fill) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); g.drawImage(img, 0, 0, w, h); g.globalCompositeOperation = 'source-in'; g.fillStyle = fill; g.fillRect(0, 0, w, h); return cv; };
  const color = make(), mask = make(), x = color.getContext('2d'), m = mask.getContext('2d');
  const part = needPart ? make() : null, pt = part?.getContext('2d'), pics = look?.images || {}; if (pt) { pt.fillStyle = '#f00'; pt.fillRect(0, 0, W, H); }
  const spot = (r, fill, rad = 0) => { if (!pt) return; pt.fillStyle = fill; pt.beginPath(); pt.roundRect(r.x, r.y, r.w, r.h, Math.min(rad, r.h / 2)); pt.fill(); };
  const cover = async (src, r) => { const im = await loadImg(src), s = Math.max(r.w / im.width, r.h / im.height); x.drawImage(im, r.x + (r.w - im.width * s) / 2, r.y + (r.h - im.height * s) / 2, im.width * s, im.height * s); };
  const drawing = async () => { if (!pics.over) return; const im = await loadImg(pics.over); x.drawImage(im, 0, 0, W, H); m.drawImage(silhouette(im, W, H, code(parts.paper)), 0, 0); const no = silhouette(im, W, H, '#000'); if (pt) pt.drawImage(no, 0, 0); zx.drawImage(no, 0, 0); };
  // ornaments: top = over everything (no light effect or material covers them), cat = part of the background
  const marks = where => { for (const mk of look?.marks || []) {
    if (!!mk.back !== (side === 'back') || (side === 'back' && mk.at === 'cat' ? 'print' : mk.at || 'top') !== where) continue;
    const {cv} = markCanvas(mk, q, kit.SHAPES), op = mk.op ?? 1, put = (g, src, k = 1) => { g.save(); g.globalAlpha = op; if (k === 2 && mk.drop) { g.shadowColor = 'rgba(40,20,60,.45)'; g.shadowBlur = 1.3 * q; g.shadowOffsetY = .9 * q; } g.translate(mk.x * q, mk.y * q); g.rotate((mk.turn || 0) * Math.PI / 180); if (mk.flip) g.scale(-1, 1); g.drawImage(src, -cv.width / 2, -cv.height / 2); g.restore(); };
    put(x, cv, 2); put(m, tint(cv, code((FINISH[mk.fin] || FINISH.paper)[1]))); const black = tint(cv, '#000'); if (pt) put(pt, black); put(zx, black);
  } };
  const at = el => { const r = el.getBoundingClientRect(); return {x:r.left - base.left, y:r.top - base.top, w:r.width, h:r.height}; };
  const $ = s => face.querySelector(s);
  const both = (fn, fill, part) => { x.fillStyle = fill; fn(x); m.fillStyle = code(part); fn(m); };
  const box = (r, fill, part, rad = 0) => both(g => { g.beginPath(); rad ? g.roundRect(r.x, r.y, r.w, r.h, Math.min(rad, r.h / 2, r.w / 2)) : g.rect(r.x, r.y, r.w, r.h); g.fill(); }, fill, part);
  const inset = (r, d) => ({x:r.x + d, y:r.y + d, w:r.w - d * 2, h:r.h - d * 2});

  // ---- the coloured body
  const full = {x:0, y:0, w:W, h:H}, foilFrame = on('frame');
  box(full, grad(x, W * .1, 0, W * .9, H, foilFrame ? parts.bodyColor[c.rarity] : T.flat || T.frame), foilFrame ? parts.body[c.rarity] : fxOn(c, 'lam') ? parts.lam : parts.satin);
  if (pics.frame) await cover(pics.frame, full);
  if (foilFrame && T.brush && !pics.frame) {
    x.save(); x.globalCompositeOperation = 'overlay'; x.globalAlpha = .3; x.drawImage(kit.TEX().brushed, 0, 0, W, H); x.restore();
  }
  const rimW = 1.0 * q;   // a thin polished line around the outside
  for (const [g, s] of [[x, foilFrame ? parts.edgeColor[c.rarity] || '#fff' : 'rgba(255,255,255,.35)'], [m, code(foilFrame ? parts.edge : parts.satin)]]) {
    g.lineWidth = rimW; g.strokeStyle = s; g.beginPath(); g.roundRect(rimW / 2, rimW / 2, W - rimW, H - rimW, 5 * q); g.stroke();
  }
  const edgeOn = on('edge') && c.rarity !== 'epic', winFill = edgeOn ? parts.edgeColor[c.rarity] : T.win, winPart = edgeOn ? parts.edge : parts.border;
  const line = r => { x.lineWidth = .4 * q; x.strokeStyle = look?.line || (c.rarity === 'mythic' ? '#4a0618' : '#4a2800'); x.strokeRect(r.x, r.y, r.w, r.h); };
  const areas = {win:null, boxes:[]};

  if (side === 'front') {
    const wf = at($('.winframe')), w = at($('.window')), pl = at($('.plate'));
    areas.win = w; areas.boxes = [wf, pl]; zx.fillStyle = '#fff'; zx.fillRect(w.x, w.y, w.w, w.h);
    // ---- picture window
    box(wf, winFill, winPart); spot(wf, '#0f0'); spot(w, '#000'); if (edgeOn) line(wf);
    const artPart = on('art') ? parts.art[c.rarity] : parts.paper;
    x.save(); m.save(); for (const g of [x, m]) { g.beginPath(); g.rect(w.x, w.y, w.w, w.h); g.clip(); }
    box(w, grad(x, 0, w.y, 0, w.y + w.h, B ? B.stops : T.art), artPart);
    if (!B && T.core) {
      const g = x.createRadialGradient(W / 2, w.y + w.h * .42, 0, W / 2, w.y + w.h * .42, w.h * .62);
      g.addColorStop(0, T.core[0]); g.addColorStop(.55, T.core[1]); g.addColorStop(1, T.core[1] + '00');
      x.fillStyle = g; x.fillRect(w.x, w.y, w.w, w.h);
    }
    if (pics.art) await cover(pics.art, w);
    const dots = (list, r) => { x.beginPath(); for (const [a, b, k = 1] of list) { x.moveTo(a + r * k, b); x.arc(a, b, r * k, 0, 7); } x.fill(); };
    if (B?.dots) { x.fillStyle = B.dots; const l = []; for (let yy = 4.5 * q; yy < w.h; yy += 9 * q) for (let xx = 4.5 * q; xx < w.w; xx += 9 * q) l.push([w.x + xx, w.y + yy]); dots(l, 1.5 * q); }
    if (B ? B.clouds : T.clouds) { x.fillStyle = '#fff'; dots([[w.x + w.w * .22, w.y + w.h * .3, 6], [w.x + w.w * .33, w.y + w.h * .26, 7], [w.x + w.w * .8, w.y + w.h * .2, 4.5]], q); }
    const rnd = i => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };   // the same stars every time
    if (B?.stars) { x.fillStyle = 'rgba(255,255,255,.85)'; dots(Array.from({length:80}, (_, i) => [w.x + rnd(i) * w.w, w.y + rnd(i + 99) * w.h, .3 + rnd(i + 200) * .7]), .45 * q); }
    for (const s of ['.moon', '.bigheart']) {
      const el = $(s); if (!el || getComputedStyle(el).display === 'none') continue;
      const r = at(el), img = await loadImg(svgURL(s === '.moon' ? kit.MOON_SVG : kit.HEART_SVG));
      x.save(); x.shadowColor = s === '.moon' ? 'rgba(255,220,130,.75)' : 'rgba(255,255,255,.8)'; x.shadowBlur = 3 * q; x.drawImage(img, r.x, r.y, r.w, r.h); x.restore();
      zx.drawImage(silhouette(img, Math.round(r.w), Math.round(r.h), '#0ff'), r.x, r.y);
    }
    x.restore(); m.restore(); await drawing(); marks('cat'); x.save(); m.save(); for (const g of [x, m]) { g.beginPath(); g.rect(w.x, w.y, w.w, w.h); g.clip(); }
    // ---- the cat: a paper sticker, never foil, so it stays readable
    const el = $('.cat'), img = await loadImg(kit.artSrc(c)), bw = el.offsetWidth, bh = el.offsetHeight, cx = w.x + w.w / 2, cy = w.y + el.offsetTop + bh / 2;
    const catPart = c.shinyCat ? parts.shinyCat : parts.cat, rainbow = (g, a, b, w, h) => grad(g, a, b, a + w, b + h, ['#ffb0d8', '#ffe3a0', '#b9f5c0', '#a8e4ff', '#d3b8ff', '#ffb0d8']), drop = () => { x.shadowColor = 'rgba(40,20,60,.35)'; x.shadowBlur = 1.8 * q; x.shadowOffsetY = 1.6 * q; };
    if (c.photo && !(c.pixel && c.pixelSrc)) {
      for (const g of [x, m, zx]) { g.save(); g.translate(cx, cy); g.rotate(-3 * Math.PI / 180); }
      const o = 1.1 * q; x.save(); drop(); box({x:-bw / 2 - o, y:-bh / 2 - o, w:bw + o * 2, h:bh + o * 2}, '#fff', catPart, 6 * q); x.restore();
      zx.fillStyle = '#00f'; zx.beginPath(); zx.roundRect(-bw / 2 - o, -bh / 2 - o, bw + o * 2, bh + o * 2, 6 * q); zx.fill();
      x.beginPath(); x.roundRect(-bw / 2, -bh / 2, bw, bh, 5 * q); x.clip();
      const s = Math.max(bw / img.width, bh / img.height); x.drawImage(img, -img.width * s / 2, -img.height * s / 2, img.width * s, img.height * s);
      if (c.shinyCat) { x.globalCompositeOperation = 'soft-light'; x.fillStyle = rainbow(x, -bw / 2, -bh / 2, bw, bh); x.fillRect(-bw / 2, -bh / 2, bw, bh); }
      x.restore(); m.restore(); zx.restore();
    } else {
      const o = Math.round(1.1 * q), nw = img.naturalWidth || 200, nh = img.naturalHeight || 220, s = Math.min(bw / nw, bh / nh), dw = Math.round(nw * s), dh = Math.round(nh * s);
      x.imageSmoothingEnabled = !(c.pixel && c.pixelSrc);
      const st = kit.sticker(img, dw, dh, o), px = cx - dw / 2 - o, py = cy - dh / 2 - o;
      x.save(); drop(); x.drawImage(st, px, py); x.restore(); x.imageSmoothingEnabled = true;
      zx.drawImage(silhouette(st, st.width, st.height, '#00f'), px, py);
      const sil = silhouette(st, st.width, st.height, code(catPart)), g = sil.getContext('2d');
      m.drawImage(sil, px, py);
      if (c.shinyCat) { g.fillStyle = rainbow(g, 0, 0, sil.width, sil.height); g.fillRect(0, 0, sil.width, sil.height); x.save(); x.globalCompositeOperation = 'multiply'; x.drawImage(sil, px, py); x.restore(); }
      sil.width = 0; st.width = 0;
    }
    x.restore(); m.restore();
    if (edgeOn) line(w);
    const wa = getComputedStyle($('.window'), '::after');
    if (wa.display !== 'none') { const r = inset(w, 2.05 * q); x.lineWidth = .5 * q; x.strokeStyle = wa.borderTopColor; x.strokeRect(r.x, r.y, r.w, r.h); }
    // ---- name plate
    box(pl, winFill, winPart); if (edgeOn) line(pl);
    const pi = inset(pl, (edgeOn ? 1.4 : .9) * q); box(pi, grad(x, 0, pi.y, 0, pi.y + pi.h, T.plate), parts.plate); spot(pl, '#0f0'); spot(pi, '#00f'); if (edgeOn) line(pi);
    // ---- rarity badge
    const bd = at($('.badge')), flat = fxOff(c, 'name') && shiny;
    box(bd, flat ? getComputedStyle($('.badge')).backgroundColor : grad(x, bd.x, 0, bd.x + bd.w, 0, T.badge), on('name') ? parts.badge : parts.paper, 99 * q);
    spot(bd, '#0f0', 99 * q);
    const lg = at($('.brand svg')); x.drawImage(await loadImg(svgURL(kit.LOGO_SVG)), lg.x, lg.y, lg.w, lg.h);
    if (pt) pt.drawImage(silhouette(await loadImg(svgURL(kit.LOGO_SVG)), Math.round(lg.w), Math.round(lg.h), '#000'), lg.x, lg.y);
    if (foilFrame) m.drawImage(silhouette(await loadImg(svgURL(kit.LOGO_SVG)), Math.round(lg.w), Math.round(lg.h), code(parts.paper)), lg.x, lg.y);
  } else {
    const bi = at($('.back-inner')); areas.boxes = [bi];
    box(bi, winFill, winPart); if (edgeOn) line(bi);
    const p = inset(bi, (edgeOn ? 1.7 : 1.3) * q); box(p, '#fffdf8', parts.paper); spot(bi, '#0f0'); spot(p, '#00f'); if (edgeOn) line(p);
    x.fillStyle = 'rgba(255,170,200,.2)'; x.beginPath();
    for (let yy = p.y + 4 * q; yy < p.y + p.h - q; yy += 8 * q) for (let xx = p.x + 4 * q; xx < p.x + p.w - q; xx += 8 * q) { x.moveTo(xx + 1.2 * q, yy); x.arc(xx, yy, 1.2 * q, 0, 7); }
    x.fill();
    const lg = at($('.back-head svg')); x.drawImage(await loadImg(svgURL(kit.LOGO_SVG)), lg.x, lg.y, lg.w, lg.h);
    const f = at($('.back-foot')); x.save(); x.strokeStyle = '#eadccf'; x.lineWidth = .4 * q; x.setLineDash([1.2 * q, .9 * q]); x.beginPath(); x.moveTo(f.x, f.y); x.lineTo(f.x + f.w, f.y); x.stroke(); x.restore();
  }

  // ---- small boxes with a plain background (tags, comment, note)
  for (const el of face.querySelectorAll('.s-tag,.wx-tag,.comment')) {
    const s = getComputedStyle(el), r = at(el);
    x.fillStyle = s.backgroundColor; x.beginPath(); x.roundRect(r.x, r.y, r.w, r.h, Math.min(parseFloat(s.borderRadius) || 0, r.h / 2)); x.fill();
    zx.fillStyle = '#000'; zx.beginPath(); zx.roundRect(r.x, r.y, r.w, r.h, r.h / 2); zx.fill(); spot(r, '#000', r.h / 2);
  }
  marks('print'); drawText(); marks('top');
  const cq = r => r && {x:r.x / q, y:r.y / q, w:r.w / q, h:r.h / q};
  return {color, mask, zone, part, areas:{win:cq(areas.win), boxes:areas.boxes.map(cq)}, w:W, h:H};

  function drawText(){
    const put = (g, str, r, s, fill) => {
      g.font = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
      if ('letterSpacing' in g) g.letterSpacing = s.letterSpacing === 'normal' ? '0px' : s.letterSpacing;
      const k = g.measureText(str), a = k.fontBoundingBoxAscent ?? parseFloat(s.fontSize) * .8, d = k.fontBoundingBoxDescent ?? parseFloat(s.fontSize) * .2;
      g.fillStyle = fill; g.fillText(str, r.x, r.y + (r.h - a - d) / 2 + a);
    };
    const walk = document.createTreeWalker(face, NodeFilter.SHOW_TEXT), range = document.createRange();
    for (let n; (n = walk.nextNode());) {
      const el = n.parentElement; if (!n.data.trim() || el.closest('svg,style')) continue;
      const s = getComputedStyle(el); if (s.visibility === 'hidden') continue;
      // split into the lines the browser made
      const lines = []; let i = 0;
      for (const ch of n.data) {
        range.setStart(n, i); range.setEnd(n, i += ch.length);
        const r = range.getClientRects()[0]; if (!r || !r.height) continue;
        const l = lines.at(-1);
        if (l && Math.abs(l.y + base.top - r.top) < r.height * .5) l.s += ch; else if (ch.trim()) lines.push({s:ch, x:r.left - base.left, y:r.top - base.top, h:r.height});
      }
      const name = el.classList.contains('name'), foilName = name && on('name');
      const clip = el.closest('.name,.comment,.letter,.back-foot div'), cr = clip && at(clip);
      const print = foilFrame && el.closest('.brand,.badge');   // printed over the foil
      for (const g of [x, ...(name || print ? [m] : []), ...(pt ? [pt] : [])]) {
        g.save();
        if (cr) { g.beginPath(); g.rect(cr.x - q, cr.y - q, cr.w + q * 2, cr.h + q * 2); g.clip(); }
        for (const l of lines) {
          if (cr && l.y + l.h * .6 > cr.y + cr.h) continue;   // a line the CSS card hides as well
          let fill = s.color;
          if (g === pt) fill = name ? '#f00' : '#000';
          else if (g === m) fill = code(foilName ? parts.name[c.rarity] : name ? parts.plate : parts.paper);
          else if (name) fill = foilName ? T.metal ? grad(x, 0, cr.y, 0, cr.y + cr.h, T.name) : grad(x, cr.x, 0, cr.x + cr.w, 0, T.name) : T.flatName || T.name[0];
          else if (look?.colors?.brand && el.closest('.brand')) fill = look.colors.brand;
          else if (el.classList.contains('badge') && T.badgeInk) fill = T.badgeInk;
          if (g === x && name && T.metal) { g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = .3 * q; g.shadowOffsetY = .35 * q; }
          if (g === x && foilName) {   // foil letters stand on a soft glow of their own colour
            g.save(); g.shadowOffsetY = 0; g.shadowBlur = 2.6 * q; g.shadowColor = look?.glow || {epic:'rgba(190,90,255,.75)', mythic:'rgba(255,90,130,.95)', legendary:'rgba(255,190,50,.85)'}[c.rarity]; put(g, l.s, l, s, fill); g.restore();
          }
          put(g, l.s, l, s, fill);
        }
        g.restore();
      }
    }
    // ornaments made with ::before / ::after
    const glyph = (el, pseudo, cx, cy) => {
      const s = getComputedStyle(el, pseudo), t = s.content.replace(/^"|"$/g, ''); if (!t || t === 'none' || t === 'normal') return;
      for (const g of [x, m]) { g.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = g === x ? s.color : code(parts.edge); g.fillText(t, cx, cy); }
    };
    face.querySelectorAll('.orn').forEach(el => { if (getComputedStyle(el).display === 'none') return; const r = at(el); glyph(el, '::before', r.x + r.w / 2, r.y + r.h / 2); });
    const pl = $('.plate'); if (pl) { const r = at(pl); glyph(pl, '::before', r.x + 6 * q, r.y + 5.5 * q); glyph(pl, '::after', r.x + r.w - 6 * q, r.y + 5.5 * q); }
  }
}

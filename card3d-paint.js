/* Turns the HTML card into pictures for the 3D card (see card3d.js).
   The card is laid out once, off screen, by the real CSS. Every box and line of text is then drawn on a canvas at exactly
   the place the browser gave it, so the 3D card always matches the CSS card. No baked light: the 3D light does that.
   Snow, rays, glitter and everything else that moves is not painted here, see card3d-fx.js. paintFace returns three canvases:
     color - the artwork
     mask  - what each spot is made of: red = iridescence, green = roughness, blue = metal
     zone  - half size, where moving effects may go: red = bare background, green = everything but the cat, blue = whole picture but the tags */
export const TW = 1024;                       // texture width; the off-screen card is this wide, so 1 css px = 1 texture px

const code = ([irid, rough, metal]) => `rgb(${[irid, rough, metal].map(v => Math.round(v * 255)).join()})`;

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
  const drawing = async () => { if (!pics.over) return; const im = await loadImg(pics.over); x.drawImage(im, 0, 0, W, H); m.drawImage(silhouette(im, W, H, code(parts.paper)), 0, 0); if (pt) pt.drawImage(silhouette(im, W, H, '#000'), 0, 0); };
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
    x.restore(); m.restore(); await drawing(); x.save(); m.save(); for (const g of [x, m]) { g.beginPath(); g.rect(w.x, w.y, w.w, w.h); g.clip(); }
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
  drawText();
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

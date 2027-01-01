/* The opened card as a real 3D object (Three.js). Only used for the one card in the close-up view; loaded the first time
   a card is opened. If anything here fails, index.html simply keeps showing the CSS card. */
import * as THREE from 'three';
import { HDRLoader } from './vendor/three/HDRLoader.js';
import { layOut, paintFace } from './card3d-paint.js?v=14';
import { effectsOf, surface, surfaceUniforms, lookCode, flakeMaterial, flakeGeometry, particleMaterial, particleGeometry, atlasTexture } from './card3d-fx.js?v=14';
import { makeSleeve, SLEEVE_SCALE } from './card3d-sleeve.js?v=14';
import { LOOKS, SERIES_LOOKS } from './card3d-looks.js?v=14';

/* ---------- everything worth tuning ---------- */
export const CONFIG = {
  hdri: './assets/studio_small_09_512.hdr',
  envIntensity: .8,          // strength of the studio light
  envRotation: [0, 2.75, 0],   // turns the studio photo around the card
  // long softboxes added to the studio photo; each one is a streak that slides over the card.
  // turn: degrees left/right of the viewer, lean: tilt of the tube, power: brightness
  strips: [
    {turn: -17, width: .5, height: 7, lean: 24, power: 6},
    {turn: 30, width: .22, height: 7, lean: 24, power: 9},
    {turn: 62, width: 1.3, height: 6, lean: 10, power: 2},
    {turn: -66, width: 1.3, height: 6, lean: -10, power: 2}
  ],
  exposure: 1,
  selfLight: .3,              // part of the artwork that is visible without light, keeps it readable
  thickness: .02,              // card width = 1
  bow: .1,                     // a real card is never perfectly flat: bends reflections so streaks travel across it
  iridescence: 1, iridescenceIOR: 1.7, iridescenceThickness: [180, 620],   // nanometres; the range decides the rainbow colours
  clearcoat: {plain: .45, shiny: .6, lam: 1}, clearcoatRoughness: {plain: .3, shiny: .09, lam: .05},
  flakes: {count: 60000, big: .06},   // glitter
  restFps: 30,                 // drawing speed while only snow, sparkles… move; full speed when the card is touched
  // what each part is made of: [iridescence, roughness, metalness], 0..1
  parts: {
    paper: [0, .62, 0], cat: [0, .5, 0], shinyCat: [1, .2, .8], plate: [.05, .42, 0], border: [.12, .4, 0], satin: [.14, .46, .05], lam: [.4, .3, .05],
    body: {epic: [1, .2, .7], mythic: [.4, .15, .95], legendary: [.2, .16, 1]},
    art:  {epic: [.8, .25, .4], mythic: [.4, .25, .42], legendary: [.35, .24, .45]},
    edge: [.55, .14, 1], name: {epic: [.08, .3, .7], mythic: [.45, .16, .85], legendary: [.2, .16, .85]}, badge: [.4, .22, .5],
    bodyColor: {epic: ['#d9baff', '#ab74f7', '#8748e6'], mythic: ['#ff4a66', '#d3183a', '#a00e2a'], legendary: ['#ffd66e', '#eeb02c', '#cf8c12']},
    edgeColor: {epic: '#f1e2ff', mythic: '#fbeef6', legendary: '#ffd970'}
  },
  sideColor: {common: '#e9e6e1', uncommon: '#e6ece6', rare: '#dfe8f5', epic: '#e9dcff', mythic: '#ff8a9c', legendary: '#ffd36b'},
  spring: 58, damping: 11.5,   // how the card settles to face you
  inertia: .22,                // seconds of finger speed carried on after letting go
  maxSpin: 1100,               // degrees per second
  hello: 95                    // small nudge when the 3D card appears, so the light moves once
};

const RAD = Math.PI / 180, RATIO = 1.4, MARGIN = .13, CSS_PERSPECTIVE = 1100;   // same camera as .scene in the CSS
let stage = null, stageP = null, current = null;

let light = null;   // the studio photo, on its way or waiting for the stage
const studioPhoto = () => light ||= new HDRLoader().loadAsync(new URL(CONFIG.hdri, import.meta.url).href).catch(e => { light = null; throw e; });
export const preload = () => { if (!stage) studioPhoto().catch(() => {}); };
export const warm = () => { getStage().catch(() => {}); };   // builds the stage before a card is opened

/* renderer, light and card shape are made once and shared by every card: there is only ever one WebGLRenderer */
export function getStage(){
  return stageP ||= makeStage().catch(e => { stageP = null; throw e; });
}
async function makeStage(){
  const hdr = await studioPhoto(); light = null;
  const canvas = document.createElement('canvas'); canvas.className = 'card3d';
  const renderer = new THREE.WebGLRenderer({canvas, alpha:true, antialias:true, powerPreference:'high-performance'});
  renderer.toneMapping = THREE.CustomToneMapping;   // see card3d-fx.js: keeps the colours of the CSS card
  renderer.toneMappingExposure = CONFIG.exposure;
  renderer.setClearColor(0, 0);
  const pmrem = new THREE.PMREMGenerator(renderer), studio = new THREE.Scene(), tubes = [];
  hdr.mapping = THREE.EquirectangularReflectionMapping; studio.background = hdr; studio.backgroundRotation.set(...CONFIG.envRotation);
  for (const t of CONFIG.strips) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(t.width, t.height), new THREE.MeshBasicMaterial({color:new THREE.Color().setScalar(t.power), side:THREE.DoubleSide}));
    m.position.set(Math.sin(t.turn * RAD) * 5, 0, Math.cos(t.turn * RAD) * 5); m.lookAt(0, 0, 0); m.rotateZ(t.lean * RAD); studio.add(m); tubes.push(m);
  }
  const env = pmrem.fromScene(studio, .012, .1, 50, {size:512});
  tubes.forEach(m => { m.geometry.dispose(); m.material.dispose(); }); pmrem.dispose(); hdr.dispose();
  const scene = new THREE.Scene();
  scene.environment = env.texture; scene.environmentIntensity = CONFIG.envIntensity;
  const camera = new THREE.PerspectiveCamera(20, 1, .5, 20), group = new THREE.Group(); scene.add(group);
  const shared = {t:{value:0}, light:{value:new THREE.Vector2(.5, .5)}, turn:{value:600}, px:{value:1}};   // time and light, read by every effect
  const s = {shared, renderer, canvas, scene, camera, group, env, face:faceGeometry(), body:bodyGeometry(), film:filmTexture(), glitter:new Map(), dead:false};
  // programs stay compiled while one material uses them: this keeps the second card from stuttering
  s.blank = blankTexture();
  s.warm = faceMaterial(s, {map:s.blank, mask:s.blank}, 'plain', surfaceUniforms(shared, s.blank));
  s.flakes = flakeMaterial(shared); s.bits = particleMaterial(shared); s.warmSide = sideMaterial('common');
  const w = new THREE.Scene(), any = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([9, 9, 9, 9, 9, 9, 9, 9, 9], 3)); w.environment = env.texture; w.add(new THREE.Mesh(s.face, s.warm), new THREE.Mesh(s.body, s.warmSide), new THREE.Points(any, s.flakes), new THREE.Mesh(any, s.bits));
  await renderer.compileAsync(w, camera);
  w.children.forEach(m => { m.frustumCulled = false; }); renderer.setSize(8, 8, false); renderer.render(w, camera); any.dispose();   // the first real use of a program is slow too: do it now, unseen
  canvas.addEventListener('webglcontextlost', () => {   // phones do this in the background: back to the CSS card, new stage next time
    if (s.dead) return; const c = current; dropStage(); c?.lost();
  });
  return stage = s;
}
function dropStage(){
  const s = stage; if (!s) return; stage = stageP = null; s.dead = true;
  current?.unmount();
  for (const x of [...s.glitter.values(), s.face, s.body, s.film, s.blank, s.warm, s.warmSide, s.flakes, s.bits, s.env]) x.dispose();
  s.renderer.dispose(); s.renderer.forceContextLoss(); s.canvas.remove();
}

/* rounded face as a grid, so its normals can bow softly; z = 0, u/v cover the whole card */
function faceGeometry(){
  const w = .5, h = RATIO / 2, r = .05, ys = [], pos = [], nor = [], uv = [], ix = [], nx = 24;
  for (let i = 0; i <= 10; i++) ys.push(h - r + r * Math.sin(i / 10 * Math.PI / 2));
  const rows = [...ys.map(y => -y).reverse(), ...Array.from({length:23}, (_, i) => (h - r) * ((i + 1) / 12 - 1)), ...ys];
  rows.forEach((y, j) => {
    const over = Math.max(0, Math.abs(y) - (h - r)), half = w - r + Math.sqrt(Math.max(0, r * r - over * over));
    for (let i = 0; i <= nx; i++) {
      const x = half * (i / nx * 2 - 1), n = new THREE.Vector3(x * 2 * CONFIG.bow, y / h * CONFIG.bow * 1.2, 1).normalize();
      pos.push(x, y, 0); nor.push(n.x, n.y, n.z); uv.push(x + .5, y / RATIO + .5);
      if (i < nx && j < rows.length - 1) { const a = j * (nx + 1) + i, b = a + nx + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
    }
  });
  const g = new THREE.BufferGeometry(); g.setIndex(ix);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}
/* the thickness: rounded slab with a small bevel that catches the light */
function bodyGeometry(){
  const b = .0045, w = .5 - b, h = RATIO / 2 - b, r = .05 - b, s = new THREE.Shape();
  s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.absarc(w - r, -h + r, r, -Math.PI / 2, 0); s.lineTo(w, h - r); s.absarc(w - r, h - r, r, 0, Math.PI / 2);
  s.lineTo(-w + r, h); s.absarc(-w + r, h - r, r, Math.PI / 2, Math.PI); s.lineTo(-w, -h + r); s.absarc(-w + r, -h + r, r, Math.PI, Math.PI * 1.5);
  const depth = CONFIG.thickness - b * 2, g = new THREE.ExtrudeGeometry(s, {depth, bevelEnabled:true, bevelThickness:b, bevelSize:b, bevelSegments:4, curveSegments:12});
  const rim = g.groups[1]; g.setDrawRange(rim.start, rim.count); g.clearGroups();   // only the rim: the two flat lids are always hidden behind the faces
  g.translate(0, 0, -depth / 2); return g;
}
/* thickness of the rainbow film: slow waves, like oil on water */
function filmTexture(){
  const w = 128, h = 180, d = new Uint8Array(w * h * 4);
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
    const u = x / w, v = y / h, t = .5 + .5 * Math.sin(5.2 * u + 6.4 * v + 1.3 * Math.sin(4 * v + 1) + .9 * Math.sin(6 * u - 3 * v));
    d[i] = d[i + 1] = d[i + 2] = t * 255; d[i + 3] = 255;
  }
  return dataTexture(d, w, h);
}
/* glitter for a card layout; kept, because most cards share the same few layouts */
function glitter(s, areas, frame, art){
  const key = JSON.stringify([areas, frame, art]), g = s.glitter.get(key) || flakeGeometry(CONFIG.flakes, areas, frame, art);
  s.glitter.delete(key); s.glitter.set(key, g);
  if (s.glitter.size > 4) { const [k, old] = s.glitter.entries().next().value; old.dispose(); s.glitter.delete(k); }
  return g;
}
const blankTexture = () => dataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1);
function dataTexture(d, w, h){
  const t = new THREE.DataTexture(d, w, h); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
function faceMaterial(s, t, coat, fx, look){
  const m = new THREE.MeshPhysicalMaterial({
    map:t.map, emissive:0xffffff, emissiveMap:t.map, emissiveIntensity:CONFIG.selfLight,
    roughness:1, metalness:1, roughnessMap:t.mask, metalnessMap:t.mask,   // the mask decides
    iridescence:CONFIG.iridescence, iridescenceMap:t.mask, iridescenceIOR:CONFIG.iridescenceIOR, iridescenceThicknessMinimum:CONFIG.iridescenceThickness[0], iridescenceThicknessMaximum:CONFIG.iridescenceThickness[1], iridescenceThicknessMap:s.film,
    clearcoat:CONFIG.clearcoat[coat], clearcoatRoughness:CONFIG.clearcoatRoughness[coat]
  });
  m.userData.fx = fx; m.onBeforeCompile = surface; const code = lookCode(look); if (code) m.defines = {...m.defines, FX_LOOK:code}; polish(m, coat, look); return m;
}
function polish(m, coat, look){   // settings of a look that need no new pictures
  const f = look?.finish || {}; m.clearcoat = f.coat ?? CONFIG.clearcoat[coat]; m.clearcoatRoughness = f.coatRough ?? CONFIG.clearcoatRoughness[coat]; m.iridescence = f.film ?? CONFIG.iridescence; m.emissiveIntensity = f.selfLight ?? CONFIG.selfLight;
}
/* the standard colours and parts with those of a look on top */
function withLook(kit, r, look){
  const P = CONFIG.parts, cs = look?.colors, own = look?.parts || {}, T = kit.CV[r]; if (!look) return {kit, parts:P, side:CONFIG.sideColor[r]};
  const cv = {...T}; if (cs) { if (cs.frame) cv[T.flat ? 'flat' : 'frame'] = cs.frame; if (cs.art) { cv.art = cs.art; cv.core = null; } if (cs.plate) cv.plate = cs.plate; if (cs.name) { cv.name = cs.name; cv.flatName = cs.name[0]; } if (cs.badge) cv.badge = cs.badge; if (cs.win) cv.win = cs.win; }
  const parts = {...P}; for (const [k, v] of Object.entries(own)) parts[k] = Array.isArray(P[k]) || !P[k] ? v : {...P[k], [r]:v};
  if (cs?.frame) parts.bodyColor = {...P.bodyColor, [r]:cs.frame}; if (cs?.edge) { parts.edgeColor = {...P.edgeColor, [r]:cs.edge}; if (!T.flat) cv.win = cs.edge; }
  return {kit:{...kit, CV:{...kit.CV, [r]:cv}}, parts, side:cs?.side || CONFIG.sideColor[r]};
}
const sideMaterial = (r, color = CONFIG.sideColor[r]) => new THREE.MeshPhysicalMaterial({color:color || '#fff', roughness:.35, metalness:['mythic', 'legendary'].includes(r) ? .85 : .1, clearcoat:.5, clearcoatRoughness:.2});

const breathe = () => new Promise(r => setTimeout(r));   // let the page draw between the heavy steps

// a special series card is drawn like its base rarity, with its own colours, materials and effects
function asBase(o){ const own = SERIES_LOOKS[o.card.rarity]; if (!own) return o; const r = o.card.rarity, b = own.base, K = o.kit; return {...o, look:o.look || own, card:{...o.card, rarity:b}, kit:{...K, CV:{...K.CV, [b]:K.CV[r]}, FLAKE:{...K.FLAKE, [b]:K.FLAKE[r]}}}; }
// the printed front without light and materials, as a guide for drawing in the workshop
export async function flat(o){ o = asBase(o); const w = withLook(o.kit, o.card.rarity, o.look), host = await layOut(o.html); try { return (await paintFace(host, 'front', o.card, w.kit, w.parts, o.look)).color; } finally { host.remove(); } }

/* Shows card c in 3D inside `scene` (the .scene element that already holds the CSS card).
   o: {scene, card, html, kit, sleeve, look, quiet, pose(), current(), onReady(), onPose(rx, ry), onLost()}
   look: used instead of LOOKS (workshop), quiet: replaces the card on screen without a fade or a nudge → controller, or null when closed meanwhile */
export async function mount(o){
  const s = await getStage(); if (!o.current()) return null;
  o = asBase(o);
  if (!o.quiet) current?.unmount();
  let look = o.look || LOOKS[o.card.rarity]; const styled = withLook(o.kit, o.card.rarity, look), needPart = lookCode(look);
  const {renderer, canvas, scene, camera, group} = s, c = o.card, textures = [], materials = [], shapes = [], extras = [], retune = [], zones = [];
  const free = () => { textures.forEach(t => t.dispose()); materials.forEach(m => m.dispose()); shapes.forEach(g => g.dispose()); };
  const shiny = ['epic', 'mythic', 'legendary'].includes(c.rarity), e = effectsOf(c, o.kit, look), still = matchMedia('(prefers-reduced-motion:reduce)').matches, alive3d = e.alive && !still;
  const host = await layOut(o.html); let frontZone;
  try {
    const coat = c.fx?.includes('lam') && !shiny ? 'lam' : shiny ? 'shiny' : 'plain';
    for (const side of ['front', 'back']) {
      const f = await paintFace(host, side, c, styled.kit, styled.parts, look, needPart); await breathe();
      const map = new THREE.CanvasTexture(f.color), mask = new THREE.CanvasTexture(f.mask), zone = new THREE.CanvasTexture(f.zone), part = f.part && new THREE.CanvasTexture(f.part), front = side === 'front', maps = part ? [map, mask, zone, part] : [map, mask, zone];
      const flakes = []; zones.push(f.areas);
      if (e.flakesFrame || front && e.flakesArt) flakes.push(new THREE.Points(glitter(s, f.areas, !!e.flakesFrame, front && !!e.flakesArt), s.flakes));
      if (front) frontZone = zone;
      map.colorSpace = THREE.SRGBColorSpace;
      for (const t of maps) { t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); textures.push(t); }
      await breathe(); if (!o.current() || s.dead) { free(); return null; }
      for (const t of maps) renderer.initTexture(t);
      f.color.width = f.mask.width = f.zone.width = 0; if (f.part) f.part.width = 0;   // the graphics chip has them now; phones are short on canvas memory
      const values = () => surfaceUniforms(s.shared, zone, f.areas, front ? e : shiny ? {metal:e.metal, reflect:e.reflect, edge:e.edge, rainbowFrame:e.rainbowFrame, pearl:e.pearl, sweep:e.sweep, rim:e.rim} : {paper:e.paper}, c.rarity, look, part, !front);
      const face = faceMaterial(s, {map, mask}, coat, values(), look); materials.push(face);
      retune.push(() => { for (const [k, u] of Object.entries(values())) face.userData.fx[k].value = u.value; polish(face, coat, look); });
      const g = front && particleGeometry(c, e, look);
      if (g) {
        const atlas = atlasTexture(o.kit.SEASON_EMOJI[c.season]); textures.push(atlas); shapes.push(g); flakes.push(new THREE.Mesh(g, s.bits));
        const u = s.bits.uniforms, w = f.areas.win; u.uAtlas.value = atlas; u.fxZone.value = zone; u.uWin.value.set(w.x, w.y, w.w, w.h);
      }
      flakes.forEach(m => { m.frustumCulled = false; }); extras.push(flakes); await breathe();
    }
    materials.push(sideMaterial(c.rarity, styled.side));
  } catch (e) { free(); throw e; } finally { host.remove(); }
  if (!o.current() || s.dead) { free(); return null; }
  current?.unmount();

  const z = CONFIG.thickness / 2 + .0004, front = new THREE.Mesh(s.face, materials[0]), back = new THREE.Mesh(s.face, materials[1]);
  front.position.z = z; back.position.z = -z; back.rotation.y = Math.PI;
  extras[0].forEach(m => front.add(m)); extras[1].forEach(m => back.add(m));
  const fu = s.flakes.uniforms; fu.uZone.value = frontZone; fu.uPal.value = (look?.flakes ? Array.from({length:6}, (_, i) => { const n = parseInt(look.flakes[i % look.flakes.length].slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }) : o.kit.FLAKE[c.rarity]).map(p => new THREE.Vector3(...p).divideScalar(255)); fu.uGain.value = shiny ? 1.4 : 2.4; fu.uCover.value = shiny ? 0 : 1;
  group.clear(); group.add(new THREE.Mesh(s.body, materials[2]), front, back);
  // the sleeve: made when the card has one, or later while the card is open
  let slv = null, dress = null;   // dress: the sleeve goes on or bursts, {t: 0..1, out}
  const fit = t => group.scale.setScalar(1 + (SLEEVE_SCALE - 1) * t);
  function setSleeve(k, how, charm = ''){
    ctl.sleeve = k || ''; ctl.charm = charm;
    if (how === 'out' && slv && !still) dress = {t:0, out:true};
    else { slv?.free(); slv = dress = null; fit(k ? 1 : 0); if (k) { slv = makeSleeve(s, o.kit.SLEEVES[k], o.kit.SHAPES, charm); group.add(slv.group); if (how === 'in' && !still) { dress = {t:0}; fit(0); } slv.pose(dress ? 0 : 1); } }
    if (alive) { dirty = true; kick(); }
  }
  function dressStep(dt){
    dress.t = Math.min(1, dress.t + dt / (dress.out ? .55 : 1.1)); const {t, out} = dress; slv.pose(t, out); fit(out ? 1 - t * t * (3 - 2 * t) : Math.min(1, t * 1.8));
    if (t === 1) { dress = null; if (out) { slv.free(); slv = null; } }
    dirty = true;
  }

  /* ---- movement: follows the finger, then a spring with the finger's speed. Draws only while something moves */
  const p = o.pose(), S = {x:p.rx, y:p.ry, tx:p.rx, ty:p.ry, vx:0, vy:0, held:false, at:0};
  let raf = 0, last = 0, drawn = 0, alive = true, dirty = true, living = alive3d, lastX, lastY;
  const backLives = e.pearl || e.sweep || e.rim;   // snow, sparkles… are only on the front
  const kick = () => { if (alive && !raf) { last = 0; raf = requestAnimationFrame(frame); } };
  function step(dt){
    if (S.held) { if (performance.now() - S.at > 80) S.vx = S.vy = 0; return false; }
    const n = Math.max(1, Math.ceil(dt / .008)), h = dt / n;
    for (let i = 0; i < n; i++) {
      S.vx += ((S.tx - S.x) * CONFIG.spring - S.vx * CONFIG.damping) * h; S.vy += ((S.ty - S.y) * CONFIG.spring - S.vy * CONFIG.damping) * h;
      S.x += S.vx * h; S.y += S.vy * h;
    }
    if (Math.abs(S.tx - S.x) + Math.abs(S.ty - S.y) < .03 && Math.abs(S.vx) + Math.abs(S.vy) < .3) { S.x = S.tx; S.y = S.ty; S.vx = S.vy = 0; return false; }
    return true;
  }
  function draw(){
    const L = s.shared, k = v => Math.max(0, Math.min(1, v));   // the light spot moves with the tilt, like --mx / --my
    L.light.value.set(k(.5 + .7 * Math.sin(S.y * RAD)), k(.5 - .9 * Math.sin(S.x * RAD))); L.turn.value = (S.x + S.y) / 14 % 6 + 6;
    dirty = false; group.rotation.set(-S.x * RAD, S.y * RAD, 0, 'XYZ'); slv?.swing(S.vx, S.vy);   // CSS turns x the other way round
    // only the side you can see is drawn
    const facing = Math.cos(S.x * RAD) * Math.cos(S.y * RAD) * camera.position.z; front.visible = facing > z; back.visible = -facing > z;
    living = alive3d && !!(front.visible || backLives);
    renderer.render(scene, camera); if (S.x !== lastX || S.y !== lastY) o.onPose(lastX = S.x, lastY = S.y); ctl.frames++;
  }
  function frame(now){
    raf = 0; if (!alive) return;
    const dt = last ? Math.min(.05, (now - last) / 1000) : 1 / 60, moving = step(dt) || !!dress; last = now; if (dress) dressStep(dt);
    if (alive3d) s.shared.t.value = (s.shared.t.value + dt) % 3600;
    if (moving || dirty || living && now - drawn > 1000 / CONFIG.restFps - 4) { drawn = now; draw(); }
    if (moving || living) raf = requestAnimationFrame(frame);
  }
  let size = '';
  function resize(){
    const w = o.scene.offsetWidth, h = o.scene.offsetHeight; if (!w || !h) return;
    const key = [w, h, devicePixelRatio].join(); if (key === size) return; size = key;
    const cw = Math.round(w * (1 + MARGIN * 2)), ch = Math.round(h * (1 + MARGIN * 2)), d = CSS_PERSPECTIVE / w;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(cw, ch, false);
    canvas.style.cssText = `width:${cw}px;height:${ch}px;left:${(w - cw) / 2}px;top:${(h - ch) / 2}px`;
    camera.fov = 2 * Math.atan(ch / w / 2 / d) / RAD; camera.aspect = cw / ch; camera.position.z = d; camera.updateProjectionMatrix();
    s.shared.px.value = Math.max(1, renderer.getPixelRatio() * .62); dirty = true; kick();
  }
  const watch = new ResizeObserver(resize);
  const ctl = {
    frames:0, state:S, effects:e, alive:alive3d, get idle(){ return !raf; },
    // rx, ry in degrees. held: a finger is on the card
    pose(rx, ry, held){
      if (held) {
        const now = performance.now(), dt = Math.max(8, now - S.at) / 1000;
        if (S.held) { const k = .45, cap = v => Math.max(-CONFIG.maxSpin, Math.min(CONFIG.maxSpin, v)); S.vx += (cap((rx - S.x) / dt) - S.vx) * k; S.vy += (cap((ry - S.y) / dt) - S.vy) * k; } else S.vx = S.vy = 0;
        S.at = now; S.x = rx; S.y = ry;
      }
      S.held = held; S.tx = rx; S.ty = ry; dirty = true; kick();
    },
    setSleeve, sleeve:'', charm:'',
    // a changed look without painting again: strengths, materials that were already there, finish
    tune(next){ look = next; Object.assign(e, effectsOf(c, o.kit, look)); retune.forEach(f => f()); dirty = true; kick(); },
    // degrees the card would still travel when let go now
    fling(){ return S.held && performance.now() - S.at < 80 ? S.vy * CONFIG.inertia : 0; },
    lost(){ o.onLost(); },
    // for the workshop: which place of the card is under the pointer (in cqw), and a picture of the card as it is now
    pick(x, y){
      const r = canvas.getBoundingClientRect(), ray = new THREE.Raycaster(), isBack = !front.visible; group.updateMatrixWorld(true); ray.setFromCamera(new THREE.Vector2((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2), camera);
      const hit = ray.intersectObject(isBack ? back : front, false)[0]; return hit ? {back:isBack, x:hit.uv.x * 100, y:(1 - hit.uv.y) * 140, areas:zones[isBack ? 1 : 0]} : null;
    },
    snap(type = 'image/png'){ draw(); return canvas.toDataURL(type, .85); },
    unmount(){
      if (!alive) return; alive = false; if (current === ctl) current = null;
      cancelAnimationFrame(raf); watch.disconnect(); canvas.remove(); slv?.free(); group.clear(); group.scale.setScalar(1); free(); renderer.renderLists.dispose();
    },
    info:() => ({...renderer.info.memory, programs:renderer.info.programs.length})
  };
  current = ctl; if (o.sleeve) setSleeve(o.sleeve, '', o.charm);
  const q = o.pose(); S.x = S.tx = q.rx; S.y = S.ty = q.ry;   // the finger may have moved while the pictures were painted
  resize(); draw();
  if (o.quiet) canvas.style.transition = 'none'; canvas.style.opacity = o.quiet ? 1 : 0; o.scene.append(canvas);
  requestAnimationFrame(() => { if (!alive) return; draw(); canvas.style.opacity = 1; o.onReady(); if (!o.quiet && !S.held && !matchMedia('(prefers-reduced-motion:reduce)').matches) { S.vy += CONFIG.hello; S.vx -= CONFIG.hello * .3; } kick(); });
  watch.observe(o.scene);
  return ctl;
}
export const debug = () => stage && {info:stage.renderer.info, contextLost:stage.renderer.getContext().isContextLost(), lose:() => stage.renderer.forceContextLoss()};

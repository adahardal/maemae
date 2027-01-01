/* The special series kit as a real 3D box, like a souvenir package: a flat cardboard box with foil print and round stickers.
   Drag turns it, a tap opens it: it shakes, the lid folds back, the sleeve and the closed card rise out of the light and
   land exactly on their places on the kit screen (index.html, "special series kits").
   Uses the stage (renderer, studio light) of card3d.js: there is only ever one WebGLRenderer. */
import * as THREE from 'three';
import { getStage } from './card3d.js?v=13';
import { makeSleeve, puffCharm } from './card3d-sleeve.js?v=13';

const W = 1.1, D = .5, H = .25, T = .012, SEAM = H / 2;   // in card widths; same proportions as KIT_BOX in index.html

/* the light that comes out of the box, on a plane that faces you */
const RAYS = `uniform vec3 uC; uniform float uA, uT; varying vec2 vU; void main(){ vec2 p = vec2((vU.x - .5) * 2., vU.y); float l = length(p * vec2(.85, 1.)), a = atan(p.x, p.y + .12), r = .55 + .28 * sin(a * 13. + uT * .9) + .17 * sin(a * 23. - uT * 1.3), g = pow(max(0., 1. - l), 1.6) * smoothstep(1.35, .2, abs(a)) * (.4 + r); vec3 c = mix(uC, vec3(1.), pow(max(0., 1. - l * 1.7), 2.)) * g * uA; gl_FragColor = vec4(min(c, 1.), clamp(max(c.r, max(c.g, c.b)), 0., 1.) * .85); }`;
const SPARK = `attribute vec4 aV; attribute vec3 aC; uniform float uAge, uPx; varying vec4 vC; void main(){ float t = max(0., uAge - aV.w * .35), k = clamp(1. - t / (.9 + aV.w), 0., 1.); vec3 p = position + aV.xyz * (1. - exp(-t * 1.9)) - vec3(0., t * t * .28, 0.); vC = vec4(aC, 1.) * k * step(.001, t); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); gl_PointSize = uPx * (.5 + aV.w) * (.5 + k) / gl_Position.w; }`;

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), span = (t, a, b) => clamp((t - a) / (b - a)), soft = t => t * t * (3 - 2 * t), out = t => 1 - Math.pow(1 - t, 3), back = t => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2);

/* o: {host, scene (its width = 1 card width), kit {art, box, glow}, shapes, sleeve, charm, faces {top, front, end: {color, mask}}, card (canvas), places() → [sleeve, card, charm] rects, alive(), onTap(), onOpen(), done()} */
export async function openBox(o){
  const s = await getStage(); if (!o.alive()) return null;
  const {renderer, canvas, shared} = s, trash = [], keep = x => (trash.push(x), x), K = o.kit, rgb = h => { const n = parseInt(h.slice(1), 16); return new THREE.Vector3(n >> 16, n >> 8 & 255, n & 255).divideScalar(255); };
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(20, 1, .3, 30), box = new THREE.Group(); scene.environment = s.env.texture; scene.environmentIntensity = .9; scene.add(box);
  const time = {value:0}, picture = (cv, colour) => { const t = keep(new THREE.CanvasTexture(cv)); t.anisotropy = 8; if (colour) t.colorSpace = THREE.SRGBColorSpace; return t; };
  // printed cardboard: the mask says where the foil is (red rainbow, green rough, blue metal, as on the cards)
  const print = (f, glow) => { const map = picture(f.color, true), mask = picture(f.mask); return keep(new THREE.MeshPhysicalMaterial({map, emissive:0xffffff, emissiveMap:map, emissiveIntensity:glow, envMapIntensity:1.7, roughness:1, metalness:1, roughnessMap:mask, metalnessMap:mask, iridescence:1, iridescenceMap:mask, iridescenceIOR:1.7, iridescenceThicknessMinimum:260, iridescenceThicknessMaximum:520, clearcoat:.55, clearcoatRoughness:.16})); };
  const plain = (color, glow = .3) => keep(new THREE.MeshPhysicalMaterial({color, emissive:color, emissiveIntensity:glow, roughness:.55, side:THREE.DoubleSide}));
  const top = print(o.faces.top, .72), front = print(o.faces.front, .3), end = print(o.faces.end, .3), inner = plain(new THREE.Color(K.box[0]).lerp(new THREE.Color('#fff'), .28)), cut = plain(new THREE.Color(K.box[0]).lerp(new THREE.Color('#fff'), .35));
  const wall = (w, h, d, x, y, z, at, m, to = box) => { const list = Array(6).fill(cut); for (const [i, k] of at) list[i] = k; const e = new THREE.Mesh(keep(new THREE.BoxGeometry(w, h, d)), list); e.position.set(x, y, z); to.add(e); return e; };   // sides: 0 right, 1 left, 2 top, 3 bottom, 4 front, 5 back
  wall(W, H, T, 0, 0, D / 2 - T / 2, [[4, front], [5, inner]]); wall(W, H, T, 0, 0, -D / 2 + T / 2, [[5, front], [4, inner]]);
  wall(T, H, D - T * 2, W / 2 - T / 2, 0, 0, [[0, end], [1, inner]]); wall(T, H, D - T * 2, -W / 2 + T / 2, 0, 0, [[1, end], [0, inner]]);
  wall(W, T, D, 0, -H / 2 + T / 2, 0, [[3, plain(K.box[2])], [2, inner]]);
  const lightIn = keep(new THREE.MeshBasicMaterial({color:0xffffff, toneMapped:false})), inside = new THREE.Mesh(keep(new THREE.PlaneGeometry(W - T * 2, D - T * 2)), lightIn); inside.position.y = -H / 2 + .07; inside.rotation.x = -Math.PI / 2; box.add(inside);
  // the lid folds around its back edge; a tuck flap hangs on its front edge, two dust flaps lie under it
  const lid = new THREE.Group(), tuck = new THREE.Group(), dust = [-1, 1].map(k => { const g = new THREE.Group(); g.position.set(k * (W / 2 - T), SEAM - T * 1.6, 0); box.add(g); wall(.2, T * .6, D - .05, -k * .1, 0, 0, [[2, inner], [3, inner]], 0, g); return g; });
  lid.position.set(0, SEAM, -D / 2); box.add(lid); wall(W, T, D, 0, 0, D / 2, [[2, top], [3, inner]], 0, lid);
  tuck.position.set(0, -T / 2, D - T * 2.6); lid.add(tuck); wall(W - .06, .15, T * .6, 0, -.075, -T * .5, [[4, inner], [5, inner]], 0, tuck);

  // what is inside
  const sleeve = makeSleeve(s, o.sleeve, o.shapes), card = new THREE.Group(), cardMap = keep(new THREE.CanvasTexture(o.card)); cardMap.colorSpace = THREE.SRGBColorSpace; cardMap.anisotropy = 8; sleeve.pose(1);
  const paper = keep(new THREE.MeshPhysicalMaterial({map:cardMap, emissive:0xffffff, emissiveMap:cardMap, emissiveIntensity:.45, metalness:.35, roughness:.25, iridescence:1, iridescenceIOR:1.6, clearcoat:1, clearcoatRoughness:.08}));
  for (const k of [0, 1]) { const m = new THREE.Mesh(s.face, paper); m.position.z = k ? -.006 : .006; m.rotation.y = k * Math.PI; card.add(m); }
  const charm = puffCharm(o.charm, o.shapes, keep), loot = [sleeve.group, card, charm]; loot.forEach(g => { g.visible = false; scene.add(g); });
  // light and sparks
  const add = {transparent:true, depthWrite:false, premultipliedAlpha:true, blending:THREE.CustomBlending, blendSrc:THREE.OneFactor, blendDst:THREE.OneMinusSrcAlphaFactor}, glow = rgb(K.glow);
  const rays = new THREE.Mesh(keep(new THREE.PlaneGeometry(2.6, 1.5).translate(0, .75, 0)), keep(new THREE.ShaderMaterial({...add, uniforms:{uC:{value:glow}, uA:{value:0}, uT:time}, vertexShader:'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader:RAYS}))); scene.add(rays);
  const N = 170, P = [], V = [], C = [], tones = [...K.art.map(rgb), glow, new THREE.Vector3(1, 1, 1)];
  for (let i = 0; i < N; i++) { const a = Math.random() * 6.283, k = Math.random(), c = tones[i % tones.length]; P.push((Math.random() - .5) * W * .8, SEAM, (Math.random() - .5) * D * .7); V.push(Math.cos(a) * .55 * k, .5 + Math.random() * 1.05, Math.sin(a) * .5 * k, Math.random()); C.push(c.x, c.y, c.z); }
  const sg = keep(new THREE.BufferGeometry()); sg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); sg.setAttribute('aV', new THREE.Float32BufferAttribute(V, 4)); sg.setAttribute('aC', new THREE.Float32BufferAttribute(C, 3));
  const sparks = new THREE.Points(sg, keep(new THREE.ShaderMaterial({...add, uniforms:{uAge:{value:0}, uPx:{value:30}}, vertexShader:SPARK, fragmentShader:'varying vec4 vC; void main(){ vec2 p = abs(gl_PointCoord - .5); if (p.x + p.y > .5) discard; gl_FragColor = vC; }'}))); sparks.frustumCulled = false; sparks.visible = false; box.add(sparks);

  // ---- movement
  const S = {t:0, open:-1, rx:0, ry:0, vy:0, hold:null}; let raf = 0, last = 0, alive = true, opened = false, unit = 300, w = 0, h = 0, mid = [0, 0], fading = false;
  function size(){
    const cw = o.host.clientWidth, ch = o.host.clientHeight, a = o.host.getBoundingClientRect(), r = o.scene.getBoundingClientRect(); if (!cw || !ch) return;
    unit = r.width; mid = [(r.left + r.width / 2 - a.left - cw / 2) / unit, (ch / 2 - (r.top + r.height / 2 - a.top)) / unit];
    if (cw === w && ch === h) return; w = cw; h = ch; const d = 1100 / unit;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, h, false); canvas.style.cssText = `position:absolute;left:0;top:0;width:${w}px;height:${h}px;z-index:2;pointer-events:auto;touch-action:none;cursor:grab`;
    camera.fov = 2 * Math.atan(h / unit / 2 / d) * 180 / Math.PI; camera.aspect = w / h; camera.position.z = d; camera.updateProjectionMatrix(); sparks.material.uniforms.uPx.value = unit * renderer.getPixelRatio() * .1;
  }
  const spot = r => { const a = o.host.getBoundingClientRect(); return [(r.left + r.width / 2 - a.left - w / 2) / unit, (h / 2 - (r.top + r.height / 2 - a.top)) / unit, r.width / unit]; };
  function step(dt){
    S.t += dt; time.value = S.t; const T = S.open < 0 ? -1 : S.open += dt, t = Math.max(0, T);
    if (!S.hold) { S.ry += S.vy * dt; S.vy *= Math.exp(-dt * 2.6); const home = Math.round(S.ry / (Math.PI * 2)) * Math.PI * 2, pull = T >= 0 ? 7 : Math.abs(S.vy) < 2 ? 1.6 : 0; S.ry += (home - S.ry) * Math.min(1, dt * pull); S.rx -= S.rx * Math.min(1, dt * 3); }
    const inn = back(span(S.t, 0, .8)), calm = T < 0 ? 1 : 1 - span(t, 0, .3), charge = span(t, 0, .6) * (1 - span(t, .6, .8)), leave = span(t, 1.75, 2.5), lit = span(t, .55, .95) * (1 - span(t, 1.9, 2.6));
    box.position.set(mid[0] + Math.sin(t * 83) * .014 * charge, mid[1] - .02 - (1 - inn) * 1.5 - leave * leave * 2.4 + Math.sin(S.t * 1.5) * .014 * calm - .22 * soft(span(t, .5, 1.2)), -.1); box.scale.setScalar(.88 + .04 * charge);
    box.rotation.set(.62 + S.rx - .1 * soft(span(t, .3, 1)), -.5 * (.3 + .7 * calm) + S.ry + .12 * Math.sin(S.t * .8) * calm + (1 - inn) * -5, Math.sin(t * 71) * .03 * charge + leave * .2);
    const up = span(t, .55, 1.15), lift = up ? back(up) : 0; lid.rotation.x = -1.95 * lift - .07 * charge * (.5 + .5 * Math.sin(t * 60)); tuck.rotation.x = (T < 0 ? 0 : .16 * span(t, 0, .1) * (1 - up)) - .9 * soft(up); dust.forEach((g, i) => { g.rotation.z = (i ? -1 : 1) * 2.1 * soft(span(t, .72, 1.15)); });
    lightIn.color.setRGB(glow.x, glow.y, glow.z).lerp(new THREE.Color(1, 1, 1), .55 + .3 * lit);
    rays.position.set(box.position.x, box.position.y + .03, box.position.z - .05); rays.material.uniforms.uA.value = 1.25 * lit + .0; rays.visible = lit > .01;
    if (!opened && t > .6) { opened = true; sparks.visible = true; o.onOpen(); } if (opened) sparks.material.uniforms.uAge.value = t - .6;
    // sleeve, card and charm: out of the box together, then each to its own place
    const rise = out(span(t, .8, 1.6)), go = soft(span(t, 1.6, 2.45)), show = t > .8; loot.forEach(g => { g.visible = show; });
    if (show) o.places().forEach((r, i) => {
      const [x, y, k] = spot(r), g = loot[i], side = [-1, 1, 0][i], full = [k / 1.09, k, k / 2.3][i], small = i === 2 ? .3 : 1, x0 = box.position.x + .1 * side * rise, y0 = box.position.y + leave * leave * 2.4 + .02 + rise * (i === 2 ? .3 : .66), flat = 1 - soft(span(t, .8, 1.35));
      g.position.set(x0 + (x - x0) * go, y0 + (y - y0) * go, -.1 + [-.03, .03, .3][i] * (1 - go) + .1 * go + .3 * soft(span(t, 1.25, 1.6)) * (1 - go)); g.scale.setScalar((.3 + .28 * rise) * small * (1 - go) + full * go);
      g.rotation.set(-1 * flat, (1 - go) * -.35 * side * rise + (i ? 1 : -1) * Math.PI * 2 * soft(span(t, 1.2, 2.4)), (1 - go) * -.12 * side * rise);
    });
    if (t > 2.6 && !fading) { fading = true; canvas.style.pointerEvents = 'none'; canvas.style.opacity = 0; o.done(); setTimeout(destroy, 260); }   // the real page elements are underneath now
  }
  function frame(now){ if (!alive) return; raf = requestAnimationFrame(frame); if (s.dead) return finish(); size(); step(Math.min(.04, last ? (now - last) / 1000 : .016)); last = now; if (alive) renderer.render(scene, camera); }
  function finish(){ if (!fading) { fading = true; o.done(); } destroy(); }
  function destroy(){
    if (!alive) return; alive = false; cancelAnimationFrame(raf); canvas.onpointerdown = canvas.onpointermove = canvas.onpointerup = canvas.onpointercancel = null; if (!s.dead) { canvas.remove(); canvas.style.cssText = ''; }
    sleeve.free(); trash.forEach(x => x.dispose()); renderer.renderLists.dispose();
  }
  function tap(){ if (S.open >= 0) return; S.open = 0; S.vy = 0; o.onTap(); }
  canvas.onpointerdown = e => { if (S.open >= 0) return; S.hold = {x:e.clientX, y:e.clientY, x0:e.clientX, y0:e.clientY, at:e.timeStamp, id:e.pointerId}; S.vy = 0; canvas.setPointerCapture(e.pointerId); };
  canvas.onpointermove = e => { const q = S.hold; if (!q || q.id !== e.pointerId) return; const dx = e.clientX - q.x, dt = Math.max(8, e.timeStamp - q.at) / 1000; if (Math.hypot(e.clientX - q.x0, e.clientY - q.y0) > 7) q.moved = true; S.ry += dx * .011; S.rx = clamp(S.rx + (e.clientY - q.y) * .007, -.7, .8); S.vy = clamp(dx * .011 / dt, -12, 12); Object.assign(q, {x:e.clientX, y:e.clientY, at:e.timeStamp}); };
  canvas.onpointerup = canvas.onpointercancel = e => { const q = S.hold; S.hold = null; if (e.type === 'pointerup' && q && !q.moved) tap(); };
  size(); step(0); canvas.style.opacity = 1; o.host.append(canvas); raf = requestAnimationFrame(frame);
  return {S, tap, destroy};
}

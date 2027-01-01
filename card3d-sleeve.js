/* A real 3D sleeve around the card: two clear plastic sheets with a welded, coloured border, a thumb notch, and puffy charms.
   What each sleeve looks like is SLEEVES in index.html; the outlines of the charms are SHAPES there. */
import * as THREE from 'three';

const W = 1.09, H = 1.49, R = .062, Z = .021, BOW = .16;
export const SLEEVE_SCALE = .92;   // card and sleeve together take the place of the bare card; same number as in the CSS

const VERT = `attribute vec3 aN; varying vec2 vP; varying vec3 vW, vN; void main(){ vP = position.xy; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = mat3(modelMatrix) * aN; gl_Position = projectionMatrix * viewMatrix * w; }`;
const FRAG = `uniform samplerCube uEnv; uniform vec3 uA, uB, uTint; uniform vec2 fxL; uniform float uCover, uHolo, uMetal, uFade, uSweep, uNotch, uRim; varying vec2 vP; varying vec3 vW, vN;
float box(vec2 p, vec2 h, float r){ vec2 q = abs(p) - h + r; return min(max(q.x, q.y), 0.) + length(max(q, 0.)) - r; }
vec3 rainbow(float t){ vec3 c = .5 + .5 * cos(6.2832 * (t + vec3(0., .33, .67))); return c; }
void main(){
  float d = -box(vP, vec2(${W / 2}, ${H / 2}), ${R}), notch = length(vP - vec2(0., ${(H / 2 + .012).toFixed(3)})) - .078;
  if (uNotch > .5 && notch < 0.) discard;
  float px = max(fwidth(d), .0005), cover = uRim > .5 ? 1. : clamp(d / px + .5, 0., 1.); if (cover <= 0.) discard;
  float out_ = box(vP, vec2(.5, .7), .05), band = max(uRim, smoothstep(-.004, .003, out_)), weld = smoothstep(.006, .010, d) * smoothstep(.017, .013, d) * (1. - uRim), lip = smoothstep(.006, .0, min(d, uNotch > .5 ? notch : 1.)) * (1. - uRim);
  vec3 N = normalize(vN), V = normalize(cameraPosition - vW); if (dot(N, V) < 0.) N = -N;
  N = normalize(N + vec3(cos(vP.y * 8. + sin(vP.x * 6.)), sin(vP.x * 9. + vP.y * 5.), 0.) * (.012 + .03 * band) + vec3(sign(vP.x) * smoothstep(${(W / 2 - .03).toFixed(3)}, ${W / 2}, abs(vP.x)), sign(vP.y) * smoothstep(${(H / 2 - .03).toFixed(3)}, ${H / 2}, abs(vP.y)), 0.) * .5 * (1. - uRim));   // thin plastic is never quite flat and curls at the edge
  vec3 Q = reflect(-V, N), sky = textureLod(uEnv, Q, mix(1.5, 3., band)).rgb; float f = .045 + .955 * pow(1. - max(dot(N, V), 0.), 5.);
  vec3 shine = max(vec3(0.), sky * f * 1.3 - mix(.075, .035, band)); shine = pow(shine / (1. + shine), vec3(.75)) * mix(uNotch > .5 ? .42 : .18, 1., band);   // over the card only a thin streak, so everything on it can be read
  float t = clamp((vP.x * .5 + vP.y) / ${H} + .5, 0., 1.);
  vec3 c = mix(uB, uA, smoothstep(.1, .9, t + .18 * sin(vP.x * 7. + fxL.x * 3.))); float a = uCover * band;
  if (uMetal > 0.) { float b = .5 + .3 * sin(dot(vP, vec2(9., 7.)) + fxL.x * 9. - fxL.y * 6.) + .2 * sin(dot(vP, vec2(23., 16.)) + fxL.x * 17.); c *= mix(.72, 1.22, b); shine += band * uA * pow(max(0., b), 5.) * .5; }
  c += (rainbow(dot(vP, vec2(1.1, .8)) - fxL.x * 1.7 + fxL.y) - .5) * .4 * uHolo * band;
  a = max(a, .03 * (1. - band)); c = mix(uTint, c, band);
  a += (1. - a) * max(weld * .35, lip * .5); c = mix(c, c * .6 + .5, max(weld * .7, lip));
  vec3 holo = rainbow(dot(vP, vec2(.9, .7)) + fxL.x * 1.4) * uHolo * .07 * (1. - band);
  float sweep = smoothstep(.16, 0., abs((vP.x * .45 + vP.y) / 1.9 + .5 - uSweep * 1.6 + .3));
  gl_FragColor = vec4(min(c, 1.) * a + shine + holo + sweep * .5, a) * uFade * cover;
}`;

/* the sheet: flat, but its normals bow, so streaks of light travel over it */
function sheet(){
  const g = new THREE.PlaneGeometry(W, H, 12, 16), p = g.attributes.position, n = [], v = new THREE.Vector3();
  // corners: push the outer points in to the rounded outline; the shader draws the exact edge
  for (let i = 0; i < p.count; i++) { v.set(p.getX(i) / (W / 2) * BOW, p.getY(i) / (H / 2) * BOW * 1.2, 1).normalize(); n.push(v.x, v.y, v.z); }
  g.setAttribute('aN', new THREE.Float32BufferAttribute(n, 3)); return g;
}
/* the glued edge between the two sheets */
function rim(){
  const pts = [], nor = [], add = (cx, cy, a0) => { for (let i = 0; i <= 8; i++) { const a = a0 + i / 8 * Math.PI / 2; pts.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R]); nor.push([Math.cos(a), Math.sin(a)]); } };
  add(W / 2 - R, H / 2 - R, 0); add(-W / 2 + R, H / 2 - R, Math.PI / 2); add(-W / 2 + R, -H / 2 + R, Math.PI); add(W / 2 - R, -H / 2 + R, Math.PI * 1.5);
  const pos = [], n = [], ix = [];
  for (let i = 0; i <= pts.length; i++) { const k = i % pts.length; for (const z of [Z, -Z]) { pos.push(...pts[k], z); n.push(...nor[k], 0); } if (i < pts.length) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } }
  const g = new THREE.BufferGeometry(); g.setIndex(ix); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aN', new THREE.Float32BufferAttribute(n, 3)); return g;
}
/* blows an outline up like a balloon: every ring is a smaller copy that sits higher */
export function balloon(points, depth){
  let cx = 0, cy = 0, area = 0; points.forEach(([x, y], i) => { const [u, v] = points[(i + 1) % points.length], k = x * v - u * y; area += k; cx += (x + u) * k; cy += (y + v) * k; }); cx /= area * 3; cy /= area * 3;
  const list = area > 0 ? points : [...points].reverse(), n = list.length, K = 7, pos = [], ix = [];
  for (let k = -K; k <= K; k++) { const a = k / K * Math.PI / 2, s = Math.pow(Math.cos(a), .55), z = Math.sin(a) * depth; for (const [x, y] of list) pos.push(cx + (x - cx) * s, cy + (y - cy) * s, z); }
  for (let k = 0; k < K * 2; k++) for (let i = 0; i < n; i++) { const a = k * n + i, b = k * n + (i + 1) % n; ix.push(a, b, a + n, b, b + n, a + n); }
  const g = new THREE.BufferGeometry(); g.setIndex(ix); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}
function crystal(){
  const g = new THREE.LatheGeometry([[0, -1], [.36, -.55], [.36, .5], [0, 1]].map(p => new THREE.Vector2(...p)), 6).toNonIndexed(); g.computeVertexNormals(); return g;   // flat facets
}

/* a charm of a special series (CHARM_ART in index.html): its shape blown up; about 2 wide */
export function puffCharm(c, shapes, keep){
  const g = new THREE.Group(), paints = new Map(), paint = (color, metal) => { const key = color + metal; if (!paints.has(key)) paints.set(key, keep(new THREE.MeshPhysicalMaterial({color, emissive:color, emissiveIntensity:metal ? .16 : .3, roughness:metal ? .16 : .24, metalness:metal ? 1 : .04, clearcoat:1, clearcoatRoughness:.06}))); return paints.get(key); };
  for (const q of shapes[c.shape]) { const m = new THREE.Mesh(keep(q.ring ? new THREE.TorusGeometry(.98, .07, 10, 48) : balloon(q.p, q.d)), paint(q.col || (q.c ? c.b : c.a), !q.col && (q.ring || c.kind === 'metal'))); if (q.ring) { m.position.y = -.05; m.rotation.set(-1.25, .12, 0); } g.add(m); }
  return g;
}
/* a charm on a ring in the corner of a sleeve with look.slot; the place is the same as in the CSS (SLOT in index.html) */
const SLOT = [.455, -.7];
function hanging(emoji, keep, s, shapes){   // emoji: text, or an entry of CHARM_ART
  const g = new THREE.Group(), gold = keep(new THREE.MeshPhysicalMaterial({color:'#ffe3a0', metalness:1, roughness:.15, clearcoat:1})), ring = (r, x, y, turn) => { const m = new THREE.Mesh(keep(new THREE.TorusGeometry(r, r * .2, 8, 28)), gold); m.position.set(x, y, 0); m.rotation.y = turn; return m; };
  g.position.set(SLOT[0], SLOT[1], 0); const eye = ring(.03, 0, 0, 0); g.add(eye); const drop = new THREE.Group(); g.add(drop);
  if (emoji?.shape) { const c = puffCharm(emoji, shapes, keep); c.scale.setScalar(.098); c.position.y = -.135; drop.add(c, ring(.018, 0, -.036, 1.2)); }
  else if (emoji) {
    const n = 192, cv = document.createElement('canvas'), ink = document.createElement('canvas'); cv.width = cv.height = ink.width = ink.height = n; const x = cv.getContext('2d'), i = ink.getContext('2d');
    for (const c of [x, i]) { c.font = `${n * .62}px serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; } i.fillText(emoji, n / 2, n * .54); i.globalCompositeOperation = 'source-in'; i.fillStyle = '#fff'; i.fillRect(0, 0, n, n);
    for (let a = 0; a < 20; a++) x.drawImage(ink, Math.cos(a / 20 * 6.283) * n * .05, Math.sin(a / 20 * 6.283) * n * .05);   // white edge, like a printed plastic charm
    x.fillStyle = '#000'; x.fillText(emoji, n / 2, n * .54);
    const map = keep(new THREE.CanvasTexture(cv)); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
    const face = keep(new THREE.MeshPhysicalMaterial({map, emissive:0xffffff, emissiveMap:map, emissiveIntensity:.55, roughness:.3, clearcoat:1, clearcoatRoughness:.05, alphaTest:.5})), white = keep(new THREE.MeshPhysicalMaterial({color:'#fff', map, emissive:0xffffff, emissiveIntensity:.3, alphaTest:.5, side:THREE.DoubleSide})), pane = keep(new THREE.PlaneGeometry(.19, .19));
    for (const [z, m, turn] of [[.009, face, 0], [-.009, face, Math.PI], [0, white, 0], [.0045, white, 0], [-.0045, white, 0]]) { const p = new THREE.Mesh(pane, m); p.position.set(0, -.115, z); p.rotation.y = turn; drop.add(p); }
    drop.add(ring(.018, 0, -.036, 1.2));
  }
  return {group:g, drop};
}

export function makeSleeve(s, look, shapes, charm = ''){
  const group = new THREE.Group(), trash = [], charms = [], keep = x => (trash.push(x), x), rgb = h => { const n = parseInt(h.slice(1), 16); return new THREE.Vector3(n >> 16, n >> 8 & 255, n & 255).divideScalar(255); };
  const shared = {uEnv:{value:s.env.texture}, fxL:s.shared.light, uA:{value:rgb(look.edge[0])}, uB:{value:rgb(look.edge[1])}, uTint:{value:rgb(look.tint)}, uCover:{value:look.alpha}, uHolo:{value:look.holo || 0}, uMetal:{value:look.metal || 0}, uFade:{value:1}, uSweep:{value:-1}};
  const film = (notch, edge) => keep(new THREE.ShaderMaterial({vertexShader:VERT, fragmentShader:FRAG, transparent:true, depthWrite:false, premultipliedAlpha:true, side:edge ? THREE.DoubleSide : THREE.FrontSide,
    blending:THREE.CustomBlending, blendSrc:THREE.OneFactor, blendDst:THREE.OneMinusSrcAlphaFactor, uniforms:{...shared, uNotch:{value:notch}, uRim:{value:edge}}}));
  const pane = keep(sheet()), front = new THREE.Mesh(pane, film(1, 0)), back = new THREE.Mesh(pane, film(0, 0)), edge = new THREE.Mesh(keep(rim()), film(0, 1));
  front.position.z = Z; back.position.z = -Z; back.rotation.y = Math.PI; edge.renderOrder = 5; front.renderOrder = back.renderOrder = 6;
  group.add(front, back, edge);
  const paints = new Map(), paint = (color, kind) => { const key = color + kind; if (!paints.has(key)) paints.set(key, keep(new THREE.MeshPhysicalMaterial({color, emissive:color, emissiveIntensity:kind === 'gem' ? .3 : kind === 'metal' ? .12 : .2, roughness:kind === 'metal' ? .18 : kind === 'gem' ? .06 : .32, metalness:kind === 'metal' ? 1 : kind === 'gem' ? .55 : .05, clearcoat:1, clearcoatRoughness:.08}))); return paints.get(key); };
  const forms = new Map(), form = (key, make) => { if (!forms.has(key)) forms.set(key, keep(make())); return forms.get(key); };
  for (const [name, x, y, size, turn, a, b, kind = ''] of look.orn) {
    const charm = new THREE.Group();
    shapes[name].forEach((q, i) => {
      const m = q.ring ? new THREE.Mesh(form('ring', () => new THREE.TorusGeometry(.98, .085, 10, 48)), paint(b, 'metal'))
        : new THREE.Mesh(form(name + i, () => q.gem ? crystal() : balloon(q.p, q.d)), paint(q.c ? b : a, q.c && kind === 'metal' ? 'gem' : kind));
      if (q.ring) m.rotation.set(1.25, .25, 0);
      charm.add(m);
    });
    charm.scale.setScalar(size); charm.rotation.z = -turn * Math.PI / 180;
    charm.position.set(x, y, 0); charm.userData = {x, y, size}; charms.push(charm); group.add(charm);   // in the middle of the thickness, so both sides show half of it
  }
  const hook = look.slot ? hanging(charm, keep, s, shapes) : null; if (hook) group.add(hook.group);
  return {
    group,
    swing(vx, vy){ if (hook) { hook.drop.rotation.z = Math.max(-.7, Math.min(.7, vy * -.0016)); hook.drop.rotation.x = Math.max(-.6, Math.min(.6, vx * .0016)); } },   // speed of the card in degrees per second
    // t 0..1. in: the sleeve closes around the card and light runs over it. out: it bursts and the charms fly off
    pose(t, out){
      const e = 1 - Math.pow(1 - t, 3), pop = 1 + 1.7 * Math.pow(t - 1, 3) + .7 * Math.pow(t - 1, 2);
      shared.uFade.value = out ? 1 - e : Math.min(1, t * 2.2); shared.uSweep.value = out ? -1 : t < 1 ? t * 1.5 - .3 : -1;
      const k = out ? 1 + .22 * e : 1.2 - .2 * pop; front.scale.set(k, k, 1); back.scale.set(k, k, 1); edge.scale.set(k, k, 1);
      charms.forEach((c, i) => { const {x, y, size} = c.userData, far = out ? 1 + e * .7 : 1, q = out ? 1 - e : Math.max(.001, 1 + 2.2 * Math.pow(Math.min(1, Math.max(0, t * 1.6 - .25 - i * .06)) - 1, 3) + 1.2 * Math.pow(Math.min(1, Math.max(0, t * 1.6 - .25 - i * .06)) - 1, 2)); c.scale.setScalar(size * Math.max(.001, q)); c.position.x = x * far; c.position.y = y * far; });
      hook?.group.scale.setScalar(Math.max(.001, out ? 1 - e : Math.min(1, t * 1.4)));
    },
    free(){ group.removeFromParent(); trash.forEach(x => x.dispose()); }
  };
}

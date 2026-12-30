/* The living effects of the 3D card: everything the CSS card animates, drawn by the 3D engine.
   surface()   - effects in the card itself: sun rays, rainbow, foil lines, light sweep, rim light, clouds, fog, sun, colour-changing shiny cat
   Flakes      - glitter: thousands of tiny mirrors, same formula as paintFlakes in index.html; they flash by angle, not by time
   Particles   - snow, rain, season petals, twinkling stars and sparkles that really float in front of the picture
   Coordinates are in "cqw" like the CSS: the card is 100 wide and 140 tall, y goes down. */
import * as THREE from 'three';
import { MAT_HEAD, MAT_MAIN, PARTS, MATS, matNo, matsOf, matCode } from './card3d-mats.js?v=11';

/* how strong the shiny parts are. A part only gets its effect when the card rolled it (card.fxOff / card.fx) */
/* tone mapping that leaves every printed colour exactly as it is and only lets light brighter than white bleach out softly */
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }',
  'vec3 CustomToneMapping( vec3 color ) { color *= toneMappingExposure; float m = max(color.r, max(color.g, color.b)); return m <= 1. ? color : mix(color / m, vec3(1.), 1. - 1. / (.5 * (m - 1.) + 1.)); }');

export const POWER = {
  holoArt:   {epic:.42, mythic:.4, legendary:.2},     // rainbow over the picture background
  holoFrame: {epic:.42, mythic:.36, legendary:.17},   // rainbow over the frame
  metal:     {epic:.5, mythic:.9, legendary:1},       // dark and bright bands of polished metal
  reflect:   {epic:.05, mythic:.1, legendary:-.18},    // extra studio light on metal
  name:      {epic:1, mythic:1, legendary:1},         // foil letters
  edge:      {mythic:1, legendary:.9},                // mother-of-pearl / gold inner border
  rim:       1.9,                                     // light running around the outside ('glow')
  paper:     {common:.6, uncommon:.55, rare:.5}, paperLam:.45   // paper grain; laminated cards are smoother
};

const SHINY = ['epic', 'mythic', 'legendary'], TOP = ['mythic', 'legendary'];
const LOCAL = 'vec3(q.x / 100. - .5, .7 - q.y / 100., z)';   // cqw → card units

/* which effects a card has: the same rules as the CSS */
export function effectsOf(c, kit, look){
  const shiny = SHINY.includes(c.rarity), top = TOP.includes(c.rarity), on = k => shiny && !kit.fxOff(c, k), w = !kit.noWx && kit.WX[c.weather?.k] ? c.weather.k : '';
  const holo = {common:.1, uncommon:.12, rare:.16}[c.rarity] || 0, own = look?.power || {}, pow = k => own[k] ?? (POWER[k][c.rarity] || 0);
  const e = {
    rays: top && on('art') ? 1 : 0, foil: top && on('art') ? 1 : 0,
    rainbowArt: on('art') ? pow('holoArt') : own.holoArt ?? holo * .8, rainbowFrame: on('frame') ? pow('holoFrame') : own.holoFrame ?? holo,
    metal: pow('metal'), reflect: pow('reflect'), edge: on('edge') ? pow('edge') : 0, name: on('name') ? pow('name') : 0, paper: pow('paper') * (kit.fxOn(c, 'lam') ? POWER.paperLam : 1),
    pearl: c.rarity === 'legendary' && on('frame') ? 1 : 0, sweep: top && on('frame') ? 1 : 0, rim: top && on('glow') ? own.rim ?? POWER.rim : 0, hue: c.shinyCat ? 1 : 0,
    sun: w === 'sun' ? 1 : w === 'partly' ? .8 : 0, cloud: w === 'cloud' ? 1 : w === 'partly' ? .6 : 0, fog: w === 'fog' ? 1 : 0, night: w === 'night' ? 1 : 0, storm: w === 'storm' ? 1 : 0,
    stars: top && on('art') ? 45 : 0, sparkle: top && on('art') ? 30 : c.rarity === 'rare' || on('art') && c.rarity === 'epic' ? 26 : 0,
    floaters: top && on('art') || c.gift || c.magic || c.shinyCat ? 11 : 0,
    season: !kit.noSeason && kit.SEASON_EMOJI[c.season] ? 16 : 0, snow: w === 'snow' ? 70 : 0, rain: w === 'rain' ? 80 : w === 'storm' ? 110 : 0,
    flakesFrame: on('frame') || kit.fxOn(c, 'glitter'), flakesArt: on('art')
  };
  Object.assign(e, look?.fx);   // a special series decides for itself
  // anything that moves by itself? Otherwise the card is only drawn while it is touched
  e.alive = ['rays', 'pearl', 'sweep', 'rim', 'hue', 'sun', 'cloud', 'fog', 'storm', 'stars', 'sparkle', 'floaters', 'season', 'snow', 'rain'].some(k => e[k]);
  return e;
}

/* ---------- effects in the surface: added to Three's physical material ---------- */
const SURFACE = `
uniform sampler2D fxZone; uniform float fxT; uniform vec2 fxL; uniform vec4 fxWin, fxWf, fxPl, fxA, fxB, fxC; uniform vec3 fxRay, fxRimC; uniform float fxHue, fxStorm, fxOn, fxGold, fxShiny; uniform vec4 fxD; uniform vec3 fxHoloC; float fxInk = 0., fxEdge = 0.;`;
export const TOOLS = `
vec3 fxRainbow(float t){ return .62 + .38 * cos(6.2832 * (t + vec3(0., .33, .67))); }
float fxHash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float fxNoise(vec2 p){ vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f);
  return mix(mix(fxHash(i), fxHash(i + vec2(1., 0.)), f.x), mix(fxHash(i + vec2(0., 1.)), fxHash(i + 1.), f.x), f.y); }
float fxClouds(vec2 p){ return fxNoise(p) * .6 + fxNoise(p * 2.3 + 7.) * .3 + fxNoise(p * 5.1 + 3.) * .1; }
float fxIn(vec4 r, vec2 p){ vec2 a = step(r.xy, p) * step(p, r.xy + r.zw); return a.x * a.y; }
vec3 fxHolo(float t){ vec3 c = .5 + .5 * cos(6.2832 * (t + vec3(0., .33, .67))); return c * c * 1.25; }   // clearer colours, for the foil cards
vec3 fxPearl(float t){ return .5 + .5 * cos(6.2832 * (t + vec3(0., .36, .62))); }
float fxBox(vec4 r, vec2 p){ vec2 e = abs(p - r.xy - r.zw * .5) - r.zw * .5; return -max(e.x, e.y); }   // how far inside a box
float fxBands(float t){ return .5 + .28 * sin(t) + .16 * sin(t * 2.3 + 1.1) + .06 * sin(t * 5.1 + .4); }   // what a room looks like in polished metal
float fxGrain(vec2 p){ return fxNoise(p * 2.1) * .5 + fxNoise(p * vec2(.9, 4.2) + 9.) * .25 + fxNoise(p.yx * vec2(1.1, 4.6) + 31.) * .25; }   // pulp and short fibres
vec3 fxTurnHue(vec3 c, float a){ const vec3 k = vec3(.57735); return c * cos(a) + cross(k, c) * sin(a) + k * dot(k, c) * (1. - cos(a)); }`;
const SURFACE_END = `
#ifdef FX_LOOK
${MAT_HEAD}
MAT_CODE
#endif
`;
const SURFACE_MAIN = `
if (fxD.w > 0.) {                                                         // paper: tiny bumps that catch the light, and a little tone
  vec2 g = vec2(vMapUv.x * 100., (1. - vMapUv.y) * 140.); float h = fxGrain(g);
  vec2 d = vec2(fxGrain(g + vec2(.22, 0.)) - h, fxGrain(g + vec2(0., .22)) - h);
  normal = normalize(normal + vec3(-d.x, d.y, 0.) * .5 * fxD.w);
  float tone = 1. + ((h - .5) * .16 - (d.x + d.y) * .14) * fxD.w; diffuseColor.rgb *= tone; totalEmissiveRadiance *= tone;
}
if (fxOn > .5) {
  vec2 p = vec2(vMapUv.x * 100., (1. - vMapUv.y) * 140.), w = (p - fxWin.xy) / fxWin.zw, L = fxL * vec2(100., 140.);
  vec3 z = texture2D(fxZone, vMapUv).rgb; vec3 add = vec3(0.);
  float frame = (1. - fxIn(fxWf, p)) * (1. - fxIn(fxPl, p)), inWin = fxIn(fxWin, p), near = length((p - fxWin.xy) / fxWin.zw - fxL);
  float fxFrame0 = frame;
  if (fxShiny > .5 && fxB.x > 0.) frame *= smoothstep(.55, .68, metalnessFactor);   // logo and rarity are printed on top of the foil: always readable
  float cat = max(0., z.b - z.g), inPl = fxIn(fxPl, p), foil = smoothstep(.45, .85, metalnessFactor) * (1. - inWin);
  float ink = fxInk = fxD.z * smoothstep(.2, .7, metalnessFactor) * fxIn(vec4(fxPl.x + 9., fxPl.y + 1.8, fxPl.z - 18., fxPl.w - 3.6), p);
  if (fxD.x > 0. && foil > .01) {                                         // polished metal: bands that travel when the card turns
    float b = fxBands(dot(p, vec2(.075, .05)) + fxL.x * 7. - fxL.y * 4.), k = foil * (1. - step(.001, ink)) * fxD.x * (frame > .5 ? 1. : .6);
    vec3 dim = mix(vec3(1.), mix(fxGold > .5 ? vec3(.6, .49, .3) : vec3(.5), vec3(1.12), smoothstep(.2, .72, b)), k); diffuseColor.rgb *= dim; totalEmissiveRadiance *= dim;
    add += mix(diffuseColor.rgb, vec3(1.), .3) * smoothstep(.68, .95, b) * .5 * k;
  }
  if (fxHue > 0. && cat > .01) {                                          // shiny cat: colours keep turning
    float a = fxT * 1.2566 + dot(w, vec2(1.5, 2.)); vec3 t = max(vec3(0.), fxTurnHue(diffuseColor.rgb, a));
    diffuseColor.rgb = mix(diffuseColor.rgb, t, cat); totalEmissiveRadiance = mix(totalEmissiveRadiance, max(vec3(0.), fxTurnHue(totalEmissiveRadiance, a)), cat);
  }
  if (fxA.x > 0.) {                                                       // sun rays turning behind the cat
    vec2 d = p - fxWin.xy - fxWin.zw * vec2(.5, .45); float l = length(d) / (fxWin.z * .95), a = atan(d.y, d.x) + fxT * .2417;
    float s = abs(fract(a * 2.8648) - .5), r = smoothstep(.33, .29, s) + .35 * smoothstep(.12, .0, abs(fract(a * 1.4324 + .3) - .5));
    add += fxRay * r * smoothstep(.72, .1, l) * smoothstep(.0, .16, l) * z.r * .5;
  }
  if (fxA.y > 0.) {                                                       // fine foil lines, only where the light falls
    vec2 d = p - fxWin.xy - fxWin.zw * vec2(.5, .46); float line;
    if (fxGold > .5) { float a = fract(atan(d.y, d.x) * 11.4592); line = smoothstep(.09, .02, abs(a - .5)) * smoothstep(4., 14., length(d)); }
    else { vec2 g = vec2(dot(p, vec2(.53, .848)), dot(p, vec2(-.53, .848))) / 4.4; g = abs(fract(g) - .5); line = max(smoothstep(.05, .015, g.x), smoothstep(.05, .015, g.y)); }
    add += fxRay * line * smoothstep(.55, .0, near) * z.g * .8;
  }
  float sp = dot(p, vec2(.906, .423)) / 95. - fxL.x * 1.6 - fxL.y * .8;
  vec3 rb = fxShiny > .5 ? fxHolo(sp + .07 * sin(p.y * .09 + p.x * .05)) : fxRainbow(sp);
  if (fxShiny > .5) rb = fxGold > .5 ? mix(rb, vec3(1., .93, .72), .45) * vec3(.96, .94, 1.1) : rb * fxHoloC;   // no muddy green on gold and red
  float hot = .55 + .9 * smoothstep(.75, 0., near);
  add += (rb - (fxShiny > .5 ? .24 : .64)) * (fxShiny > .5 ? 1.25 : 1.3) * (diffuseColor.rgb * 1.1 + .06) * (fxA.z * mix(z.r, z.g, .25) + fxB.x * frame) * hot;
  float ridge = fxA.w * smoothstep(.88, .97, metalnessFactor) * (1. - inWin) * (1. - fxFrame0);
  if (ridge > .01) {                                                      // inner border: a rounded ridge of mother-of-pearl (gold: with a pearl shimmer)
    vec4 r = fxIn(fxPl, p) > .5 ? fxPl : fxWf; vec2 m = p - r.xy - r.zw * .5, e = r.zw * .5 - abs(m);
    float d = fxBox(r, p), t = clamp(d / (fxIn(fxPl, p) > .5 ? 1.4 : 1.9), 0., 1.), side = e.x < e.y ? sign(m.x) * .8 : sign(m.y);
    float along = e.x < e.y ? m.y : m.x, s = along / 34. + side * .27 + fxL.x * 2.2 - fxL.y * 1.7;
    vec3 pearl = fxPearl(s + t * .22);
    float bevel = clamp(.5 + (1. - 2. * t) * -side * .5, 0., 1.), shine = pow(.5 + .5 * sin(6.2832 * (along / 58. - fxL.x * 1.5 + fxL.y * 1.2 + side * .2)), 10.);
    vec3 body = fxGold > .5 ? mix(vec3(.66, .36, .04), vec3(1., .84, .36), smoothstep(.1, .8, bevel)) * (.82 + .3 * pearl) : mix(vec3(.92, .84, .95), pearl, .5) * mix(.74, 1.08, bevel);
#ifdef FX_LOOK
    if (uEdOn > .5) body = mix(sqrt(uEd) * mix(.72, 1.1, bevel), pearl, .14);
#endif
    vec3 g = body * body; diffuseColor.rgb = mix(diffuseColor.rgb, g, ridge); totalEmissiveRadiance = mix(totalEmissiveRadiance, g * .72, ridge);
    add += (vec3(1.) * shine * .7 + pearl * shine * .35) * ridge * smoothstep(0., .35, t) * smoothstep(1., .65, t); fxEdge = ridge;
  }
  if (ink > 0.) {                                                         // foil name: colour runs through the letters, a glint crosses them with the tilt
    vec2 n = (p - fxPl.xy) / fxPl.zw; float b = fxBands(p.x * .16 + p.y * .22 + fxL.x * 9. - fxL.y * 5.);
    vec3 r = fxHolo(p.x / 46. + p.y / 60. - fxL.x * 1.8 - fxL.y), base = diffuseColor.rgb, f, lit = vec3(1., .97, .93);
    if (fxGold > .5) f = mix(vec3(.72, .3, .02), vec3(1., .9, .5), smoothstep(.35, .65, b)) + r * vec3(.2, .08, .22);
    else if (fxHoloC.y < .7) f = mix(vec3(1., .5, .62), vec3(1.), .35 * b) * .45 + r * .6;
    else { f = mix(vec3(.16, .02, .6), vec3(.6, .05, .8), b) * .7 + r * vec3(.38, .1, .3); lit = vec3(.38, .0, .3); }
#ifdef FX_LOOK
    if (uNmOn > .5) f = mix(uNm0, uNm1, smoothstep(.25, .75, b)) + (r - .4) * .12;
#endif
    float glint = smoothstep(.13, 0., abs(n.x + n.y * .16 - .08 - (fxL.x * 1.5 - .25))) + .45 * smoothstep(.04, 0., abs(n.x + n.y * .16 + .1 - (fxL.x * 1.5 - .25)));
    diffuseColor.rgb = mix(base, f, ink * .85); totalEmissiveRadiance = mix(totalEmissiveRadiance, f * .5, ink * .85); add += lit * glint * ink * .75;   // on a white plate the glint stays violet, so the name can always be read
  }
  if (fxB.y > 0.) add += (fxRainbow(dot(p, vec2(.8, .45)) / 130. + sin(fxT * 1.047) * .5) - .45) * diffuseColor.rgb * .3 * frame;   // mother-of-pearl breathing over gold
  if (fxB.z > 0.) { float s = fract(fxT / 3.4) / .55, x = (p.x + p.y * .27) / 138.; add += vec3(1., .97, .92) * smoothstep(.13, 0., abs(x - (s * 1.5 - .25))) * step(s, 1.) * (.1 + .32 * frame); }
  if (fxB.w > 0.) {                                                       // light running around the rim
    vec2 e = abs(p - vec2(50., 70.)) - vec2(45., 65.); float edge = length(max(e, 0.)) + min(max(e.x, e.y), 0.), ring = smoothstep(3.2, 3.9, edge);
    float a = fract(atan(p.x - 50., 70. - p.y) / 6.2832 - fxT / 3.2);
    add += (vec3(1.) * smoothstep(.10, .0, abs(a - .62)) + fxRimC * smoothstep(.09, .0, abs(a - .7)) + vec3(.2, .7, 1.) * smoothstep(.08, .0, abs(a - .77)) + vec3(1., .3, .7) * smoothstep(.09, .0, abs(a - .84))) * ring * 1.3;
  }
#ifdef FX_LOOK
${MAT_MAIN}
#endif
  // weather over the picture: c = colour, k = how much it covers
  vec3 c; float k;
  if (fxC.x > 0.) { float l = length((w - vec2(.86, .08)) * vec2(1., fxWin.w / fxWin.z)), b = .85 + .15 * sin(fxT * 2.1); add += (vec3(1., .82, .35) * smoothstep(.62 * b, 0., l) * .5 + vec3(1., .95, .7) * smoothstep(.16 * b, .02, l) * .7) * z.b * fxC.x; }
  if (fxC.w > 0.) { add += vec3(.62, .7, 1.) * smoothstep(.3, .0, length((w - vec2(.82, .1)) * vec2(1., fxWin.w / fxWin.z))) * .45 * z.b; k = .3 * smoothstep(.75, 0., w.y) * z.b; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.01, .01, .06), k); totalEmissiveRadiance *= 1. - k; }
  if (fxC.y > 0.) { vec3 sky = mix(vec3(1.), vec3(.52, .62, .78), smoothstep(.8, .05, w.y) * z.g * min(1., fxC.y * 1.2)); diffuseColor.rgb *= sky; totalEmissiveRadiance *= sky;
    float n = fxClouds(vec2(w.x * 2.2 + fxT * .07, w.y * 3.4)); k = smoothstep(.38, .62, n) * smoothstep(.62, .1, w.y) * .85 * fxC.y * z.b; c = mix(vec3(.5, .58, .72), vec3(1.), smoothstep(.4, .62, n)); diffuseColor.rgb = mix(diffuseColor.rgb, c, k); totalEmissiveRadiance = mix(totalEmissiveRadiance, c * .35, k); }
  if (fxC.z > 0.) { k = (.25 + .75 * fxClouds(vec2(w.x * 1.8 - fxT * .06, w.y * 2.6 + sin(fxT * .15)))) * smoothstep(.15, .95, w.y) * z.b * (.45 + .4 * z.g); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.95), k); totalEmissiveRadiance = mix(totalEmissiveRadiance, vec3(.35), k); }
  if (fxStorm > 0.) { float s = fract(fxT / 5.); add += vec3(.8, .87, 1.) * z.b * .9 * (smoothstep(.88, .885, s) * smoothstep(.905, .89, s) + .7 * smoothstep(.91, .915, s) * smoothstep(.95, .92, s)); }
  totalEmissiveRadiance += add;
}`;
const RAY = {mythic:[.62, .11, .09], legendary:[.8, .72, .5]}, RIM = {mythic:[1, .05, .1], legendary:[1, .65, .08]};
/* does this look need the extra shader code? */
export const lookCode = look => { const l = matsOf(look); return l.length || look?.colors?.name || look?.colors?.edge ? 'M' + l.join('_') : ''; };   // '' = no; otherwise which materials: cards with the same ones share a program
function lookUniforms(look, part, back){
  const col = h => { const c = new THREE.Color(h); return new THREE.Vector3(c.r, c.g, c.b); }, slots = PARTS.map(([k]) => look.mats?.[k] || {}), base = m => MATS[matNo(m.id) - 1] || [], cs = look.colors || {}, nm = cs.name;
  return {
    fxPart:{value:part}, fxBack:{value:back ? 1 : 0},
    uM:{value:slots.map(m => new THREE.Vector4(matNo(m.id), m.size || 1, m.power ?? 1, m.relief ?? 1))}, uMx:{value:slots.map(m => new THREE.Vector3(m.holo ?? .3, m.shine ?? .5, m.metal || 0))},
    uMy:{value:slots.map(m => new THREE.Vector4((m.turn || 0) * Math.PI / 180, m.tilt ?? 1, m.light ?? 1, ['', 'multiply', 'screen', 'overlay'].indexOf(m.mix || '')))},
    uMa:{value:slots.map(m => col(m.a || base(m)[2] || '#fff'))}, uMb:{value:slots.map(m => col(m.b || base(m)[3] || '#fff'))},
    uNmOn:{value:nm ? 1 : 0}, uNm0:{value:col(nm?.at(-1) || '#fff')}, uNm1:{value:col(nm?.[0] || '#fff')}, uEdOn:{value:cs.edge ? 1 : 0}, uEd:{value:col(cs.edge || '#fff')}
  };
}
export function surfaceUniforms(shared, zone, areas, e, r, look, part, back){
  const v = a => new THREE.Vector4(a.x, a.y, a.w, a.h), none = {x:0, y:0, w:1, h:1};
  return {
    fxT:shared.t, fxL:shared.light, fxZone:{value:zone}, fxOn:{value:e ? 1 : 0},
    fxWin:{value:v(areas?.win || none)}, fxWf:{value:v(areas?.boxes[0] || none)}, fxPl:{value:v(areas?.boxes[1] || none)},
    fxA:{value:new THREE.Vector4(e?.rays || 0, e?.foil || 0, e?.rainbowArt || 0, e?.edge || 0)}, fxB:{value:new THREE.Vector4(e?.rainbowFrame || 0, e?.pearl || 0, e?.sweep || 0, e?.rim || 0)}, fxC:{value:new THREE.Vector4(e?.sun || 0, e?.cloud || 0, e?.fog || 0, e?.night || 0)},
    fxD:{value:new THREE.Vector4(e?.metal || 0, e?.reflect || 0, e?.name || 0, e?.paper || 0)}, fxHoloC:{value:new THREE.Vector3(1, look?.base ? 1 : r === 'mythic' ? .55 : .85, 1.05)}, fxShiny:{value:SHINY.includes(r) ? 1 : 0},
    fxHue:{value:e?.hue || 0}, fxStorm:{value:e?.storm || 0}, fxGold:{value:(look?.base ? look.gold : r === 'legendary') ? 1 : 0},
    fxRay:{value:new THREE.Vector3(...look?.ray || RAY[r] || [1, 1, 1])}, fxRimC:{value:new THREE.Vector3(...look?.rimLight || RIM[r] || [1, 1, 1])},
    ...(lookCode(look) ? lookUniforms(look, part, back) : {})
  };
}
/* Three reads the same picture once per property and works out a diffuse light that is replaced below anyway. Same result, less work per pixel:
   colour picture 2 → 1 reads, mask 3 → 1, one light lookup less */
const cut = (chunk, a, b) => { const s = THREE.ShaderChunk[chunk]; if (!s.includes(a)) console.warn('3D card: Three.js changed', chunk); return s.replace(a, b); };
const LEAN = {
  metalnessmap_fragment: cut('metalnessmap_fragment', 'texture2D( metalnessMap, vMetalnessMapUv )', 'texelRoughness'),
  emissivemap_fragment: cut('emissivemap_fragment', 'texture2D( emissiveMap, vEmissiveMapUv )', 'sampledDiffuseColor'),
  lights_physical_fragment: cut('lights_physical_fragment', 'texture2D( iridescenceMap, vIridescenceMapUv )', 'texelRoughness'),
  lights_fragment_maps: cut('lights_fragment_maps', 'irradiance += getIBLIrradiance( geometryNormal );', '')
};
export function surface(shader){   // used as onBeforeCompile: one function for all cards, so they share one program
  Object.assign(shader.uniforms, this.userData.fx);
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\n' + SURFACE + TOOLS + SURFACE_END.replace('MAT_CODE', () => matCode((this.defines?.FX_LOOK || '').slice(1).split('_').filter(Boolean).map(Number)))).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + SURFACE_MAIN)
    .replace(/#include <(\w+)>/g, (all, k) => LEAN[k] || all)
    .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n
{ // printed parts show exactly the colour of the artwork; the light only adds highlights, never a grey haze
  float matte = 1. - metalnessFactor, haze = .035 * (1. - .6 * metalnessFactor);
  reflectedLight.indirectDiffuse = diffuseColor.rgb * (1. - emissive.r) * matte;
  reflectedLight.indirectSpecular *= mix(.12, 1. + fxD.y * (1. - .9 * fxInk) * (1. - .75 * fxEdge), metalnessFactor);
  clearcoatSpecularIndirect = max(vec3(0.), clearcoatSpecularIndirect - haze);
}`);
}

/* ---------- glitter ---------- */
export const flakeMaterial = shared => new THREE.ShaderMaterial({
  transparent:true, depthWrite:false, premultipliedAlpha:true, blending:THREE.CustomBlending, blendSrc:THREE.OneFactor, blendDst:THREE.OneMinusSrcAlphaFactor,
  uniforms:{fxL:shared.light, uTurn:shared.turn, uPx:shared.px, uGain:{value:1}, uCover:{value:0}, uPal:{value:Array.from({length:6}, () => new THREE.Vector3())}, uZone:{value:null}},
  vertexShader:`attribute vec4 aF; attribute vec3 aG; uniform vec2 fxL; uniform float uTurn, uPx, uGain; uniform vec3 uPal[6]; uniform sampler2D uZone; varying vec4 vC;
void main(){
  vec2 d = aF.zw - (aF.xy - fxL) * .8; float q = dot(d, d), glow = aG.y * (exp(-q / .012) + .2 * exp(-q / .1));   // sharp flash + soft sheen
  int n = int(mod(floor(aG.x + uTurn), 6.) + .5); vec3 c = uPal[0]; for (int i = 1; i < 6; i++) if (i == n) c = uPal[i];
  vC = vec4(c, min(1., glow * uGain));
  gl_PointSize = uPx * abs(aG.z) * (1. + .8 * smoothstep(.45, .9, glow));
  if (aG.z < 0.) {   // in the picture: never on the cat. Looked up here, so the picture never has to be read back from the graphics chip
    ivec2 n = textureSize(uZone, 0), at = ivec2(vec2(position.x + .5, .5 + position.y / 1.4) * vec2(n)); if (texelFetch(uZone, clamp(at, ivec2(0), n - 1), 0).g < .5) glow = 0.;
  }
  gl_Position = glow < .03 ? vec4(2., 2., 2., 1.) : projectionMatrix * modelViewMatrix * vec4(position, 1.);
}`,
  fragmentShader:`uniform float uCover; varying vec4 vC; void main(){ gl_FragColor = vec4(vC.rgb * vC.a, vC.a * uCover); }`
});
/* areas in cqw. Points in the picture get a negative size: the shader hides the ones on the cat */
export function flakeGeometry(cfg, areas, frame, art){
  const pos = new Float32Array(cfg.count * 3), F = new Float32Array(cfg.count * 4), G = new Float32Array(cfg.count * 3), bell = () => (Math.random() + Math.random() + Math.random() - 1.5) * .75, win = areas.win;
  const inside = (r, x, y) => x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h;
  let n = 0;
  for (let i = 0; i < cfg.count; i++) {
    const x = .6 + Math.random() * 98.8, y = .6 + Math.random() * 138.8; let u = x / 100, v = y / 140, side = 1;
    if (win && inside(win, x, y)) {
      if (!art) continue;
      side = -1; u = (x - win.x) / win.w; v = (y - win.y) / win.h;
    } else if (!frame || areas.boxes.some(r => inside(r, x, y))) continue;
    const cx = Math.max(0, Math.abs(x - 50) - 45), cy = Math.max(0, Math.abs(y - 70) - 65); if (cx * cx + cy * cy > 23) continue;   // rounded corners
    const a = n * 3, b = n * 4; n++;
    pos[a] = x / 100 - .5; pos[a + 1] = .7 - y / 100; pos[a + 2] = .0006; F[b] = u; F[b + 1] = v; F[b + 2] = bell(); F[b + 3] = bell();
    G[a] = Math.random() * 6; G[a + 1] = .35 + .65 * Math.random(); G[a + 2] = Math.random() < cfg.big ? 2 * side : side;
  }
  const g = new THREE.BufferGeometry(), put = (name, d, k) => g.setAttribute(name, new THREE.BufferAttribute(d.slice(0, n * k), k).onUpload(function(){ this.array = null; }));   // the graphics chip keeps the only copy
  put('position', pos, 3); put('aF', F, 4); put('aG', G, 3);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, .0006), .9);
  return g;
}

/* ---------- things that fly in front of the picture ---------- */
const KIND = {float:0, fall:1, snow:2, rain:3, star:4, sparkle:5};
export const particleMaterial = shared => new THREE.ShaderMaterial({
  transparent:true, depthWrite:false, premultipliedAlpha:true, blending:THREE.CustomBlending, blendSrc:THREE.OneFactor, blendDst:THREE.OneMinusSrcAlphaFactor,
  uniforms:{fxT:shared.t, fxL:shared.light, uWin:{value:new THREE.Vector4()}, uAtlas:{value:null}, fxZone:{value:null}},
  vertexShader:`attribute vec4 aP, aQ, aC; attribute float aCell; uniform float fxT; uniform vec2 fxL; uniform vec4 uWin; varying vec2 vU, vK; varying vec4 vC; varying vec2 vS;
void main(){
  float kind = aQ.w, t = fxT / aQ.y + aQ.x, f = fract(t), wave = .5 - .5 * cos(6.2832 * f), size = aP.z, a = 1., turn = 0.; vec2 at = aP.xy, st = vec2(1.);
  if (kind < .5) { at.y -= wave * 3. / uWin.w; size *= .6 + .5 * wave; a = .15 + .85 * wave; turn = (wave - .5) * .5; }
  else if (kind < 1.5) { at.y = f * 1.2 - .1; at.x += .035 * sin(t * 12. + aQ.x * 40.); turn = t * 5. + aQ.x * 6.; a = .95; }
  else if (kind < 2.5) { at.y = f * 1.12 - .06; at.x += .03 * sin(t * 9. + aQ.x * 50.) + .05 * f; a = .92; }
  else if (kind < 3.5) { at.y = f * 1.3 - .15; at.x -= f * .28; st = vec2(.05, 1.); turn = -.262; a = .62; }
  else if (kind < 4.5) { a = .3 + .7 * wave; size *= .8 + .3 * wave; }
  else { vec2 d = at - fxL; a = (exp(-dot(d, d) * 9.) + .12) * (.35 + .65 * wave); size *= .5 + a; turn = .4 * sin(aQ.x * 20.); }
  vec2 o = position.xy * st * size; o = vec2(o.x * cos(turn) - o.y * sin(turn), o.x * sin(turn) + o.y * cos(turn));
  vec2 q = uWin.xy + at * uWin.zw + o; float z = aQ.z;
  vS = q; vK = vec2(kind, aCell); vU = position.xy + .5; vC = vec4(aC.rgb, aC.a); vC *= vec4(vec3(a), 1.); if (aC.a > .5) vC.a = a;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(${LOCAL}, 1.);
}`,
  // vC.a > 0: covers what is behind it (petals, snow); 0: only adds light (sparkles, stars)
  fragmentShader:`uniform sampler2D uAtlas, fxZone; uniform vec4 uWin; varying vec2 vU, vK, vS; varying vec4 vC;
void main(){
  if (vS.x < uWin.x || vS.y < uWin.y || vS.x > uWin.x + uWin.z || vS.y > uWin.y + uWin.w) discard;
  vec4 g = vK.x > 2.5 && vK.x < 3.5 ? vec4(smoothstep(0., .5, vU.x) * smoothstep(1., .5, vU.x) * smoothstep(1., .55, vU.y) * smoothstep(0., .4, vU.y)) : texture2D(uAtlas, vec2((clamp(vU.x, .01, .99) + vK.y) / 4., 1. - clamp(vU.y, .01, .99)));
  vec3 zone = texture2D(fxZone, vec2(vS.x / 100., 1. - vS.y / 140.)).rgb;
  float m = vK.x > 4.5 ? zone.g : vK.x > 3.5 ? zone.r : 1.;                // stars stay behind the cat and the moon
  gl_FragColor = vec4(g.rgb * vC.rgb, g.a * vC.a) * m;
}`
});
/* one small picture with the four shapes: star, heart, season sign, soft dot */
export function atlasTexture(season){
  const s = 128, cv = document.createElement('canvas'); cv.width = s * 4; cv.height = s; const x = cv.getContext('2d');
  const glow = (cx, r, a) => { const g = x.createRadialGradient(cx, s / 2, 0, cx, s / 2, r); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(.4, `rgba(255,255,255,${a * .3})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(cx - s / 2, 0, s, s); };
  glow(s / 2, s * .48, .75); x.fillStyle = '#fff'; x.beginPath();
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? s * .07 : s * .44; x.lineTo(s / 2 + Math.cos(a) * r, s / 2 + Math.sin(a) * r); } x.fill();
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `${s * .7}px serif`;
  glow(s * 1.5, s * .48, .4); x.fillStyle = '#fff'; x.fillText('♥\uFE0E', s * 1.5, s * .54);
  if (season) { if (season === '❄') { x.shadowColor = '#5fa8ff'; x.shadowBlur = 12; } x.fillText(season === '❄' ? '❄\uFE0E' : season === '♥' ? '♥\uFE0E' : season, s * 2.5, s * .54); x.shadowBlur = 0; }
  glow(s * 3.5, s * .46, 1); glow(s * 3.5, s * .3, 1);
  const t = new THREE.CanvasTexture(cv); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.premultiplyAlpha = true; return t;
}
export function particleGeometry(c, e, look){
  const P = [], Q = [], C = [], cell = [], R = Math.random, pick = l => l[R() * l.length | 0], hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  const add = (n, kind, shape, size, dur, depth, color, cover) => { for (let i = 0; i < n; i++) { P.push(R(), R(), size(), 0); Q.push(R(), dur(), .003 + depth(), KIND[kind]); C.push(...color(), cover); cell.push(shape); } };
  const between = (a, b) => () => a + R() * (b - a), white = () => [1, 1, 1];
  add(e.stars, 'star', 0, between(1.2, 3.4), between(1.6, 4), () => 0, white, 0);
  add(e.sparkle, 'sparkle', 0, between(3, 7), between(1.8, 3.4), between(0, .004), () => pick([[1, 1, 1], [1, .97, .84], [.84, .93, 1]]), 0);
  const tones = look?.tones ? look.tones : c.shinyCat ? ['#ff9ad8', '#7fe3ff', '#ffe066'] : c.gift ? ['#ffffff', '#ffc4dc'] : c.rarity === 'mythic' ? ['#ffc860', '#ff9a5a'] : c.rarity === 'legendary' ? ['#ffe9a0', '#ffcf5a'] : ['#ffffff'];
  add(e.floaters, 'float', c.gift ? 1 : 0, between(5, 10), c.shinyCat ? between(1.5, 2.2) : between(2.2, 3.4), between(.01, .05), () => hex(pick(tones)), 1);
  add(e.season, 'fall', 2, between(4, 7.5), between(5, 10), between(.008, .05), c.season === 'valentine' ? () => hex('#ff6fa8') : white, 1);
  add(e.snow, 'snow', 3, between(1.6, 4), between(4, 8.5), between(.004, .06), white, 1);
  add(e.rain, 'rain', 3, between(7, 14), between(.55, .95), between(.004, .06), () => [.8, .89, 1], 1);
  if (!P.length) return null;
  const g = new THREE.InstancedBufferGeometry(); g.instanceCount = cell.length;
  g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.5, 0, -.5, .5, 0, .5, .5, 0, .5, -.5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);   // y goes down here
  for (const [n, d, k] of [['aP', P, 4], ['aQ', Q, 4], ['aC', C, 4], ['aCell', cell, 1]]) g.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(d), k));
  return g;
}

/* Materials that can be put on any part of the 3D card (LOOKS in card3d-looks.js, or the workshop atolye.html).
   All of them are calculated, there are no pictures. They answer to the tilt of the card, never to time.
   The extra code is only compiled for cards that use it: normal cards cost nothing more. */
export const PARTS = [   // the order is the slot number in the shader
  ['frame', 'Çerçeve'], ['edge', 'İç kenarlık'], ['plate', 'İsim plakası'], ['name', 'İsim yazısı'], ['badge', 'Nadirlik rozeti'],
  ['rim', 'En dış çizgi'], ['art', 'Resmin arka planı'], ['cat', 'Kedi'], ['back', 'Arka yüz']
];
export const MATS = [   // key, name, colour 1, colour 2, what it looks like. The place in the list is the number in the shader (from 1)
  ['carbon', 'Karbon fiber', '#23262e', '#8f9bb0', 'Örgü lifler, eğince parlayan yön değişir'],
  ['kintsugi', 'Kintsugi mermer', '#f3efe9', '#e2a52a', 'Altınla onarılmış mermer'],
  ['velvet', 'Kadife', '#7a1238', '#ff7fae', 'Okşanmış gibi yön değiştiren tüyler'],
  ['ice', 'Kırık buz holo', '#bfe6ff', '#ffffff', 'Her parça ayrı açıda parlar'],
  ['dragon', 'Ejderha pulu', '#0f6b5c', '#7dffcf', 'Üst üste binen metal pullar'],
  ['galaxy', 'Derin galaksi', '#120a3a', '#b04dff', 'Yıldızlar yüzeyin altında, derinde'],
  ['lava', 'Lav', '#1c0f10', '#ff6a14', 'Çatlaklardaki kor, eğdikçe canlanır'],
  ['opal', 'Opal', '#f2f6ff', '#9fd8ff', 'İçinde renkli alevler olan taş'],
  ['mercury', 'Sıvı krom', '#4c5364', '#ffffff', 'Dalgalanan sıvı metal'],
  ['honey', 'Petek holo', '#2a1f4a', '#ffd86b', 'Her petek ayrı renk'],
  ['wood', 'Parke ahşap', '#7a4524', '#d99a5b', 'Balıksırtı kakma ahşap, cilalı'],
  ['diamond', 'Elmas kesim', '#cfe9ff', '#ffffff', 'Küçük piramitler, çakıp söner'],
  ['abalone', 'Abalon sedefi', '#0f5f78', '#f3c6ff', 'Deniz kabuğunun içi'],
  ['damascus', 'Şam çeliği', '#3a3f49', '#dfe5ee', 'Katlanmış çelik desenleri'],
  ['glass', 'Vitray', '#ff5d8f', '#4db8ff', 'Kurşun çizgili renkli cam, ışık arkadan gelir'],
  ['moire', 'Moiré', '#160c2e', '#8affea', 'İki desen üst üste kayar, göz yanıltır']
];
export const matNo = key => MATS.findIndex(m => m[0] === key) + 1;

/* uM: number, size, strength, relief · uMx: how much of the card's own holo stays, shine (.5 = as made) */
export const MAT_HEAD = `
uniform sampler2D fxPart; uniform vec4 uM[9]; uniform vec3 uMa[9], uMb[9]; uniform vec2 uMx[9]; uniform float fxBack, uNmOn, uEdOn; uniform vec3 uNm0, uNm1, uEd;
struct FxM { vec3 c; float m, r, i; vec2 n; vec3 e; };
vec2 fxHash2(vec2 p){ return vec2(fxHash(p), fxHash(p + 37.7)); }
vec4 fxVor(vec2 p){   // distance to the border between two cells, distance to the middle, cell
  vec2 n = floor(p), f = p - n, mg, mr; float md = 8.;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(i, j), r = g + fxHash2(n + g) - f; float d = dot(r, r); if (d < md) { md = d; mr = r; mg = g; } }
  float e = 8.; for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) { vec2 g = mg + vec2(i, j), r = g + fxHash2(n + g) - f; if (dot(mr - r, mr - r) > .00001) e = min(e, dot(.5 * (mr + r), normalize(r - mr))); }
  return vec4(e, sqrt(md), n + mg);
}
vec2 fxSlope(vec2 p){ float h = fxClouds(p); return vec2(fxClouds(p + vec2(.06, 0.)) - h, fxClouds(p + vec2(0., .06)) - h) / .06; }
FxM fxMat(int k, vec2 q, vec2 t, vec3 a, vec3 b){
  FxM o; o.c = a; o.m = 0.; o.r = .4; o.i = 0.; o.n = vec2(0.); o.e = vec3(0.);
  if (k == 1) { vec2 g = q / 1.9, f = fract(g) - .5; bool s = mod(floor(g.x) + floor(g.y) * 3., 4.) < 2.; float u = s ? f.x : f.y, l = pow(.5 + .5 * cos(u * 3. + (s ? t.x : t.y) * 7. + (s ? 0. : 1.4)), 3.), th = .85 + .15 * sin((s ? q.y : q.x) * 22.);
    o.c = mix(a, b, l * .75) * th * smoothstep(.5, .4, abs(s ? f.y : f.x)); o.m = .35; o.r = .32; o.n = s ? vec2(f.x, 0.) : vec2(0., f.y); }
  else if (k == 2) { float v = fxClouds(q * .07 + fxClouds(q * .12) * 2.), w = fxVor(q / 17. + fxSlope(q * .11) * .16).x, cr = smoothstep(.028, .012, w * (.7 + v)), fine = smoothstep(.05, .0, abs(fxClouds(q * .1 + 9.) - .5));
    o.c = mix(a * mix(.78, 1.03, smoothstep(.3, .6, v)) * (1. - .16 * fine), b * (.75 + .5 * fxBands(dot(q, vec2(.2, .15)) + t.x * 9.)), cr); o.m = cr; o.r = .22; o.n = vec2(dFdx(cr), -dFdy(cr)) * .5; }
  else if (k == 3) { float nap = .5 + .5 * sin(fxNoise(q * .13) * 9. + t.x * 7. + t.y * 5.), h = fxHash(floor(q * 9.)), h2 = fxNoise(q * 5.);
    o.c = a * (.45 + .35 * h2 + .15 * h) + b * nap * nap * (.22 + .3 * h); o.r = 1.; o.n = (vec2(h, fxHash(floor(q * 9.) + 5.)) - .5) * .5; }
  else if (k == 4) { vec4 v = fxVor(q / 8.5); vec2 h = fxHash2(v.zw + 3.); float A = h.x * 6.283, l = .5 + .5 * cos(A * 3. + (t.x * cos(A) + t.y * sin(A)) * 11.);
    o.c = mix(a * .75, fxHolo(h.y + l * .5 + dot(q, vec2(.012, .008)) + t.x * .8), .62) * (.42 + .85 * l) + b * smoothstep(.045, .015, v.x) * .5; o.e = b * pow(l, 14.) * .45; o.m = .55; o.r = .14; o.i = .5; o.n = vec2(cos(A), sin(A)) * .28; }
  else if (k == 5) { vec2 g = q / vec2(6.4, 4.4); float best = 9.; vec2 at = vec2(0.), id = vec2(0.);
    for (int j = 0; j < 3; j++) { float row = floor(g.y) - 1. + float(j), sh = .5 * mod(row, 2.); vec2 c = vec2(floor(g.x - sh) + .5 + sh, row), d = (g - c) * vec2(1., .66); if (length(d) < .62 && best > 8.) { best = length(d) / .62; at = d; id = c; } }
    float hue = fxHash(id), l = .5 + .5 * cos(hue * 5. + t.x * 8. + at.x * 3. - t.y * 6.); o.c = mix(a, b, smoothstep(.3, .95, best) * .55 + .45 * l * smoothstep(1., .2, best)) * mix(1., .3, smoothstep(.9, 1., best)) * (.85 + .3 * hue); o.m = .8; o.r = .24; o.i = .35; o.n = at * 1.1; }
  else if (k == 6) { float n = fxClouds(q * .045 + t * .5), n2 = fxClouds(q * .08 + 20. + t * .9); o.c = a * (.5 + .6 * n2) + b * smoothstep(.42, .72, n) * .75 + fxHolo(n2 * 1.4 + .3) * smoothstep(.5, .75, n * n2 * 2.) * .22;
    for (int i = 0; i < 3; i++) { float z = float(i); vec2 g = q / (2.6 + z * 1.5) + t * (1.2 + z * 1.6) * vec2(1., -1.) + z * 17., c = floor(g), s = fxHash2(c); float r = length(g - c - .2 - .6 * s), w = fxHash(c + 71.); if (w > .45) o.e += mix(vec3(1.), fxHolo(w * 3.), .35) * (smoothstep(.16 * w, .0, r) * (.5 + .5 * cos(w * 40. + t.x * 14. + t.y * 9.)) + .1 * smoothstep(.4, .0, r)); } o.r = .16; }
  else if (k == 7) { vec4 v = fxVor(q / 9. + fxSlope(q * .1) * .2); float heat = .45 + .55 * sin(fxNoise(q * .09) * 8. + t.x * 6. - t.y * 5.), g = smoothstep(.13, .0, v.x), rock = fxClouds(q * .5);
    o.c = a * (.5 + rock); o.e = (b * pow(g, 1.6) * 1.5 + vec3(1., .85, .4) * pow(g, 7.) * .9) * (.55 + .6 * heat) + b * .06 * heat; o.r = .8; o.n = vec2(dFdx(v.x), -dFdy(v.x)) * 1.6 * (1. - g) + (fxSlope(q * .5)) * .12; }
  else if (k == 8) { o.c = mix(a, b, fxClouds(q * .06) * .6) * .82; for (int i = 0; i < 2; i++) { float z = float(i); vec4 v = fxVor(q / (5.5 - z * 2.) + t * (1. + z) * vec2(.8, -.8) + z * 9.); vec2 h = fxHash2(v.zw); float l = pow(.5 + .5 * cos(h.x * 6.283 + (t.x * (h.y - .5) * 2. + t.y * (h.x - .5) * 2.) * 16.), 3.); o.c = mix(o.c, fxHolo(h.y + v.y * .35 + t.x * .5), l * smoothstep(0., .3, v.x + .06) * (.75 - z * .25)); } o.r = .12; o.i = .25; }
  else if (k == 9) { vec2 s = vec2(fxNoise(q * .035), fxNoise(q * .035 + 40.)) - .5; float l = fxBands(dot(s, vec2(9., 7.)) + dot(q, vec2(.03, .045)) + t.x * 8. - t.y * 6.); o.c = mix(a, b, smoothstep(.2, .85, l)); o.e = b * pow(l, 6.) * .3; o.m = 1.; o.r = .06; o.n = s * .45; }
  else if (k == 10) { vec2 g = q / 5.2, s = vec2(1., 1.732), h = s * .5, u = mod(g, s) - h, w = mod(g - h, s) - h, c = dot(u, u) < dot(w, w) ? u : w, id = floor((g - c) * 2. + .5); vec2 d = abs(c); float e = .5 - max(d.x, dot(d, s * .5)), hue = fxHash(id), l = .5 + .5 * cos(hue * 6.283 + t.x * 9. + t.y * 7.);
    float wall = smoothstep(.07, .045, e); o.c = mix(mix(a, fxHolo(hue * .5 + t.x * .7 + length(c) * .4), .3 + .55 * l) * (.55 + .6 * smoothstep(0., .4, e)), b, wall); o.m = mix(.5, .95, wall); o.r = .2; o.n = c * (1. - wall) * -.7; }
  else if (k == 11) { float col = floor(q.x / 9.), si = mod(col, 2.) < 1. ? 1. : -1.; vec2 g = vec2(q.x - col * 9., q.y + si * (q.x - col * 9.) * .9); float pl = floor(g.y / 4.6), h = fxHash(vec2(pl, col)); vec2 u = vec2(q.y * si * .74 + q.x, g.y) + h * 40.; float gr = fxClouds(vec2(u.x * .06, u.y * 1.1)) * .6 + fxNoise(vec2(u.x * .2, u.y * 5.)) * .4;
    float gap = min(abs(fract(g.y / 4.6) - .5) * -2. + 1., min(g.x, 9. - g.x) * .3); o.c = mix(a, b, smoothstep(.25, .75, gr) * .7 + h * .3) * mix(.45, 1., smoothstep(.02, .09, gap)) * (.92 + .16 * sin(h * 9. + t.x * 5.)); o.r = .42; o.n = vec2(0., (gr - .5) * .1); }
  else if (k == 12) { vec2 g = mat2(.707, .707, -.707, .707) * q / 3.1, f = fract(g) - .5; bool s = abs(f.x) > abs(f.y); vec2 d = s ? vec2(sign(f.x), 0.) : vec2(0., sign(f.y)); d = mat2(.707, -.707, .707, .707) * d; float h = fxHash(floor(g)), l = pow(.5 + .5 * cos(h * 6.283 + dot(d, t) * 13. + dot(q, vec2(.03, .02))), 4.);
    o.c = mix(a * (.4 + .3 * h), b, l) + (fxHolo(h + dot(d, t) * 2.) - .4) * .35 * (.3 + l); o.e = b * pow(l, 5.) * .5; o.m = .6; o.r = .07; o.i = .4; o.n = d * .5; }
  else if (k == 13) { float w = fxNoise(q * .03 + vec2(fxNoise(q * .035 + 5.), fxNoise(q * .035 + 50.)) * 1.2), l = w * 5. + t.x * 1.3 - t.y; vec3 p = fxPearl(l * .55); o.c = mix(a, b, .5 + .5 * sin(l * 5.)) * .55 + p * p * .6; o.c *= 1. - .5 * smoothstep(.06, 0., abs(fract(w * 11.) - .5)); o.e = p * pow(.5 + .5 * sin(l * 6. + 1.), 8.) * .25; o.m = .45; o.r = .12; o.i = .8; o.n = vec2(sin(l * 3.), cos(l * 3.)) * .05; }
  else if (k == 14) { float w = q.y * .13 + fxClouds(q * .055) * 5. + fxClouds(q * .16) * .5, l = .5 + .5 * sin(w * 9.); l = smoothstep(.25, .75, l); o.c = mix(a, b, .15 + .7 * l) * (.75 + .5 * fxBands(dot(q, vec2(.06, .05)) + t.x * 8.)); o.m = .95; o.r = mix(.42, .16, l); o.n = vec2(dFdx(l), -dFdy(l)) * .25; }
  else if (k == 15) { vec4 v = fxVor(q / 11.); vec2 h = fxHash2(v.zw + 11.); vec3 g = mix(mix(a, b, h.x), fxHolo(h.y), .35); float lead = smoothstep(.055, .038, v.x), sun = smoothstep(.9, .0, length(q / vec2(100., 140.) - .5 - t * .9)); o.c = mix(g * (.55 + .25 * fxNoise(q * .5)), vec3(.05, .05, .06), lead); o.e = g * (1. - lead) * (.12 + .6 * sun) * (.8 + .4 * fxNoise(q * .3 + h * 9.)); o.m = lead * .5; o.r = mix(.1, .4, lead); o.n = vec2(dFdx(lead), -dFdy(lead)) * .8 + fxSlope(q * .2) * .08; }
  else { vec2 c = q - vec2(50., 60.); float r1 = length(c + t * 9.), r2 = length(c * 1.03 - t * vec2(9., -9.) + 4.), l = sin(r1 * 2.3) * sin(r2 * 2.3); l = smoothstep(-.1, .55, l); o.c = mix(a, mix(b, fxHolo((r1 - r2) * .06 + t.x * .6), .6), l); o.m = .45; o.r = .18; o.i = .3; }
  return o;
}`;

/* runs where the effects of the card are known, but before the weather */
export const MAT_MAIN = `
  { float inP = fxIn(fxPl, p) * (1. - fxBack), inB = max(fxIn(fxWf, p), inP), wt = 0., W[9]; vec3 pt = texture2D(fxPart, vMapUv).rgb; int k = -1;
    vec2 o = abs(p - vec2(50., 70.)) - vec2(45., 65.); float ring = smoothstep(3.75, 4.05, length(max(o, 0.)) + min(max(o.x, o.y), 0.));
    W[0] = pt.r * (1. - inB) * (1. - ring); W[1] = pt.g * inB; W[2] = pt.b * (1. - pt.r) * inP; W[3] = pt.r * inP; W[4] = pt.g * (1. - inB) * (1. - ring); W[5] = ring; W[6] = z.g * inWin; W[7] = cat; W[8] = pt.b * fxBack;
    for (int i = 0; i < 9; i++) if (uM[i].x > .5 && W[i] > wt) { wt = W[i]; k = i; }
    if (k >= 0) { vec4 u = uM[k]; vec2 x = uMx[k], tilt = fxL - .5; FxM m = fxMat(int(u.x + .5), p / u.y, tilt, uMa[k], uMb[k]); wt *= u.z;
      vec2 nn = clamp(m.n, -1., 1.) * u.w * wt; normal = normalize(normal + vec3(nn.x, -nn.y, 0.)); float self = emissive.r;
      diffuseColor.rgb = mix(diffuseColor.rgb, m.c, wt); totalEmissiveRadiance = mix(totalEmissiveRadiance, m.c * self + m.e * (.5 + x.y), wt); add *= mix(1., x.x, wt);
      metalnessFactor = mix(metalnessFactor, m.m, wt); roughnessFactor = mix(roughnessFactor, clamp(m.r * (1.9 - 1.8 * x.y), .04, 1.), wt); texelRoughness.r = mix(texelRoughness.r, m.i, wt); fxInk *= 1. - wt; fxEdge *= 1. - wt; }
  }`;

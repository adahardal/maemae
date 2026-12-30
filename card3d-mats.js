/* Materials that can be put on any part of the 3D card (LOOKS in card3d-looks.js, or the workshop atolye.html).
   All of them are calculated, there are no pictures. They answer to the tilt of the card, never to time.
   A card only compiles the materials it uses (matHead), so a long list costs a phone nothing. */
export const PARTS = [   // the order is the slot number in the shader
  ['frame', 'Çerçeve'], ['edge', 'İç kenarlık'], ['plate', 'İsim plakası'], ['name', 'İsim yazısı'], ['badge', 'Nadirlik rozeti'],
  ['rim', 'En dış çizgi'], ['art', 'Resmin arka planı'], ['cat', 'Kedi'], ['back', 'Arka yüz']
];
export const GROUPS = [['metal', '🔩 Metal'], ['stone', '💎 Taş ve cam'], ['holo', '🌈 Holo'], ['nature', '🌿 Doğa'], ['fabric', '🧶 Kumaş'], ['cute', '🐾 Sevimli'], ['culture', '🏺 Sanat ve desen'], ['glow', '⚡ Işıklı']];
/* key, name, colour 1, colour 2, what it looks like, group, code.
   In the code: q = place on the card (100 × 140, y down), t = tilt (-.5 to .5), a and b = the colours. It fills
   o.c colour, o.m metal, o.r roughness, o.i rainbow film, o.n slope of the surface, o.e own light */
export const MATS = [
  ['carbon', 'Karbon fiber', '#23262e', '#8f9bb0', 'Örgü lifler, eğince parlayan yön değişir', 'metal',
    `vec2 g = q / 1.9, f = fract(g) - .5; bool s = mod(floor(g.x) + floor(g.y) * 3., 4.) < 2.; float u = s ? f.x : f.y, l = pow(.5 + .5 * cos(u * 3. + (s ? t.x : t.y) * 7. + (s ? 0. : 1.4)), 3.), th = .85 + .15 * sin((s ? q.y : q.x) * 22.); o.c = mix(a, b, l * .75) * th * smoothstep(.5, .4, abs(s ? f.y : f.x)); o.m = .35; o.r = .32; o.n = s ? vec2(f.x, 0.) : vec2(0., f.y);`],
  ['mercury', 'Sıvı krom', '#4c5364', '#ffffff', 'Dalgalanan sıvı metal', 'metal',
    `vec2 s = vec2(fxNoise(q * .035), fxNoise(q * .035 + 40.)) - .5; float l = fxBands(dot(s, vec2(9., 7.)) + dot(q, vec2(.03, .045)) + t.x * 8. - t.y * 6.); o.c = mix(a, b, smoothstep(.2, .85, l)); o.e = b * pow(l, 6.) * .3; o.m = 1.; o.r = .06; o.n = s * .45;`],
  ['damascus', 'Şam çeliği', '#3a3f49', '#dfe5ee', 'Katlanmış çelik desenleri', 'metal',
    `float w = q.y * .13 + fxClouds(q * .055) * 5. + fxClouds(q * .16) * .5, l = .5 + .5 * sin(w * 9.); l = smoothstep(.25, .75, l); o.c = mix(a, b, .15 + .7 * l) * (.75 + .5 * fxBands(dot(q, vec2(.06, .05)) + t.x * 8.)); o.m = .95; o.r = mix(.42, .16, l); o.n = vec2(dFdx(l), -dFdy(l)) * .25;`],
  ['brushed', 'Fırçalı metal', '#8d95a3', '#f4f7fc', 'İnce çizgili, ışık yandan yana kayar', 'metal',
    `float g = fxNoise(vec2(q.x * .35, q.y * 9.)) * .6 + fxNoise(vec2(q.x * .9, q.y * 23.)) * .4, l = fxBands(q.x * .05 + t.x * 8. + g * .8); o.c = mix(a, b, smoothstep(.2, .9, l)) * (.8 + .35 * g); o.m = .95; o.r = .3; o.n = vec2(0., (g - .5) * .25);`],
  ['hammer', 'Dövme metal', '#7a4a1e', '#ffd9a0', 'Çekiçle dövülmüş küçük çukurlar', 'metal',
    `vec4 v = fxCel(q / 4.6); float l = fxBands(dot(v.xy, vec2(5., 4.)) + t.x * 9. - t.y * 6. + fxHash(v.zw)); o.c = mix(a, b, smoothstep(.15, .9, l)); o.m = 1.; o.r = .16; o.n = v.xy * 1.1;`],
  ['leaf', 'Altın varak', '#a8690a', '#fff0a6', 'Buruşuk ince altın yaprak', 'metal',
    `vec2 s = fxSlope(q * .3); vec4 v = fxVor(q / 11. + s * .25); float l = fxBands(dot(s, vec2(3., 2.)) + fxHash(v.zw) * 6. + t.x * 9. - t.y * 5.); o.c = mix(a, b, smoothstep(.1, .95, l)) * mix(.55, 1., smoothstep(.0, .035, v.x)); o.m = 1.; o.r = .2; o.n = s * .45;`],
  ['patina', 'Oksitli bakır', '#b4572a', '#5fc9b0', 'Yeşil pas tutmuş bakır', 'metal',
    `float n = fxClouds(q * .09) + .25 * fxNoise(q * .7), k = smoothstep(.5, .74, n); o.c = mix(a * (.55 + .8 * fxBands(q.x * .06 + q.y * .04 + t.x * 8.)), b * (.6 + .55 * fxNoise(q * 1.4)), k); o.m = .95 * (1. - k); o.r = mix(.22, .85, k); o.n = fxSlope(q * .6) * .2 * k;`],
  ['chain', 'Zincir zırh', '#3c4350', '#e6edf8', 'İç içe geçmiş halkalar', 'metal',
    `o.c = a * .12; for (int j = 0; j < 2; j++) { vec2 f = fract(q / 3.8 + float(j) * .5) - .5; float r = length(f), k = smoothstep(.13, .07, abs(r - .39)), l = .5 + .5 * cos(atan(f.y, f.x) - t.x * 9. - t.y * 6. + float(j) * 2.); o.c = mix(o.c, mix(a, b, l * l) * smoothstep(.15, .05, abs(r - .37)), k); o.n = mix(o.n, f * sign(r - .39) * 1.2, k); } o.m = .9; o.r = .22;`],
  ['plate', 'Baklava sac', '#5c6470', '#dfe6f0', 'Kabartmalı zemin sacı', 'metal',
    `vec2 g = q / 5.4, i = floor(g), f = fract(g) - .5; float s = mod(i.x + i.y, 2.) < 1. ? 1. : -1.; f = mat2(.707, s * .707, -s * .707, .707) * f; float k = smoothstep(.46, .34, length(f * vec2(1., 3.4))), l = fxBands(q.x * .06 + q.y * .05 + t.x * 8. + k); o.c = mix(a, b, .15 + .5 * l * l + .35 * k); o.m = .92; o.r = .28; o.n = f * k * vec2(.6, 3.);`],
  ['titanium', 'Yanmış titanyum', '#3d4be0', '#ffb35c', 'Isıdan mavi, mor ve altına dönmüş', 'metal',
    `float w = q.y * .012 + q.x * .008 + fxClouds(q * .035) * .8 + t.x * .7 - t.y * .4, g = fxNoise(vec2(q.x * .5, q.y * 14.)); vec3 h = mix(a, b, .5 + .5 * sin(w * 6.283)); o.c = mix(h, fxPearl(w * 1.4) * vec3(1., .75, 1.1), .45) * (.75 + .4 * g); o.m = 1.; o.r = .2; o.i = .3; o.n = vec2(0., (g - .5) * .12);`],
  ['guilloche', 'Saat kadranı', '#143a6b', '#cfe4ff', 'İsviçre saati gibi ince oyma', 'metal',
    `vec2 d = q - vec2(50., 60.); float r = length(d), an = atan(d.y, d.x), l = sin(r * 1.9 + sin(an * 24.) * 2.4), y = pow(.5 + .5 * cos(an * 2. - t.x * 11. - t.y * 6.), 3.); o.c = mix(a, b, (.5 + .5 * l) * .35 + y * .55); o.m = .9; o.r = .22; o.n = d / (r + .1) * l * .28;`],
  ['meteor', 'Göktaşı demiri', '#5b6068', '#eef2f7', 'Uzayda büyümüş kristal çubuklar', 'metal',
    `o.c = a * .7; for (int i = 0; i < 3; i++) { float z = float(i), an = z * 1.047 + .3; vec2 d = vec2(cos(an), sin(an)); float x = dot(q, d) / 2.4, id = floor(x), h = fxHash(vec2(id, z * 7.)), sg = fxHash(vec2(id + z * 31., floor(dot(q, vec2(-d.y, d.x)) / 15. + h * 9.))); if (sg > .55) { float l = .5 + .5 * cos(h * 9. + t.x * 10. - t.y * 7. + z * 2.); o.c = mix(o.c, mix(a, b, l) * (.85 + .15 * h), smoothstep(.5, .43, abs(fract(x) - .5))); o.n = d * (fract(x) - .5) * .15; } } o.m = .95; o.r = .24;`],
  ['perlage', 'Perlaj', '#747c8a', '#ffffff', 'Üst üste dönmüş parlak daireler', 'metal',
    `vec2 g = q / 5.; o.c = a; for (int j = 0; j < 2; j++) { vec2 e = g + float(j) * .5, f = fract(e) - .5; float r = length(f), l = pow(.5 + .5 * cos(atan(f.y, f.x) * 2. - t.x * 10. - t.y * 7. + float(j)), 2.), k = smoothstep(.5, .46, r); o.c = mix(o.c, mix(a, b, l) * (.86 + .14 * sin(r * 70.)), k); } o.m = 1.; o.r = .22;`],
  ['kintsugi', 'Kintsugi mermer', '#f3efe9', '#e2a52a', 'Altınla onarılmış mermer', 'stone',
    `float v = fxClouds(q * .07 + fxClouds(q * .12) * 2.), w = fxVor(q / 17. + fxSlope(q * .11) * .16).x, cr = smoothstep(.028, .012, w * (.7 + v)), fine = smoothstep(.05, .0, abs(fxClouds(q * .1 + 9.) - .5)); o.c = mix(a * mix(.78, 1.03, smoothstep(.3, .6, v)) * (1. - .16 * fine), b * (.75 + .5 * fxBands(dot(q, vec2(.2, .15)) + t.x * 9.)), cr); o.m = cr; o.r = .22; o.n = vec2(dFdx(cr), -dFdy(cr)) * .5;`],
  ['opal', 'Opal', '#f2f6ff', '#9fd8ff', 'İçinde renkli alevler olan taş', 'stone',
    `o.c = mix(a, b, fxClouds(q * .06) * .6) * .82; for (int i = 0; i < 2; i++) { float z = float(i); vec4 v = fxVor(q / (5.5 - z * 2.) + t * (1. + z) * vec2(.8, -.8) + z * 9.); vec2 h = fxHash2(v.zw); float l = pow(.5 + .5 * cos(h.x * 6.283 + (t.x * (h.y - .5) * 2. + t.y * (h.x - .5) * 2.) * 16.), 3.); o.c = mix(o.c, fxHolo(h.y + v.y * .35 + t.x * .5), l * smoothstep(0., .3, v.x + .06) * (.75 - z * .25)); } o.r = .12; o.i = .25;`],
  ['glass', 'Vitray', '#ff5d8f', '#4db8ff', 'Kurşun çizgili renkli cam, ışık arkadan gelir', 'stone',
    `vec4 v = fxVor(q / 11.); vec2 h = fxHash2(v.zw + 11.); vec3 g = mix(mix(a, b, h.x), fxHolo(h.y), .35); float lead = smoothstep(.055, .038, v.x), sun = smoothstep(.9, .0, length(q / vec2(100., 140.) - .5 - t * .9)); o.c = mix(g * (.55 + .25 * fxNoise(q * .5)), vec3(.05, .05, .06), lead); o.e = g * (1. - lead) * (.12 + .6 * sun) * (.8 + .4 * fxNoise(q * .3 + h * 9.)); o.m = lead * .5; o.r = mix(.1, .4, lead); o.n = vec2(dFdx(lead), -dFdy(lead)) * .8 + fxSlope(q * .2) * .08;`],
  ['malachite', 'Malakit', '#0b5a3c', '#6fe0a4', 'Halka halka yeşil taş', 'stone',
    `float w = fxClouds(q * .03) * 8. + fxNoise(q * .09), l = .5 + .5 * sin(w * 7.); o.c = mix(a, b, smoothstep(.15, .95, l) * (.45 + .55 * fxHash(vec2(floor(w * 1.114 + .25), 2.)))); o.r = .13; o.i = .08;`],
  ['tigereye', 'Kaplan gözü', '#3a1a06', '#ffb53d', 'İçinde gezen altın ışık şeridi', 'stone',
    `float w = q.x * .05 + fxNoise(q * vec2(.02, .05)) * 2.6, f = fxNoise(vec2(q.x * 2.2 + w * 3., q.y * .12)), l = pow(.5 + .5 * sin(w * 4.5 + t.x * 10. - t.y * 4. + f * .7), 3.); o.c = mix(a, b, l * .9 + .08) * (.65 + .6 * f); o.e = b * pow(l, 4.) * .2; o.m = .25; o.r = .12;`],
  ['lapis', 'Lapis lazuli', '#12309a', '#ffd36b', 'Koyu mavi içinde altın tozu', 'stone',
    `float n = fxClouds(q * .1); o.c = a * (.45 + 1.1 * n) + vec3(.5, .55, .7) * smoothstep(.62, .85, fxClouds(q * .06 + 30.)) * .5; vec4 v = fxCel(q / 1.7); float h = fxHash(v.zw + 4.), k = smoothstep(.34, .2, length(v.xy)) * step(.72, h * (.6 + .8 * fxNoise(q * .12 + 8.))); o.c = mix(o.c, b * (.6 + .7 * fxFlash(h * 9., t, 2.)), k); o.m = k; o.r = .15;`],
  ['agate', 'Akik', '#d8456f', '#ffe6c9', 'Dilimlenmiş taşın renkli katmanları', 'stone',
    `vec2 d = (q - vec2(50., 64.)) * vec2(1., .82); float w = length(d) * .11 + fxClouds(q * .055) * 3.2, i = floor(w * 2.4), f = fract(w * 2.4), h = fxHash(vec2(i, 3.)); o.c = mix(mix(a, b, h), vec3(1.), smoothstep(.12, .0, min(f, 1. - f)) * .7) * (.9 + .2 * fxNoise(q)); o.r = .1; o.i = .12;`],
  ['obsidian', 'Gökkuşağı obsidyen', '#0b0a12', '#c9a2ff', 'Simsiyah cam, eğince renk çıkar', 'stone',
    `float w = fxClouds(q * .035) * 4. + t.x * 1.6 - t.y, l = pow(.5 + .5 * sin(w * 5. + t.x * 6.), 3.); o.c = a + fxHolo(w * .8) * b * l * .7; o.e = fxHolo(w * .8) * l * .1; o.m = .35; o.r = .05;`],
  ['turquoise', 'Firuze', '#2cc3c0', '#4a2f1c', 'Kahverengi damarlı turkuaz', 'stone',
    `vec4 v = fxVor(q / 8.5 + fxSlope(q * .12) * .3); float k = smoothstep(.07, .02, v.x) * smoothstep(.2, .5, fxNoise(q * .3) + .15); o.c = mix(a * (.72 + .4 * fxClouds(q * .15)) * (.9 + .2 * fxHash(v.zw)), b, k); o.r = mix(.2, .6, k); o.n = vec2(dFdx(k), -dFdy(k)) * .5;`],
  ['marble', 'Damarlı mermer', '#f7f5f2', '#5b6070', 'Klasik beyaz mermer', 'stone',
    `float n = fxClouds(q * .05 + fxClouds(q * .08) * 1.6), k = smoothstep(.055, .0, abs(n - .5)) * (.4 + .8 * fxNoise(q * .05 + 9.)), f = smoothstep(.02, .0, abs(fxClouds(q * .11 + 20.) - .5)) * .35; o.c = mix(a * (.88 + .14 * n), b, clamp(k * .75 + f, 0., 1.)); o.r = .1;`],
  ['terrazzo', 'Terrazzo', '#fff6ee', '#ff7d6b', 'Renkli taş kırıkları', 'stone',
    `vec4 v = fxVor(q / 4.4); vec2 h = fxHash2(v.zw + 2.); float k = smoothstep(.07, .1, v.x) * step(.42, h.x); o.c = mix(a, mix(b, fxHolo(h.y), .55) * (.8 + .3 * h.x), k); vec4 u = fxVor(q / 1.6 + 8.); o.c = mix(o.c, b * .6, (1. - k) * smoothstep(.12, .2, u.x) * step(.82, fxHash(u.zw))); o.r = .16;`],
  ['amber', 'Kehribar', '#8a3200', '#ffb01f', 'Işığı içinde tutan reçine', 'stone',
    `float n = fxClouds(q * .05 + t * .5), g = smoothstep(.95, .0, length(q / vec2(100., 140.) - .5 - t * .8)); o.c = mix(a, b, n * .8 + g * .3); o.e = b * (.1 + .4 * g * n); vec4 v = fxCel(q / 7. + t * .7); float r = length(v.xy), h = fxHash(v.zw); if (h > .6) { float s = .12 + .2 * (h - .6); o.e += vec3(1., .9, .6) * smoothstep(.03, .0, abs(r - s)) * .35; } o.r = .05;`],
  ['labradorite', 'Labradorit', '#27323d', '#35b6ff', 'Gri taşta aniden yanan mavi', 'stone',
    `vec4 v = fxVor(q / 15. + fxSlope(q * .08) * .2); float h = fxHash(v.zw), l = fxFlash(h * 9., t, 3.) * (.5 + .5 * fxNoise(q * vec2(.12, .4))); o.c = a * (.5 + .7 * fxNoise(q * vec2(.2, 1.1))) + mix(b, fxHolo(.5 + h * .35), .4) * l; o.e = b * l * l * .22; o.m = .25; o.r = .14;`],
  ['jade', 'Yeşim', '#2f9a6a', '#d6ffe4', 'Süt gibi yumuşak yeşil', 'stone',
    `float n = fxClouds(q * .045 + fxClouds(q * .06)); o.c = mix(a, b, smoothstep(.3, .75, n) * .6); o.e = mix(a, b, .5) * (.1 + .22 * smoothstep(.8, .1, length(q / vec2(100., 140.) - .5 - t))); o.r = .16;`],
  ['amethyst', 'Ametist jeod', '#3a0f78', '#e3b8ff', 'Yan yana kristal uçları', 'stone',
    `vec4 v = fxCel(q / 6.2); float an = atan(v.y, v.x) + fxHash(v.zw) * 6.283, f = floor(an / 1.047); vec2 d = vec2(cos((f + .5) * 1.047), sin((f + .5) * 1.047)); float h = fxHash(v.zw + f), l = fxFlash(h * 7., t, 2.); o.c = mix(a * (.35 + .5 * h), b, l * .8) * (1.15 - length(v.xy) * .7); o.e = b * pow(l, 7.) * .4; o.m = .2; o.r = .06; o.i = .25; o.n = d * .4;`],
  ['pebble', 'Çakıl taşı', '#9aa5a8', '#e8d9c2', 'Dere yatağından yuvarlak taşlar', 'stone',
    `vec4 v = fxVor(q / 7.), c = fxCel(q / 7.); float h = fxHash(v.zw), k = smoothstep(.02, .16, v.x); o.c = mix(vec3(.06, .07, .08), mix(a, b, h) * (.7 + .35 * fxNoise(q * 1.2 + h * 40.)) * (.6 + .5 * k), smoothstep(.02, .06, v.x)); o.r = .3; o.n = c.xy * .8;`],
  ['ice', 'Kırık buz holo', '#bfe6ff', '#ffffff', 'Her parça ayrı açıda parlar', 'holo',
    `vec4 v = fxVor(q / 8.5); vec2 h = fxHash2(v.zw + 3.); float A = h.x * 6.283, l = .5 + .5 * cos(A * 3. + (t.x * cos(A) + t.y * sin(A)) * 11.); o.c = mix(a * .75, fxHolo(h.y + l * .5 + dot(q, vec2(.012, .008)) + t.x * .8), .62) * (.42 + .85 * l) + b * smoothstep(.045, .015, v.x) * .5; o.e = b * pow(l, 14.) * .45; o.m = .55; o.r = .14; o.i = .5; o.n = vec2(cos(A), sin(A)) * .28;`],
  ['honey', 'Petek holo', '#2a1f4a', '#ffd86b', 'Her petek ayrı renk', 'holo',
    `vec2 g = q / 5.2, s = vec2(1., 1.732), h = s * .5, u = mod(g, s) - h, w = mod(g - h, s) - h, c = dot(u, u) < dot(w, w) ? u : w, id = floor((g - c) * 2. + .5); vec2 d = abs(c); float e = .5 - max(d.x, dot(d, s * .5)), hue = fxHash(id), l = .5 + .5 * cos(hue * 6.283 + t.x * 9. + t.y * 7.); float wall = smoothstep(.07, .045, e); o.c = mix(mix(a, fxHolo(hue * .5 + t.x * .7 + length(c) * .4), .3 + .55 * l) * (.55 + .6 * smoothstep(0., .4, e)), b, wall); o.m = mix(.5, .95, wall); o.r = .2; o.n = c * (1. - wall) * -.7;`],
  ['diamond', 'Elmas kesim', '#cfe9ff', '#ffffff', 'Küçük piramitler, çakıp söner', 'holo',
    `vec2 g = mat2(.707, .707, -.707, .707) * q / 3.1, f = fract(g) - .5; bool s = abs(f.x) > abs(f.y); vec2 d = s ? vec2(sign(f.x), 0.) : vec2(0., sign(f.y)); d = mat2(.707, -.707, .707, .707) * d; float h = fxHash(floor(g)), l = pow(.5 + .5 * cos(h * 6.283 + dot(d, t) * 13. + dot(q, vec2(.03, .02))), 4.); o.c = mix(a * (.4 + .3 * h), b, l) + (fxHolo(h + dot(d, t) * 2.) - .4) * .35 * (.3 + l); o.e = b * pow(l, 5.) * .5; o.m = .6; o.r = .07; o.i = .4; o.n = d * .5;`],
  ['moire', 'Moiré', '#160c2e', '#8affea', 'İki desen üst üste kayar, göz yanıltır', 'holo',
    `vec2 c = q - vec2(50., 60.); float r1 = length(c + t * 9.), r2 = length(c * 1.03 - t * vec2(9., -9.) + 4.), l = sin(r1 * 2.3) * sin(r2 * 2.3); l = smoothstep(-.1, .55, l); o.c = mix(a, mix(b, fxHolo((r1 - r2) * .06 + t.x * .6), .6), l); o.m = .45; o.r = .18; o.i = .3;`],
  ['confetti', 'Konfeti holo', '#f3f0ff', '#ff8fd0', 'Havada savrulan parlak kâğıtlar', 'holo',
    `o.c = a; for (int j = 0; j < 3; j++) { vec4 v = fxCel(q / (3.4 - float(j) * .7) + float(j) * 13.); vec2 h = fxHash2(v.zw + float(j)), f = abs(fxTurn(v.xy, h.x * 6.283)); float k = smoothstep(.24, .2, max(f.x, f.y * 1.9)), l = fxFlash(h.y * 9., t, 2.); o.c = mix(o.c, mix(fxHolo(h.x + t.x), b, .3) * (.45 + .8 * l), k); o.e += k * pow(l, 9.) * .4; o.m = max(o.m, k * .5); } o.r = .16;`],
  ['starfoil', 'Yıldız folyo', '#6a4bff', '#ffffff', 'Sıra sıra yanan yıldızlar', 'holo',
    `vec2 g = q / 6.; g.x += .5 * mod(floor(g.y), 2.); vec2 i = floor(g), f = fract(g) - .5; float h = fxHash(i), l = fxFlash(h * 8., t, 2.), k = smoothstep(.02, -.03, fxStar(f / .42)); o.c = mix(a * (.6 + .5 * fxBands(q.x * .05 + q.y * .06 + t.x * 8.)), mix(fxHolo(h * .6 + t.x * .9 + f.x * .4), b, l * .7), k); o.e = b * k * pow(l, 6.) * .45; o.m = .7; o.r = .16; o.i = .3;`],
  ['waves', 'Dalga holo', '#2a6cff', '#e9fbff', 'Kıvrılan gökkuşağı şeritleri', 'holo',
    `float w = q.y * .16 + sin(q.x * .16) * .8 + sin(q.x * .07 + 2.) * .9, i = floor(w), f = fract(w); o.c = mix(mix(a, b, f * f), fxHolo(i * .13 + f * .45 + t.x * 1.5 - t.y), .6) * (.55 + .6 * f); o.m = .6; o.r = .14; o.i = .3; o.n = vec2(0., f - .5) * .3;`],
  ['sequin', 'Payet', '#ff4f9a', '#3fd6ff', 'Eğince renk değiştiren pullar', 'holo',
    `vec3 s = fxScale(q / 3.6); vec2 at = q / 3.6 - s.xy; float h = fxHash(s.xy), k = smoothstep(-.12, .12, sin(t.x * 9. - t.y * 5. + s.x * .16 + s.y * .1 + h * .7)), l = fxFlash(h * 9., t, 5.); o.c = mix(a, b, k) * (.5 + .6 * s.z) + l * .25; o.e = mix(a, b, k) * pow(l, 3.) * .5; o.m = .75; o.r = .14; o.n = at * .4;`],
  ['prism', 'Üçgen prizma', '#d7ecff', '#ffffff', 'Küçük üçgenler tek tek yanar', 'holo',
    `vec2 g = vec2(q.x + q.y * .577, q.y * 1.155) / 6.4, i = floor(g), f = fract(g); float s = step(1., f.x + f.y), h = fxHash(i * 2. + s), l = fxFlash(h * 6.283, t, 2.); vec3 e = s > .5 ? vec3(1. - f.x, 1. - f.y, f.x + f.y - 1.) : vec3(f, 1. - f.x - f.y); float w = smoothstep(.0, .05, min(e.x, min(e.y, e.z))); o.c = mix(b, mix(a, fxHolo(h + t.x * .9 + f.x * .3), .7) * (.4 + .85 * l), w); o.e = b * pow(l, 9.) * .4; o.m = .6; o.r = .1; o.i = .4; o.n = fxDir(h) * .25;`],
  ['oil', 'Benzin lekesi', '#15131f', '#ffd9f4', 'Su üstünde yüzen yağ renkleri', 'holo',
    `float w = fxClouds(q * .035 + fxSlope(q * .05) * .25) * 3.4 + t.x * 1.3 - t.y * .9; vec3 p = fxPearl(w); o.c = a + p * p * b * .85; o.e = p * .06; o.m = .7; o.r = .07; o.i = .5;`],
  ['bubbles', 'Sabun köpüğü', '#bfe4ff', '#ffffff', 'İçinde gökkuşağı dönen baloncuklar', 'holo',
    `o.c = a; for (int j = 0; j < 2; j++) { float z = float(j); vec4 v = fxCel(q / (9. - z * 4.) + z * 7. + t * z * .3); float h = fxHash(v.zw), R = .3 + .16 * h, r = length(v.xy) / R; if (r < 1.) { vec3 p = fxPearl(r * r * .9 + h + t.x * 1.2 + v.y); o.c = mix(o.c, p, .12 + .7 * pow(r, 3.)); o.c = mix(o.c, b, smoothstep(.2, .0, length(v.xy / R - vec2(-.4, -.45) - t * .3)) * .95 + smoothstep(.9, 1., r) * .5); o.n = v.xy / R * .5; } } o.r = .06; o.i = .5;`],
  ['disc', 'CD yüzeyi', '#b9bfcc', '#ffffff', 'Dönen gökkuşağı ışınları', 'holo',
    `vec2 d = q - vec2(50., 60.); float r = length(d), an = atan(d.y, d.x), l = pow(abs(cos(an - t.x * 5. + t.y * 2.)), 9.), k = pow(abs(cos(an * 1. + 1.1 - t.x * 4.)), 18.); o.c = a * (.75 + .1 * sin(r * 6.)) + fxHolo(r * .022 + t.y * .6) * l * .75 + b * k * .35; o.m = .85; o.r = .12;`],
  ['laser', 'Lazer ızgara', '#1c1440', '#7dffea', 'Piksel piksel renk değiştiren kareler', 'holo',
    `vec2 g = q / 2.3, i = floor(g), f = abs(fract(g) - .5); float h = sin(i.x * .42) * sin(i.y * .42) + sin((i.x + i.y) * .21); float l = .5 + .5 * cos(h * 5. + t.x * 12. - t.y * 8.); o.c = mix(a, mix(fxHolo(h * .35 + t.x), b, .25), l) * smoothstep(.5, .42, max(f.x, f.y)); o.e = o.c * l * .25; o.m = .6; o.r = .16;`],
  ['lenti', 'Lentiküler', '#ff5d92', '#ffe066', 'Eğince kalpler yıldıza dönüşür', 'holo',
    `vec2 g = q / 9.; g.x += .5 * mod(floor(g.y), 2.); vec2 f = fract(g) - .5; float s = fract(q.x * 1.1), k = smoothstep(.35, .65, .5 + .5 * sin(t.x * 13. + (s - .5) * 1.1)), h = smoothstep(.03, -.03, fxHeart(f / .34)), r = smoothstep(.03, -.03, fxStar(f / .42)); o.c = mix(mix(a, b, h), mix(b, a, r), k) * (.88 + .16 * sin(s * 3.14)); o.r = .15; o.i = .15; o.n = vec2((s - .5) * .35, 0.);`],
  ['swirl', 'Girdap holo', '#3a1d7a', '#ff9de8', 'Merkeze akan renkli sarmal', 'holo',
    `vec2 d = q - vec2(50., 60.); float r = length(d) + .5, w = atan(d.y, d.x) / 6.283 * 3. + log(r) * 1.4 + t.x * 1.6 - t.y, f = fract(w * 2.); o.c = mix(mix(a, b, f), fxHolo(w), .55) * (.45 + .75 * smoothstep(.0, .5, f) * smoothstep(1., .6, f)); o.m = .6; o.r = .14; o.i = .4;`],
  ['burst', 'Işık patlaması', '#ff8a3c', '#fff6c9', 'Ortadan dağılan parçalı ışın', 'holo',
    `vec2 d = q - vec2(50., 60.); float r = length(d), an = atan(d.y, d.x) * 5.7296, i = floor(an), j = floor(r / 9. + fxHash(vec2(i, 1.)) * 2.), h = fxHash(vec2(i, j)), l = fxFlash(h * 6.283, t, 2.); o.c = mix(a * (.6 + .5 * h), fxHolo(h * .5 + r * .008 + t.x), .4) * (.4 + .8 * l) + b * l * .3; o.e = b * pow(l, 9.) * .3; o.m = .7; o.r = .13; o.n = fxDir(h) * .2;`],
  ['disco', 'Disko topu', '#8f96ad', '#ffffff', 'Ayna karoları tek tek çakar', 'holo',
    `vec2 g = q / 3.4, i = floor(g), f = abs(fract(g) - .5); vec2 h = fxHash2(i); float l = fxFlash(h.x * 9., t, 3.); o.c = mix(a * (.3 + .6 * h.y), mix(b, fxHolo(h.y + t.x), .45), l) * smoothstep(.5, .44, max(f.x, f.y)); o.e = b * pow(l, 5.) * .6; o.m = .95; o.r = .06; o.n = (h - .5) * .7;`],
  ['cosmos', 'Kozmos holo', '#1a1440', '#ffffff', 'Halkalar, noktalar ve gezegenler', 'holo',
    `o.c = a * (.7 + .6 * fxClouds(q * .06)); for (int j = 0; j < 3; j++) { float z = float(j); vec4 v = fxCel(q / (11. - z * 3.6) + z * 5. + t * z * .4); vec2 h = fxHash2(v.zw + z); float R = .1 + .3 * h.x, r = length(v.xy), l = fxFlash(h.y * 9., t, 2.), k = h.y > .5 ? smoothstep(R, R - .04, r) : smoothstep(.05, .02, abs(r - R)); vec3 c = mix(fxHolo(h.y + r * .9 + t.x), b, .2) * (.3 + .9 * l); o.c = mix(o.c, c, k * .85); o.e += c * k * l * .25; } o.m = .5; o.r = .12;`],
  ['dragon', 'Ejderha pulu', '#0f6b5c', '#7dffcf', 'Üst üste binen metal pullar', 'nature',
    `vec2 g = q / vec2(6.4, 4.4); float best = 9.; vec2 at = vec2(0.), id = vec2(0.); for (int j = 0; j < 3; j++) { float row = floor(g.y) - 1. + float(j), sh = .5 * mod(row, 2.); vec2 c = vec2(floor(g.x - sh) + .5 + sh, row), d = (g - c) * vec2(1., .66); if (length(d) < .62 && best > 8.) { best = length(d) / .62; at = d; id = c; } } float hue = fxHash(id), l = .5 + .5 * cos(hue * 5. + t.x * 8. + at.x * 3. - t.y * 6.); o.c = mix(a, b, smoothstep(.3, .95, best) * .55 + .45 * l * smoothstep(1., .2, best)) * mix(1., .3, smoothstep(.9, 1., best)) * (.85 + .3 * hue); o.m = .8; o.r = .24; o.i = .35; o.n = at * 1.1;`],
  ['wood', 'Parke ahşap', '#7a4524', '#d99a5b', 'Balıksırtı kakma ahşap, cilalı', 'nature',
    `float col = floor(q.x / 9.), si = mod(col, 2.) < 1. ? 1. : -1.; vec2 g = vec2(q.x - col * 9., q.y + si * (q.x - col * 9.) * .9); float pl = floor(g.y / 4.6), h = fxHash(vec2(pl, col)); vec2 u = vec2(q.y * si * .74 + q.x, g.y) + h * 40.; float gr = fxClouds(vec2(u.x * .06, u.y * 1.1)) * .6 + fxNoise(vec2(u.x * .2, u.y * 5.)) * .4; float gap = min(abs(fract(g.y / 4.6) - .5) * -2. + 1., min(g.x, 9. - g.x) * .3); o.c = mix(a, b, smoothstep(.25, .75, gr) * .7 + h * .3) * mix(.45, 1., smoothstep(.02, .09, gap)) * (.92 + .16 * sin(h * 9. + t.x * 5.)); o.r = .42; o.n = vec2(0., (gr - .5) * .1);`],
  ['abalone', 'Abalon sedefi', '#0f5f78', '#f3c6ff', 'Deniz kabuğunun içi', 'nature',
    `float w = fxNoise(q * .03 + vec2(fxNoise(q * .035 + 5.), fxNoise(q * .035 + 50.)) * 1.2), l = w * 5. + t.x * 1.3 - t.y; vec3 p = fxPearl(l * .55); o.c = mix(a, b, .5 + .5 * sin(l * 5.)) * .55 + p * p * .6; o.c *= 1. - .5 * smoothstep(.06, 0., abs(fract(w * 11.) - .5)); o.e = p * pow(.5 + .5 * sin(l * 6. + 1.), 8.) * .25; o.m = .45; o.r = .12; o.i = .8; o.n = vec2(sin(l * 3.), cos(l * 3.)) * .05;`],
  ['water', 'Havuz suyu', '#0b86c9', '#d9fbff', 'Dipte gezen ışık ağı', 'nature',
    `vec2 s = fxSlope(q * .09) * .35; float k = smoothstep(.17, .0, fxVor(q / 9. + s + t * .8).x), k2 = smoothstep(.2, .0, fxVor(q / 7. - s - t * .5 + 9.).x); k = k * .7 + k2 * .5; o.c = mix(a * (.75 + .4 * fxClouds(q * .05)), b, clamp(k * k * .8, 0., 1.)); o.e = b * k * k * .22; o.r = .05; o.n = s * .5;`],
  ['aurora', 'Kuzey ışıkları', '#06122e', '#5cffb0', 'Gece göğünde yeşil perdeler', 'nature',
    `float w = q.x * .035 + fxNoise(vec2(q.x * .035, q.y * .018) + t * .8) * 2.6 + t.x * .8, c1 = pow(.5 + .5 * sin(w * 4.), 2.5) * (.55 + .6 * fxNoise(vec2(q.x * 1.1 + w * 4., q.y * .03))) * smoothstep(1.2, .2, q.y / 140.); o.c = a * (.8 + .5 * fxNoise(q * .05)); o.e = mix(b, vec3(.65, .2, 1.), smoothstep(.7, .1, q.y / 110.) * .75) * c1 * .8; vec4 v = fxCel(q / 5.); o.e += vec3(1.) * smoothstep(.07, .0, length(v.xy)) * step(.6, fxHash(v.zw)) * .6; o.r = .25;`],
  ['morpho', 'Kelebek kanadı', '#0a4bff', '#7fe9ff', 'Metalik mavi pullar, siyah damar', 'nature',
    `vec4 v = fxVor(q * vec2(1., .55) / 13.); float l = .5 + .5 * cos(t.x * 9. - t.y * 4. + q.y * .05 + v.y * 2.4), g = fxNoise(vec2(q.x * 2., q.y * 4.)); o.c = mix(mix(a * .35, b, l * l) * (.75 + .4 * g), vec3(.008, .008, .02), smoothstep(.075, .035, v.x)); o.e = a * l * l * .12; o.m = .55; o.r = .25; o.i = .3;`],
  ['peacock', 'Tavus tüyü', '#0d7a63', '#e0b23a', 'Göz göz yeşil, altın ve lacivert', 'nature',
    `vec3 s = fxScale(q / 13.); vec2 f = q / 13. - s.xy; float r = length(f * vec2(1.15, .9) - vec2(0., .02)), an = atan(f.x, f.y + .9), l = .6 + .5 * cos(t.x * 9. + s.x * 1.3 + r * 5.), g = .75 + .35 * sin(an * 90. + r * 6.); o.c = a * g * l; o.c = mix(o.c, b * g * (.6 + .6 * l), smoothstep(.36, .33, r)); o.c = mix(o.c, vec3(.0, .45, .55) * (.7 + .7 * l), smoothstep(.26, .23, r)); o.c = mix(o.c, vec3(.01, .015, .16), smoothstep(.15, .12, length(f - vec2(0., .06)))); o.c *= .55 + .5 * s.z; o.m = .5; o.r = .25; o.i = .5;`],
  ['snake', 'Yılan derisi', '#4b5a2a', '#e2d59a', 'Baklava dizili parlak pullar', 'nature',
    `vec2 g = vec2(q.x / 3.4 + q.y / 5., q.x / 3.4 - q.y / 5.), i = floor(g), f = fract(g) - .5; float d = max(abs(f.x), abs(f.y)), m = abs(mod(i.x, 8.) - 3.5) + abs(mod(i.y, 8.) - 3.5), l = fxBands(t.x * 8. + i.x * .3 - i.y * .2); vec3 c = m < 3.2 ? b : m < 4.8 ? a * .25 : a; o.c = c * (.75 + .4 * l) * smoothstep(.5, .38, d); o.r = .28; o.m = .15; o.n = vec2(f.x + f.y, f.x - f.y) * .5;`],
  ['leopard', 'Leopar', '#e8a651', '#2b1609', 'Gül desenli yumuşak tüy', 'nature',
    `vec4 v = fxCel(q / 8.); float n = fxNoise(q * .55), r = length(v.xy) + (n - .5) * .22, k = smoothstep(.13, .08, abs(r - .28)) * smoothstep(.3, .42, fxNoise(q * .33 + 7.)), g = fxNoise(vec2(q.x * 4., q.y * 1.3)); o.c = mix(mix(a, a * .62, smoothstep(.26, .2, r)), b, k) * (.78 + .4 * g); o.r = .85; o.n = vec2(g - .5, 0.) * .25;`],
  ['tiger', 'Kaplan çizgisi', '#ff9430', '#1d0f0a', 'Yanlardan gelen siyah çizgiler', 'nature',
    `float w = q.y * .13 + fxNoise(q * vec2(.05, .025)) * 3.4, n = fxNoise(q * vec2(.12, .3)), k = smoothstep(.62, .74, .5 + .5 * sin(w * 5.) + (n - .5) * .35), g = fxNoise(vec2(q.x * 1.2, q.y * 4.5)); o.c = mix(mix(a, vec3(1., .93, .84), smoothstep(.6, .85, fxClouds(q * .03 + 4.)) * .8), b, k) * (.78 + .4 * g); o.r = .85; o.n = vec2(0., g - .5) * .25;`],
  ['sky', 'Pamuk bulut', '#6fb7ff', '#ffffff', 'Mavi gökte kabarık bulutlar', 'nature',
    `float n = fxClouds(q * .05 + t * .35), k = smoothstep(.42, .6, n), s = fxClouds(q * .05 + vec2(.0, -.35) + t * .35); o.c = mix(a * mix(1.1, .85, q.y / 140.), b * mix(.82, 1., smoothstep(-.05, .1, n - s + .04)), k); o.r = .8; o.n = fxSlope(q * .05) * .25 * k;`],
  ['flake', 'Kar tanesi', '#2d6fd6', '#f2fbff', 'Büyük kristal kar taneleri', 'nature',
    `vec4 v = fxCel(q / 12.); float h = fxHash(v.zw), r = length(v.xy) * 2.5, an = abs(mod(atan(v.y, v.x) + h * 6.283 + t.x * .8, 1.0472) - .5236); vec2 p = r * vec2(cos(an), sin(an)); float k = smoothstep(.06, .02, p.y) * step(r, .92); for (int j = 1; j < 4; j++) { float x = float(j) * .22; vec2 d = p - vec2(x, 0.); float al = dot(d, vec2(.5, .866)); k = max(k, smoothstep(.05, .015, abs(dot(d, vec2(.866, -.5)))) * step(0., al) * step(al, .34 - x * .28)); } float l = fxFlash(h * 9. + r, t, 2.); o.c = mix(a * (.7 + .5 * fxClouds(q * .07)), b, k * (.6 + .4 * l)); o.e = b * k * pow(l, 4.) * .4; o.m = .2 * k; o.r = .15; o.i = .2;`],
  ['sand', 'Çöl kumu', '#c98a4b', '#ffe3b0', 'Rüzgârın çizdiği dalgalar', 'nature',
    `float w = q.y * .55 + fxNoise(q * .05) * 7., l = .5 + .5 * sin(w * 2.), g = fxHash(floor(q * 7.)); o.c = mix(a, b, smoothstep(.1, .9, l) * .75 + (g - .5) * .2); o.e = b * step(.985, g) * fxFlash(g * 900., t, 6.) * .9; o.r = .95; o.n = vec2(0., cos(w * 2.)) * -.3;`],
  ['leaves', 'Yapraklar', '#0f5a34', '#9be07a', 'Üst üste orman yaprakları', 'nature',
    `o.c = a * .35; for (int j = 0; j < 3; j++) { float z = float(j); vec4 v = fxCel(q / 9. + z * 4.7); float h = fxHash(v.zw + z); vec2 p = fxTurn(v.xy, h * 6.283); float e = .24 * (1. - p.x * p.x * 4.5) - abs(p.y), k = smoothstep(.0, .025, e); if (abs(p.x) < .47) { vec3 c = mix(a, b, h * .6 + z * .15) * (.75 + .35 * step(p.y, 0.)) * (1. - .35 * smoothstep(.03, .01, abs(p.y))) * (1. - .16 * smoothstep(.3, .45, abs(fract((p.x + abs(p.y)) * 9.) - .5))); o.c = mix(mix(o.c, o.c * .5, smoothstep(-.06, .0, e)), c, k); o.n = mix(o.n, vec2(0., sign(p.y) * .2), k); } } o.r = .35;`],
  ['coral', 'Mercan', '#ff6f61', '#fff0dd', 'Labirent gibi kıvrılan kabartma', 'nature',
    `float w = sin(q.x * .55 + fxNoise(q * .16) * 7.) + sin(q.y * .55 + fxNoise(q * .16 + 30.) * 7.), k = smoothstep(-.35, .35, w); o.c = mix(a * .55, mix(a, b, k), k * .8 + .2) * (.9 + .2 * fxNoise(q * 2.)); o.r = .5; o.n = vec2(dFdx(w), -dFdy(w)) * 1.4;`],
  ['drops', 'Su damlaları', '#4aa3d8', '#ffffff', 'Camda duran damlalar', 'nature',
    `o.c = a * (.7 + .5 * fxClouds(q * .04)); o.r = .2; for (int j = 0; j < 2; j++) { vec4 v = fxCel(q / (6.5 - float(j) * 3.4) + float(j) * 9.); float h = fxHash(v.zw), R = .16 + .24 * h, r = length(v.xy) / R; if (r < 1.) { o.c = a * (.55 + .75 * smoothstep(-1., 1., v.y / R)); o.c = mix(o.c, b, smoothstep(.28, .12, length(v.xy / R - vec2(-.35, -.4) - t * .4)) + .35 * smoothstep(.75, 1., r) * step(0., v.y)); o.n = v.xy / R * .9; o.r = .04; } }`],
  ['velvet', 'Kadife', '#7a1238', '#ff7fae', 'Okşanmış gibi yön değiştiren tüyler', 'fabric',
    `float nap = .5 + .5 * sin(fxNoise(q * .13) * 9. + t.x * 7. + t.y * 5.), h = fxHash(floor(q * 9.)), h2 = fxNoise(q * 5.); o.c = a * (.45 + .35 * h2 + .15 * h) + b * nap * nap * (.22 + .3 * h); o.r = 1.; o.n = (vec2(h, fxHash(floor(q * 9.) + 5.)) - .5) * .5;`],
  ['satin', 'Saten', '#b3124f', '#ff9cc4', 'Dökümlü, yumuşak parlayan kumaş', 'fabric',
    `float w = fxClouds(q * .02 + fxClouds(q * .025)) * 9. + q.x * .03, l = .5 + .5 * sin(w * 1.8 + t.x * 6. - t.y * 4.); o.c = mix(a * .55, b, l * l * .85) * (.96 + .06 * sin(q.x * 14.)); o.m = .3; o.r = .34; o.n = vec2(cos(w * 1.8), sin(w)) * .18;`],
  ['denim', 'Kot kumaşı', '#23406e', '#a9c4e8', 'Çapraz dokuma mavi kot', 'fabric',
    `float s = fract((q.x + q.y) * .62), n = fxNoise(q * vec2(.4, 3.)) * .5 + fxNoise(q * vec2(3., .4)) * .5; o.c = mix(a, b, smoothstep(.42, .3, s) * (.35 + .55 * n)) * (.75 + .4 * fxClouds(q * .06)); o.r = 1.; o.n = vec2(.707) * (s - .5) * .35;`],
  ['knit', 'Örgü kazak', '#d8344a', '#fff4ea', 'Yılbaşı kazağı gibi ilmekler', 'fabric',
    `float c = fract(q.x / 4.) - .5, y = q.y / 3.2 + abs(c) * 1.5, i = floor(y), f = fract(y) - .5, d = length(vec2((abs(c) - .25) * 2.6, f * 1.1)), rw = mod(i, 10.), cl = floor(q.x / 4.); float k = rw < 1. || rw > 6. && rw < 7.5 ? 1. : rw > 2.5 && rw < 4.5 ? step(mod(cl + rw, 2.), .5) : 0.; o.c = mix(a, b, k) * (.35 + .75 * smoothstep(.62, .15, d)) * (.9 + .2 * fxNoise(q * vec2(5., 2.))); o.r = 1.; o.n = vec2((abs(c) - .25) * sign(c), f) * 1.1;`],
  ['plaid', 'Ekose', '#b3202e', '#143a2c', 'Sıcacık battaniye kareleri', 'fabric',
    `vec2 g = fract(q / 17.), h = fract(q / 17. + .5); float x = step(.3, g.x) * step(g.x, .7), y = step(.3, g.y) * step(g.y, .7), tw = step(.5, fract((q.x + q.y) * .8)); o.c = mix(a, b, (x + y) * .5); vec2 l = smoothstep(.035, .02, abs(h - .5)); o.c = mix(o.c, vec3(1., .9, .55), l.x * (.35 + .5 * tw)); o.c = mix(o.c, vec3(1., .9, .55), l.y * (.85 - .5 * tw)); o.c *= .82 + .2 * tw + .1 * fxNoise(q * 3.); o.r = 1.;`],
  ['leather', 'Deri', '#5a2c18', '#c98452', 'Damarlı, hafif cilalı deri', 'fabric',
    `vec4 v = fxVor(q / 2.5 + fxSlope(q * .2) * .2); float k = smoothstep(.0, .16, v.x); o.c = mix(a * .45, mix(a, b, .15 + .35 * fxClouds(q * .05)), k); o.r = .42; o.n = fxCel(q / 2.5 + fxSlope(q * .2) * .2).xy * .35;`],
  ['quilt', 'Kapitone', '#f6c3d8', '#ffd36b', 'Kabarık dikişli, altın düğmeli', 'fabric',
    `vec2 g = fxTurn(q, .7854) / 9., f = fract(g) - .5; vec2 e = .5 - abs(f); float m = min(e.x, e.y), k = smoothstep(.0, .3, m), c = length(.5 - abs(f)); o.c = a * (.55 + .5 * k); o.c *= 1. - .3 * smoothstep(.045, .02, m) * step(.5, fract((g.x + g.y) * 6.)); float bt = smoothstep(.13, .11, c); o.c = mix(o.c, b, bt); o.m = bt * .9; o.r = mix(.42, .15, bt); o.n = fxTurn(f, -.7854) * (1. - bt) * 1.3;`],
  ['plush', 'Peluş', '#c99772', '#ffeeda', 'Sarılmalık uzun tüyler', 'fabric',
    `vec2 s = fxSlope(q * .1); float n = fxNoise(vec2(q.x * 3. + s.x * 4., q.y * .7 + s.y * 3.)), n2 = fxNoise(vec2(q.x * 6., q.y * 1.4) + s * 5.); float l = n * .65 + n2 * .35; o.c = mix(a * .6, b, smoothstep(.15, .85, l)) * (.85 + .25 * sin(fxNoise(q * .09) * 8. + t.x * 6.)); o.r = 1.; o.n = vec2(l - .5, 0.) * .7;`],
  ['cord', 'Fitilli kadife', '#6b4a2c', '#d6a26a', 'Dikey yumuşak yollar', 'fabric',
    `float f = fract(q.x / 2.6) - .5, k = sqrt(max(0., 1. - f * f * 4.)), n = fxNoise(q * vec2(4., 2.)); o.c = mix(a * .35, mix(a, b, .5 + .5 * sin(t.x * 7. + f * 2.)), k) * (.8 + .3 * n); o.r = 1.; o.n = vec2(f * 1.5, (n - .5) * .2);`],
  ['wicker', 'Hasır', '#a8743a', '#f3d59a', 'Kedi sepeti gibi örülmüş', 'fabric',
    `vec2 g = q / 4.2, i = floor(g), f = fract(g) - .5; bool s = mod(i.x + i.y, 2.) < 1.; vec2 p = s ? f : f.yx; float k = sqrt(max(0., 1. - p.y * p.y * 4.4)) * (.65 + .35 * cos(p.x * 3.14)), n = fxNoise(s ? vec2(q.x * .4, q.y * 5.) : vec2(q.y * .4, q.x * 5.)); o.c = mix(a * .3, mix(a, b, n), k); o.r = .5; o.n = (s ? vec2(p.x, p.y * 2.) : vec2(p.y * 2., p.x)) * .55;`],
  ['paws', 'Pati izi', '#ffd3e4', '#ff6fa8', 'Her yerde küçük patiler', 'cute',
    `vec2 g = q / 9.; g.x += .5 * mod(floor(g.y), 2.); vec2 i = floor(g), f = fxTurn(fract(g) - .5, (fxHash(i) - .5) * 1.2); float k = smoothstep(.02, -.02, fxPaw(f * 2.7)); o.c = mix(a, b, k); o.r = mix(.4, .14, k); o.i = k * .3; o.n = -f * k * .9;`],
  ['hearts', 'Kalpler', '#ff8fbf', '#fff0f6', 'Kabarık, parlak kalpler', 'cute',
    `vec2 g = q / 7.; g.x += .5 * mod(floor(g.y), 2.); vec2 f = fract(g) - .5; float d = fxHeart(f / .36), k = smoothstep(.03, -.03, d), l = fxFlash(fxHash(floor(g)) * 9., t, 3.); o.c = mix(a, mix(b, fxHolo(f.x + t.x), .15 + .2 * l), k) * (1. - .2 * smoothstep(.25, .0, abs(d)) * (1. - k)); o.r = .13; o.i = .3 * k; o.n = f * k * 1.6;`],
  ['candy', 'Şeker kamışı', '#ffffff', '#ff3f5f', 'Çapraz parlak şeker çizgileri', 'cute',
    `float w = (q.x + q.y * .8) / 9., f = fract(w), k = smoothstep(.02, .05, f) * smoothstep(.52, .49, f), n = smoothstep(.02, .035, abs(f - .75) - .02); o.c = mix(mix(b, a, n), b, k); o.c *= .93 + .1 * sin(w * 6.283 * 2.); o.r = .08; o.n = vec2(.7, .55) * sin(w * 12.566) * .14;`],
  ['sprinkle', 'Şeker serpme', '#ffc6dd', '#ffffff', 'Pasta kreması üstünde renkli şekerler', 'cute',
    `o.c = a * (.95 + .08 * fxNoise(q * .3)); for (int j = 0; j < 3; j++) { vec4 v = fxCel(q / 4. + float(j) * 7.3); vec2 h = fxHash2(v.zw + float(j)), p = fxTurn(v.xy, h.x * 6.283); float d = length(vec2(max(abs(p.x) - .2, 0.), p.y)); float k = smoothstep(.1, .08, d); o.c *= 1. - .18 * smoothstep(.16, .08, d) * (1. - k); o.c = mix(o.c, mix(fxHolo(h.y), b, .2) + smoothstep(.035, .0, abs(p.y + .035)) * .35, k); } o.r = .16; o.n = fxSlope(q * .15) * .12;`],
  ['jelly', 'Jöle', '#ff5f9e', '#ffd6e8', 'Yarı saydam, titrek ve ıslak', 'cute',
    `vec2 s = fxSlope(q * .07); float g = smoothstep(.95, .0, length(q / vec2(100., 140.) - .5 - t)); o.c = mix(a, b, fxClouds(q * .05) * .5 + g * .25); o.e = a * (.14 + .3 * g); vec4 v = fxCel(q / 5.5 + t * .6); float h = fxHash(v.zw), r = length(v.xy); o.c = mix(o.c, b, smoothstep(.03, .0, abs(r - .07 - h * .1)) * step(.5, h) * .7); o.r = .04; o.n = s * .55;`],
  ['polka', 'Puantiye', '#fff3f7', '#ff86b4', 'Eşit aralıklı tatlı noktalar', 'cute',
    `vec2 g = q / 6.; g.x += .5 * mod(floor(g.y), 2.); vec2 f = fract(g) - .5; float k = smoothstep(.29, .265, length(f)); o.c = mix(a, b, k); o.r = mix(.45, .12, k); o.n = f * k * 1.8;`],
  ['check', 'Puf dama', '#ffd9ec', '#c9b6ff', 'Şişme dama kareleri', 'cute',
    `vec2 g = q / 6., f = fract(g) - .5; float s = mod(floor(g.x) + floor(g.y), 2.), m = .5 - max(abs(f.x), abs(f.y)); o.c = mix(a, b, s) * (.7 + .34 * smoothstep(.0, .14, m)); o.r = .12; o.n = f * f * f * 5.;`],
  ['sakura', 'Sakura', '#ffe3ee', '#ff8fbd', 'Savrulan kiraz çiçekleri', 'cute',
    `o.c = a * (.94 + .1 * fxClouds(q * .06)); for (int j = 0; j < 2; j++) { vec4 v = fxCel(q / (10. - float(j) * 4.) + float(j) * 6.); float h = fxHash(v.zw), an = mod(atan(v.y, v.x) + h * 6.283, 1.2566) - .6283, r = length(v.xy) * 2.4, e = .55 + .35 * cos(an * 2.5) - .22 * smoothstep(.16, .0, abs(an)) - r, k = smoothstep(.0, .06, e); o.c = mix(o.c, mix(b, vec3(1.), smoothstep(.15, .8, r) * .65), k); o.c = mix(o.c, vec3(1., .75, .2), smoothstep(.15, .1, r)); o.n = mix(o.n, v.xy * .5, k); } o.r = .3; o.i = .15;`],
  ['daisy', 'Papatya', '#8fd6ff', '#ffc61a', 'Beyaz yapraklı, sarı göbekli', 'cute',
    `vec2 g = q / 10.; g.x += .5 * mod(floor(g.y), 2.); vec2 f = fract(g) - .5; float h = fxHash(floor(g)), r = length(f) * 2.4, an = atan(f.y, f.x) + h * 6.; float e = .5 + .42 * abs(cos(an * 5.)) - r, k = smoothstep(.0, .07, e); o.c = mix(a * (1. - .2 * smoothstep(-.2, .0, e)), vec3(1.) * (.82 + .18 * abs(cos(an * 5.))), k); float c = smoothstep(.31, .27, r); o.c = mix(o.c, b * (.85 + .25 * fxNoise(q * 3.)), c); o.r = .4; o.n = f * k * .8;`],
  ['cotton', 'Pamuk şeker', '#ffb3dc', '#a8dcff', 'Pembe mavi yumuşacık', 'cute',
    `float n = fxClouds(q * .035 + fxSlope(q * .05) * .2), g = fxNoise(q * vec2(2.2, 3.1) + fxSlope(q * .2)); o.c = mix(a, b, smoothstep(.3, .7, n)) * (.88 + .2 * g) + (fxPearl(n * 2. + t.x) - .5) * .08; o.e = o.c * .08; o.r = .9; o.n = fxSlope(q * .3) * .15;`],
  ['fish', 'Balıklar', '#bdeeff', '#ff8a5c', 'Kedilerin en sevdiği desen', 'cute',
    `vec2 g = q / vec2(11., 7.); g.x += .5 * mod(floor(g.y), 2.); float s = mod(floor(g.y), 2.) < 1. ? 1. : -1.; vec2 f = (fract(g) - .5) * vec2(11. * s, 7.) / 7.; float d = length((f - vec2(.08, 0.)) * vec2(1., 1.9)) - .4, tl = max(abs(f.y) + (f.x + .34) * .75 - .05, -f.x - .64); float k = smoothstep(.02, -.01, min(d, tl)); o.c = mix(a, b * (.85 + .25 * step(.5, fract((f.x + abs(f.y) * .6) * 6.)) * step(d, 0.)), k); o.c = mix(o.c, vec3(.03), smoothstep(.055, .04, length(f - vec2(.3, -.06)))); o.r = .18; o.i = k * .25; o.n = f * k * .5;`],
  ['pixel', 'Piksel', '#5a3fd6', '#8ff7e2', 'Retro oyun kareleri', 'cute',
    `vec2 i = floor(q / 2.4), f = abs(fract(q / 2.4) - .5); float n = floor((fxClouds(i * .16 + t * .4) * 1.15 + fxHash(i) * .22) * 5.) / 5.; o.c = mix(a, b, clamp(n * 1.3 - .2, 0., 1.)) * mix(1., .82, smoothstep(.4, .47, max(f.x, f.y))); o.r = .3;`],
  ['calico', 'Üç renk kedi', '#ef9440', '#2e2320', 'Beyaz, turuncu ve siyah tüy', 'cute',
    `float n = fxClouds(q * .045), m = fxClouds(q * .045 + 40.), g = fxNoise(vec2(q.x * 4., q.y * 1.1) + fxSlope(q * .1) * 2.); o.c = vec3(.95, .92, .88); o.c = mix(o.c, a, smoothstep(.5, .54, n + (g - .5) * .08)); o.c = mix(o.c, b, smoothstep(.56, .6, m + (g - .5) * .08)); o.c *= .75 + .4 * g; o.r = .9; o.n = vec2(g - .5, 0.) * .35;`],
  ['slime', 'Balçık', '#3fcf5e', '#e6ff9a', 'Islak, parlak ve yapışkan', 'cute',
    `vec2 s = fxSlope(q * .06); vec4 v = fxCel(q / 8. + s * .3); float r = length(v.xy), k = smoothstep(.45, .15, r); o.c = mix(a * .7, mix(a, b, .5), k); o.e = a * .1 + b * k * .08; o.c += smoothstep(.12, .04, length(v.xy + vec2(.12, .14) - t * .15)) * .6; o.r = .04; o.n = v.xy * .9 + s * .2;`],
  ['ebru', 'Ebru', '#1f5fa8', '#ff8f6b', 'Suda yüzen boya, taraklı desen', 'culture',
    `vec2 p = q * .035; for (int i = 0; i < 4; i++) p += vec2(sin(p.y * 2.6 + float(i) * 1.7), cos(p.x * 2.6 + float(i) * 2.3)) * .33; float w = (p.x + p.y * .7) * 5., i = floor(w), f = fract(w), h = fxHash(vec2(i, 6.)); vec3 c = h < .32 ? a : h < .6 ? b : h < .8 ? vec3(1., .96, .88) : mix(a, b, .5) * .45; o.c = c * (.9 + .15 * fxNoise(q * .8)) * mix(.75, 1., smoothstep(.0, .06, min(f, 1. - f))); o.r = .42;`],
  ['cini', 'İznik çinisi', '#123c9c', '#e0362c', 'Sırlı mavi, beyaz ve mercan kırmızısı', 'culture',
    `vec2 g = q / 17., f = fract(g) - .5; float r = length(f) * 2., an = atan(f.y, f.x), p8 = abs(cos(an * 4.)); vec3 w = vec3(.96, .97, .98); o.c = w; o.c = mix(o.c, a, smoothstep(.03, .0, abs(r - .62 - .22 * p8) - .035)); o.c = mix(o.c, vec3(.05, .62, .68), smoothstep(.02, -.02, r - .3 - .26 * p8)); o.c = mix(o.c, w, smoothstep(.02, -.02, r - .22 - .22 * p8)); o.c = mix(o.c, b, smoothstep(.02, -.02, r - .1 - .2 * pow(abs(sin(an * 4.)), 2.))); vec2 c = .5 - abs(f); float rc = length(c) * 2., ac = atan(c.y, c.x); o.c = mix(o.c, a, smoothstep(.02, -.02, rc - .24 - .14 * abs(cos(ac * 4.)))); o.c = mix(o.c, b, smoothstep(.02, -.02, rc - .12)); float m = min(c.x, c.y); o.c = mix(vec3(.62, .64, .66), o.c, smoothstep(.004, .016, m)); o.r = .06; o.n = fxSlope(q * .12) * .05 - sign(f) * step(abs(c.yx), c) * smoothstep(.04, .0, m) * .3;`],
  ['kilim', 'Kilim', '#a3202b', '#f1b84a', 'El dokuması baklavalar', 'culture',
    `vec2 p = floor(q / .95) * .95, g = p / vec2(21., 27.); vec2 f = abs(fract(g) - .5); float d = floor((f.x + f.y) * 14.); vec3 k = d < 1. ? b : d < 3. ? vec3(.08, .1, .22) : d < 4. ? vec3(.97, .92, .82) : d < 7. ? a : d < 8. ? b : d < 10. ? vec3(.05, .28, .32) : d < 11. ? vec3(.97, .92, .82) : a * .55; o.c = k * (.8 + .25 * fxHash(p)) * (.85 + .15 * sin(q.y * 6.6)); o.r = 1.; o.n = vec2(0., sin(q.y * 6.6)) * .2;`],
  ['selcuk', 'Selçuklu yıldızı', '#0e3f4f', '#f0c052', 'Sekiz köşeli yıldızlar, altın çizgi', 'culture',
    `vec2 f = abs(fract(q / 15.) - .5), c = .5 - f; float s = min(max(f.x, f.y), (f.x + f.y) * .7071), s2 = min(max(c.x, c.y), (c.x + c.y) * .7071), l = max(smoothstep(.024, .012, abs(s - .27)), max(smoothstep(.024, .012, abs(s - .17)), smoothstep(.024, .012, abs(s2 - .15)))); l = max(l, smoothstep(.02, .01, min(f.x, f.y)) * step(.27, s) * step(.15, s2)); o.c = mix(a * (s < .17 ? 1.7 : s < .27 ? .6 : s2 < .15 ? 1.4 : 1.), b * (.6 + .7 * fxBands(q.x * .07 + q.y * .05 + t.x * 9.)), l); o.m = l; o.r = mix(.25, .15, l); o.n = vec2(dFdx(l), -dFdy(l)) * .5;`],
  ['seigaiha', 'Japon dalgası', '#143a7a', '#f4f8ff', 'İç içe yarım daireler', 'culture',
    `vec3 s = fxScale(q / 9.); float r = length(q / 9. - s.xy); float l = smoothstep(.06, .1, abs(fract(r * 7.) - .5) - .12); o.c = mix(b, a, l) * (.75 + .3 * s.z); o.m = .15; o.r = .25; o.i = .2; o.e = b * (1. - l) * fxFlash(fxHash(s.xy) * 9., t, 4.) * .3;`],
  ['deco', 'Art deco', '#0f1420', '#e9bd5c', 'Altın yelpazeler', 'culture',
    `vec3 s = fxScale(q / vec2(13., 13.)); vec2 f = q / 13. - s.xy; float r = length(f), an = atan(f.x, f.y + .0001) * 5.73, l = smoothstep(.12, .05, abs(fract(an) - .5)) * step(.18, r) * step(r, .46); l = max(l, smoothstep(.018, .008, abs(r - .47))); l = max(l, smoothstep(.018, .008, abs(r - .18))); l = max(l, smoothstep(.1, .085, r)); o.c = mix(a * (.8 + .4 * s.z), b * (.55 + .75 * fxBands(q.x * .06 + q.y * .06 + t.x * 9.)), l); o.m = l; o.r = mix(.3, .15, l);`],
  ['nazar', 'Nazar boncuğu', '#1030c8', '#7fd4ff', 'Kem gözlerden koruyan cam boncuklar', 'culture',
    `vec2 g = q / 9.; g.x += .5 * mod(floor(g.y), 2.); vec2 f = fract(g) - .5; float r = length(f), e = length(f - t * .05); o.c = a * .25; o.c = mix(o.c, a, smoothstep(.47, .45, r)); o.c = mix(o.c, vec3(1.), smoothstep(.3, .28, e)); o.c = mix(o.c, b, smoothstep(.2, .18, e)); o.c = mix(o.c, vec3(.01, .01, .03), smoothstep(.1, .08, e)); o.c = mix(o.c, vec3(1.), smoothstep(.09, .03, length(f + vec2(.17, .2) - t * .12)) * .85); o.r = .05; o.n = f * step(r, .47) * 1.1;`],
  ['mosaic', 'Mozaik', '#1b7f8c', '#ffd9a0', 'Antik küçük taş kareler', 'culture',
    `vec2 g = q / 2.9 + fxSlope(q * .03) * .25; vec2 i = floor(g), f = abs(fract(g) - .5); float h = fxHash(i), w = .5 + .5 * sin(length(i - vec2(17., 21.)) * .8); o.c = mix(vec3(.75, .72, .66), mix(a, b, step(.5, w * .8 + h * .3)) * (.7 + .5 * h), smoothstep(.47, .4, max(f.x, f.y))); o.r = .2; o.n = (fxHash2(i + 3.) - .5) * .35; o.e = b * fxFlash(h * 9., t, 8.) * .15;`],
  ['topo', 'Harita çizgileri', '#f4ead2', '#b06a3a', 'Dağların yükseklik eğrileri', 'culture',
    `float n = fxClouds(q * .028) * 14., f = abs(fract(n) - .5), m = step(mod(floor(n), 4.), .5); float w = fwidth(n) + .001, l = smoothstep(w * (1.2 + m), 0., .5 - f); o.c = mix(mix(a, a * mix(vec3(1.), b, .35), smoothstep(5., 10., n)), b, l * (.55 + .45 * m)); o.r = .75;`],
  ['origami', 'Kâğıt katlama', '#ff9e80', '#fff1d6', 'Katlanmış renkli üçgenler', 'culture',
    `vec2 g = q / 8.5, i = floor(g), f = fract(g); float s = mod(i.x + i.y, 2.) < 1. ? step(f.x, f.y) : step(1., f.x + f.y), h = fxHash(i + s * 9.); vec2 n = fxDir(h + s * .5); o.c = mix(a, b, .2 + .6 * h) * (.78 + .3 * (.5 + dot(n, t + vec2(.2, -.3)))) * (.95 + .07 * fxNoise(q * 2.5)); o.r = .85; o.n = n * .22;`],
  ['comic', 'Çizgi roman', '#ffe14d', '#ff3d5a', 'Baskı noktaları büyür küçülür', 'culture',
    `vec2 g = fxTurn(q, .5) / 2.4, f = fract(g) - .5; float s = .5 + .5 * sin(q.x * .06 + q.y * .045 + t.x * 5. - t.y * 3.), k = smoothstep(.05, -.03, length(f) - .08 - .5 * s); o.c = mix(a, b, k); o.r = .6;`],
  ['aqua', 'Sulu boya', '#7fb8ff', '#ff9fc6', 'Kâğıda dağılmış lekeler', 'culture',
    `o.c = vec3(.99, .975, .95) * (.96 + .05 * fxNoise(q * 3.)); for (int j = 0; j < 3; j++) { float z = float(j), n = fxClouds(q * (.03 + z * .012) + z * 21.) - .5 + z * .015; vec3 c = z < .5 ? a : z < 1.5 ? b : mix(a, b, .5); float k = smoothstep(.0, .012, n), e = smoothstep(.05, .0, n) * k; o.c *= mix(vec3(1.), c, k * (.55 + .4 * e) * (.8 + .3 * fxNoise(q * .3))); } o.r = .9;`],
  ['galaxy', 'Derin galaksi', '#120a3a', '#b04dff', 'Yıldızlar yüzeyin altında, derinde', 'glow',
    `float n = fxClouds(q * .045 + t * .5), n2 = fxClouds(q * .08 + 20. + t * .9); o.c = a * (.5 + .6 * n2) + b * smoothstep(.42, .72, n) * .75 + fxHolo(n2 * 1.4 + .3) * smoothstep(.5, .75, n * n2 * 2.) * .22; for (int i = 0; i < 3; i++) { float z = float(i); vec2 g = q / (2.6 + z * 1.5) + t * (1.2 + z * 1.6) * vec2(1., -1.) + z * 17., c = floor(g), s = fxHash2(c); float r = length(g - c - .2 - .6 * s), w = fxHash(c + 71.); if (w > .45) o.e += mix(vec3(1.), fxHolo(w * 3.), .35) * (smoothstep(.16 * w, .0, r) * (.5 + .5 * cos(w * 40. + t.x * 14. + t.y * 9.)) + .1 * smoothstep(.4, .0, r)); } o.r = .16;`],
  ['lava', 'Lav', '#1c0f10', '#ff6a14', 'Çatlaklardaki kor, eğdikçe canlanır', 'glow',
    `vec4 v = fxVor(q / 9. + fxSlope(q * .1) * .2); float heat = .45 + .55 * sin(fxNoise(q * .09) * 8. + t.x * 6. - t.y * 5.), g = smoothstep(.13, .0, v.x), rock = fxClouds(q * .5); o.c = a * (.5 + rock); o.e = (b * pow(g, 1.6) * 1.5 + vec3(1., .85, .4) * pow(g, 7.) * .9) * (.55 + .6 * heat) + b * .06 * heat; o.r = .8; o.n = vec2(dFdx(v.x), -dFdy(v.x)) * 1.6 * (1. - g) + (fxSlope(q * .5)) * .12;`],
  ['neon', 'Neon ızgara', '#0d0628', '#ff3fd8', 'Karanlıkta parlayan çizgiler', 'glow',
    `vec2 f = abs(fract(q / 8.) - .5); float d = .5 - max(f.x, f.y), l = .6 + .5 * sin(q.y * .09 + t.x * 9. - t.y * 6.); o.c = a; o.e = b * (smoothstep(.05, .0, d) * .9 + exp(-d * 14.) * .45) * l + vec3(1.) * smoothstep(.02, .0, d) * .35 * l; o.r = .2;`],
  ['circuit', 'Devre kartı', '#06281f', '#4dffb0', 'Eğdikçe yollardan akım geçer', 'glow',
    `vec2 g = q / 5., i = floor(g), f = fract(g) - .5; float h = fxHash(i); if (h > .5) f.x = -f.x; vec2 c = f.x + f.y > 0. ? f - .5 : f + .5; float d = abs(abs(c.x) + abs(c.y) - .5) * .7071, p = min(length(vec2(abs(f.x) - .5, f.y)), length(vec2(f.x, abs(f.y) - .5))), l = pow(.5 + .5 * sin((i.x + i.y) * .7 + h * 2. + t.x * 12. - t.y * 8.), 4.); o.c = a * (.8 + .3 * fxNoise(q)); float k = max(smoothstep(.06, .035, d), h > .78 ? smoothstep(.17, .14, p) : 0.); o.c = mix(o.c, b * .4, k); o.e = b * (k * (.15 + .85 * l) + exp(-d * 16.) * l * .3); o.r = .3; o.m = k * .6;`],
  ['matrix', 'Kod yağmuru', '#020b06', '#3dff7a', 'Aşağı akan yeşil işaretler', 'glow',
    `vec2 g = q / vec2(2.9, 3.9), i = floor(g), f = floor(fract(g) * vec2(5., 7.)); float cs = fxHash(vec2(i.x, 5.)), k = step(.5, fxHash(f + i * 17. + floor(t.x * 5. + cs * 4.))) * step(.5, f.x) * step(f.x, 3.5) * step(.5, f.y) * step(f.y, 5.5), l = fract(cs * 7. - i.y * .045 + t.y * 1.2 + t.x * (.6 + cs)); l = pow(l, 3.); l = 1. - l < .06 ? 1. : l * .8; o.c = a; o.e = (l > .99 ? mix(b, vec3(1.), .7) : b) * k * (.08 + l); o.r = .25;`],
  ['hologram', 'Hologram', '#04263d', '#4fe3ff', 'Bilim kurgu taraması', 'glow',
    `float s = .5 + .5 * sin(q.y * 5.), w = fract(q.y / 60. + t.y * 2. + t.x), n = fxNoise(vec2(floor(q.y * 1.6), floor(t.x * 9.))), sh = step(.82, n) * .8; vec2 f = abs(fract(vec2(q.x + sh, q.y) / 9.) - .5); float g = smoothstep(.47, .5, max(f.x, f.y)); o.c = a; o.e = b * (.12 + .22 * s + g * .55 + .45 * smoothstep(.12, .0, abs(w - .5))) * .8; o.r = .15; o.i = .3;`],
  ['bolt', 'Şimşek', '#120a33', '#b9a2ff', 'Dallanan elektrik', 'glow',
    `o.c = a * (.8 + .5 * fxClouds(q * .05)); o.r = .25; for (int j = 0; j < 3; j++) { float z = float(j), n = fxClouds(q * (.045 + z * .02) + z * 14. + t * (1. + z)) - .5, l = .4 + .6 * fxFlash(z * 2. + fxNoise(q * .03) * 3., t, 2.); o.e += b * (clamp(.006 / (abs(n) + .004), 0., 1.) * .8 + exp(-abs(n) * 26.) * .16) * l; o.e += vec3(1.) * smoothstep(.007, .0, abs(n)) * .5 * l; }`],
  ['plasma', 'Plazma', '#4b00c8', '#ff5f3d', 'Birbirine karışan sıcak ışıklar', 'glow',
    `float w = sin(q.x * .11 + t.x * 5.) + sin(q.y * .09 - t.y * 5.) + sin((q.x + q.y) * .07 + 2.) + sin(length(q - vec2(50., 60.)) * .16 - t.x * 6.); vec3 c = mix(a, b, .5 + .5 * sin(w * 1.6)); o.c = c * .5; o.e = c * .45 + vec3(1., .9, .7) * pow(.5 + .5 * sin(w * 1.6 + .6), 12.) * .35; o.r = .15;`],
  ['fire', 'Alev', '#2a0603', '#ff7a1a', 'Alttan yükselen ateş', 'glow',
    `vec2 p = vec2(q.x * .085, q.y * .045) + vec2(t.x * .8, t.y * 1.6); float n = fxClouds(p + fxSlope(p * 1.4) * .2), k = n + (q.y / 140. - .5) * .75; o.c = a; o.e = b * smoothstep(.3, .62, k) * .85 + vec3(1., .82, .3) * smoothstep(.48, .72, k) * .7 + vec3(1.) * smoothstep(.66, .85, k) * .4; o.r = .5;`]
];
export const matNo = key => MATS.findIndex(m => m[0] === key) + 1;
export const matsOf = look => [...new Set(Object.values(look?.mats || {}).map(m => matNo(m.id)).filter(Boolean))].sort((a, b) => a - b);   // numbers of the materials a look uses

/* small tools for the materials; needs fxHash, fxNoise, fxClouds, fxHolo… (TOOLS in card3d-fx.js) */
const KIT = `
struct FxM { vec3 c; float m, r, i; vec2 n; vec3 e; };
vec2 fxHash2(vec2 p){ return vec2(fxHash(p), fxHash(p + 37.7)); }
vec2 fxDir(float h){ return vec2(cos(h * 6.283), sin(h * 6.283)); }
vec2 fxTurn(vec2 p, float a){ float c = cos(a), s = sin(a); return vec2(p.x * c - p.y * s, p.x * s + p.y * c); }
float fxFlash(float h, vec2 t, float k){ return pow(.5 + .5 * cos(h * 3. + dot(t, fxDir(h * .37)) * 14.), k); }   // lights up at its own angle
vec4 fxVor(vec2 p){   // distance to the border between two cells, distance to the middle, cell
  vec2 n = floor(p), f = p - n, mg, mr; float md = 8.;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(i, j), r = g + fxHash2(n + g) - f; float d = dot(r, r); if (d < md) { md = d; mr = r; mg = g; } }
  float e = 8.; for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) { vec2 g = mg + vec2(i, j), r = g + fxHash2(n + g) - f; if (dot(mr - r, mr - r) > .00001) e = min(e, dot(.5 * (mr + r), normalize(r - mr))); }
  return vec4(e, sqrt(md), n + mg);
}
vec2 fxSlope(vec2 p){ float h = fxClouds(p); return vec2(fxClouds(p + vec2(.06, 0.)) - h, fxClouds(p + vec2(0., .06)) - h) / .06; }
vec4 fxCel(vec2 p){   // way to the nearest middle, cell
  vec2 n = floor(p), f = p - n, mg = vec2(0.), mr = vec2(0.); float md = 8.;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(i, j), r = f - g - .2 - .6 * fxHash2(n + g); float d = dot(r, r); if (d < md) { md = d; mr = r; mg = g; } }
  return vec4(mr, n + mg);
}
vec3 fxScale(vec2 g){   // roof tiles: middle of the tile you see, how far it is from its edge
  for (int j = 1; j >= -1; j--) { float row = floor(g.y * 2.) + float(j), sh = .5 * mod(row, 2.); vec2 c = vec2(floor(g.x - sh) + .5 + sh, row * .5); float r = length(g - c); if (r < .5 && g.y <= c.y + .5) return vec3(c, 1. - r * 2.); }
  return vec3(floor(g.x) + .5, floor(g.y * 2.) * .5, 0.);
}
float fxHeart(vec2 p){ p = vec2(abs(p.x), .92 - p.y) * .58; if (p.x + p.y > 1.) return length(p - vec2(.25, .75)) - .3536; vec2 e = p - vec2(0., 1.), f = p - .5 * max(p.x + p.y, 0.); return sqrt(min(dot(e, e), dot(f, f))) * sign(p.x - p.y); }
float fxStar(vec2 p){ float a = mod(atan(p.x, -p.y) + .6283, 1.2566) - .6283, r = length(p); vec2 q = r * vec2(cos(a), abs(sin(a))) - vec2(1., 0.), e = vec2(.4 * cos(.6283) - 1., .4 * sin(.6283)); return dot(q, normalize(vec2(-e.y, e.x))) * -1.; }
float fxPaw(vec2 p){ float d = length((p - vec2(0., .32)) * vec2(.85, 1.05)) - .42; p.x = abs(p.x); d = min(d, length((p - vec2(.26, -.52)) * vec2(1.25, 1.)) - .23); return min(d, length((p - vec2(.68, -.16)) * vec2(1.2, 1.)) - .21); }
`;
/* uM: number, size, strength, relief · uMx: how much of the card's own holo stays, shine (.5 = as made), more or less metal ·
   uMy: angle, how strongly it answers to the tilt, brightness, way of mixing (0 cover, 1 multiply, 2 screen, 3 overlay) */
const cache = new Map();
export function matCode(list){   // fxMat() with only these materials
  const key = list.join(); if (!cache.has(key)) cache.set(key, KIT + `FxM fxMat(int k, vec2 q, vec2 t, vec3 a, vec3 b){
  FxM o; o.c = a; o.m = 0.; o.r = .4; o.i = 0.; o.n = vec2(0.); o.e = vec3(0.);
${list.map(n => `  ${n === list[0] ? '' : 'else '}if (k == ${n}) { ${MATS[n - 1][6]} }`).join('\n')}
  return o;
}`); return cache.get(key);
}
export const MAT_HEAD = `
uniform sampler2D fxPart; uniform vec4 uM[9], uMy[9]; uniform vec3 uMa[9], uMb[9], uMx[9]; uniform float fxBack, uNmOn, uEdOn; uniform vec3 uNm0, uNm1, uEd;`;

/* runs where the effects of the card are known, but before the weather */
export const MAT_MAIN = `
  { float inP = fxIn(fxPl, p) * (1. - fxBack), inB = max(fxIn(fxWf, p), inP), wt = 0., W[9]; vec3 pt = texture2D(fxPart, vMapUv).rgb; int k = -1;
    vec2 o = abs(p - vec2(50., 70.)) - vec2(45., 65.); float ring = smoothstep(3.75, 4.05, length(max(o, 0.)) + min(max(o.x, o.y), 0.));
    W[0] = pt.r * (1. - inB) * (1. - ring); W[1] = pt.g * inB; W[2] = pt.b * (1. - pt.r) * inP; W[3] = pt.r * inP; W[4] = pt.g * (1. - inB) * (1. - ring); W[5] = ring; W[6] = z.g * inWin; W[7] = cat; W[8] = pt.b * fxBack;
    for (int i = 0; i < 9; i++) if (uM[i].x > .5 && W[i] > wt) { wt = W[i]; k = i; }
    if (k >= 0) { vec4 u = uM[k]; vec4 y = uMy[k]; vec3 x = uMx[k]; vec2 mid = vec2(50., 70.); FxM m = fxMat(int(u.x + .5), (fxTurn(p - mid, y.x) + mid) / u.y, fxTurn(fxL - .5, y.x) * y.y, uMa[k], uMb[k]); wt *= u.z; m.n = fxTurn(m.n, -y.x); m.c *= y.z; m.e *= y.z; m.m = clamp(m.m + x.z, 0., 1.);
      vec3 bs = diffuseColor.rgb; if (y.w > 2.5) m.c = mix(2. * bs * m.c, 1. - 2. * (1. - bs) * (1. - min(m.c, 1.)), step(.22, bs)); else if (y.w > 1.5) m.c = 1. - (1. - bs) * (1. - min(m.c, 1.)); else if (y.w > .5) m.c *= bs * 1.5;
      vec2 nn = clamp(m.n, -1., 1.) * u.w * wt; normal = normalize(normal + vec3(nn.x, -nn.y, 0.)); float self = emissive.r;
      diffuseColor.rgb = mix(diffuseColor.rgb, m.c, wt); totalEmissiveRadiance = mix(totalEmissiveRadiance, m.c * self + m.e * (.5 + x.y), wt); add *= mix(1., x.x, wt);
      metalnessFactor = mix(metalnessFactor, m.m, wt); roughnessFactor = mix(roughnessFactor, clamp(m.r * (1.9 - 1.8 * x.y), .04, 1.), wt); texelRoughness.r = mix(texelRoughness.r, m.i, wt); fxInk *= 1. - wt; fxEdge *= 1. - wt; }
  }`;

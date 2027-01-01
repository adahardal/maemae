/* Small pictures of the materials for the gallery of the workshop (atolye.html). The same code as on the card, with one simple light. */
import { MATS, matCode, matNo } from './card3d-mats.js?v=13';
import { TOOLS } from './card3d-fx.js?v=13';

const N = 132, VIEW = 34, VERT = '#version 300 es\nin vec2 p; out vec2 u; void main(){ u = p; gl_Position = vec4(p, 0., 1.); }';
let gl = null, cv = null; const programs = new Map(), done = new Map();
function start(){
  cv = document.createElement('canvas'); cv.width = cv.height = N; gl = cv.getContext('webgl2', {preserveDrawingBuffer:true, antialias:false});
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
}
function program(n){
  if (programs.has(n)) return programs.get(n);
  const p = gl.createProgram(), add = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(MATS[n - 1][0] + ': ' + gl.getShaderInfoLog(s)); gl.attachShader(p, s); };
  add(gl.VERTEX_SHADER, VERT); add(gl.FRAGMENT_SHADER, `#version 300 es
precision highp float; in vec2 u; out vec4 z; uniform vec3 a, b; uniform float size, relief;${TOOLS}${matCode([n])}
void main(){ vec2 t = vec2(.13, -.08) + u * vec2(.1, -.1), q = (vec2(50., 60.) + vec2(u.x, -u.y) * ${VIEW / 2}.) / size; FxM m = fxMat(${n}, q, t, a, b);
  vec3 N = normalize(vec3(clamp(m.n, -1., 1.) * vec2(1., -1.) * relief + u * .16, 1.)), H = normalize(vec3(-.35, .5, 1.4)); float g = mix(90., 5., m.r), s = pow(max(dot(N, H), 0.), g) * mix(.75, .06, m.r), d = .62 + .5 * max(dot(N, normalize(vec3(-.5, .7, .9))), 0.);
  vec3 c = m.c * d + mix(vec3(1.), m.c, m.m) * s * (1. + m.m) + m.e * 1.1 + fxPearl(u.x * .5 + u.y * .4) * m.i * .05; c = clamp(c, 0., 1.); z = vec4(mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)), 1.); }`);
  gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); programs.set(n, p); return p;
}
const lin = h => [1, 3, 5].map(i => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
/* → data URL */
export function thumb(id, a, b, size = 1, relief = 1){
  const n = matNo(id), m = MATS[n - 1], key = [id, a, b, size, relief].join(); if (done.has(key)) return done.get(key);
  if (!gl || gl.isContextLost()) { programs.clear(); start(); }
  const p = program(n), at = k => gl.getUniformLocation(p, k); gl.useProgram(p); gl.viewport(0, 0, N, N);
  gl.uniform3fv(at('a'), lin(a || m[2])); gl.uniform3fv(at('b'), lin(b || m[3])); gl.uniform1f(at('size'), size); gl.uniform1f(at('relief'), relief); gl.drawArrays(gl.TRIANGLES, 0, 3);
  const url = cv.toDataURL('image/jpeg', .88); if (done.size > 400) done.clear(); done.set(key, url); return url;
}

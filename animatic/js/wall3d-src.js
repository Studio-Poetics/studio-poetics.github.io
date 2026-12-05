/* 3D to-scale simulation of the 20x10 ft wall. 1 unit = 1 mm. Floor is y 0 = bottom edge of the wall.
   World: x = wall mm x - 3048, y = 3048 - wall mm y, z = distance out from the print face.
   Art and fx come unchanged from wall.js / wallfx.js. Build: see CLAUDE.md. */
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import p500 from '@fontsource/poppins/files/poppins-latin-500-normal.woff2';
import p700 from '@fontsource/poppins/files/poppins-latin-700-normal.woff2';
import p800 from '@fontsource/poppins/files/poppins-latin-800-normal.woff2';

const fontCss = document.createElement('style');
fontCss.textContent = [[500, p500], [700, p700], [800, p800]]
  .map(([w, u]) => `@font-face{font-family:Poppins;font-weight:${w};src:url(${u}) format('woff2')}`).join('');
document.head.appendChild(fontCss);

const { WALL: W, FLOW, TOUCH, SHIFT } = window.WALL;
const FX = window.WALLFX;
const $ = (id) => document.getElementById(id);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const expoOut = (u) => (u >= 1 ? 1 : 1 - Math.pow(2, -10 * u));
const smooth = (u) => u * u * (3 - 2 * u);
const wx = (x) => x - W.w / 2, wy = (y) => W.h - y; // wall mm -> world

/* ---------- hidden 2D copy of the wall: needed for getBBox (touch points, zones) ---------- */
const hidden = $('measure');
hidden.setAttribute('viewBox', `0 0 ${W.w} ${W.h}`);
hidden.innerHTML = window.WALL.build();
const tps = FX.touchPoints();
const zones = [];
FX.STEPS.forEach((st) => st.groups.forEach((id) => {
  const b = hidden.querySelector('#' + id).getBBox(), y = b.y - SHIFT;
  zones.push({ id: st.id, title: st.title, start: st.start, bx0: b.x, by0: y, bx1: b.x + b.width, by1: y + b.height });
}));
// same rule as wall-20x10-fx.html: discs first, then padded zones, nearest unpadded artwork wins
function hit(x, y) {
  const tp = tps.find((p) => Math.hypot(x - p.x, y - p.y) <= p.r + 20);
  if (tp) return { id: tp.id, disc: true };
  let best = null;
  for (const z of zones) {
    if (x < z.bx0 - 40 || x > z.bx1 + 40 || y < z.by0 - 40 || y > z.by1 + 40) continue;
    const d = Math.hypot(Math.max(z.bx0 - x, 0, x - z.bx1), Math.max(z.by0 - y, 0, y - z.by1));
    const a = (z.bx1 - z.bx0) * (z.by1 - z.by0);
    if (!best || d < best.d || (d === best.d && a < best.a)) best = { z, d, a };
  }
  return best && { id: best.z.id, disc: false };
}

/* ---------- renderer ---------- */
const stage = $('stage');
const renderer = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#e8edf7');
const camera = new THREE.PerspectiveCamera(36, 1, 40, 80000);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.maxDistance = 30000;
controls.minDistance = 250;
controls.maxPolarAngle = Math.PI * 0.52;

const hemi = new THREE.HemisphereLight('#ffffff', '#b6b9c2', 1.7);
const sun = new THREE.DirectionalLight('#ffffff', 1.5);
sun.position.set(-2500, 6500, 5200);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -4800, right: 4800, top: 4800, bottom: -4800, near: 1000, far: 16000 });
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 12;
scene.add(hemi, sun);

const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o });
function mesh(geo, m, parent = scene, cast = true) {
  const o = new THREE.Mesh(geo, m);
  o.castShadow = cast;
  o.receiveShadow = true;
  parent.add(o);
  return o;
}
const box = (w, h, d, m, x, y, z, parent) => { const o = mesh(new THREE.BoxGeometry(w, h, d), m, parent); o.position.set(x, y, z); return o; };

/* ---------- room ---------- */
(function room() {
  const floor = mesh(new THREE.PlaneGeometry(14000, 12000), mat('#dde3ef', { roughness: 0.95 }), scene, false);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, -1, 3000);
  // 1 ft floor grid, heavier every 5 ft
  const FT = 304.8, minor = [], major = [];
  for (let i = -20; i <= 20; i++) (i % 5 ? minor : major).push(i * FT, 1, -3 * FT, i * FT, 1, 25 * FT);
  for (let j = -3; j <= 25; j++) (j % 5 ? minor : major).push(-20 * FT, 1, j * FT, 20 * FT, 1, j * FT);
  [[minor, '#b3bfd9'], [major, '#7488b8']].forEach(([pts, c]) => {
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    scene.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: c })));
  });
  // one-sided gallery walls: invisible from behind, so the rear view stays clear
  const plaster = mat('#d3dcee', { roughness: 1 });
  const back = mesh(new THREE.PlaneGeometry(14000, 4600), plaster, scene, false);
  back.position.set(0, 2300, -1500);
  const left = mesh(new THREE.PlaneGeometry(12000, 4600), plaster, scene, false);
  left.rotation.y = Math.PI / 2;
  left.position.set(-7000, 2300, 3000);
})();

/* ---------- textures from the real SVG builders ---------- */
const maxTex = renderer.capabilities.maxTextureSize;
function canvasTex(w) {
  const c = document.createElement('canvas');
  c.width = w; c.height = w / 2;
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return { c, x: c.getContext('2d'), t };
}
const art = canvasTex(Math.min(8192, maxTex));
const fx = canvasTex(Math.min(3072, maxTex));
const svgImage = (body, c) => new Promise((ok, no) => {
  const i = new Image();
  i.onload = () => ok(i);
  i.onerror = no;
  i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${c.width}" height="${c.height}" viewBox="0 0 ${W.w} ${W.h}">${body}</svg>`);
});
// printed (idle) copper discs, under the animated state
const idleDiscs = tps.map((p) =>
  `<circle cx="${p.x}" cy="${p.y}" r="${p.r}" fill="#ffffff" stroke="#2b2a28" stroke-width="4"/>` +
  `<circle cx="${p.x}" cy="${p.y}" r="${p.r - 12}" fill="none" stroke="#2b2a28" stroke-width="2" stroke-dasharray="6 8"/>` +
  `<text x="${p.x}" y="${p.y + 17}" text-anchor="middle" font-family="'Iowan Old Style', Georgia, serif" font-style="italic" font-weight="700" font-size="48" fill="#2b2a28">${p.id}</text>`).join('');
const ready = { art: false, fx: false };
svgImage(`<rect width="${W.w}" height="${W.h}" fill="#fff"/><style>#reg{display:none}</style>${window.WALL.build()}${idleDiscs}`, art.c)
  .then((img) => { art.x.drawImage(img, 0, 0, art.c.width, art.c.height); art.t.needsUpdate = true; ready.art = true; });

let projected = true, fxBusy = false, fxStamp = '', fxLast = 0;
function updateFx(t, now) {
  const key = t.toFixed(3) + projected;
  if (fxBusy || key === fxStamp || now - fxLast < 40) return;
  fxBusy = true; fxStamp = key; fxLast = now;
  let body = FX.render(t, FLOW);
  // projected: dark ink would be no light, so recolour to white; discs get no light
  body = projected ? body.replace(/#2b2a28/gi, '#ffffff') : body + FX.touchMarks(t, tps);
  // the vinyl is white, so no cream. Halos and inset discs turn white as designed, and black
  // (no light) in projected mode so the white linework on them stays readable
  const bg = projected ? '#000000' : '#ffffff';
  body = body.replace(/stroke="#f6efde"/gi, `stroke="${bg}"`)
    .replace(/(<circle\b[^>]*?fill=)"#f6efde"/gi, `$1"${bg}"`)
    .replace(/#f6efde/gi, '#ffffff'); // what is left is light lettering
  // projected: all lettering is white light. Dark outlines (halos) stay, they keep it readable
  if (projected) body = body.replace(/<text\b[^>]*>/g, (tag) => tag
    .replace(/\bfill="#[0-9a-f]{3,8}"/i, 'fill="#ffffff"')
    .replace(/\bstroke="(?!#000000|#3a2a22)#[0-9a-f]{3,8}"/i, 'stroke="#ffffff"'));
  svgImage(body, fx.c).then((img) => {
    fx.x.clearRect(0, 0, fx.c.width, fx.c.height);
    fx.x.drawImage(img, 0, 0, fx.c.width, fx.c.height);
    fx.t.needsUpdate = true; ready.fx = true; fxBusy = false;
  }).catch((e) => { console.error('fx frame failed', e); fxBusy = false; });
}

/* ---------- print wall: art + projected fx, with per-projector body shadows ---------- */
const NCAP = 28;
const PROJ = { y: 3750, d: 2900, overlap: 300 };
PROJ.w = (W.w - 2 * 304.8 + PROJ.overlap) / 2; // image width per projector
PROJ.x = [wx(304.8 + PROJ.w / 2), wx(W.w - 304.8 - PROJ.w / 2)];
const uni = {
  artMap: { value: art.t }, fxMap: { value: fx.t },
  projected: { value: 1 }, room: { value: 0.25 }, gain: { value: 1.8 }, shadows: { value: 1 },
  proj0: { value: V(PROJ.x[0], PROJ.y, PROJ.d) }, proj1: { value: V(PROJ.x[1], PROJ.y, PROJ.d) },
  blend: { value: new THREE.Vector2(-PROJ.overlap / 2, PROJ.overlap / 2) },
  capA: { value: Array.from({ length: NCAP }, () => new THREE.Vector4()) },
  capB: { value: Array.from({ length: NCAP }, () => new THREE.Vector4()) },
  ncap: { value: 0 },
  // next-disc cue and touch ripple: drawn by the wall shader, so they are projector light on the print
  cueMap: { value: null }, cuePos: { value: new THREE.Vector2() }, cueA: { value: 0 }, cueBeat: { value: 0 },
  ripPos: { value: new THREE.Vector2() }, ripU: { value: -1 },
};
const CUE = 360; // mm square of the cue lettering, centred on the disc
const wallMat = new THREE.ShaderMaterial({
  uniforms: uni,
  vertexShader: `varying vec2 vUv; varying vec3 vW;
    void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `
    uniform sampler2D artMap, fxMap; uniform float projected, room, gain, shadows; uniform vec3 proj0, proj1; uniform vec2 blend;
    uniform vec4 capA[${NCAP}], capB[${NCAP}]; uniform int ncap;
    varying vec2 vUv; varying vec3 vW;
    // shortest distance between segments p1-q1 and p2-q2
    float segDist(vec3 p1, vec3 q1, vec3 p2, vec3 q2){
      vec3 d1 = q1-p1, d2 = q2-p2, r = p1-p2;
      float a = dot(d1,d1), e = max(dot(d2,d2), 1.0), f = dot(d2,r), c = dot(d1,r), b = dot(d1,d2);
      float den = a*e - b*b;
      float s = den > 1e-3 ? clamp((b*f - c*e)/den, 0.0, 1.0) : 0.0;
      float t = (b*s + f)/e;
      if (t < 0.0) { t = 0.0; s = clamp(-c/a, 0.0, 1.0); }
      else if (t > 1.0) { t = 1.0; s = clamp((b - c)/a, 0.0, 1.0); }
      return length(p1 + d1*s - p2 - d2*t);
    }
    float lit(vec3 p, vec3 lamp){
      float v = 1.0;
      for (int i = 0; i < ${NCAP}; i++) {
        if (i >= ncap) break;
        float d = segDist(p, lamp, capA[i].xyz, capB[i].xyz) - capA[i].w;
        v = min(v, smoothstep(-9.0, 9.0, d));
      }
      return v;
    }
    uniform sampler2D cueMap; uniform vec2 cuePos, ripPos; uniform float cueA, cueBeat, ripU;
    float ring(float d, float r, float hw){ return 1.0 - smoothstep(hw - 1.2, hw + 1.2, abs(d - r)); }
    float expoOut(float u){ return u >= 1.0 ? 1.0 : 1.0 - pow(2.0, -10.0 * u); }
    // amount of cue light at this point of the wall; the disc face (63.5 mm) stays unlit
    float cueLight(vec2 p){
      vec2 q = p - cuePos; float d = length(q);
      float txt = texture2D(cueMap, q / ${CUE}.0 + 0.5).a;
      float glow = 0.32 * exp(-pow((d - 71.0) / 5.5, 2.0));
      float steady = 0.5 * ring(d, 71.0, 1.4);
      float travel = 0.6 * (1.0 - cueBeat) * ring(d, 66.0 + 12.0 * expoOut(cueBeat), 1.5);
      float c = cueA * (smoothstep(63.5, 66.5, d) * min(glow + steady + travel, 1.0) + txt);
      if (ripU >= 0.0) {
        float r = length(p - ripPos), face = smoothstep(63.5, 66.5, r);
        for (int i = 0; i < 2; i++) {
          float u = clamp((ripU - 0.18 * float(i)) / 0.82, 0.0, 1.0);
          if (u > 0.0) c += face * (1.0 - u) * ring(r, 66.0 + 80.0 * expoOut(u), 3.0);
        }
      }
      return clamp(c, 0.0, 1.0);
    }
    void main(){
      float cue = cueLight(vW.xy);
      vec3 base = texture2D(artMap, vUv).rgb;
      vec4 f = texture2D(fxMap, vUv);
      float w1 = smoothstep(blend.x, blend.y, vW.x);
      float v0 = shadows > 0.5 ? lit(vW, proj0) : 1.0;
      float v1 = shadows > 0.5 ? lit(vW, proj1) : 1.0;
      float vis = (1.0 - w1)*v0 + w1*v1;
      vec3 col;
      if (projected > 0.5) {
        // additive light on the print, in linear space: paper reflects room light plus projector light
        vec3 alb = pow(base, vec3(2.2));
        vec3 light = pow(f.rgb, vec3(2.2)) * f.a;
        vec3 refl = alb * (vec3(room) + (light * gain + vec3(cue * 0.95)) * vis);
        // over white, scale all channels together so coloured light keeps its hue
        refl /= max(1.0, max(refl.r, max(refl.g, refl.b)));
        col = pow(refl, vec3(1.0/2.2));
      } else {
        col = mix(base, f.rgb, f.a * vis);
        col = mix(col, vec3(180.0, 83.0, 42.0) / 255.0, cue * vis * 0.85);
        col *= mix(0.78, 1.0, vis);
      }
      gl_FragColor = vec4(col, 1.0);
    }`,
});
const wallFace = new THREE.Mesh(new THREE.PlaneGeometry(W.w, W.h), wallMat);
wallFace.position.set(0, W.h / 2, 0);
scene.add(wallFace);

/* wall body: panel, aluminium edge, rear feet */
(function body() {
  const board = mat('#e4e8f1'), alu = mat('#9a9d9f', { metalness: 0.7, roughness: 0.4 });
  box(W.w, W.h, 18, board, 0, W.h / 2, -12);
  for (let i = 0; i <= 5; i++) box(50, W.h, 70, alu, -W.w / 2 + 25 + i * (W.w - 50) / 5, W.h / 2, -56);
  [25, W.h / 2, W.h - 25].forEach((y) => box(W.w, 50, 70, alu, 0, y, -57));
  [-2900, -1000, 1000, 2900].forEach((x) => {
    box(60, 60, 900, alu, x, 30, -520);
    const br = box(40, 1500, 40, alu, x, 640, -520);
    br.rotation.x = Math.atan2(860, 1250);
  });
})();

/* ---------- touch electronics on the back: foil discs, wires, ESP32 ---------- */
const wiring = new THREE.Group();
scene.add(wiring);
const ESP = V(0, 300, -125);
const runs = [];
(function electronics() {
  const pad = mat('#0047ab', { metalness: 0.4, roughness: 0.4 });
  tps.forEach((p, i) => {
    const d = mesh(new THREE.CylinderGeometry(p.r, p.r, 3, 40), pad, wiring);
    d.rotation.x = Math.PI / 2;
    d.position.set(wx(p.x), wy(p.y), -24);
    const lane = 190 + i * 26;
    const pts = [V(wx(p.x), wy(p.y), -30), V(wx(p.x), wy(p.y), -112), V(wx(p.x), lane, -112), V(ESP.x, lane, -112), ESP];
    runs.push(pts.reduce((s, q, k) => (k ? s + q.distanceTo(pts[k - 1]) : 0), 0));
    const path = new THREE.CurvePath();
    for (let k = 1; k < pts.length; k++) path.add(new THREE.LineCurve3(pts[k - 1], pts[k]));
    mesh(new THREE.TubeGeometry(path, 200, 5, 6), mat(['#0047ab', '#0b0f1a', '#2f6fd6', '#00296b', '#6f93d8', '#3d4763', '#1a56c4'][i]), wiring, false);
  });
  const b = mesh(new RoundedBoxGeometry(190, 120, 45, 4, 10), mat('#101a36'), wiring);
  b.position.copy(ESP);
  box(60, 60, 12, mat('#b9bcbe', { metalness: 0.6 }), ESP.x - 30, ESP.y, ESP.z - 28, wiring);
})();

/* ---------- projectors on a ceiling bar, beams ---------- */
const projGroup = new THREE.Group(), beamGroup = new THREE.Group();
scene.add(projGroup, beamGroup);
const projUnits = [];
(function projectors() {
  const shell = mat('#ffffff', { roughness: 0.5 }), dark = mat('#0b0f1a', { roughness: 0.4 });
  const bar = box(7000, 70, 70, dark, 0, PROJ.y + 330, PROJ.d, projGroup);
  projUnits.push({ bar });
  PROJ.x.forEach((x) => {
    const g = new THREE.Group();
    box(36, 240, 36, dark, 0, 190, 0, g);
    mesh(new RoundedBoxGeometry(480, 150, 380, 4, 24), shell, g);
    const lens = mesh(new THREE.CylinderGeometry(55, 62, 70, 32), dark, g);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, 0, -215);
    for (let i = -4; i <= 4; i++) box(6, 80, 12, dark, 243, 0, i * 28, g).rotation.y = Math.PI / 2;
    projGroup.add(g);
    projUnits.push({ g, x });
  });
})();
function placeProjectors() {
  uni.proj0.value.z = uni.proj1.value.z = PROJ.d;
  projUnits[0].bar.position.z = PROJ.d + 40;
  projUnits.slice(1).forEach((u) => u.g.position.set(u.x, PROJ.y, PROJ.d + 215));
  beamGroup.clear();
  // image spans from the band top to just below the cue rings around the touch discs
  const imgMid = wy((457.2 - SHIFT + tps[0].y + 100) / 2), hh = PROJ.w / 1.6 / 2;
  PROJ.x.forEach((x) => {
    const o = V(x, PROJ.y, PROJ.d);
    const c = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([sx, sy]) => V(x + sx * PROJ.w / 2, imgMid + sy * hh, 2));
    const tri = [], ln = [];
    c.forEach((p, i) => {
      const q = c[(i + 1) % 4];
      tri.push(o, p, q);
      ln.push(o, p, p, q);
    });
    const m = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints(tri),
      new THREE.MeshBasicMaterial({ color: '#0047ab', transparent: true, opacity: 0.008, side: THREE.DoubleSide, depthWrite: false }));
    beamGroup.add(m, new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(ln),
      new THREE.LineBasicMaterial({ color: '#0047ab', transparent: true, opacity: 0.2, depthWrite: false })));
  });
  $('throwOut').textContent = `${(PROJ.d / 1000).toFixed(2)} m, throw ratio ${(PROJ.d / PROJ.w).toFixed(2)}`;
}

/* ---------- labels and dimensions ---------- */
function label(text, size = 120, color = '#0b0f1a') {
  const c = document.createElement('canvas'), x = c.getContext('2d'), font = '700 64px Poppins, Helvetica, sans-serif';
  x.font = font;
  c.width = Math.ceil(x.measureText(text).width) + 44; c.height = 100;
  x.font = font;
  x.fillStyle = 'rgba(255,255,255,0.94)';
  x.beginPath(); x.roundRect(0, 0, c.width, c.height, 18); x.fill();
  x.fillStyle = color; x.textBaseline = 'middle'; x.textAlign = 'center';
  x.fillText(text, c.width / 2, 54);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false }));
  s.scale.set(size * c.width / c.height, size, 1);
  s.renderOrder = 10;
  return s;
}
const dims = new THREE.Group();
scene.add(dims);
function dim(a, b, tickDir, text, at = 0.5, size = 130) {
  const pts = [a, b];
  [a, b].forEach((p) => pts.push(p.clone().addScaledVector(tickDir, 70), p.clone().addScaledVector(tickDir, -70)));
  const l = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#0047ab', depthTest: false }));
  l.renderOrder = 9;
  const s = label(text, size, '#0047ab');
  s.position.lerpVectors(a, b, at);
  dims.add(l, s);
}
function buildDims() {
  const R = W.w / 2, ty = wy(tps[0].y), b0 = wy(1981.2 - SHIFT), b1 = wy(457.2 - SHIFT);
  dim(V(-R, W.h + 150, 0), V(R, W.h + 150, 0), V(0, 1, 0), '6096 mm  /  20 ft');
  dim(V(R + 180, 0, 0), V(R + 180, W.h, 0), V(1, 0, 0), '3048 mm  /  10 ft', 0.9);
  dim(V(R + 420, b0, 0), V(R + 420, b1, 0), V(1, 0, 0), 'band 5 ft', 0.5, 110);
  dim(V(-R - 180, 0, 0), V(-R - 180, ty, 0), V(1, 0, 0), `touch ${Math.round(ty)} mm`, 0.5, 110);
  const p = tps[6], s = label('disc 127 mm  /  5 in', 80, '#0047ab');
  s.position.set(wx(p.x), wy(p.y) - 200, 40);
  dims.add(s);
}

/* ---------- people ---------- */
const UP = V(0, 1, 0);
// tapered limb from a to b; geometry has unit length, so only scale/orient per frame
function limb(parent, r0, r1, material) {
  const g = new THREE.Group();
  const c = mesh(new THREE.CylinderGeometry(r1, r0, 1, 20, 1, true), material, g);
  const s0 = mesh(new THREE.SphereGeometry(r0, 20, 14), material, g);
  const s1 = mesh(new THREE.SphereGeometry(r1, 20, 14), material, g);
  parent.add(g);
  const dir = V(0, 0, 0);
  const place = (a, b) => {
    dir.subVectors(b, a);
    const len = dir.length() || 1;
    c.position.addVectors(a, b).multiplyScalar(0.5);
    c.quaternion.setFromUnitVectors(UP, dir.divideScalar(len));
    c.scale.y = len;
    s0.position.copy(a); s1.position.copy(b);
  };
  place.group = g;
  return place;
}
function twoBone(root, target, l1, l2, pole) {
  const d = target.clone().sub(root);
  const len = clamp(d.length(), Math.abs(l1 - l2) + 1, l1 + l2 - 0.5);
  d.normalize();
  const along = (l1 * l1 - l2 * l2 + len * len) / (2 * len);
  const off = Math.sqrt(Math.max(0, l1 * l1 - along * along));
  const side = pole.clone().addScaledVector(d, -pole.dot(d)).normalize();
  return { mid: root.clone().addScaledVector(d, along).addScaledVector(side, off), end: root.clone().addScaledVector(d, len) };
}

class Person {
  constructor({ name, H, child, home, shirt, pants, hair }) {
    Object.assign(this, { name, child, home, colors: { shirt, pants, hair } });
    this.group = new THREE.Group();
    scene.add(this.group);
    this.visible = true;
    this.fps = false; // first person: the camera sits at this person's eyes
    this.move = null; // walking direction from the keys (unit vector), idle only
    this.eye = V(0, 0, 0);
    this.setHeight(H);
    this.reset();
  }
  reset() {
    this.pos = V(this.home.x, 0, this.home.z);
    this.yaw = Math.PI; // facing the wall (-z)
    this.state = 'idle'; this.t = 0; this.phase = 0; this.walk = 0; this.reach = 0; this.target = null; this.job = null;
  }
  setHeight(H) {
    this.H = H;
    this.group.clear();
    const k = this.child, c = this.colors;
    const skin = mat('#b57b58', { roughness: 0.7 }), shirt = mat(c.shirt), pants = mat(c.pants), hairM = mat(c.hair, { roughness: 0.95 });
    const shoe = mat('#0b0f1a', { roughness: 0.6 }), eye = mat('#1d1512', { roughness: 0.3 });
    // proportions as fractions of stature; a child has a larger head and shorter limbs
    const P = this.P = {
      head: H * (k ? 0.158 : 0.132), hipY: H * (k ? 0.49 : 0.52), shoulderY: H * (k ? 0.775 : 0.815), hipW: H * 0.052,
      shW: H * (k ? 0.108 : 0.118), thigh: H * (k ? 0.232 : 0.245), shin: H * (k ? 0.228 : 0.244), upper: H * (k ? 0.172 : 0.182),
      fore: H * (k ? 0.19 : 0.2), foot: H * 0.04,
    };
    const g = this.group;
    this.parts = {
      torso: new THREE.Group(), head: new THREE.Group(),
      neck: limb(g, H * 0.028, H * 0.026, skin),
      legs: [0, 1].map(() => ({
        thigh: limb(g, H * 0.046, H * 0.031, pants),
        shin: limb(g, H * 0.03, H * 0.019, k ? skin : pants),
        foot: mesh(new RoundedBoxGeometry(H * 0.058, H * 0.044, H * 0.145, 4, H * 0.02), shoe, g),
      })),
      arms: [0, 1].map(() => ({
        sleeve: limb(g, H * 0.031, H * 0.022, shirt),
        fore: limb(g, H * 0.021, H * 0.014, skin),
        palm: limb(g, H * 0.017, H * 0.015, skin),
        finger: limb(g, H * 0.0065, H * 0.0055, skin),
      })),
    };
    // torso: lathed profile, flattened front to back; local origin at the hips
    const th = P.shoulderY - P.hipY;
    const prof = [[0, -0.1], [0.07, -0.07], [0.082, 0.05], [0.068, 0.34], [0.088, 0.74], [0.092, 0.9], [0.07, 1.04], [0.028, 1.12], [0, 1.13]]
      .map(([r, y]) => new THREE.Vector2(r * H * (k ? 0.96 : 1), y * th));
    const torso = mesh(new THREE.LatheGeometry(prof, 36), shirt, this.parts.torso);
    torso.scale.set(1.08, 1, 0.68);
    const hips = mesh(new THREE.SphereGeometry(H * 0.078, 28, 18), pants, this.parts.torso);
    hips.scale.set(1.12, 0.78, 0.76);
    [-1, 1].forEach((s) => {
      const sh = mesh(new THREE.SphereGeometry(H * 0.036, 20, 14), shirt, this.parts.torso);
      sh.position.set(s * (P.shW - H * 0.012), th, 0);
    });
    // head: local origin at its centre, face towards +z
    const hr = P.head / 2, hd = this.parts.head;
    mesh(new THREE.SphereGeometry(hr, 36, 28), skin, hd).scale.set(0.84, 1, 0.92);
    const cap = mesh(new THREE.SphereGeometry(hr * 1.06, 36, 20, 0, Math.PI * 2, 0, Math.PI * 0.55), hairM, hd);
    cap.scale.set(0.87, 1, 0.96);
    cap.rotation.x = -0.5;
    [-1, 1].forEach((s) => {
      mesh(new THREE.SphereGeometry(hr * 0.17, 14, 10), skin, hd).position.set(s * hr * 0.85, -hr * 0.05, 0);
      mesh(new THREE.SphereGeometry(hr * 0.075, 12, 10), eye, hd).position.set(s * hr * 0.3, hr * 0.02, hr * 0.85);
    });
    mesh(new THREE.SphereGeometry(hr * 0.12, 12, 10), skin, hd).position.set(0, -hr * 0.2, hr * 0.9);
    if (k) mesh(new THREE.SphereGeometry(hr * 0.4, 18, 14), hairM, hd).position.set(0, hr * 0.15, -hr * 1.02);
    g.add(this.parts.torso, hd);
    this.tag = label(`${this.name} ${Math.round(H)} mm`, 68);
    g.add(this.tag);
    this.caps = [];
  }
  /* touch(disc, onTouch): walk up, reach with the right hand, tap, step back to watch */
  touch(p, onTouch) {
    const P = this.P, tgt = V(wx(p.x), wy(p.y), 6);
    const arm = P.upper + P.fore + this.H * 0.045;
    const dy = tgt.y - P.shoulderY;
    const dz = Math.sqrt(Math.max((arm * 0.5) ** 2, (arm * 0.9) ** 2 - dy * dy));
    // facing the wall the right shoulder is at +x
    this.target = tgt;
    this.spot = V(tgt.x - P.shW * 0.9, 0, Math.max(dz, this.H * 0.17));
    this.job = onTouch;
    this.state = 'go'; this.t = 0; this.reach = 0;
  }
  moveTo(dest, dt) {
    const d = dest.clone().sub(this.pos), dist = d.length();
    const speed = this.H * (this.child ? 0.95 : 0.78); // mm/s, unhurried walk
    if (dist < 8) { this.pos.copy(dest); this.walk = Math.max(0, this.walk - dt * 5); return true; }
    const step = Math.min(dist, speed * dt * clamp(dist / 250, 0.3, 1));
    this.pos.addScaledVector(d.normalize(), step);
    this.turn(Math.atan2(d.x, d.z), dt);
    this.walk = Math.min(1, this.walk + dt * 5);
    this.phase += step / (this.H * 0.2);
    return false;
  }
  turn(yaw, dt) {
    const d = Math.atan2(Math.sin(yaw - this.yaw), Math.cos(yaw - this.yaw));
    this.yaw += d * Math.min(1, dt * 9);
  }
  update(dt, time, lookAt) {
    this.t += dt;
    if (this.state === 'go' && this.moveTo(this.spot, dt)) { this.state = 'face'; this.t = 0; }
    else if (this.state === 'face') {
      this.turn(Math.PI, dt); this.walk = Math.max(0, this.walk - dt * 5);
      if (this.t > 0.35) { this.state = 'reach'; this.t = 0; }
    } else if (this.state === 'reach') {
      this.turn(Math.PI, dt);
      this.reach = smooth(clamp(this.t / 0.65));
      if (this.t >= 0.65) { this.state = 'hold'; this.t = 0; if (this.job) this.job(); this.job = null; }
    } else if (this.state === 'hold' && this.t > 0.8) { this.state = 'retract'; this.t = 0; }
    else if (this.state === 'retract') {
      this.reach = 1 - smooth(clamp(this.t / 0.5));
      if (this.t >= 0.5) {
        this.state = 'back'; this.t = 0;
        // step back and a little aside so the art stays visible
        this.rest = V(this.pos.x + (this.child ? 420 : -420), 0, this.child ? 950 : 1500);
      }
    } else if (this.state === 'back') {
      // walk backwards, still facing the wall
      const done = this.moveTo(this.rest, dt);
      this.yaw = Math.PI;
      if (done) { this.state = 'idle'; this.t = 0; }
    } else if (this.state === 'idle') {
      if (this.fps && this.move) {
        const step = this.H * (this.child ? 0.95 : 0.78) * dt;
        this.pos.addScaledVector(this.move, step);
        this.pos.x = clamp(this.pos.x, -4500, 4500);
        this.pos.z = clamp(this.pos.z, 200, 5500); // not through the wall
        this.walk = Math.min(1, this.walk + dt * 5);
        this.phase += step / (this.H * 0.2);
      } else {
        if (!this.fps) this.turn(Math.PI, dt); // in first person the heading stays where you look
        this.walk = Math.max(0, this.walk - dt * 5);
      }
    }
    this.pose(time, lookAt);
  }
  pose(time, lookAt) {
    const P = this.P, H = this.H, q = new THREE.Quaternion().setFromAxisAngle(UP, this.yaw);
    const L = (x, y, z) => V(x, y, z).applyQuaternion(q).add(this.pos);
    const D = (x, y, z) => V(x, y, z).applyQuaternion(q);
    const w = this.walk, bob = w * Math.abs(Math.cos(this.phase)) * H * 0.012, breath = Math.sin(time * 1.7) * H * 0.0018;
    const hipY = P.hipY - H * 0.012 + bob, shY = P.shoulderY - H * 0.012 + bob + breath;
    this.parts.torso.position.copy(L(0, hipY, 0));
    this.parts.torso.quaternion.copy(q);
    const caps = this.caps = [];
    const cap = (a, b, r) => caps.push([a, b, r]);
    this.parts.legs.forEach((leg, i) => {
      const s = i ? 1 : -1, ph = this.phase + (i ? Math.PI : 0);
      const hip = L(s * P.hipW, hipY, 0);
      const foot = L(s * P.hipW * 1.15, P.foot + w * Math.max(0, Math.cos(ph)) * H * 0.05, w * Math.sin(ph) * H * 0.17);
      const k = twoBone(hip, foot, P.thigh, P.shin, D(0, 0, 1));
      leg.thigh(hip, k.mid); leg.shin(k.mid, k.end);
      leg.foot.position.copy(k.end).add(D(0, -H * 0.018, H * 0.035));
      leg.foot.quaternion.copy(q);
      cap(hip, k.mid, H * 0.042); cap(k.mid, k.end, H * 0.028);
    });
    this.parts.arms.forEach((a, i) => {
      // index 0 is the body's right arm (local -x, because local +z is forward)
      const s = i ? 1 : -1, sh = L(s * (P.shW - H * 0.004), shY - H * 0.012, 0);
      const swing = w * Math.sin(this.phase + (i ? 0 : Math.PI)) * H * 0.11;
      const rest = L(s * (P.shW + H * 0.03), shY - (P.upper + P.fore) * 0.96, H * 0.02 + swing);
      let hand = rest, tipDir = D(0, -1, 0.15);
      const handLen = H * 0.075;
      if (i === 0 && this.reach > 0 && this.target) {
        const toT = this.target.clone().sub(sh).normalize();
        const wristT = this.target.clone().addScaledVector(toT, -handLen);
        hand = rest.clone().lerp(wristT, this.reach);
        tipDir = tipDir.lerp(toT, this.reach).normalize();
      }
      const k = twoBone(sh, hand, P.upper, P.fore, D(s * 0.6, -1, -0.5));
      const elbowMid = sh.clone().lerp(k.mid, 0.62);
      a.sleeve(sh, elbowMid);
      a.fore(k.mid.clone().lerp(sh, 0.38), k.end);
      const knuckle = k.end.clone().addScaledVector(tipDir, handLen * 0.52);
      a.palm(k.end, knuckle);
      a.finger(knuckle, k.end.clone().addScaledVector(tipDir, handLen));
      cap(sh, k.mid, H * 0.027); cap(k.mid, knuckle, H * 0.02);
    });
    const neckA = L(0, shY + H * 0.015, 0);
    const headC = L(0, H - P.head / 2 - H * 0.012 + bob + breath, H * 0.006);
    this.parts.neck(neckA, headC.clone().add(V(0, -P.head * 0.28, 0)));
    this.parts.head.position.copy(headC);
    this.eye.copy(headC).add(D(0, 0, P.head * 0.25));
    let yaw = this.yaw, pitch = 0;
    if (lookAt && w < 0.3) {
      const d = lookAt.clone().sub(headC);
      yaw = this.yaw + clamp(Math.atan2(Math.sin(Math.atan2(d.x, d.z) - this.yaw), Math.cos(Math.atan2(d.x, d.z) - this.yaw)), -0.9, 0.9);
      pitch = clamp(-Math.atan2(d.y, Math.hypot(d.x, d.z)), -0.4, 0.5);
    }
    this.parts.head.rotation.set(pitch, yaw, 0, 'YXZ');
    cap(headC, headC, P.head * 0.47);
    cap(L(0, hipY, 0), L(0, shY - H * 0.04, 0), H * 0.07);
    cap(L(-P.shW * 0.7, shY - H * 0.03, 0), L(P.shW * 0.7, shY - H * 0.03, 0), H * 0.045);
    this.tag.position.copy(L(0, H + 110, 0));
  }
}
const people = [
  new Person({ name: 'Adult', H: 1680, child: false, home: V(wx(1650), 0, 1500), shirt: '#1a2548', pants: '#0b0f1a', hair: '#201914' }),
  new Person({ name: 'Child', H: 1200, child: true, home: V(wx(3550), 0, 950), shirt: '#0047ab', pants: '#26304a', hair: '#241a12' }),
];

/* ---------- story clock and touches ---------- */
let t = 0, playing = true, demo = false, demoWait = 1, lastActor = 1;
// Discs work strictly in order. `next` is the only step that can be touched, and nothing
// is accepted while a touch is in progress (`busy`: walking, reaching or animating).
let next = 0, busy = false;
// null: the clock loops freely (or rests paused). A number: play up to there, then hold.
let stopAt = null;
// a step ends after its connector has reached the next station, just before that step begins
const endOf = (i) => (i === FX.STEPS.length - 1 ? FX.DURATION : FX.STEPS[i + 1].start) - 0.01;
let ripT = 1, cueT = 0; // touch ripple and cue fade-in, 0..1
function say(s) { $('status').textContent = s; }

/* ---------- next disc cue: "CLICK HERE" lettering curved over the disc, light from the wall shader ---------- */
const cueTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 1024;
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 8;
  const g = c.getContext('2d'), k = 1024 / CUE;
  g.setTransform(k, 0, 0, k, 512, 512);
  g.font = '700 22px Menlo, monospace'; // same face as the machine tags on the wall
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff';
  const R = 86, gap = 4, chars = [...'CLICK HERE'], w = chars.map((ch) => g.measureText(ch).width + gap);
  let a = -w.reduce((x, y) => x + y, 0) / R / 2;
  chars.forEach((ch, i) => {
    a += w[i] / R / 2;
    g.save(); g.rotate(a); g.translate(0, -R); g.fillText(ch, 0, 0); g.restore();
    a += w[i] / R / 2;
  });
  return tex;
})();
uni.cueMap.value = cueTex;
function seek(v) { t = clamp(v, 0, FX.DURATION); return t; }
function setPlaying(on) {
  playing = on;
  $('play').setAttribute('aria-label', on ? 'Pause' : 'Play');
  $('play').classList.toggle('paused', !on);
}
function fire(id, at) {
  const st = FX.STEPS.find((s) => s.id === id);
  seek(st.start); stopAt = endOf(FX.STEPS.indexOf(st)); setPlaying(true); // one play per touch
  uni.ripPos.value.set(wx(at.x), wy(at.y));
  ripT = 0;
  say(`Step ${id} ${st.title}: playing from ${st.start.toFixed(1)} s`);
}
function chooseActor(p) {
  if (fps) return people[fps.i]; // in first person you do the touching
  const who = $('who').value;
  if (who === 'none') return null;
  const free = people.filter((a) => a.visible && (who === 'auto' || a.name.toLowerCase() === who));
  free.sort((a, b) => (a.state === 'idle' ? 0 : 1e6) + Math.abs(a.pos.x - wx(p.x)) - ((b.state === 'idle' ? 0 : 1e6) + Math.abs(b.pos.x - wx(p.x))));
  return free[0] || null;
}
// a tap on a disc or station: a visitor walks up and touches that step's disc (or it fires at once)
function request(id, at, actor) {
  if (busy || id !== FX.STEPS[next].id) return false; // out of turn or too early: nothing happens
  busy = true;
  const disc = tps.find((p) => p.id === id);
  actor = actor || chooseActor(disc);
  if (!actor) { fire(id, at || disc); return true; }
  // the wall rests at the start of the step until the hand lands
  seek(FX.STEPS[next].start); stopAt = null; setPlaying(false);
  say(`${actor.name} is walking to disc ${id}`);
  actor.touch(disc, () => fire(id, disc));
  if (fps && actor === people[fps.i]) { fps.yaw = 0; fps.aim = true; }
  return true;
}
function finishStep() {
  const done = FX.STEPS[next];
  next = (next + 1) % FX.STEPS.length;
  busy = false;
  say(`Step ${done.id} done. Click disc ${FX.STEPS[next].id}.`);
}
// a manual scrub abandons the step being played, unless a hand is still on its way
function release() {
  if (!people.some((a) => a.job)) { stopAt = null; busy = false; }
}

/* ---------- camera views ---------- */
function fit(halfW, halfH) {
  const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  return Math.max(halfH / tan, halfW / (tan * camera.aspect));
}
const VIEWS = {
  front: () => { const d = fit(3650, 1850); return [V(0, 1600, d), V(0, 1600, 0)]; },
  threeq: () => { const d = fit(4100, 2300); return [V(-d * 0.62, 2700, d * 0.82), V(150, 1300, 300)]; },
  adult: { person: 0 }, // first person, see enterFps
  child: { person: 1 },
  side: () => { const d = fit(2900, 2400); return [V(d + 1500, 1900, 1500), V(0, 1900, 1500)]; },
  touch: () => [V(wx(5900), 1650, 2100), V(wx(4700), 1050, 0)],
  rear: () => { const d = fit(3900, 2000); return [V(d * 0.25, 1800, -d), V(0, 900, 0)]; },
};
let tween = null, view = 'threeq';
function setView(name, instant) {
  view = name;
  document.querySelectorAll('[data-view]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.view === name));
  if (typeof VIEWS[name] !== 'function') { enterFps(VIEWS[name].person); return; }
  exitFps(); // before VIEWS: fit() depends on the field of view
  const [p, q] = VIEWS[name]();
  if (instant) { camera.position.copy(p); controls.target.copy(q); controls.update(); tween = null; return; }
  tween = { p0: camera.position.clone(), q0: controls.target.clone(), p1: p, q1: q, u: 0 };
}
controls.addEventListener('start', () => { tween = null; document.querySelectorAll('[data-view]').forEach((b) => b.setAttribute('aria-pressed', 'false')); });

/* ---------- first person: the camera at one person's eyes ---------- */
const ORBIT_FOV = camera.fov, FPS_FOV = 65;
let fps = null; // { i, yaw: look offset from the body, pitch, aim: follow the disc and art by itself }
const held = new Set();
const KEYS = { KeyW: [1, 0], ArrowUp: [1, 0], KeyS: [-1, 0], ArrowDown: [-1, 0], KeyD: [0, 1], ArrowRight: [0, 1], KeyA: [0, -1], ArrowLeft: [0, -1] };
function setFov(v) { camera.fov = v; camera.updateProjectionMatrix(); }
function enterFps(i) {
  document.activeElement?.blur(); // so the walk keys are not swallowed by the view button
  if (fps && fps.i === i) return;
  exitFps();
  showPerson(i, true);
  demo = false; $('demo').checked = false; // the demo would take over the person you are
  fps = { i, yaw: 0, pitch: -0.05, aim: false };
  people[i].fps = true;
  tween = null; controls.enabled = false;
  setFov(FPS_FOV);
  $('fpsWho').textContent = people[i].name.toLowerCase();
  if (!busy) say(`Next disc: ${FX.STEPS[next].id}. Discs work in order.`); // the orbit tip no longer applies
  $('fpsHint').hidden = false;
}
function exitFps() {
  if (!fps) return;
  const a = people[fps.i];
  a.fps = false; a.move = null; fps = null; held.clear();
  controls.target.copy(camera.position).addScaledVector(camera.getWorldDirection(V(0, 0, 0)), 2000);
  controls.enabled = true;
  setFov(ORBIT_FOV);
  $('fpsHint').hidden = true;
}
// before the people move: turn the held keys into a walking direction
function steerFps() {
  if (!fps) return;
  const a = people[fps.i];
  a.move = null;
  if (a.state !== 'idle') return; // walking to a disc is automatic
  a.yaw += fps.yaw; fps.yaw = 0; // standing still or walking, the body faces where you look
  let f = 0, s = 0;
  held.forEach((k) => { f += KEYS[k][0]; s += KEYS[k][1]; });
  if (!f && !s) return;
  const sin = Math.sin(a.yaw), cos = Math.cos(a.yaw);
  a.move = V(sin * f - cos * s, 0, cos * f + sin * s).normalize();
}
// after the people move: put the camera at the eyes
function placeFpsCamera(dt, lookAt) {
  const a = people[fps.i];
  const at = a.state === 'back' ? lookAt : a.state !== 'idle' ? a.target : null;
  if (fps.aim && at) {
    const d = at.clone().sub(a.eye);
    const want = clamp(Math.atan2(d.y, Math.hypot(d.x, d.z)), -0.9, 0.4);
    fps.pitch += (want - fps.pitch) * Math.min(1, dt * 4);
  }
  camera.position.copy(a.eye);
  camera.rotation.set(fps.pitch, a.yaw + fps.yaw + Math.PI, 0, 'YXZ'); // people face +z, cameras face -z
}

/* ---------- pointer: raycast the wall, convert to wall mm ---------- */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function pick(e) {
  const r = renderer.domElement.getBoundingClientRect();
  ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
  ray.setFromCamera(ndc, camera);
  if (ray.ray.origin.z <= 0) return null; // seen from behind
  const h = ray.intersectObject(wallFace)[0];
  return h ? { x: h.point.x + W.w / 2, y: W.h - h.point.y } : null;
}
function tap(x, y) {
  const h = hit(x, y);
  if (!h) { say(`Tap at ${x.toFixed(0)}, ${y.toFixed(0)} mm: no station there`); return null; }
  request(h.id, { x, y });
  return h;
}
let down = null, drag = null;
renderer.domElement.addEventListener('pointerdown', (e) => {
  down = [e.clientX, e.clientY]; drag = [e.clientX, e.clientY];
  if (fps) renderer.domElement.setPointerCapture(e.pointerId);
});
renderer.domElement.addEventListener('pointerup', (e) => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return; // that was an orbit drag
  const p = pick(e);
  if (p) tap(p.x, p.y);
});
renderer.domElement.addEventListener('pointermove', (e) => {
  if (fps && e.buttons && drag) { // drag to look: the scene follows the pointer
    if (Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) {
      fps.yaw += (e.clientX - drag[0]) * 0.004;
      fps.pitch = clamp(fps.pitch + (e.clientY - drag[1]) * 0.004, -1.2, 1.2);
      fps.aim = false;
    }
    drag = [e.clientX, e.clientY];
    return;
  }
  const p = !e.buttons && pick(e);
  renderer.domElement.style.cursor = p && hit(p.x, p.y) ? 'pointer' : 'grab';
});

/* ---------- UI ---------- */
$('scrub').max = FX.DURATION;
$('scrub').oninput = (e) => { release(); seek(+e.target.value); setPlaying(false); };
$('play').onclick = () => setPlaying(!playing);
FX.STEPS.forEach((st) => {
  const b = document.createElement('button');
  b.className = 'step'; b.dataset.step = st.id; b.title = st.title;
  b.innerHTML = `<b>${st.id}</b><span>${TOUCH.find((k) => k.id === st.id).a}</span>`;
  b.onclick = () => request(st.id);
  $('steps').appendChild(b);
});
document.querySelectorAll('[data-view]').forEach((b) => { b.onclick = () => setView(b.dataset.view); });
function showPerson(i, on) {
  const a = people[i];
  a.visible = a.group.visible = on;
  if (!on) {
    if (fps && fps.i === i) setView('threeq', true);
    if (a.job) a.job(); // do not lose a tap already on its way
    a.reset();
  }
  $(i ? 'showChild' : 'showAdult').checked = on;
}
$('showAdult').onchange = (e) => showPerson(0, e.target.checked);
$('showChild').onchange = (e) => showPerson(1, e.target.checked);
[['adultH', 0], ['childH', 1]].forEach(([id, i]) => {
  $(id).oninput = (e) => {
    const a = people[i];
    a.setHeight(+e.target.value);
    if (a.job) a.job();
    a.reset();
    $(id + 'Out').textContent = `${e.target.value} mm`;
  };
});
$('demo').onchange = (e) => {
  demo = e.target.checked; demoWait = 0;
  if (demo && fps) setView('threeq');
};
document.querySelectorAll('[data-mode]').forEach((b) => {
  b.onclick = () => {
    projected = b.dataset.mode === 'light';
    uni.projected.value = projected ? 1 : 0;
    document.querySelectorAll('[data-mode]').forEach((o) => o.setAttribute('aria-pressed', o === b));
    $('roomRow').hidden = !projected;
    applyRoom();
  };
});
function applyRoom() {
  const k = projected ? +$('room').value / 100 : 1;
  uni.room.value = +$('room').value / 100;
  hemi.intensity = 1.7 * (0.35 + 0.65 * k);
  sun.intensity = 1.5 * (0.35 + 0.65 * k);
  scene.background.set('#e8edf7').multiplyScalar(0.55 + 0.45 * k);
}
$('room').oninput = applyRoom;
$('gain').oninput = (e) => { uni.gain.value = e.target.value / 100; };
uni.gain.value = $('gain').value / 100;
document.querySelector('[data-mode="light"]').click(); // projected light is the default
$('shadows').onchange = (e) => { uni.shadows.value = e.target.checked ? 1 : 0; };
$('showDims').onchange = (e) => { dims.visible = e.target.checked; };
$('showProj').onchange = (e) => { projGroup.visible = beamGroup.visible = e.target.checked; };
$('throw').oninput = (e) => { PROJ.d = +e.target.value; placeProjectors(); };
$('wireOut').textContent = `Wire runs to one central ESP32: ${(Math.min(...runs) / 1000).toFixed(1)} to ${(Math.max(...runs) / 1000).toFixed(1)} m`;
addEventListener('keydown', (e) => {
  // walk keys work with a button or checkbox focused, but not in a slider or list
  if (fps && KEYS[e.code] && !e.metaKey && !e.ctrlKey && !e.altKey && !e.target.closest('input:not([type="checkbox"]), select')) {
    e.preventDefault(); held.add(e.code); return;
  }
  if (e.target.closest('input, select, button')) return;
  if (e.code === 'Space') { e.preventDefault(); setPlaying(!playing); }
  const n = +e.key;
  if (n >= 1 && n <= 7) request(FX.STEPS[n - 1].id);
});

addEventListener('keyup', (e) => held.delete(e.code));
addEventListener('blur', () => held.clear());

function resize() {
  const w = stage.clientWidth, h = stage.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
addEventListener('resize', () => { resize(); if (!fps && document.querySelector('[data-view][aria-pressed="true"]')) setView(view, true); });

/* ---------- loop ---------- */
let last = null, time = 0, uiStep = '';
function frame(now) {
  const dt = last === null ? 0 : Math.min(0.05, (now - last) / 1000);
  last = now; time += dt;
  // seen end-on, the width dimension piles onto the height one; from behind, name tags would show through the wall
  const endOn = Math.abs(camera.getWorldDirection(UP.clone()).x) > 0.9;
  dims.children[0].visible = dims.children[1].visible = !endOn;
  people.forEach((a) => {
    a.tag.visible = camera.position.z > 0 && !a.fps;
    a.parts.head.visible = a.parts.torso.visible = a.parts.neck.group.visible = !a.fps; // arms and legs stay
  });
  if (playing) {
    t += dt;
    // checked before the wrap, so a touch on the last step does not roll over into step 01
    if (stopAt !== null && t >= stopAt) { t = stopAt; stopAt = null; setPlaying(false); finishStep(); }
    else if (t >= FX.DURATION) t = 0;
  }
  const step = FX.stepAt(t);
  const zs = zones.filter((z) => z.id === step.id);
  const lookAt = zs.length ? V(wx((zs[0].bx0 + zs[0].bx1) / 2), wy((zs[0].by0 + zs[0].by1) / 2), 0) : null;
  if (demo && busy) demoWait = 1.2; // pause after a step before the next visitor
  else if (demo && people.every((a) => a.state === 'idle') && (demoWait -= dt) <= 0) {
    const vis = people.filter((a) => a.visible);
    lastActor = vis.length > 1 ? 1 - lastActor : 0;
    request(FX.STEPS[next].id, null, vis[lastActor]);
    demoWait = 1.2;
  }
  steerFps();
  let n = 0;
  people.forEach((a) => {
    if (!a.visible) return;
    a.update(dt, time, lookAt);
    a.caps.forEach(([p, q, r]) => {
      if (n >= NCAP) return;
      uni.capA.value[n].set(p.x, p.y, p.z, r);
      uni.capB.value[n].set(q.x, q.y, q.z, 0);
      n++;
    });
  });
  uni.ncap.value = n;
  const nd = tps.find((p) => p.id === FX.STEPS[next].id);
  cueT = busy ? 0 : Math.min(1, cueT + dt / 0.6);
  uni.cuePos.value.set(wx(nd.x), wy(nd.y));
  uni.cueA.value = expoOut(cueT);
  uni.cueBeat.value = (time % 2) / 2;
  document.querySelectorAll('.step').forEach((b) => b.classList.toggle('next', !busy && b.dataset.step === nd.id));
  ripT = Math.min(1, ripT + dt / 0.9);
  uni.ripU.value = ripT < 1 ? ripT : -1;
  if (tween) {
    tween.u = Math.min(1, tween.u + dt / 1.1);
    const u = expoOut(tween.u);
    camera.position.lerpVectors(tween.p0, tween.p1, u);
    controls.target.lerpVectors(tween.q0, tween.q1, u);
    if (tween.u >= 1) tween = null;
  }
  if (fps) placeFpsCamera(dt, lookAt); else controls.update();
  updateFx(t, now);
  $('scrub').value = t;
  $('time').textContent = `${t.toFixed(1)} / ${FX.DURATION.toFixed(1)} s`;
  if (uiStep !== step.id) {
    uiStep = step.id;
    document.querySelectorAll('.step').forEach((b) => b.setAttribute('aria-pressed', b.dataset.step === uiStep));
  }
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

/* hooks for testing and capture */
window.wall3dTap = tap;
window.wall3dSeek = (v) => { release(); setPlaying(false); return seek(v); };
window.wall3dView = (n) => setView(n, true);
window.wall3dInfo = () => ({
  fps: fps && { who: people[fps.i].name, yaw: +(people[fps.i].yaw + fps.yaw).toFixed(3), pitch: +fps.pitch.toFixed(3) },
  camera: { pos: camera.position.toArray().map(Math.round), fov: camera.fov },
  t, step: FX.stepAt(t).id, next: FX.STEPS[next].id, busy, playing, ready, view, projected, touchPoints: tps, wireRuns: runs.map(Math.round),
  people: people.map((a) => ({
    name: a.name, H: a.H, visible: a.visible, state: a.state, x: Math.round(a.pos.x + W.w / 2), z: Math.round(a.pos.z),
    handGap: a.target && a.caps.length ? Math.round(handTip(a).distanceTo(a.target)) : null,
  })),
});
function handTip(a) { // fingertip of the right arm: knuckle capsule end plus the finger
  const [elbow, knuckle] = a.caps[5];
  return knuckle.clone().add(knuckle.clone().sub(elbow).normalize().multiplyScalar(a.H * 0.075 * 0.48));
}

document.fonts.load('700 64px Poppins').finally(() => {
  resize();
  buildDims();
  people.forEach((a) => a.setHeight(a.H)); // redraw tags with the loaded font
  placeProjectors();
  applyRoom();
  const q = new URLSearchParams(location.search);
  if (q.has('t')) { seek(+q.get('t')); setPlaying(false); }
  setView(VIEWS[q.get('view')] ? q.get('view') : 'threeq', true);
  requestAnimationFrame(frame);
});

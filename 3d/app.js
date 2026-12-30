// 3D walkthrough: a tower, one modelled residence with baked light, and a 360° render of the same model at each stop.
import * as T from './vendor/three.min.js';
import {makeCity} from './city.js';
const $ = s => document.querySelector(s);
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TOUCH = !matchMedia('(hover: hover) and (pointer: fine)').matches;
const U = 1.2 * 0.3048, HF = 3.4, U0 = .0044;              // plan unit in metres, storey height, azimuth offset of the drone panorama
const P = (x, y, z = 0) => new T.Vector3(x * U, z, y * U); // floor-plan units to world
const baseY = f => f * HF;
const FMIN = 6, FMAX = 27, FTOP = 30;
const ROOMS = {
  living:{t:'Living room', p:[44, 15.5], look:[54, 26], pin:[50.2, 23.2]},
  kitchen:{t:'Kitchen', p:[13.4, 9], look:[2, 5.2], pin:[9, 6.6]},
  master:{t:'Master suite', p:[27.2, 22.6], look:[17, 27.6], pin:[21, 25.6]},
  deck:{t:'Sea deck', p:[56, 35.9], look:[38, 37.6], pin:[48.7, 35.3]}
};
const EYE = 1.55;
// walking routes: a small graph through the doorways
const N = {living:[44, 15.5], kitchen:[13.4, 9], master:[27.2, 22.6], deck:[56, 35.9], a:[38, 15.5], b:[19, 14.8], c:[16.4, 11.8], d:[18.9, 19.4], e:[22, 21.1], f:[59.4, 17.5], g:[60.2, 27.4], h:[57.6, 31.4]};
const E = 'living-a a-b b-c c-kitchen b-d d-e e-master living-f f-g g-h h-deck'.split(' ').map(s => s.split('-'));

let cfg = {name:'Saanjh Residences', base:8.9, status:{}};
const SOLD = [7, 9, 10, 13, 16, 17, 21, 24], HOLD = [12, 20], ST = {avail:'Available', hold:'On hold', sold:'Sold'};
const stOf = f => { const v = cfg.status && cfg.status[f]; return ST[v] ? v : SOLD.includes(f) ? 'sold' : HOLD.includes(f) ? 'hold' : 'avail'; };
const price = f => '₹' + (cfg.base + (f - 6) * .12).toFixed(2).replace(/\.?0+$/, '') + ' Cr';

/* ---------- renderer */
const cv = $('#c');
let R;
try { R = new T.WebGLRenderer({canvas:cv, antialias:true, powerPreference:'high-performance'}); }
catch (e) { $('#lt').innerHTML = 'This device cannot show the 3D view. <a class="btn" href="../">Open the main site</a>'; throw e; }
R.setPixelRatio(Math.min(devicePixelRatio || 1, TOUCH ? 1.75 : 2));
const S = new T.Scene(), C = new T.PerspectiveCamera(45, 1, .06, 2400);
const maxTex = R.capabilities.maxTextureSize, SMALL = TOUCH || maxTex < 4096 || innerWidth < 700;
let dirty = true; const touch = () => { dirty = true; };

/* ---------- loading with real progress */
const SIZE = await fetch('assets/sizes.json').then(r => r.json()).catch(() => ({}));
async function bytes(name, cb) {
  const r = await fetch('assets/' + name); if (!r.ok) throw new Error(name);
  if (!r.body) return r.blob();
  const rd = r.body.getReader(), parts = [];
  for (;;) { const {done, value} = await rd.read(); if (done) break; parts.push(value); cb && cb(value.length); }
  return new Blob(parts);
}
async function group(names, onp) { let got = 0; const tot = names.reduce((a, n) => a + (SIZE[n] || 1), 0); return Promise.all(names.map(n => bytes(n, k => { got += k; onp(Math.min(1, got / tot)); }))); }
async function tex(blob, srgb, o = {}) {
  let img; try { img = await createImageBitmap(blob, {premultiplyAlpha:'none', colorSpaceConversion:'none'}); } catch (e) { img = await createImageBitmap(blob); }
  const t = new T.Texture(img); t.flipY = false; t.premultiplyAlpha = false; t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; t.wrapS = o.wrap ? T.RepeatWrapping : T.ClampToEdgeWrapping;
  if (o.mip) { t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy()); } else { t.minFilter = T.LinearFilter; t.generateMipmaps = false; }
  t.needsUpdate = true; return t;
}

/* ---------- surroundings: drone panorama at three heights, and the 360° room renders drawn over the live model */
const DIR = 'varying vec3 d;void main(){d=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}';
const HEAD = 'precision highp float;varying vec3 d;const float PI=3.14159265;uniform sampler2D env;uniform float u0;vec2 ev(vec3 n,float o){return vec2(o-atan(-n.z,n.x)/(2.*PI),.5-asin(clamp(n.y,-1.,1.))/PI);}';
const envM = new T.ShaderMaterial({uniforms:{env:{value:null}, u0:{value:U0}, dim:{value:0}}, vertexShader:DIR, fragmentShader:HEAD + 'uniform float dim;void main(){vec3 n=normalize(d),c=texture2D(env,ev(n,u0+1.)).rgb;float g=dot(c,vec3(.3,.6,.1));gl_FragColor=vec4(mix(c,vec3(.125,.10,.088)+g*vec3(.10,.085,.075),dim),1.);}', side:T.BackSide, depthWrite:false, depthTest:false});
const sph = new T.SphereGeometry(50, 48, 24), sky = new T.Mesh(sph, envM); sky.renderOrder = -10; sky.frustumCulled = false; S.add(sky);
const panM = new T.ShaderMaterial({uniforms:{env:{value:null}, u0:{value:U0}, room:{value:null}, op:{value:0}}, vertexShader:DIR, fragmentShader:HEAD + 'uniform sampler2D room;uniform float op;void main(){vec3 n=normalize(d);vec4 r=texture2D(room,ev(n,1.5));gl_FragColor=vec4(mix(texture2D(env,ev(n,u0+1.)).rgb,r.rgb,r.a),op);}', side:T.BackSide, depthWrite:false, depthTest:false, transparent:true});
const pan = new T.Mesh(sph, panM); pan.renderOrder = 50; pan.frustumCulled = false; pan.visible = false; S.add(pan);
const envT = {}; const envName = f => f <= 12 ? 'd_low' : f <= 22 ? 'd_mid' : 'd_high';
async function setEnv(f, n = envName(f)) {
  if (!envT[n]) { const r = await fetch('../img/' + n + '.webp'); envT[n] = await tex(await r.blob(), false, {wrap:true}); }
  if (envName(floor) === n) { panM.uniforms.env.value = envT[n]; if (inside) envM.uniforms.env.value = envT[n]; touch(); }
}
let inside = false, city = null;
const cityU = {env:{value:null}, map:{value:null}, u0:{value:U0}, dim:{value:0}};
/** outside there is a 3D neighbourhood over the panorama; inside only the panorama, so windows match the 360° renders */
function setInside(v) { inside = v; if (city) city.visible = !v; const t = v ? envT[envName(floor)] : envT.d_high; if (t) envM.uniforms.env.value = t; touch(); }

/* ---------- tower */
let floor = 18;
{ const h = location.hash.match(/^#(\d+)$/); if (h && +h[1] >= FMIN && +h[1] <= FMAX) floor = +h[1]; }
const tower = new T.Group(), lower = new T.Group(), upper = new T.Group(); tower.add(lower, upper); S.add(tower);
const parts = [];   // {geo, mat, tint(f)} drawn once per storey
const shade = (geo, c) => { const n = geo.attributes.normal, a = new Float32Array(n.count * 3); for (let i = 0; i < n.count; i++) { const x = n.getX(i), y = n.getY(i), z = n.getZ(i), k = y < -.5 ? .42 : y > .5 ? .8 : x > .5 ? 1.12 : z > .5 ? 1 : x < -.5 ? .5 : .46; a[i * 3] = c[0] * k * 1.03; a[i * 3 + 1] = c[1] * k; a[i * 3 + 2] = c[2] * k * .95; } geo.setAttribute('color', new T.BufferAttribute(a, 3)); return geo; };
const bx = (x0, x1, y0, y1, z0, z1) => { const g = new T.BoxGeometry((x1 - x0) * U, z1 - z0, (y1 - y0) * U); g.translate((x0 + x1) / 2 * U, (z0 + z1) / 2, (y0 + y1) / 2 * U); return g; };
const quad = (a, b, z0, z1, u0, u1) => { const g = new T.PlaneGeometry(1, 1), p = g.attributes.position, u = g.attributes.uv, A = P(...a), B = P(...b); [[A, z1, u0, 0], [B, z1, u1, 0], [A, z0, u0, 1], [B, z0, u1, 1]].forEach(([q, h, s, t], i) => { p.setXYZ(i, q.x, h, q.z); u.setXY(i, s, t); }); return g; };
const rnd = f => { const x = Math.sin(f * 127.1) * 43758.5453; return x - Math.floor(x); };
let IM = [], slabM; const facs = [];
function buildTower(ft) {
  slabM = new T.MeshBasicMaterial({vertexColors:true}); const fac = k => { const m = new T.MeshBasicMaterial({map:ft[k], alphaTest:.5}); facs.push(m); return m; };
  const conc = [.50, .43, .36], lit = f => .74 + .26 * rnd(f + .5);
  parts.push({g:shade(bx(-.5, 70.4, -.5, 38.4, -.36, -.03), conc), m:slabM}, {g:shade(bx(-.6, -.05, -.4, 32.4, -.03, 3.05), [.62, .55, .47]), m:slabM, skip:true});
  const Z0 = -.03, Z1 = HF - .36;
  parts.push({g:quad([0, 32], [70, 32], Z0, Z1, 0, 1), m:fac('s'), t:lit, home:true}, {g:quad([64, 38], [64, 0], Z0, Z1, 0, 1), m:fac('e'), t:f => lit(f + 7), home:true}, {g:quad([70, 0], [0, 0], Z0, Z1, 0, 1), m:fac('n'), t:f => lit(f + 13), home:true}, {g:quad([0, 0], [0, 38], Z0, Z1, 0, 1), m:fac('w'), t:f => lit(f + 3), home:true});
  parts.push({g:shade(bx(15, 70.1, 37.9, 38.1, 1.0, 1.05), [.85, .62, .36]), m:slabM, home:true}, {g:shade(bx(69.9, 70.1, 0, 38, 1.0, 1.05), [.85, .62, .36]), m:slabM, home:true});
  const gl = new T.MeshBasicMaterial({color:0xffd9b0, transparent:true, opacity:.13, side:T.DoubleSide, depthWrite:false}); parts.push({g:bx(15, 70, 37.95, 38.05, 0, 1), m:gl, home:true}, {g:bx(69.95, 70.05, 0, 38, 0, 1), m:gl, home:true});
  const roof = new T.Mesh(shade(bx(8, 58, 4, 28, 0, 4.2), [.5, .42, .35]), slabM), par = new T.Mesh(shade(bx(-.5, 70.4, -.5, 38.4, -.36, .9), conc), slabM);
  roof.position.y = par.position.y = baseY(FTOP + 1); upper.add(roof, par); split(null);
}
// storeys above the open home go into `upper`, which lifts away
function split(open) {
  IM.forEach(m => { m.parent.remove(m); m.dispose(); }); IM = [];
  const M = new T.Matrix4(), c = new T.Color();
  for (const [grp, a, b] of [[lower, FMIN, open ?? FTOP], [upper, (open ?? FTOP) + 1, FTOP]]) for (const p of parts) {
    if (p.skip) continue; const fs = []; for (let f = a; f <= b; f++) if (!(p.home && f === open)) fs.push(f); if (!fs.length) continue;
    const m = new T.InstancedMesh(p.g, p.m, fs.length); fs.forEach((f, i) => { m.setMatrixAt(i, M.makeTranslation(0, baseY(f), 0)); if (p.t) { const k = p.t(f); m.setColorAt(i, c.setRGB(k, k * (.92 + .08 * k), k * (.86 + .14 * k))); } }); m.frustumCulled = false; grp.add(m); IM.push(m);
  }
  touch();
}
const mark = new T.Mesh(bx(-.7, 70.6, -.7, 38.6, -.2, HF - .2), new T.MeshBasicMaterial({color:0xffc27a, transparent:true, opacity:.26, depthWrite:false, blending:T.AdditiveBlending})); S.add(mark);
const hit = new T.Mesh(bx(0, 70, 0, 38, baseY(FMIN), baseY(FTOP + 1)), new T.MeshBasicMaterial({visible:false})); S.add(hit);

/* ---------- the modelled home */
const flat = new T.Group(); flat.visible = false; S.add(flat);
let ceil = null, homeReady = null, homePct = 0;
async function loadHome() {
  const s = SMALL ? '_s' : '', names = ['shell.glb', 'furn.glb', 'ceil.glb', `shell${s}.webp`, `furn${s}.webp`, 'ceil.webp'];
  const b = await group(names, p => { homePct = p; if (state === 'tower') ui(); }); await T.MeshoptDecoder.ready;
  const L = new T.GLTFLoader(); L.setMeshoptDecoder(T.MeshoptDecoder);
  for (let i = 0; i < 3; i++) {
    const [g, t] = await Promise.all([b[i].arrayBuffer().then(a => L.parseAsync(a, '')), tex(b[i + 3], true, {mip:true})]);
    const m = new T.MeshBasicMaterial({map:t, side:i === 1 ? T.DoubleSide : T.FrontSide}); g.scene.traverse(o => { if (o.isMesh) o.material = m; }); flat.add(g.scene); if (i === 2) ceil = g.scene; R.initTexture(t);
  }
}
const panT = {};
async function loadPano(k) { if (!panT[k]) panT[k] = bytes(`r_${k}${SMALL ? '_s' : ''}.webp`).then(b => tex(b, false, {wrap:true})).catch(() => { delete panT[k]; return null; }); return panT[k]; }

/* ---------- camera */
let state = 'load', room = null, busy = false;
const orb = {az:.62, el:.13, r:96, tx:0, ty:0, tz:0}, look = {yaw:0, pitch:0}, vel = {x:0, y:0};
let zoom = 1;
const setFov = () => { const portrait = C.aspect < 1; C.fov = state === 'room' || state === 'fly' ? (portrait ? 82 : 66) / zoom : portrait ? 48 : 40; C.updateProjectionMatrix(); };
const orbPos = o => { const el = Math.max(o.el, o.lo ? Math.asin(Math.min(1, (o.lo - o.ty) / o.r)) : -2); return new T.Vector3(o.tx + o.r * Math.cos(el) * Math.sin(o.az), o.ty + o.r * Math.sin(el), o.tz + o.r * Math.cos(el) * Math.cos(o.az)); };   // lo: never dip below the neighbours' roofs
function towerOrbit() { const portrait = C.aspect < 1, y = baseY(floor); return {az:.62, el:.10, r:portrait ? 118 : 88, tx:35 * U, ty:Math.min(y + (portrait ? -9 : 0), baseY(24)), tz:19 * U, lo:30}; }
function homeOrbit() {
  const portrait = C.aspect < 1, half = Math.tan((portrait ? 48 : 40) * Math.PI / 360), W = 27, panel = !portrait && (innerWidth > 900 || innerHeight <= 500) ? 1.34 : 1;
  const r = Math.max(W * .56 * panel / (half * C.aspect), 13 / half * .62) + 4; return {az:.0, el:portrait ? 1.02 : .92, r, tx:35 * U - (panel > 1 ? 5.6 : 0), ty:baseY(floor) + (portrait ? -3.2 : 0), tz:19.5 * U + (portrait ? 3 : .6), lo:0};
}
const dirOf = (yaw, pitch) => new T.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
const yawTo = (a, b) => Math.atan2(b.x - a.x, -(b.z - a.z));
function place() {
  if (busy) return;
  if (state === 'tower' || state === 'home') { C.position.copy(orbPos(orb)); C.lookAt(orb.tx, orb.ty, orb.tz); }
  else if (state === 'room') { C.lookAt(C.position.clone().add(dirOf(look.yaw, look.pitch))); }
}
const Q = (pos, at) => { const m = new T.Matrix4().lookAt(pos, at, new T.Vector3(0, 1, 0)); return new T.Quaternion().setFromRotationMatrix(m); };
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
let anim = null;
/** move the camera along points; `ahead` makes it face the way it walks, `q1` is the final rotation */
function fly(pts, q1, ms, {ahead = false, step, fov} = {}) {
  return new Promise(res => {
    const q0 = C.quaternion.clone(), curve = pts.length > 2 ? new T.CatmullRomCurve3(pts, false, 'centripetal') : null, f0 = C.fov; if (RM) ms = 1; busy = true;
    const t0 = performance.now(); anim = now => {
      const t = clamp((now - t0) / ms), k = ease(t); if (curve) curve.getPointAt(k, C.position); else C.position.lerpVectors(pts[0], pts[1], k);
      if (ahead && curve) { const a = curve.getPointAt(Math.min(1, k + .06)), v = a.sub(C.position).setY(0); const mid = v.lengthSq() > 1e-4 ? Q(new T.Vector3(), v.normalize().setY(-.06)) : q1; C.quaternion.copy(q0).slerp(mid, smooth(0, .28, t)); C.quaternion.slerp(q1, smooth(.52, .98, t)); }
      else C.quaternion.copy(q0).slerp(q1, k);
      if (fov) { C.fov = f0 + (fov - f0) * k; C.updateProjectionMatrix(); } step && step(k, t); ceilVis(); touch(); if (t >= 1) { anim = null; busy = false; res(); }
    };
  });
}
const ceilVis = () => { if (ceil) ceil.visible = C.position.y < baseY(floor) + 2.86; };
const eye = k => P(...ROOMS[k].p, baseY(floor) + EYE);
const roomQ = k => { const a = eye(k), y = yawTo(a, P(...ROOMS[k].look, a.y)); return {yaw:y, q:Q(a, a.clone().add(dirOf(y, -.07)))}; };
function route(a, b) { const seen = {[a]:null}, q = [a]; while (q.length) { const n = q.shift(); if (n === b) break; for (const [x, y] of E) for (const [s, t] of [[x, y], [y, x]]) if (s === n && !(t in seen)) { seen[t] = n; q.push(t); } } const o = []; for (let n = b; n !== null; n = seen[n]) o.unshift(n); return o; }

async function hidePano() { if (!pan.visible) return; const o0 = panM.uniforms.op.value; await tween(RM ? 1 : 260, k => { panM.uniforms.op.value = o0 * (1 - k); }); pan.visible = false; }
function tween(ms, f) { return new Promise(r => { const t0 = performance.now(), go = now => { const k = clamp((now - t0) / ms); f(k); touch(); k < 1 ? requestAnimationFrame(go) : r(); }; requestAnimationFrame(go); }); }
let stop = 0;
async function showPano(k) { const id = ++stop, t = await loadPano(k); if (!t || id !== stop || state !== 'room' || room !== k) return; R.initTexture(t); panM.uniforms.room.value = t; panM.uniforms.op.value = 0; pan.visible = true; await tween(RM ? 1 : 450, x => { if (id === stop) panM.uniforms.op.value = x; }); }

/* ---------- moves between states */
const lift = k => { upper.position.y = k * 46; upper.visible = k < .995; dimBg(k); };
const dimBg = k => { envM.uniforms.dim.value = cityU.dim.value = k; slabM.color.setScalar(1 - .62 * k); facs.forEach(m => m.color.setScalar(1 - .62 * k)); };
async function enterHome() {
  if (busy || !homeReady) return; busy = true; $('#enter').disabled = true; await homeReady; state = 'fly'; ui();
  flat.position.y = baseY(floor); flat.visible = true; split(floor); mark.visible = false; setEnv(floor); loadPano('living');
  const f = homeOrbit(), y = baseY(floor), front = P(52, 62, y + 1.9), inq = Q(P(52, 62, y + 1.9), P(50, 20, y + 1.2)), end = orbPos(f);
  await fly([C.position.clone(), P(74, 84, y + 5), front], inq, 2300, {fov:C.aspect < 1 ? 58 : 48});
  await fly([C.position.clone(), P(47, 62, y + 12), end], Q(end, new T.Vector3(f.tx, f.ty, f.tz)), 2100, {step:k => lift(smooth(.0, .75, k)), fov:C.aspect < 1 ? 48 : 40});
  Object.assign(orb, f); state = 'home'; ui();
}
async function goRoom(k) {
  if (busy || (state === 'room' && room === k)) return; const from = state, prev = room; stop++; busy = true; loadPano(k); vel.x = vel.y = 0; zoom = 1;
  if (from === 'room') await hidePano(); state = 'fly'; room = k; ui(); const d = roomQ(k), e = eye(k), fov = C.aspect < 1 ? 82 : 66;
  if (from === 'room') { const pts = route(prev, k).map(n => P(...N[n], e.y)); pts[0].copy(C.position); let L = 0; pts.forEach((p, i) => { if (i) L += p.distanceTo(pts[i - 1]); }); await fly(pts, d.q, clamp(900 + L * 210, 1500, 4600), {ahead:true, fov}); }
  else { const a = C.position.clone(), m = a.clone().lerp(e, .62); m.y = e.y + (a.y - e.y) * .30; await fly([a, m, e], d.q, 2300, {fov, step:k => { if (k < .3) cityU.dim.value = 1 + k / .3; else { if (!inside) setInside(true); dimBg(1 - smooth(.62, .97, k)); } }}); }
  C.position.copy(e); look.yaw = d.yaw; look.pitch = -.07; state = 'room'; ui(); setFov(); place(); showPano(k);
}
async function backHome() { if (busy) return; busy = true; stop++; await hidePano(); state = 'fly'; ui(); const f = homeOrbit(), end = orbPos(f), a = C.position.clone(), m = a.clone().lerp(end, .4); m.y = a.y + (end.y - a.y) * .72; await fly([a, m, end], Q(end, new T.Vector3(f.tx, f.ty, f.tz)), 1900, {fov:C.aspect < 1 ? 48 : 40, step:k => { dimBg(smooth(.03, .38, k)); if (k > .42) { if (inside) setInside(false); cityU.dim.value = 2 - smooth(.42, .9, k); } }}); setInside(false); dimBg(1); Object.assign(orb, f); room = null; zoom = 1; state = 'home'; ui(); }
async function backTower() { if (busy) return; busy = true; state = 'fly'; ui(); const f = towerOrbit(), end = orbPos(f); await fly([C.position.clone(), P(60, 96, baseY(floor) + 14), end], Q(end, new T.Vector3(f.tx, f.ty, f.tz)), 2300, {step:k => lift(1 - smooth(.05, .7, k)), fov:C.aspect < 1 ? 48 : 40}); lift(0); split(null); flat.visible = false; mark.visible = true; Object.assign(orb, f); state = 'tower'; ui(); }
function setFloor(f) { f = clamp(f, FMIN, FMAX); if (f === floor && mark.userData.f === f) return; floor = f; mark.userData.f = f; mark.position.y = baseY(f); history.replaceState(null, '', '#' + f); setEnv(f); if (state === 'tower') { const g = towerOrbit(), y0 = orb.ty; tween(RM ? 1 : 500, k => { if (floor === f) orb.ty = y0 + (g.ty - y0) * ease(k); }); } ui(); touch(); }

/* ---------- interface */
const pins = {};
for (const k in ROOMS) {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'pin'; b.textContent = ROOMS[k].t; b.onclick = () => goRoom(k); $('#pins').append(b); pins[k] = b;
  const r = document.createElement('button'); r.type = 'button'; r.className = 'rm'; r.dataset.k = k; r.innerHTML = '<i></i><span></span>'; r.lastChild.textContent = ROOMS[k].t; r.firstChild.style.backgroundImage = `url(assets/t_${k}.webp)`; r.onclick = () => goRoom(k); $('#rooms').append(r);
}
const btn = (t, f, c = '') => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn ' + c; b.textContent = t; b.onclick = f; return b; };
let homeOk = false;
function ui() {
  touch();
  $('#name').textContent = cfg.name; $('#fNum').textContent = 'Floor ' + floor; $('#fInfo').textContent = `3 BHK and study, about ${Math.round(floor * 3.4)} m up. ${ST[stOf(floor)]}, from ${price(floor)}.`;
  $('#up').disabled = floor >= FMAX; $('#down').disabled = floor <= FMIN; const e = $('#enter'); e.disabled = !homeOk; e.textContent = homeOk ? 'Step inside' : `Loading the home, ${Math.round(homePct * 100)}%`;
  $('#pTower').hidden = state !== 'tower'; $('#pFlat').hidden = state !== 'home' && state !== 'room'; $('#pFlat').classList.toggle('mini', state === 'room'); $('#pins').classList.toggle('on', state === 'home');
  $('#hTitle').textContent = state === 'room' ? ROOMS[room].t : 'Residence ' + floor + 'A'; $('#hInfo').textContent = state === 'room' ? 'Residence ' + floor + 'A' : 'Pick a room to walk in.';
  document.querySelectorAll('.rm').forEach(b => b.setAttribute('aria-current', String(state === 'room' && b.dataset.k === room)));
  const a = $('#hActs'); a.replaceChildren(); if (state === 'room') a.append(btn('Whole home', backHome)); if (state === 'home') a.append(btn('Back to the tower', backTower));
  const h = $('#hint'); h.hidden = state === 'fly' || state === 'load'; h.textContent = state === 'tower' ? (TOUCH ? 'Tap a floor, drag to turn' : 'Click a floor, drag to turn') : state === 'home' ? (TOUCH ? 'Drag to turn, pinch to zoom' : 'Drag to turn, scroll to zoom') : 'Drag to look around'; if (state !== 'tower') $('#tag').classList.remove('on');
}
$('#up').onclick = () => setFloor(floor + 1); $('#down').onclick = () => setFloor(floor - 1); $('#enter').onclick = enterHome;
const ptr = new Map(); let moved = 0, pinch = 0;
const ray = new T.Raycaster(), v2 = new T.Vector2();
const floorAt = e => { const r = cv.getBoundingClientRect(); v2.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(v2, C); const h = ray.intersectObject(hit)[0]; return h ? Math.floor((h.point.y + .2) / HF) : null; };
const zoomBy = k => { if (state === 'room') { zoom = clamp(zoom * k, .85, 2.2); setFov(); } else if (state === 'home') orb.r = clamp(orb.r / k, homeOrbit().r * .45, homeOrbit().r * 1.25); else if (state === 'tower') orb.r = clamp(orb.r / k, 60, 150); touch(); };
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); ptr.set(e.pointerId, {x:e.clientX, y:e.clientY}); if (ptr.size === 1) moved = 0; pinch = 0; vel.x = vel.y = 0; });
cv.addEventListener('pointermove', e => {
  const p = ptr.get(e.pointerId);
  if (!p) { if (state === 'tower' && e.pointerType === 'mouse' && !busy) { const f = floorAt(e), t = $('#tag'), ok = f >= FMIN && f <= FMAX && f !== null; t.classList.toggle('on', ok); cv.style.cursor = ok ? 'pointer' : ''; if (ok) { t.textContent = `Floor ${f}, ${ST[stOf(f)].toLowerCase()}`; t.style.left = e.clientX + 16 + 'px'; t.style.top = e.clientY - 14 + 'px'; } } return; }
  const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy); if (busy) return;
  if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) zoomBy(d / pinch); pinch = d; return; }
  turn(dx, dy); vel.x = dx; vel.y = dy; touch();
});
function turn(dx, dy) {
  if (state === 'room') { const k = C.fov * Math.PI / 180 / cv.clientHeight; look.yaw -= dx * k; look.pitch = clamp(look.pitch + dy * k, -1.1, 1.0); }
  else if (state === 'home') { orb.az = clamp(orb.az - dx * .005, -1.25, 1.25); orb.el = clamp(orb.el + dy * .004, .5, 1.45); }
  else if (state === 'tower') { orb.az -= dx * .005; orb.el = clamp(orb.el + dy * .003, -.04, .32); }
}
const upP = e => { const had = ptr.delete(e.pointerId); if (had && !ptr.size && moved < 8 && state === 'tower' && !busy) { const f = floorAt(e); if (f !== null && f >= FMIN) setFloor(Math.min(f, FMAX)); } };
cv.addEventListener('pointerup', upP); cv.addEventListener('pointercancel', e => ptr.delete(e.pointerId));
cv.addEventListener('wheel', e => { e.preventDefault(); if (!busy) zoomBy(Math.exp(-e.deltaY * .0012)); }, {passive:false});
cv.addEventListener('keydown', e => { const s = {ArrowLeft:[40, 0], ArrowRight:[-40, 0], ArrowUp:[0, 40], ArrowDown:[0, -40]}[e.key]; if (s && !busy) { e.preventDefault(); turn(...s); touch(); } });
addEventListener('keydown', e => { if (e.key === 'Escape') { if (state === 'room') backHome(); else if (state === 'home') backTower(); } });
new ResizeObserver(() => { const w = cv.parentNode.clientWidth, h = cv.parentNode.clientHeight; R.setSize(w, h, false); C.aspect = w / h; if (state === 'home' && !busy) Object.assign(orb, homeOrbit()); if (state === 'tower' && !busy) Object.assign(orb, towerOrbit()); setFov(); touch(); }).observe(cv.parentNode);

const v3 = new T.Vector3();
R.setAnimationLoop(now => {
  if (anim) anim(now);
  if (!busy && !ptr.size && (Math.abs(vel.x) > .05 || Math.abs(vel.y) > .05)) { vel.x *= .92; vel.y *= .92; turn(vel.x, vel.y); dirty = true; }
  if (!dirty) return; dirty = false; place(); ceilVis(); sky.position.copy(C.position); pan.position.copy(C.position);
  const full = pan.visible && panM.uniforms.op.value >= 1; tower.visible = !full; if (full) flat.visible = false; else if (state !== 'tower' && state !== 'load') flat.visible = true;
  R.render(S, C);
  if (state === 'home') { const w = cv.clientWidth, h = cv.clientHeight; for (const k in pins) { v3.copy(P(...ROOMS[k].pin, baseY(floor) + .9)).project(C); pins[k].style.left = (v3.x * .5 + .5) * w + 'px'; pins[k].style.top = (.5 - v3.y * .5) * h + 'px'; } }
});

/* ---------- start */
cfg = {...cfg, ...await fetch('../config.json').then(r => r.json()).catch(() => ({}))}; $('#name').textContent = cfg.name; $('#load b').textContent = cfg.name; document.title = cfg.name + ' · 3D walkthrough';
try {
  const k = ['s', 'e', 'n', 'w'], b = await group(k.map(x => `f_${x}.webp`), p => { $('#lb').style.width = p * 100 + '%'; }), ft = {}; for (let i = 0; i < 4; i++) ft[k[i]] = await tex(b[i], true, {mip:true});
  const [cd, cm] = await Promise.all([fetch('assets/city.json').then(r => r.json()), bytes('city.webp').then(b => tex(b, false, {mip:true})), setEnv(floor, 'd_high'), setEnv(floor)]);
  cityU.map.value = cm; cityU.env.value = envT.d_high; city = makeCity(T, cd, cityU); S.add(city); setInside(false); buildTower(ft); state = 'tower'; Object.assign(orb, towerOrbit()); mark.position.y = baseY(floor); setFov(); ui(); touch(); $('#load').classList.add('off');
  homeReady = loadHome(); homeReady.then(() => { homeOk = true; ui(); }).catch(() => { $('#enter').textContent = 'Could not load the home. Reload to try again.'; });
} catch (e) { console.error(e); $('#lt').textContent = 'Could not load the 3D view. Please reload the page.'; }
window.__walk = {orb, touch, get s() { return {state, room, floor, busy, homeOk, pano:pan.visible ? panM.uniforms.op.value : 0}; }, goRoom, enterHome, backHome, backTower, setFloor, info:() => R.info.render};

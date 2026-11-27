/* ===== Hands-on prep: close-ups where your finger does the work. Needle tool, tamper, crank, plunger. ===== */
const PREP = { tool:null, wx:0, wz:0, vx:0, vz:0, travel:0, force:0, peak:0, tilt:0, clicked:false, crk:0, bx:0, bz:0, done:0 };
const NEEDLES = [[0, 0]].concat([0, 1, 2, 3, 4, 5].map(i => [Math.cos(i * 1.0472) * 0.0065, Math.sin(i * 1.0472) * 0.0065]));
const BED_R = 0.0296, CELLS = [[0, 0]].concat([0, 1, 2, 3, 4, 5].map(i => [Math.cos(i * 1.0472) * 0.018, Math.sin(i * 1.0472) * 0.018]));
let bed = null, bedSim = null, blobs = [], puckMat = null, groundsMat = null, wdt = null, wdtHome = null, tamperHome = null, motes = [];
const clumpMean = () => PF && PF.cl ? PF.cl.reduce((a, b) => a + b, 0) / CELLS.length : 0;
function cellOf(x, z) { let b = 0, bd = 9; CELLS.forEach((c, i) => { const d = Math.hypot(x - c[0], z - c[1]); if (d < bd) { bd = d; b = i; } }); return b; }
// fresh grounds drop out of the grinder clumpy and heaped
function prepSeed() { if (!PF.seed) { PF.seed = CELLS.map(() => rnd(0.55, 1)); PF.seedN = rnd(1, 90); } PF.cl = PF.seed.map((v, i) => Math.max(v, PF.cl ? PF.cl[i] : 0)); PF.mound = 1; PF.tilt = 0; PF.tiltS = 0; PREP.reset = true; }

/* ---------- the bed of grounds in the basket ----------
   Everything you see change lives on the GPU. A small texture holds, for every point of the bed, how deep the needles have
   raked it (red) and how clumpy it still is (green). Stirring draws into that texture; the surface shader reads it for both
   shape and shading. Nothing is rebuilt or re-uploaded while you stir: the CPU only moves a few numbers. */
const BED_N = 192, BED_NOISE = `
float bh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float bn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(bh(i), bh(i + vec2(1., 0.)), f.x), mix(bh(i + vec2(0., 1.)), bh(i + vec2(1., 1.)), f.x), f.y); }
`, BED_H = `
uniform sampler2D uState; uniform float uTop, uMound, uLoose, uTilt;
float bedH(vec2 uv, vec4 s){ vec2 q = uv * 2. - 1.; float r2 = min(dot(q, q), 1.), edge = smoothstep(1., .84, sqrt(r2));
  float lump = s.g * (.3 + .7 * bn(uv * 8. + 11.)) * edge, grain = (bn(uv * 64.) - .5) * edge;
  return uTop + .0005 + .0075 * uMound * (1. - r2) + uLoose * (lump * .0046 + grain * .0007 - s.r * .0015 * edge) - uTilt * q.x * .0148; }
`;
function buildBed(pg) {
  // the simulation: two small targets that take turns being read and written
  const opt = { minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, stencilBuffer: false, generateMipmaps: false };
  const sm = new T.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false,
    uniforms: { uPrev: { value: null }, uA: { value: new T.Vector2(.5, .5) }, uB: { value: new T.Vector2(.5, .5) }, uAmt: { value: 0 }, uReset: { value: 0 }, uSeed: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: BED_NOISE + `
uniform sampler2D uPrev; uniform vec2 uA, uB; uniform float uAmt, uReset, uSeed; varying vec2 vUv;
float seg(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / max(dot(ba, ba), 1e-7), 0., 1.)); }
void main(){
  if (uReset > .5) { float n = bn(vUv * 6. + uSeed) * .6 + bn(vUv * 13. + uSeed * 1.7) * .4; gl_FragColor = vec4(0., .45 + .55 * smoothstep(.2, .8, n), 0., 1.); return; }
  vec4 s = texture2D(uPrev, vUv);
  float near = smoothstep(.3, .1, seg(vUv, uA, uB));               // under the tool
  s.g = max(0., s.g - uAmt * near);                                // clumps break up
  s.r *= 1. - .3 * near * min(1., uAmt * 10.);                     // old furrows soften where you pass again
  float g = 0.; for (int i = 0; i < 7; i++) { vec2 o = i == 6 ? vec2(0.) : .11 * vec2(cos(float(i) * 1.0472), sin(float(i) * 1.0472)); g = max(g, smoothstep(.024, .007, seg(vUv, uA + o, uB + o))); }
  s.r = max(s.r, g);                                               // each needle cuts its own line
  gl_FragColor = s;
}` });
  const q = new T.Mesh(new T.PlaneGeometry(2, 2), sm); q.frustumCulled = false; const sc = new T.Scene(); sc.add(q);
  if (bedSim) { bedSim.a.dispose(); bedSim.b.dispose(); }
  bedSim = { a: new T.WebGLRenderTarget(BED_N, BED_N, opt), b: new T.WebGLRenderTarget(BED_N, BED_N, opt), scene: sc, cam: new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), mat: sm, ok: true };
  // the surface: a fixed disc, lifted and lit entirely in the shader
  const rings = 44, segs = 120, pos = [0, 0, 0], uv = [.5, .5], idx = [];
  for (let r = 1; r <= rings; r++) for (let i = 0; i < segs; i++) { const a = i / segs * Math.PI * 2, f = r / rings, x = Math.cos(a) * f, z = Math.sin(a) * f; pos.push(x * BED_R, 0, z * BED_R); uv.push(x * .5 + .5, z * .5 + .5); }
  for (let i = 0; i < segs; i++) idx.push(0, 1 + (i + 1) % segs, 1 + i);
  for (let r = 1; r < rings; r++) for (let i = 0; i < segs; i++) { const a = 1 + (r - 1) * segs + i, b = 1 + (r - 1) * segs + (i + 1) % segs, c = a + segs, d = b + segs; idx.push(a, b, c, b, d, c); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const L = keyLight ? keyLight.position.clone().sub(keyLight.target.position).normalize() : new T.Vector3(.4, .8, .45);
  const dm = new T.ShaderMaterial({
    uniforms: { uState: { value: bedSim.a.texture }, uTop: { value: .03 }, uMound: { value: 1 }, uLoose: { value: 1 }, uTilt: { value: 0 }, uTamped: { value: 0 }, uSpent: { value: 0 }, uL: { value: L }, uTint: { value: new T.Color(1, 1, 1) } },
    vertexShader: BED_NOISE + BED_H + `varying vec2 vUv; varying vec3 vW;
void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position.x, bedH(uv, texture2D(uState, uv)), position.z, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: BED_NOISE + BED_H + `uniform float uTamped, uSpent; uniform vec3 uL, uTint; varying vec2 vUv; varying vec3 vW;
void main(){
  vec4 s = texture2D(uState, vUv); vec2 q = vUv * 2. - 1.; float r = length(q), e = 1.25 / ${BED_N}.;
  float hx = bedH(vUv + vec2(e, 0.), texture2D(uState, vUv + vec2(e, 0.))) - bedH(vUv - vec2(e, 0.), texture2D(uState, vUv - vec2(e, 0.)));
  float hz = bedH(vUv + vec2(0., e), texture2D(uState, vUv + vec2(0., e))) - bedH(vUv - vec2(0., e), texture2D(uState, vUv - vec2(0., e)));
  vec3 n = normalize(vec3(-hx, 2. * e * ${(2 * BED_R).toFixed(4)}, -hz)), V = normalize(cameraPosition - vW), L = normalize(uL), H = normalize(L + V);
  float g1 = bn(vUv * 210.), g2 = bn(vUv * 70. + 7.), hard = max(uTamped, uSpent);
  vec3 alb = mix(mix(vec3(.082, .042, .018) * (.7 + .55 * g1) * (.85 + .3 * g2), vec3(.052, .026, .011) * (.9 + .2 * g1), uTamped), vec3(.03, .017, .009), uSpent) * uTint;
  alb *= 1. - .4 * s.r * uLoose;                                   // furrows sit in their own shade
  float nl = max(dot(n, L), 0.), ao = .5 + .5 * smoothstep(1.02, .7, r);
  vec3 amb = mix(vec3(.42, .34, .27), vec3(.9, .93, 1.), n.y * .5 + .5) * .7;
  vec3 col = alb * (vec3(1., .9, .78) * nl * 2.3 + amb) * ao + vec3(1., .92, .8) * pow(max(dot(n, H), 0.), mix(14., 60., hard)) * mix(.03, .22, hard) * nl;
  gl_FragColor = vec4(col, 1.);
  #include <tonemapping_fragment>
  #include <encodings_fragment>
}` });
  bed = new T.Mesh(g, dm); bed.visible = false; bed.frustumCulled = false; pg.add(bed);
  groundsMat = std({ color: 0x0c0603, roughness: 0.96 }); puckMat = std({ color: 0x080402, roughness: 0.42, metalness: 0.08 });
  blobs = []; for (let i = 0; i < 12; i++) { const a = rnd(0, 6.28), r = rnd(0.003, 0.022), b = sph(rnd(0.0026, 0.0044), groundsMat, 8, 6); b.scale.y = 0.75; b.userData = { x: Math.cos(a) * r, z: Math.sin(a) * r, cell: cellOf(Math.cos(a) * r, Math.sin(a) * r) }; b.visible = false; pg.add(b); blobs.push(b); }
  PREP.reset = true;
}
// one pass over the little texture: either lay down fresh clumpy grounds, or drag the needles from a to b
function bedPass(reset, ax, az, bx, bz, amt) {
  if (!bedSim || !bedSim.ok) return; const u = bedSim.mat.uniforms, rt = renderer.getRenderTarget();
  u.uPrev.value = bedSim.a.texture; u.uReset.value = reset ? 1 : 0; u.uSeed.value = PF.seedN || 1; u.uA.value.set(ax, az); u.uB.value.set(bx, bz); u.uAmt.value = amt;
  try { renderer.setRenderTarget(bedSim.b); renderer.render(bedSim.scene, bedSim.cam); } catch (e) { bedSim.ok = false; noteErr(e, 'bed'); } renderer.setRenderTarget(rt);
  const t = bedSim.a; bedSim.a = bedSim.b; bedSim.b = t; bed.material.uniforms.uState.value = bedSim.a.texture;
}
function bedLook(k) {
  if (!bed) return; bed.visible = pfPuck.visible; if (!bed.visible) { for (const b of blobs) b.visible = false; return; }
  const top = 0.012 + 0.012 * pfPuck.scale.y, cl = PF.cl, loose = PF.spent ? 0 : 1 - k, mound = (PF.mound == null ? 1 : PF.mound) * loose, u = bed.material.uniforms;
  u.uTop.value = top; u.uMound.value = mound; u.uLoose.value = loose; u.uTilt.value = PF.tamp != null ? (PF.tiltS || 0) : 0; u.uTamped.value = PF.spent ? 0 : clamp(k, 0, 1); u.uSpent.value = PF.spent ? 1 : 0; PF.top = top;
  for (const b of blobs) { const d = b.userData, c = cl ? cl[d.cell] : 0; b.visible = loose > 0.6 && c > 0.22; if (b.visible) { const r2 = (d.x * d.x + d.z * d.z) / (BED_R * BED_R); b.position.set(d.x, top + 0.0075 * mound * (1 - r2) + 0.0012, d.z); b.scale.setScalar(0.45 + c * 0.75); b.scale.y *= 0.75; } }
}

/* ---------- the prep mat: portafilter rests here, needle tool and tamper beside it ---------- */
function buildPrep() {
  const x = X.tamp, z = Z.tamp, bx = x - 0.03, bz = z + 0.03; PREP.bx = bx; PREP.bz = bz; PREP.tool = null;
  gadd('espresso', shadows(put(rbox(0.17, 0.008, 0.14, 0.006, MT.rubber), x, TOP + 0.004, z + 0.04), false, true));
  tamper = new T.Group(); tamper.add(lathe([[0, 0], [0.0285, 0], [0.029, 0.012], [0.02, 0.018], [0.012, 0.022], [0, 0.022]], MT.chrome, 32), lathe([[0, 0.022], [0.012, 0.022], [0.014, 0.04], [0.02, 0.06], [0.019, 0.08], [0.01, 0.088], [0, 0.089]], MT.wood, 28));
  tamperHome = V(x + 0.055, TOP + 0.008, z); gadd('espresso', shadows(put(tamper, tamperHome.x, tamperHome.y, tamperHome.z)));
  // needle distribution tool standing in a little steel cup
  gadd('espresso', shadows(put(lathe([[0, 0], [0.0135, 0], [0.0145, 0.003], [0.0135, 0.03], [0.012, 0.03], [0.012, 0.004], [0, 0.004]], MT.steel, 24), x + 0.058, TOP + 0.008, z + 0.09)));
  wdt = new T.Group(); wdt.add(lathe([[0, 0.043], [0.0085, 0.043], [0.0105, 0.05], [0.011, 0.066], [0.0095, 0.08], [0.005, 0.086], [0, 0.087]], MT.black, 24)); const col = cyl(0.0108, 0.0108, 0.004, MT.brass, 24); col.position.y = 0.045; wdt.add(col);
  for (let i = 0; i < 7; i++) { const a = i * 1.0472, r = i === 6 ? 0 : 0.0052, nd = cyl(0.00058, 0.00058, 0.044, MT.steelD, 5); nd.position.set(Math.cos(a) * r * 1.25, 0.022, Math.sin(a) * r * 1.25); nd.rotation.set(Math.sin(a) * (r ? 0.07 : 0), 0, -Math.cos(a) * (r ? 0.07 : 0)); wdt.add(nd); }
  wdtHome = V(x + 0.058, TOP + 0.013, z + 0.09); gadd('espresso', shadows(put(wdt, wdtHome.x, wdtHome.y, wdtHome.z)));
  motes = []; for (let i = 0; i < 14; i++) { const m = sph(0.0011, groundsMat, 5, 4); m.visible = false; scene.add(m); motes.push({ m, v: V(0, 0, 0), life: 0 }); }
  const lean = () => { const c = prepCam(); setFocus('prep', c[0], c[1]); };
  inter({ id:'tamp', x, z: z + 0.04, gear:'espresso', size:[0.18, 0.03, 0.15], grp:'prep', live: () => !PF.docked,
    tap() { if (held !== PF) return nope(); held = null; PF.docked = true; PF.rest = V(bx, TOP + 0.01, bz); PREP.tool = null; sfx('put'); lean(); } });
  inter({ id:'pfdock', x: bx, z: bz + 0.055, gear:'espresso', size:[0.08, 0.05, 0.2], grp:'prep', live: () => !!PF.docked,
    tap() { if (held) return nope(); if (!W.focus) return lean(); if (PREP.tool) return prepTool(null); PF.docked = false; PF.rest = null; take(PF); unfocus(); } });
  const pick = which => () => { if (held) return nope(); if (!W.focus) return lean(); if (PREP.tool === which) return prepTool(null); if (PF.dose <= 0.3 || PF.tamp != null || PF.spent) return nope(); prepTool(which); };
  inter({ id:'wdt', x: x + 0.058, z: z + 0.09, gear:'espresso', size:[0.05, 0.12, 0.05], grp:'prep', live: () => !!PF.docked, tap: pick('wdt') });
  inter({ id:'tamper', x: x + 0.055, z, gear:'espresso', size:[0.064, 0.1, 0.064], grp:'prep', live: () => !!PF.docked, tap: pick('tamp') });
}
function prepTool(t) { PREP.tool = t; PREP.done = 0; PREP.wx = 0; PREP.wz = 0; PREP.vx = 0; PREP.vz = 0; PREP.travel = 0; PREP.force = 0; PREP.peak = 0; PREP.tilt = 0; PREP.clicked = false; sfx(t ? 'pick' : 'put'); }
function prepLeave() { PREP.tool = null; }
// the camera closes in on whatever your hands are doing
function prepCam() {
  const bx = PREP.bx, bz = PREP.bz;
  return PREP.tool === 'wdt' ? [V(bx + 0.004, TOP + 0.168, bz + 0.088), V(bx + 0.004, TOP + 0.034, bz + 0.002)] : PREP.tool === 'tamp' ? [V(bx + 0.006, TOP + 0.2, bz + 0.2), V(bx + 0.002, TOP + 0.062, bz)] : [V(bx + 0.03, TOP + 0.215, bz + 0.118), V(bx + 0.03, TOP + 0.025, bz + 0.008)];
}

/* ---------- which close-up is live, and what a drag does in it ---------- */
function riteLive() {
  const f = W.focus && W.focus.id; if (!f) return null;
  if (f === 'prep') return PREP.tool ? 'prep' : null;
  if (f === 'hgrinder') return !held && !HG.rest && (HG.beans > 0.05 || HG.grounds > 0) ? 'crank' : null;
  if (f === 'press') return !held && FP.steeping && !FP.plunged ? 'plunge' : null;
  return null;
}
function riteDrag(p, dx, dy) {
  const id = riteLive(), k = 1 / Math.max(320, Math.min(window.innerWidth, 720)), sp = Math.hypot(dx, dy); if (!id) return;
  if (id === 'prep' && PREP.tool === 'wdt') { PREP.ax = (PREP.ax || 0) + dx * k; PREP.ay = (PREP.ay || 0) + dy * k; // just remember how far the finger went: the frame does the rest
  } else if (id === 'prep' && PREP.tool === 'tamp') { // down to the bed, then lean on it
    if (PREP.travel < 1) { PREP.travel = clamp(PREP.travel + dy * k * 3.4, 0, 1); if (PREP.travel >= 1) { burst(210, 1.4, 0.09, 0.13); burst(3000, 1, 0.05, 0.025); } }
    else {
      PREP.force = clamp(PREP.force + dy * k * 58, -2, 30); if (PREP.force < 0) { PREP.force = 0; PREP.travel = 0.97; }
      PREP.tilt = clamp(PREP.tilt + dx * k * 0.5, -0.13, 0.13); if (PREP.force > PREP.peak) { PREP.peak = PREP.force; gsnd('press', Math.min(1, Math.max(0, dy) / 8) * 0.16, 150 + PREP.force * 4); }
      if (PREP.peak >= 15 && !PREP.clicked) { PREP.clicked = true; sfx('tamp'); W.kick = W.t + 0.16; }
      pfLook(Math.min(1, PREP.peak / 12));
    }
  } else if (id === 'crank') { // the handle points at your finger: go round the grinder and it goes round with you
    const a = crankAngle(p.x, p.y); if (a == null) { p.ca = null; return; }
    if (p.ca != null) { const d = Math.atan2(Math.sin(a - p.ca), Math.cos(a - p.ca)); crank(clamp(d, -1.1, 1.1)); } p.ca = a; PREP.aim = a;
  } else if (id === 'plunge') { // slow and steady
    const was = FP.pl || 0; FP.pl = clamp(was + clamp(dy * k * 1.7, -0.02, 0.034), 0, 1); gsnd('plunge', Math.min(1, Math.abs(FP.pl - was) / 0.03) * 0.11, 240 + FP.pl * 160);
    if (FP.pl >= 1) { plunge(); burst(160, 1.5, 0.14, 0.2); W.kick = W.t + 0.16; setTimeout(() => { if (W.focus && W.focus.id === 'press') unfocus(); }, 900); }
  }
}
function riteRelease(p) {
  p.ca = null;
  if (W.focus && W.focus.id === 'prep' && PREP.tool === 'tamp') {
    if (PREP.peak > 1) { PF.tamp = PREP.peak; PF.tiltS = PREP.tilt; PF.tilt = Math.abs(PREP.tilt); PF.mound = 0; PF.chBase = puckChannel(); burst(1100, 0.8, 0.14, 0.05); PREP.tool = null; pfLook(); save(); }
    else { PREP.travel = 0; PREP.force = 0; }
  }
}
// where the finger is, as an angle around the grinder's axis, measured on the plane the handle turns in
function crankAngle(sx, sy) {
  ndc.set(sx / window.innerWidth * 2 - 1, -(sy / window.innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera); _pl2.constant = -(HG.mesh.position.y + 0.18); if (!ray.ray.intersectPlane(_pl2, _hp)) return null;
  const dx = _hp.x - HG.mesh.position.x, dz = _hp.z - HG.mesh.position.z; return Math.hypot(dx, dz) < 0.012 ? null : Math.atan2(dz, dx);
}
function crank(a) {
  const d = Math.min(Math.abs(a) * 0.21, HG.beans), had = HG.beans > 0.05; HG.beans -= d; HG.grounds += d; HG.grind = 150 + S.hclicks * 45; PREP.crk += Math.abs(a);
  if (!had) return; gsnd('crank', Math.min(1, Math.abs(a) * 2.5) * 0.09, 520 + S.hclicks * 14);
  if (PREP.crk > 0.5) { PREP.crk = 0; burst(rnd(700, 1500), 3, 0.05, 0.13); burst(rnd(2600, 4200), 2, 0.03, 0.05, 0.01); beep(rnd(80, 100), 0.05, 'sine', 0.04); }
  if (HG.beans < 0.05) { HG.beans = 0; HG.grounds = Math.round(HG.grounds * 10) / 10; sfx('put'); setTimeout(() => { if (W.focus && W.focus.id === 'hgrinder') unfocus(); }, 900); }
}

/* ---------- sounds that follow the gesture: louder and brighter the faster you move ---------- */
const GSN = { scratch:[5200, 1.1], press:[170, 1.6], crank:[650, 1.6], plunge:[300, 0.8] }, gsNode = {}, gsLevel = {}, gsFreq = {};
function gsnd(n, level, freq) { gsLevel[n] = Math.max(gsLevel[n] || 0, level); if (freq) gsFreq[n] = freq; }
function updateGs(dt) {
  for (const n in GSN) {
    const want = S.sound ? (gsLevel[n] || 0) : 0; gsLevel[n] = (gsLevel[n] || 0) * Math.exp(-dt * 14); if (gsLevel[n] < 0.0005) gsLevel[n] = 0;
    let o = gsNode[n];
    try {
      if (!AC) continue;
      if (!o) { if (want <= 0.002) continue; const src = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); src.buffer = noiseBuf; src.loop = true; f.type = 'bandpass'; f.frequency.value = GSN[n][0]; f.Q.value = GSN[n][1]; g.gain.value = 0; src.connect(f); f.connect(g); g.connect(AC.destination); src.start(); o = gsNode[n] = { src, f, g, cur: 0, set: 0, fq: GSN[n][0], idle: 0 }; }
      o.cur = want; o.tick = (o.tick || 0) + dt;
      if (o.tick > 0.06) { o.tick = 0; const t = AC.currentTime;
        if (Math.abs(want - o.set) > 0.004) { o.g.gain.cancelScheduledValues(t); o.g.gain.setTargetAtTime(want, t, 0.05); o.set = want; }
        const fq = gsFreq[n]; if (fq && Math.abs(fq - o.fq) > 80) { o.f.frequency.cancelScheduledValues(t); o.f.frequency.setTargetAtTime(fq, t, 0.06); o.fq = fq; } }
      if (want <= 0.002 && o.cur < 0.004) { o.idle += dt; if (o.idle > 0.4) { delete gsNode[n]; o.src.stop(); o.src.disconnect(); o.f.disconnect(); o.g.disconnect(); } } else o.idle = 0;
    } catch (e) { delete gsNode[n]; noteErr(e, 'sound'); }
  }
}
function updatePrep(dt) {
  const k = 1 - Math.exp(-dt * 20), by = TOP + 0.01 + (PF.top || 0.03);
  if (PREP.reset) { PREP.reset = false; bedPass(true, .5, .5, .5, .5, 0); }
  if (wdt) { // needle tool: over the basket while you stir, back in its cup otherwise
    if (PREP.tool === 'wdt') {
      const ax = PREP.ax || 0, ay = PREP.ay || 0, sp = Math.hypot(ax, ay); PREP.ax = 0; PREP.ay = 0;
      if (sp > 0) { // this frame's finger travel, as a fraction of the screen width
        PREP.wx += ax * 0.11; PREP.wz += ay * 0.11; const l = Math.hypot(PREP.wx, PREP.wz); if (l > 0.0225) { PREP.wx *= 0.0225 / l; PREP.wz *= 0.0225 / l; }
        PREP.vx = lerp(PREP.vx, ax / Math.max(dt, 0.008), 0.35); PREP.vz = lerp(PREP.vz, ay / Math.max(dt, 0.008), 0.35); const amt = sp * 1.25, fast = Math.min(1, sp / Math.max(dt, 0.008) / 2.2);
        if (PF.cl) CELLS.forEach((c, i) => { const d = Math.hypot(PREP.wx - c[0], PREP.wz - c[1]); if (d > 0.026) return; const was = PF.cl[i]; PF.cl[i] = Math.max(0, was - amt * Math.max(0.3, 1 - d / 0.02)); if (was > 0.22 && PF.cl[i] <= 0.22) { burst(6200 + Math.random() * 1500, 3, 0.035, 0.06); burst(2400, 2, 0.05, 0.03, 0.02); } });
        PF.mound = Math.max(0.1, (PF.mound == null ? 1 : PF.mound) - sp * 0.3); gsnd('scratch', fast * 0.085, 4300 + fast * 2200);
        if (fast > 0.25 && Math.random() < 0.35) { const m = motes.find(q => q.life <= 0); if (m) { m.life = 0.3; m.m.visible = true; m.m.position.set(wdt.position.x, by + 0.004, wdt.position.z); m.v.set(rnd(-0.05, 0.05) + PREP.vx * 0.03, rnd(0.12, 0.25), rnd(-0.05, 0.05) + PREP.vz * 0.03); } }
        pfLook(); if (!PREP.done && PF.cl && clumpMean() < 0.03) PREP.done = W.t + 0.9;
      }
      const k2 = 1 - Math.exp(-dt * 26); wdt.position.lerp(_v.set(PREP.bx + PREP.wx, by - 0.006, PREP.bz + PREP.wz), k2); wdt.rotation.z = lerp(wdt.rotation.z, clamp(-PREP.vx * 0.35, -0.32, 0.32), k); wdt.rotation.x = lerp(wdt.rotation.x, clamp(PREP.vz * 0.35, -0.32, 0.32), k); PREP.vx *= Math.exp(-dt * 9); PREP.vz *= Math.exp(-dt * 9);
      // the needles cut the bed along the path the tool you see actually took this frame
      const u = (wdt.position.x - PREP.bx) / (2 * BED_R) + 0.5, v = (wdt.position.z - PREP.bz) / (2 * BED_R) + 0.5, down = wdt.position.y < by + 0.004;
      if (down && PREP.pu != null) { const d = Math.hypot(u - PREP.pu, v - PREP.pv); if (d > 0.0015) { bedPass(false, PREP.pu, PREP.pv, u, v, Math.min(0.2, d * 0.85)); PREP.pu = u; PREP.pv = v; } } else if (down) { PREP.pu = u; PREP.pv = v; } else PREP.pu = null;
    } else { PREP.pu = null; PREP.ax = 0; PREP.ay = 0; wdt.position.lerp(wdtHome, k * 0.6); wdt.rotation.z = lerp(wdt.rotation.z, 0, k); wdt.rotation.x = lerp(wdt.rotation.x, 0, k); }
  }
  // in the close-up nothing big moves, so the room's shadows are refreshed every third frame instead of every frame
  if (renderer.shadowMap.enabled) { if (W.focus && W.focus.id === 'prep') { renderer.shadowMap.autoUpdate = false; PREP.sf = (PREP.sf || 0) + 1; if (PREP.sf % 3 === 0) renderer.shadowMap.needsUpdate = true; } else if (!renderer.shadowMap.autoUpdate) { renderer.shadowMap.autoUpdate = true; renderer.shadowMap.needsUpdate = true; } }
  if (tamper) {
    if (PREP.tool === 'tamp') { tamper.position.lerp(_v.set(PREP.bx, by + 0.05 * (1 - PREP.travel) + 0.0004, PREP.bz), k); tamper.rotation.z = lerp(tamper.rotation.z, PREP.travel >= 1 ? -PREP.tilt : 0, k); }
    else { tamper.position.lerp(tamperHome, k * 0.6); tamper.rotation.z = lerp(tamper.rotation.z, 0, k); }
  }
  if (PREP.aim != null && hgCrank) { const t = -PREP.aim, cur = hgCrank.rotation.y, dd = Math.atan2(Math.sin(t - cur), Math.cos(t - cur)); hgCrank.rotation.y = cur + dd * (1 - Math.exp(-dt * 30)); if (Math.abs(dd) < 0.002) PREP.aim = null; }
  if (W.focus && W.focus.id === 'prep') { const c = prepCam(), kc = 1 - Math.exp(-dt * 7); W.focus.pos.lerp(c[0], kc); W.focus.tgt.lerp(c[1], kc); }
  if (PREP.tool === 'wdt' && PREP.done && W.t > PREP.done) { prepTool(null); beep(1568, 0.5, 'sine', 0.03); beep(2093, 0.4, 'sine', 0.02, 0.05); } // even bed: the needle tool goes back to its cup
  for (const m of motes) if (m.life > 0) { m.life -= dt; m.v.y -= 2.4 * dt; m.m.position.addScaledVector(m.v, dt); if (m.life <= 0) m.m.visible = false; }
  if (W.focus && W.focus.id === 'egdose' && !W.hold && W.t > (W.egOut || 0)) unfocus(); // lean back out a moment after you stop dosing
  updateGs(dt);
}

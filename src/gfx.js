/* ===== Core: helpers, save, renderer, materials, geometry, effects ===== */
const T = THREE, $ = s => document.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
const money = v => (v < 0 ? '-$' : '$') + Math.abs(v).toFixed(2);
const mmss = s => { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const V = (x, y, z) => new T.Vector3(x, y, z);
const TOP = 1.0, WZ = -0.34, SZ = -0.74, REACH = 2.6;

// the shop and the playground keep separate progress; sound, graphics, colours and layout are shared
const SAVE_KEY = 'dialin3d-save-v2', PLAY_KEY = 'dialin3d-play-v2', PREF_KEY = 'dialin3d-prefs-v1', PREFS = ['sound', 'realtime', 'quality', 'theme', 'layout'];
const PLAYSTOCK = { instant:100, sugar:250, milk:1000, cups:12, small:12, beans:250 };
const defaultTheme = () => ({ wall:0, tile:0, floor:0, wood:0, accent:0 });
function defaultSave(play) {
  const s = { v:2, play:false, day:1, money:8, gear:{}, stock:{ instant:50, sugar:100, milk:500, cups:12, small:0, beans:0 },
              ratings:[], served:0, jar:0, sound:true, realtime:false, quality:'auto', egrind:30, hclicks:14, ktemp:90, hdose:20, edose:18, reviews:[], summary:null, bean:'house', beanStock:{}, theme:defaultTheme(), layout:{} };
  if (play) { s.play = true; s.money = 0; s.gear = { frother:1, kettle2:1, press:1, espresso:1, tester:1 }; s.stock = Object.assign({}, PLAYSTOCK); }
  return s;
}
let S = defaultSave();
const readKey = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
function save() {
  try { localStorage.setItem(S.play ? PLAY_KEY : SAVE_KEY, JSON.stringify(S)); const p = { mode: S.play ? 'play' : 'career' }; PREFS.forEach(k => { p[k] = S[k]; }); localStorage.setItem(PREF_KEY, JSON.stringify(p)); } catch (e) { /* storage unavailable */ }
}
function adopt(s, play) {
  S = Object.assign(defaultSave(play), s && s.v === 2 ? s : {}); S.play = !!play; S.stock = Object.assign(defaultSave(play).stock, S.stock); if (play) S.gear = defaultSave(true).gear;
  S.theme = Object.assign(defaultTheme(), S.theme); if (!S.layout || typeof S.layout !== 'object') S.layout = {};
  if (!S.beanStock || typeof S.beanStock !== 'object') S.beanStock = {}; if (!play) delete S.gear.tester;
  if (S.stock.beans > 0) { const b = S.bean || 'house'; S.beanStock[b] = (S.beanStock[b] || 0) + S.stock.beans; S.stock.beans = 0; } // beans used to be one loose pile; now they live in their bags
}
function loadSave(hot) {
  if (hot && hot.v === 2) return adopt(hot, !!hot.play);
  const prefs = readKey(PREF_KEY), play = !!(prefs && prefs.mode === 'play'); adopt(readKey(play ? PLAY_KEY : SAVE_KEY), play);
  if (prefs) { PREFS.forEach(k => { if (prefs[k] != null) S[k] = prefs[k]; }); S.theme = Object.assign(defaultTheme(), S.theme); }
}
const own = id => id === 'beans' ? !!(S.gear.press || S.gear.espresso) : !!S.gear[id];
const rep = () => S.ratings.length ? S.ratings.reduce((a, b) => a + b, 0) / S.ratings.length : 0;
function seeded(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
const dayShift = () => Math.round((seeded(S.day * 13 + 5) - 0.5) * 24);
const ACC = k => S.realtime ? 1 : k; // time compression for waits

/* ---------- renderer ---------- */
const canvas = $('#gl');
const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
let PR = Math.min(window.devicePixelRatio || 1, 2); renderer.setPixelRatio(PR);
renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
const scene = new T.Scene(); scene.background = new T.Color(0xbfd6e2);
const camera = new T.PerspectiveCamera(70, 1, 0.03, 60); camera.rotation.order = 'YXZ';
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 84 : 58; camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);

function buildLights() {
  // image-based lighting from a small procedural studio room
  const es = new T.Scene(), hdr = (hex, k) => new T.Color(hex).multiplyScalar(k);
  es.add(new T.Mesh(new T.BoxGeometry(12, 6, 12), new T.MeshBasicMaterial({ color: 0x17130f, side: T.BackSide })));
  const panel = (w, h, x, y, z, rx, ry, col) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: col, side: T.DoubleSide })); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); es.add(m); };
  panel(7, 4, 0, 2.9, 0, Math.PI / 2, 0, hdr(0xfff1dc, 0.5)); panel(8, 2.6, 0, 0.6, -5.8, 0, 0, hdr(0xd7ecff, 1.5)); panel(3, 2, 5.8, 0.5, 0, 0, Math.PI / 2, hdr(0xffe2b8, 0.5));
  panel(3, 2, -5.8, 0.5, 1, 0, Math.PI / 2, hdr(0xffe9cc, 0.4)); panel(12, 12, 0, -2.9, 0, Math.PI / 2, 0, hdr(0x6a4a30, 0.22));
  const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(es, 0.03).texture; pm.dispose();
  scene.add(new T.HemisphereLight(0xfff2e0, 0x4a3a2c, 0.1));
  const key = new T.DirectionalLight(0xffe6c8, 1.75); key.position.set(-2.2, 5.2, 2.6); key.target.position.set(0, 1, -0.6); scene.add(key, key.target);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); const c = key.shadow.camera; c.left = -5; c.right = 5; c.top = 3.2; c.bottom = -3.4; c.near = 0.5; c.far = 14; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.03; key.shadow.radius = 3;
  const day = new T.DirectionalLight(0xdcebff, 0.3); day.position.set(1, 3, -8); scene.add(day);
  return key;
}
let keyLight = null;
function setQuality(level) { // 0 low, 1 mid, 2 high
  PR = Math.min(window.devicePixelRatio || 1, [1, 1.5, 2][level]); renderer.setPixelRatio(PR);
  renderer.shadowMap.enabled = level > 0; if (keyLight) keyLight.castShadow = level > 0; resize();
  scene.traverse(o => { if (o.material) o.material.needsUpdate = true; });
}

/* ---------- materials ---------- */
const std = o => new T.MeshStandardMaterial(o);
function canvasTex(w, h, draw, srgb) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); if (srgb !== false) t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; }
function drawWood(g, w, h, base, dark, light) {
    g.globalAlpha = 1; g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { const y = Math.random() * h, x = Math.random() * w, l = 40 + Math.random() * 260; g.strokeStyle = Math.random() < 0.5 ? dark : light; g.globalAlpha = 0.05 + Math.random() * 0.12; g.lineWidth = 0.6 + Math.random() * 1.6; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + l * 0.3, y + rnd(-3, 3), x + l * 0.7, y + rnd(-3, 3), x + l, y + rnd(-2, 2)); g.stroke(); }
    g.globalAlpha = 0.5; for (let i = 0; i < 5; i++) { g.fillStyle = dark; g.fillRect(0, (i + 1) * h / 5.2 + rnd(-6, 6), w, 1.2); } g.globalAlpha = 1;
}
const woodTex = (base, dark, light) => canvasTex(512, 512, (g, w, h) => drawWood(g, w, h, base, dark, light));
function noiseTex(size, lo, hi, dots) { return canvasTex(size, size, (g, w, h) => { g.fillStyle = `rgb(${lo},${lo},${lo})`; g.fillRect(0, 0, w, h); for (let i = 0; i < dots; i++) { const v = lo + Math.random() * (hi - lo) | 0; g.fillStyle = `rgba(${v},${v},${v},0.5)`; const r = 0.5 + Math.random() * 2.2; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, r, 0, 6.3); g.fill(); } }, false); }
function brushTex() { return canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#8a8a8a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { const v = 90 + Math.random() * 110 | 0; g.strokeStyle = `rgba(${v},${v},${v},0.5)`; g.lineWidth = 0.7; const y = Math.random() * h; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + rnd(-1, 1)); g.stroke(); } }, false); }
const MT = {};
function buildMaterials() {
  const brush = brushTex(), wood = woodTex('#8b5a35', '#4f2f18', '#b98452'); wood.wrapS = wood.wrapT = T.RepeatWrapping; wood.repeat.set(2, 2);
  const woodB = woodTex('#7a7a7a', '#303030', '#c0c0c0'); woodB.wrapS = woodB.wrapT = T.RepeatWrapping; woodB.repeat.set(2, 2);
  const grain = noiseTex(256, 110, 160, 5000); grain.wrapS = grain.wrapT = T.RepeatWrapping;
  Object.assign(MT, {
    steel: std({ color: 0xcfd3d5, metalness: 1, roughness: 0.3, roughnessMap: brush, envMapIntensity: 1.9 }), chrome: std({ color: 0xeef0f1, metalness: 1, roughness: 0.07, envMapIntensity: 2.0 }),
    steelD: std({ color: 0x8d9396, metalness: 1, roughness: 0.38, roughnessMap: brush, envMapIntensity: 1.8 }), black: std({ color: 0x0c0d0e, roughness: 0.38, metalness: 0.1 }),
    rubber: std({ color: 0x0b0b0c, roughness: 0.95 }), white: std({ color: 0xf1eee7, roughness: 0.38 }), paper: std({ color: 0xf5f0e6, roughness: 0.82, bumpMap: grain, bumpScale: 0.0006 }),
    kraft: std({ color: 0xb4875a, roughness: 0.92, bumpMap: grain, bumpScale: 0.0012 }), red: std({ color: 0xc5392a, roughness: 0.45 }), gold: std({ color: 0xe9ab33, roughness: 0.4 }),
    brass: std({ color: 0xd9a441, metalness: 1, roughness: 0.25, envMapIntensity: 1.9 }), wood: std({ map: wood, roughness: 0.48, bumpMap: woodB, bumpScale: 0.0015 }),
    woodD: std({ color: 0x4a2c18, roughness: 0.6 }), glass: new T.MeshPhysicalMaterial({ color: 0xf2f8f6, roughness: 0.02, metalness: 0, transparent: true, opacity: 0.17, envMapIntensity: 1.5, depthWrite: false, side: T.DoubleSide }),
    instant: std({ color: 0x3a2112, roughness: 0.95, bumpMap: grain, bumpScale: 0.004 }), sugar: std({ color: 0xfbfaf6, roughness: 0.8, bumpMap: grain, bumpScale: 0.003 }),
    beans: std({ color: 0x3b2314, roughness: 0.55, bumpMap: grain, bumpScale: 0.006 }), milk: std({ color: 0xfbf8f1, roughness: 0.25 }),
    water: new T.MeshPhysicalMaterial({ color: 0xd8eef5, roughness: 0.02, transparent: true, opacity: 0.55, envMapIntensity: 1.6 }),
    tileD: std({ color: 0x17403d, roughness: 0.3 }), wall: std({ color: 0x133632, roughness: 0.9, bumpMap: grain, bumpScale: 0.002 }), wallD: std({ color: 0x163a37, roughness: 0.85 }),
    ceil: new T.MeshBasicMaterial({ color: 0x8f8a7e }), led: new T.MeshBasicMaterial({ color: 0x3a0d08 }), ledOn: new T.MeshBasicMaterial({ color: 0xff5330 }), skinless: std({ color: 0x2b2f33, roughness: 0.7 }),
  });
}
const liquidMat = hex => std({ color: hex, roughness: 0.06, metalness: 0, envMapIntensity: 1.3 });

/* ---------- geometry helpers ---------- */
const mesh = (g, m) => new T.Mesh(g, m);
function put(m, x, y, z, parent) { m.position.set(x, y, z); (parent || scene).add(m); return m; }
function grp(x, y, z, parent) { const g = new T.Group(); g.position.set(x, y, z); (parent || scene).add(g); return g; }
const lathe = (pts, m, seg) => mesh(new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), seg || 44), m);
const cyl = (rt, rb, h, m, seg, open) => mesh(new T.CylinderGeometry(rt, rb, h, seg || 36, 1, !!open), m);
const sph = (r, m, ws, hs) => mesh(new T.SphereGeometry(r, ws || 28, hs || 20), m);
const box = (w, h, d, m) => mesh(new T.BoxGeometry(w, h, d), m);
function rboxGeo(w, h, d, r) {
  const b = Math.min(r, h * 0.45, w * 0.45, d * 0.45), rc = Math.max(r - b, 0.0005), x = (w - 2 * b) / 2, z = (d - 2 * b) / 2, s = new T.Shape();
  s.moveTo(-x + rc, -z); s.lineTo(x - rc, -z); s.quadraticCurveTo(x, -z, x, -z + rc); s.lineTo(x, z - rc); s.quadraticCurveTo(x, z, x - rc, z); s.lineTo(-x + rc, z); s.quadraticCurveTo(-x, z, -x, z - rc); s.lineTo(-x, -z + rc); s.quadraticCurveTo(-x, -z, -x + rc, -z);
  const g = new T.ExtrudeGeometry(s, { depth: Math.max(0.0005, h - 2 * b), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 3, curveSegments: 5 });
  g.rotateX(-Math.PI / 2); g.center(); return g;
}
const rbox = (w, h, d, r, m) => mesh(rboxGeo(w, h, d, r), m);
const tube = (pts, r, m, seg) => mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => V(p[0], p[1], p[2]))), seg || 28, r, 12, false), m);
function shadows(o, cast, recv) { o.traverse(c => { if (c.isMesh && !(c.material && c.material.transparent)) { c.castShadow = cast !== false; c.receiveShadow = recv !== false; } }); return o; }

/* ---------- LCD and printed surfaces ---------- */
const REDRAW = [];
function lcd(w, h, amber) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const tex = new T.CanvasTexture(c); tex.encoding = T.sRGBEncoding; tex.anisotropy = 8;
  const o = { tex, last: null, set(main, sub) {
    const key = main + '|' + (sub || ''); if (key === o.last) return; o.last = key; const g = c.getContext('2d');
    g.fillStyle = '#07100d'; g.fillRect(0, 0, w, h); g.fillStyle = amber ? '#ffbe4a' : '#a9f7c0'; g.textBaseline = 'middle';
    if (sub) { g.font = `500 ${h * 0.56}px 'DM Mono', 'Courier New', monospace`; g.textAlign = 'right'; g.fillText(main, w - 10, h * 0.36); g.font = `500 ${h * 0.26}px 'DM Mono', 'Courier New', monospace`; g.fillText(sub, w - 10, h * 0.8); }
    else { g.font = `500 ${h * 0.72}px 'DM Mono', 'Courier New', monospace`; g.textAlign = 'right'; g.fillText(main, w - 10, h * 0.54); }
    tex.needsUpdate = true;
  } };
  o.set3 = (main, l, m, r) => {
    const key = [main, l, m, r].join('~'); if (key === o.last) return; o.last = key; const g = c.getContext('2d'), col = amber ? '#ffbe4a' : '#a9f7c0';
    g.fillStyle = '#07100d'; g.fillRect(0, 0, w, h); g.fillStyle = col; g.textBaseline = 'middle'; g.textAlign = 'center';
    if (main) { g.font = `500 ${h * 0.5}px 'DM Mono', 'Courier New', monospace`; g.fillText(main, w / 2, h * 0.3); }
    const y = main ? h * 0.77 : h * 0.52, fs = main ? h * 0.3 : h * 0.66; g.font = `500 ${fs}px 'DM Mono', 'Courier New', monospace`; g.fillText(m, w / 2, y); g.font = `700 ${fs * 1.25}px 'DM Mono', 'Courier New', monospace`; g.fillText(l, w * 0.11, y); g.fillText(r, w * 0.89, y);
    o.args = [main, l, m, r]; tex.needsUpdate = true;
  };
  o.custom = (key, fn) => { if (key === o.last) return; o.last = key; o.cfn = fn; const g = c.getContext('2d'); g.fillStyle = '#07100d'; g.fillRect(0, 0, w, h); g.fillStyle = amber ? '#ffbe4a' : '#a9f7c0'; g.textBaseline = 'middle'; fn(g, w, h); tex.needsUpdate = true; };
  REDRAW.push(() => { const l = o.last; if (l == null) return; o.last = null; if (o.cfn) return o.custom(l, o.cfn); if (l.indexOf('~') >= 0) o.set3.apply(null, o.args); else { const p = l.split('|'); o.set(p[0], p[1]); } });
  return o;
}
const screenMat = tex => new T.MeshBasicMaterial({ map: tex, toneMapped: false });

/* ---------- steam and pour streams ---------- */
const STEAM = [];
function buildFx() {
  const st = canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,0.9)'); r.addColorStop(0.4, 'rgba(255,255,255,0.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  for (let i = 0; i < 56; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map: st, transparent: true, opacity: 0, depthWrite: false })); s.visible = false; scene.add(s); STEAM.push({ s, life: 0, max: 0 }); }
  for (let i = 0; i < 3; i++) { const m = mesh(new T.BufferGeometry(), std({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.8 })); m.visible = false; m.frustumCulled = false; scene.add(m); STREAMS.push(m); }
}
function steam(x, y, z, rate, dt, size) {
  if (Math.random() > rate * dt) return; const p = STEAM.find(q => q.life >= q.max); if (!p) return;
  p.life = 0; p.max = rnd(1.1, 2.0); p.sz = (size || 0.05) * rnd(0.8, 1.3); p.vx = rnd(-0.02, 0.02); p.vy = rnd(0.1, 0.19); p.vz = rnd(-0.02, 0.02); p.s.position.set(x + rnd(-0.008, 0.008), y, z + rnd(-0.008, 0.008)); p.s.visible = true;
}
function updateSteam(dt) {
  for (const p of STEAM) { if (p.life >= p.max) continue; p.life += dt; const k = p.life / p.max; if (k >= 1) { p.s.visible = false; continue; } p.s.position.x += p.vx * dt; p.s.position.y += p.vy * dt; p.s.position.z += p.vz * dt; const sc = p.sz * (1 + k * 2.6); p.s.scale.set(sc, sc, 1); p.s.material.opacity = 0.2 * Math.sin(Math.PI * k); }
}
const STREAMS = []; let streamReq = [];
function pourFx(from, to, color, r) { streamReq.push({ from, to, color, r: r || 0.0045 }); }
function updateStreams() {
  for (let i = 0; i < STREAMS.length; i++) {
    const m = STREAMS[i], q = streamReq[i]; m.visible = !!q; if (!q) continue;
    const pts = []; for (let k = 0; k <= 6; k++) { const t = k / 6; pts.push(V(lerp(q.from.x, q.to.x, Math.sqrt(t)), q.from.y - (q.from.y - q.to.y) * t * t - 0, lerp(q.from.z, q.to.z, Math.sqrt(t)))); }
    m.geometry.dispose(); m.geometry = new T.TubeGeometry(new T.CatmullRomCurve3(pts), 10, q.r * (0.9 + 0.2 * Math.random()), 7, false); m.material.color.setHex(q.color); m.material.opacity = q.color === 0xffffff ? 0.95 : q.color === 0xd8eef5 ? 0.6 : 0.95;
  }
  streamReq = [];
}

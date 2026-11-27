/* ===== Stations: every object on the bar, modelled and wired ===== */
const RAIL = [], tipJar = { coins:[], notes:[], fly:[] };
const GEARGRP = { frother:[], kettle2:[], press:[], espresso:[], tester:[], beans:[] }, BAGS = [], NOGEAR = { kettle2:[] };
const gadd = (gear, m) => { GEARGRP[gear].push(m); return m; };
const SCALES = [], CUPS = [], SLOTS = [];
let hgLean = null; const crankReady = () => !held && !!HG && !HG.rest && HG.beans > 0.05 && own('press');
let K, JAR, SUGAR, MILK, FR, BEANS, EG, HG, FP, PF, PT, TRAY, E, spoon, grains = [], cupGeo, sleeveGeo, stackCups = [], smallCups = [], pfPuck, hgCrank, hgDial, egLcd, kLcd, tamper, needle, brewLamp, thermo, hopperBeans, kLevel, fpWater, fpPlunger, fpGrounds, kLed, fLed, knob;

/* ---------- cups ---------- */
const CUP_PROFILE = [[0, 0], [0.03, 0], [0.0445, 0.108], [0.047, 0.11], [0.047, 0.113], [0.0445, 0.114], [0.043, 0.11], [0.0292, 0.007], [0, 0.007]];
function newCup(small) {
  const g = new T.Group(), body = mesh(cupGeo, MT.paper), sl = mesh(sleeveGeo, small ? MT.red : MT.kraft);
  const liq = mesh(new T.CircleGeometry(1, 36), liquidMat(0x2a1408)); liq.rotation.x = -Math.PI / 2; liq.visible = false;
  g.add(body, sl, liq); g.scale.setScalar(small ? 0.62 : 1); scene.add(g); shadows(g); liq.castShadow = false;
  const c = { kind:'cup', mesh:g, liq, small, cap: small ? 90 : 300, home:V(0, 0, 0), rest:null, slot:null,
              instant:0, sugar:0, water:0, waterT:0, milkCold:0, milkHot:0, milkTemp:0, foam:0, coarse:0, brew:null, temp:22, born:W.t };
  MOVS.push(c); CUPS.push(c); return c;
}
const cupVol = c => c.water + c.milkCold + c.milkHot + (c.brew ? c.brew.ml : 0);
const cupMass = c => cupVol(c) + c.instant + c.sugar * 4;
function cupHeat(c, ml, temp) { const v = cupVol(c); if (v + ml > 0) c.temp = (c.temp * v + temp * ml) / (v + ml); }
const _col = new T.Color(), _col2 = new T.Color();
function cupLook(c) {
  const v = cupVol(c), f = clamp(v / c.cap, 0, 1), dry = v <= 1 && (c.instant > 0 || c.sugar > 0); c.liq.visible = v > 1 || dry;
  if (!c.liq.visible) return;
  if (dry) { c.liq.position.y = 0.009; c.liq.scale.set(0.024, 0.024, 1); c.liq.material.color.setHex(c.instant > 0 ? 0x3a2112 : 0xf6f4ee); c.liq.material.roughness = 0.95; return; }
  c.liq.material.roughness = 0.06; c.liq.position.y = 0.009 + f * 0.097; const r = 0.0292 + 0.0136 * f; c.liq.scale.set(r, r, 1);
  const milk = (c.milkCold + c.milkHot) / v, esp = c.brew && c.brew.type === 'esp';
  _col.setHex(c.instant > 0 || c.brew ? (esp && milk < 0.05 && c.water < 5 ? 0x6b3a17 : 0x1f0f06) : 0xbfe0ea); _col.lerp(_col2.setHex(0xc69b6a), clamp(milk * 2.6, 0, 1));
  if (c.foam > 0.15 && c.milkHot > 20) { _col.lerp(_col2.setHex(0xfbf3e2), 0.8); c.liq.material.roughness = 0.6; }
  c.liq.material.color.copy(_col);
}
function removeCup(c) { scene.remove(c.mesh); let i = MOVS.indexOf(c); if (i >= 0) MOVS.splice(i, 1); i = CUPS.indexOf(c); if (i >= 0) CUPS.splice(i, 1); if (c.slot) { const s = c.slot; s.cup = null; c.slot = null; if (s.kind === 'free') dropSlot(s); } if (held === c) held = null; }
const pourer = h => h === K ? K.water > 0 : h === MILK ? S.stock.milk > 0 : h === FR || h === PT ? h.jug.milk > 0 && !h.jug.running : h === FP ? FP.plunged && FP.ml > 0 : false;
function pourPose(e, tx, ty, tz, rz) { const c = Math.cos(rz), s = Math.sin(rz); return V(tx - (e.spout.x * c - e.spout.y * s), ty - (e.spout.x * s + e.spout.y * c), tz - e.spout.z); }
const _tip = new T.Vector3();
function tipOf(e) { return e.mesh.localToWorld(_tip.copy(e.spout)).clone(); }
const posed = () => W.act && held && held.mesh.position.distanceTo(W.act.pos) < 0.05;
function placeCup(c, s) { held = null; s.cup = c; c.slot = s; c.rest = V(s.x, s.y, s.z); if (s.scale) s.scale.tare = 0; sfx('put'); if (s.onCup) s.onCup(c); }
function doSpoon(tool, c, color) { spoon.t = 0; spoon.to = c; spoon.color = color; spoon.mat.color.setHex(color); sfx('spoon'); }
function useOnCup(h, c) {
  if (h === JAR) { if (S.stock.instant < 2) return nope(); c.instant += 2; S.stock.instant -= 2; doSpoon(h, c, 0x3a2112); }
  else if (h === SUGAR) { if (S.stock.sugar < 4) return nope(); c.sugar += 1; S.stock.sugar -= 4; doSpoon(h, c, 0xf6f4ee); }
  else return nope();
  cupLook(c); stockLook(); save();
}
function pourTick(h, c, dt) {
  if (!posed()) return; const room = c.cap - cupVol(c), rate = Math.min(h.rate || 40, 8 + (h.rate || 40) * W.holdT / 1.1);
  if (room <= 0.5) return;
  let dm = Math.min(rate * dt, room), col = 0xd8eef5, r = 0.004;
  if (h === K) { dm = Math.min(dm, K.water); if (dm <= 0) return; cupHeat(c, dm, K.temp); c.waterT = (c.waterT * c.water + K.temp * dm) / (c.water + dm); c.water += dm; K.water -= dm; }
  else if (h === MILK) { dm = Math.min(dm, S.stock.milk); if (dm <= 0) return; cupHeat(c, dm, 5); c.milkCold += dm; S.stock.milk -= dm; col = 0xffffff; }
  else if (h === FR || h === PT) { const J = h.jug; dm = Math.min(dm, J.milk); if (dm <= 0) return; cupHeat(c, dm, J.temp); c.milkTemp = (c.milkTemp * c.milkHot + J.temp * dm) / (c.milkHot + dm); c.milkHot += dm; c.foam = J.foam; c.coarse = J.coarse; J.milk -= dm; col = 0xffffff; r = 0.005; if (J.milk <= 0.5) jugReset(J); }
  else if (h === FP) { dm = Math.min(dm, FP.ml); if (dm <= 0) return; cupHeat(c, dm, FP.temp); if (!c.brew) c.brew = { type:'fp', ml:0, r:FP.r, p:FP.p }; c.brew.ml += dm; FP.ml -= dm; col = 0x2a1408; if (FP.ml <= 0.5) pressReset(); }
  else return;
  const sc = c.small ? 0.62 : 1; pourFx(tipOf(h), V(c.rest.x, c.rest.y + (0.012 + clamp(cupVol(c) / c.cap, 0, 1) * 0.097) * sc, c.rest.z), col, r); W.snd.pour = true; cupLook(c);
}
function slot(id, x, y, z, kind, idx, gear, scale) {
  const s = { id, x, y, z, kind, idx, cup:null, scale }, top = kind === 'serve' ? 0.26 : 0.2;
  s.inter = inter({ id, x, y, z, gear, size: kind === 'serve' ? [0.34, top, 0.24] : kind === 'tray' ? [0.17, 0.12, 0.17] : kind === 'free' ? (idx ? [0.075, 0.09, 0.075] : [0.11, 0.135, 0.11]) : [0.19, top, 0.19],
    tap() {
      const h = held;
      if (h && h.kind === 'cup') { if (kind === 'serve') return serveAt(idx, h); if (s.cup) return nope(); placeCup(h, s); }
      else if (!h && s.cup) { if (kind === 'tray' && E.pump) return nope(); const c = s.cup; s.cup = null; c.slot = null; take(c); if (kind === 'free') dropSlot(s); }
      else if (h && h.kind === 'ticket') { if (s.tspot && !s.tspot.ticket) { held = null; spotTicket(h, s.tspot); sfx('put'); } else layTicket(h, V(s.x + 0.16, TOP, s.z + 0.2)); }
      else if (h === PF && kind === 'tray') putBack();
      else if (h && s.cup) useOnCup(h, s.cup); else nope();
    },
    hold() { return !!(held && s.cup && kind !== 'serve' && pourer(held)); },
    holdStart() { const sc = s.cup.small ? 0.62 : 1; W.act = { e:held, pos:pourPose(held, s.x, s.y + 0.114 * sc + 0.11, s.z, held.tilt || 0.95), rz:held.tilt || 0.95 }; },
    holdTick(dt) { pourTick(held, s.cup, dt); }, holdEnd() { W.act = null; stockLook(); } });
  SLOTS.push(s); return s;
}
/* a cup can stand on any clear patch of counter: it gets its own spot, which goes away when the cup is lifted */
function dropInter(d) { let i = HITS.indexOf(d.hit); if (i >= 0) HITS.splice(i, 1); i = INTERS.indexOf(d); if (i >= 0) INTERS.splice(i, 1); scene.remove(d.hit); d.hit.geometry.dispose(); }
function dropSlot(s) { dropInter(s.inter); const i = SLOTS.indexOf(s); if (i >= 0) SLOTS.splice(i, 1); }
const onCounter = p => p.x > -3.8 && p.x < 3.8 && p.z > -0.91 && p.z < 0.03;
// radius, height of the tap zone, how far the thing sits above the wood
const FREE_DIM = { kettle:[0.1, 0.22], jar:[0.052, 0.14], sugar:[0.052, 0.14], milk:[0.05, 0.2], frother:[0.072, 0.14], bag:[0.04, 0.13], hgrinder:[0.04, 0.2], press:[0.068, 0.2], pf:[0.05, 0.06, 0.014], pitcher:[0.062, 0.11] };
const cupSpotClear = (p, c) => spotClear(p, c.small ? 0.03 : 0.047);
function spotClear(p, r) {
  for (const s of STN) { if (hiddenSt(s) || (s.gear && !own(s.gear))) continue; if (p.x + r > s.x + s.f[0] + 0.012 && p.x - r < s.x + s.f[1] - 0.012 && p.z + r > s.z + s.f[2] + 0.012 && p.z - r < s.z + s.f[3] - 0.012) return false; }
  for (const s of SLOTS) if (s.kind === 'free' && s.cup && Math.hypot(s.x - p.x, s.z - p.z) < r + (s.cup.small ? 0.03 : 0.047) + 0.004) return false;
  for (const e of MOVS) if (e.freeI && Math.hypot(e.rest.x - p.x, e.rest.z - p.z) < r + FREE_DIM[e.kind][0] + 0.004) return false;
  return true;
}
function layTool(e, p) {
  const dm = FREE_DIM[e.kind]; if (!dm || W.steam) return nope();
  const q = V(clamp(p.x, -3.8 + dm[0], 3.8 - dm[0]), TOP + (dm[2] || 0), clamp(p.z, -0.91 + dm[0], 0.03 - dm[0])); if (!spotClear(q, dm[0])) return nope();
  held = null; e.rest = q; e.freeI = inter({ id:'ft-' + e.kind, x:q.x, z:q.z, size:[dm[0] * 2, dm[1], dm[0] * 2], tap() { if (held) return nope(); take(e); } }); sfx('put');
}
const layThing = (e, p) => e.kind === 'cup' ? layCup(e, p) : layTool(e, p);
function layCup(c, p) {
  const q = V(clamp(p.x, -3.8 + 0.06, 3.8 - 0.06), TOP, clamp(p.z, -0.91 + 0.06, 0.03 - 0.06)); if (!cupSpotClear(q, c)) return nope();
  W.fid = (W.fid || 0) + 1; placeCup(c, slot('free' + W.fid, q.x, TOP, q.z, 'free', c.small ? 1 : 0));
}

/* ---------- scales ---------- */
function makeScale(id, x, z, opt) {
  opt = opt || {}; const g = grp(x, TOP + (opt.y || 0), z), w = opt.w || 0.2, bh = opt.h || 0.026;
  put(rbox(w, bh, w + 0.07, 0.008, MT.black), 0, bh / 2, 0.035, g); put(rbox(w - 0.016, 0.006, w - 0.016, 0.004, opt.steel ? MT.steelD : MT.rubber), 0, bh + 0.003, 0, g);
  const hs = box(w, 0.064, 0.014, MT.black); hs.rotation.x = -0.95; put(hs, 0, bh + 0.006, w / 2 + 0.046, g);
  const L = lcd(256, 96), d = mesh(new T.PlaneGeometry(w * 0.74, w * 0.74 * 0.375), screenMat(L.tex)); d.rotation.x = -0.95; put(d, 0, bh + 0.0145, w / 2 + 0.053, g);
  shadows(g); d.castShadow = false; if (opt.gear) gadd(opt.gear, g);
  const sc = { id, x, z, lcd:L, tare:0, weight:opt.weight || (() => 0), timer:opt.timer, dose:opt.dose, y:TOP + (opt.y || 0) + bh + 0.0065 }, ds = opt.dose;
  inter(Object.assign({ id:id + '-tare', x, z, gear:opt.gear, mesh:d, grp:opt.grp, tap(h) { if (ds && !W.focus) return ds.focus(); if (ds && h.uv && h.uv.y < 0.44) return; sc.tare = sc.weight(); sfx('beep'); } },
    ds ? arrowHold(uv => uv.y < 0.44 && (uv.x < 0.3 || uv.x > 0.7) ? { get:ds.get, set:ds.set, step:0.1, lo:ds.lo, hi:ds.hi, dir:uv.x < 0.5 ? -1 : 1 } : null) : {}));
  SCALES.push(sc); return sc;
}
// an arrow on a display: one step when you touch it, then it runs for as long as you keep pressing
function arrowBump(a) { const v = clamp(Math.round((a.get() + a.dir * a.step) / a.step) * a.step, a.lo, a.hi), r = Math.round(v * 10) / 10; if (r !== a.get()) { a.set(r); sfx('click'); } }
function arrowHold(pick) {
  return { hold(h) { if (h) { if (!W.focus) return false; const a = h.uv && pick(h.uv); if (!a) return false; this._a = a; this._t = 0; this._n = 0; return true; } return !!this._a; },
    holdStart() { arrowBump(this._a); }, holdTick(dt) { this._t += dt; const due = this._t < 0.45 ? 0 : Math.floor((this._t - 0.45) * (this._t > 1.8 ? 28 : 9)); while (this._n < due) { this._n++; arrowBump(this._a); } }, holdEnd() { this._a = null; save(); } };
}
function ticketSpot(id, x, z) { const s = { id, pos:V(x, TOP + 0.003, z), q:new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2, 0, 0)), ticket:null }; TSPOT[id] = s;
  inter({ id:'ts-' + id, x, z, size:[0.14, 0.02, 0.15], tap() { if (held && held.kind === 'ticket') { if (s.ticket) return layTicket(held, V(x + 0.12, TOP, z)); const e = held; held = null; spotTicket(e, s); sfx('put'); } else if (!held && s.ticket) take(s.ticket); else if (held && held.kind === 'cup') layCup(held, V(x, TOP, z)); else nope(); } }); return s; }

/* ---------- tools ---------- */
const tool = (kind, mesh_, x, y, z, extra) => movable(Object.assign({ kind, mesh:mesh_, home:V(x, y == null ? TOP : y, z == null ? WZ : z) }, extra));
const homeTap = (e, guard) => () => { if (!held) { if (e.rest || (guard && !guard())) return nope(); take(e); } else if (held === e) putBack(); else nope(); };
function drawLabel(g, w, h, text, bg, fg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = "400 " + (text.length > 6 ? 38 : 46) + "px 'Bagel Fat One', 'Arial Black', sans-serif"; for (const x of [128, 384]) g.fillText(text, x, 66); g.fillRect(0, 8, w, 4); g.fillRect(0, h - 12, w, 4); }
const labelTex = (text, bg, fg) => canvasTex(512, 128, (g, w, h) => drawLabel(g, w, h, text, bg, fg));
let beanLab = null;
function beanLook() { MT.beans.color.setHex((BEANTYPES[EG && EG.bean] || BEANTYPES[S.bean] || BEANTYPES.house).col); }
// a kraft bag with a rolled top and a printed label: name, roast, and how dark it is
function bagMesh(b) {
  const g = new T.Group(), dark = { 'Light roast':1, 'Medium-light roast':2, 'Medium roast':3, 'Dark roast':5 }[b.roast] || 3;
  const tex = canvasTex(256, 300, (c, w, h) => { c.fillStyle = b.lab[0]; c.fillRect(0, 0, w, h); c.fillStyle = b.lab[1]; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = "400 " + (b.short.length > 5 ? 46 : 60) + "px 'Bagel Fat One', 'Arial Black', sans-serif"; c.fillText(b.short, w / 2, 78); c.fillRect(24, 130, w - 48, 4);
    c.font = "500 26px 'DM Mono', monospace"; c.fillText(b.roast.replace(' roast', '').toUpperCase(), w / 2, 172); c.fillText('ROAST', w / 2, 204); for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(64 + i * 32, 256, 11, 0, 6.3); c.lineWidth = 3; c.strokeStyle = b.lab[1]; c.stroke(); if (i < dark) c.fill(); } });
  const body = rbox(0.062, 0.104, 0.036, 0.009, MT.kraft); body.position.y = 0.052; const roll = cyl(0.007, 0.007, 0.06, MT.kraft, 12); roll.rotation.z = Math.PI / 2; roll.position.y = 0.108; const tie = box(0.064, 0.004, 0.003, MT.brass); tie.position.set(0, 0.106, 0.0075);
  const lab = mesh(new T.PlaneGeometry(0.05, 0.0586), std({ map: tex, roughness: 0.8 })); lab.position.set(0, 0.05, 0.0185); g.add(body, roll, tie, lab); return g;
}
function jarMesh(fillMat, lidMat, label, k) {
  const g = new T.Group(), glass = lathe([[0, 0], [0.045, 0], [0.048, 0.008], [0.048, 0.1], [0.04, 0.118], [0.04, 0.128], [0.0385, 0.128], [0.0385, 0.117], [0.0465, 0.099], [0.0465, 0.009], [0, 0.006]], MT.glass);
  const fill = cyl(0.0455, 0.0455, 0.092, fillMat, 32); fill.position.y = 0.054; const lab = mesh(new T.CylinderGeometry(0.0487, 0.0487, 0.05, 40, 1, true), std({ map: label, roughness: 0.7 })); lab.position.y = 0.055;
  const lid = lathe([[0, 0.14], [0.042, 0.14], [0.0435, 0.137], [0.0435, 0.124], [0.041, 0.124]], lidMat); g.add(fill, lab, glass, lid); if (k) g.scale.setScalar(k); return { g, fill, lid };
}

function buildStations() {
  for (const k in GEARGRP) GEARGRP[k] = []; NOGEAR.kettle2 = []; stackCups = []; smallCups = []; grains = []; tipJar.coins = []; tipJar.notes = []; tipJar.fly = [];
  cupGeo = new T.LatheGeometry(CUP_PROFILE.map(p => new T.Vector2(p[0], p[1])), 44); sleeveGeo = new T.CylinderGeometry(0.0431, 0.0364, 0.05, 44, 1, true); sleeveGeo.translate(0, 0.064, 0);
  /* sink: fill the kettle, dump cups, rinse */
  station('sink', () => {
  inter({ id:'sink', x:SINK.x, size:[0.4, 0.36, 0.34], lift:-0.06,
    tap() { const h = held; if (!h) return nope(); if (h.kind === 'cup') { removeCup(h); sfx('put'); W.snd.tap = true; } else if (h === FR || h === PT) { jugReset(h.jug); sfx('put'); } else if (h === FP) { pressReset(); sfx('put'); } else nope(); },
    hold() { return held === K; }, holdStart() { W.act = { e:K, pos:V(SINK.x - 0.0, TOP - 0.15, WZ + 0.0), rz:0 }; }, holdEnd() { W.act = null; K.lid.visible = true; },
    holdTick(dt) { if (!posed()) return; K.lid.visible = false; if (K.water >= 1000) return; const add = Math.min(150 * dt, 1000 - K.water); K.temp = (K.temp * K.water + 15 * add) / (K.water + add); K.water += add; pourFx(V(SINK.x, TOP + 0.265, WZ - 0.03), V(SINK.x, TOP - 0.14 + 0.16, WZ), 0xd8eef5, 0.006); W.snd.tap = true; } });
  });

  /* kettle */
  station('kettle', () => {
  const kg = new T.Group();
  kg.add(lathe([[0, 0], [0.078, 0], [0.085, 0.012], [0.087, 0.05], [0.081, 0.12], [0.067, 0.164], [0.058, 0.178], [0.05, 0.182], [0.047, 0.18], [0.047, 0.176]], MT.chrome));
  const lid = new T.Group(); lid.add(lathe([[0.05, 0.182], [0.044, 0.191], [0.02, 0.197], [0, 0.198]], MT.chrome), lathe([[0, 0.198], [0.012, 0.2], [0.017, 0.212], [0.013, 0.223], [0, 0.225]], MT.black)); kg.add(lid);
  kg.add(tube([[-0.07, 0.1, 0], [-0.1, 0.118, 0], [-0.122, 0.152, 0], [-0.142, 0.184, 0]], 0.011, MT.chrome, 20)); kg.add(tube([[0.058, 0.168, 0], [0.1, 0.176, 0], [0.128, 0.13, 0], [0.12, 0.065, 0], [0.086, 0.028, 0]], 0.011, MT.black, 24));
  const win = box(0.018, 0.1, 0.004, std({ color: 0x0c1418, roughness: 0.1 })); win.position.set(0.048, 0.085, 0.068); win.rotation.y = 0.62; kg.add(win);
  kLevel = box(0.012, 0.094, 0.0045, new T.MeshBasicMaterial({ color: 0x4ab4ff })); kLevel.position.set(0.0484, 0.085, 0.0685); kLevel.rotation.y = 0.62; kg.add(kLevel);
  K = tool('kettle', kg, X.kettle, TOP + 0.022, Z.kettle, { water:0, temp:20, on:false, rate:55, lid, spout:V(-0.142, 0.184, 0), tilt:0.9, onTake() { K.wasOn = K.on && own('kettle2'); K.on = false; }, onBack() { if (K.wasOn && K.water >= 60) K.on = true; K.wasOn = false; } });
  shadows(put(lathe([[0, 0], [0.098, 0], [0.102, 0.006], [0.1, 0.02], [0.03, 0.022], [0, 0.022]], MT.black), X.kettle, TOP, Z.kettle));
  NOGEAR.kettle2.push(shadows(put(rbox(0.05, 0.016, 0.03, 0.004, MT.black), X.kettle, TOP + 0.008, Z.kettle + 0.108))); kLed = put(sph(0.006, MT.led, 10, 8), X.kettle, TOP + 0.017, Z.kettle + 0.112); NOGEAR.kettle2.push(kLed);
  inter({ id:'kettle', x:X.kettle, z:Z.kettle, size:[0.2, 0.26, 0.19], lift:0.02, tap: homeTap(K) });
  inter({ id:'kswitch', x:X.kettle, z:Z.kettle + 0.125, size:[0.12, 0.05, 0.07], on: () => !own('kettle2'), tap() { if (held === K || K.rest || K.water < 60) return nope(); K.on = !K.on; sfx('click'); } });
  // temperature base: touch panel with display
  const kb = gadd('kettle2', grp(X.kettle, TOP, Z.kettle + 0.15)); const kbh = rbox(0.17, 0.014, 0.075, 0.006, MT.black); kbh.rotation.x = 0.55; put(kbh, 0, 0.022, 0, kb); put(rbox(0.17, 0.02, 0.1, 0.006, MT.black), 0, 0.01, -0.03, kb); shadows(kb);
  kLcd = lcd(384, 128, true); const kd = mesh(new T.PlaneGeometry(0.15, 0.05), screenMat(kLcd.tex)); kd.rotation.x = -1.02; put(kd, 0, 0.0305, 0.0045, kb);
  inter({ id:'kpanel', x:X.kettle, z:Z.kettle + 0.15, gear:'kettle2', mesh:kd, grp:'kpanel', tap(h) { if (!W.focus) return setFocus('kpanel', V(X.kettle, TOP + 0.34, Z.kettle + 0.44), V(X.kettle, TOP + 0.03, Z.kettle + 0.13)); const u = h.uv ? h.uv.x : 0.5; if (u < 0.22) { S.ktemp = clamp(S.ktemp - 1, 60, 100); sfx('beep'); } else if (u > 0.78) { S.ktemp = clamp(S.ktemp + 1, 60, 100); sfx('beep'); } else { if (held === K || K.rest || K.water < 60) return nope(); K.on = !K.on; sfx('click'); } save(); } });
  });

  /* instant coffee and sugar in a caddy, with a teaspoon */
  station('caddy', () => {
  shadows(put(rbox(0.33, 0.018, 0.15, 0.01, MT.woodD), (X.jar + X.sugar) / 2, TOP + 0.009, Z.jar));
  let j = jarMesh(MT.instant, MT.brass, labelTex('INSTANT', '#7a2a1c', '#f5e6c8')); JAR = tool('jar', j.g, X.jar, TOP + 0.018, Z.jar, { fill:j.fill });
  inter({ id:'jar', x:X.jar, z:Z.jar, size:[0.15, 0.2, 0.15], tap: homeTap(JAR, () => S.stock.instant >= 2) });
  j = jarMesh(MT.sugar, MT.steel, labelTex('SUGAR', '#f1eee7', '#27313a')); SUGAR = tool('sugar', j.g, X.sugar, TOP + 0.018, Z.jar, { fill:j.fill });
  inter({ id:'sugar', x:X.sugar, z:Z.sugar, size:[0.15, 0.2, 0.15], tap: homeTap(SUGAR, () => S.stock.sugar >= 4) });
  });
  spoon = { g:new T.Group(), t:9, to:null, mat:std({ color: 0x3a2112, roughness: 0.95 }) }; const sb = sph(0.013, MT.chrome, 16, 10); sb.scale.set(1, 0.35, 1.35); const sh = rbox(0.006, 0.002, 0.09, 0.001, MT.chrome); sh.position.z = 0.055; const sm = sph(0.011, spoon.mat, 12, 8); sm.scale.set(1, 0.7, 1.25); sm.position.y = 0.004; spoon.load = sm; spoon.g.add(sb, sh, sm); spoon.g.visible = false; scene.add(spoon.g);
  for (let i = 0; i < 10; i++) { const p = sph(0.0022, spoon.mat, 6, 4); p.visible = false; scene.add(p); grains.push({ m:p, v:V(0, 0, 0), life:0 }); }

  /* cup stacks */
  const stack = (x, z, small, gear, list) => {
    const g = grp(x, TOP, z); for (let i = 0; i < 12; i++) { const c = mesh(cupGeo, MT.paper); c.position.y = i * 0.0125; g.add(c); list.push(c); } if (small) g.scale.setScalar(0.62); shadows(g); if (gear) gadd(gear, g);
    inter({ id: small ? 'smallstack' : 'cupstack', x, z, gear, size:[0.14, 0.27, 0.14], tap() {
      const key = small ? 'small' : 'cups';
      if (held && held.kind === 'cup' && held.small === small && cupMass(held) < 0.5) { removeCup(held); S.stock[key]++; sfx('put'); return stockLook(); }
      if (held || S.stock[key] < 1) return nope(); S.stock[key]--; const c = newCup(small); c.mesh.position.set(x, TOP + 0.16, z); take(c); stockLook(); save();
    } });
  };
  station('cups', () => stack(X.cups, Z.cups, false, null, stackCups)); station('small', () => stack(X.small, Z.small, true, 'espresso', smallCups));

  /* two scales with ticket spots in front, three pickup mats with numbered cards */
  for (const id of ['mat1', 'mat2']) station(id, () => { let sl = null; const sc = makeScale(id, X[id], Z[id], { weight: () => sl && sl.cup ? cupMass(sl.cup) : 0 }); sl = slot(id, X[id], sc.y, Z[id], 'mat'); sl.scale = sc; sl.tspot = ticketSpot(id, X[id], Math.min(Z[id] + 0.3, -0.04)); });
  SPOTX.forEach((x, i) => station('serve' + i, () => {
    shadows(put(rbox(0.3, 0.006, 0.17, 0.006, MT.rubber), x, TOP + 0.003, SZ), false, true); slot('serve' + i, x, TOP + 0.007, SZ, 'serve', i);
    const card = canvasTex(128, 128, g => { g.fillStyle = '#f5f0e6'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#13201e'; g.font = "700 96px 'DM Mono', monospace"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(i + 1), 64, 70); });
    const cg = grp(x + 0.22, TOP, SZ - 0.02); for (const s of [1, -1]) { const p = mesh(new T.PlaneGeometry(0.07, 0.07), std({ map: card, roughness: 0.8, side: T.DoubleSide })); p.position.set(0, 0.033, s * 0.012); p.rotation.x = -s * 0.32; cg.add(p); } shadows(cg);
    inter({ id:'cust' + i, x, y:0.98, z:CZ, size:[0.56, 0.95, 0.5], live: () => !!custAt(i), tap() { if (held && held.kind === 'cup') serveAt(i, held); else nope(); } });
  }));

  /* tip jar on the customers' side: tips land here as coins and notes, tap it to empty it into the till */
  station('tipjar', () => {
  const tj = grp(TIPJAR.x, TOP, TIPJAR.z);
  tj.add(lathe([[0, 0], [0.05, 0], [0.054, 0.006], [0.055, 0.105], [0.047, 0.122], [0.047, 0.14], [0.0445, 0.14], [0.0445, 0.121], [0.0525, 0.104], [0.0515, 0.008], [0, 0.006]], new T.MeshPhysicalMaterial({ color: 0xd9ebe6, roughness: 0.03, transparent: true, opacity: 0.34, envMapIntensity: 2.0, depthWrite: false, side: T.DoubleSide })));
  const tl = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#f5f0e6'; g.fillRect(0, 0, w, h); g.strokeStyle = '#13201e'; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = '#13201e'; g.font = "400 78px 'Bagel Fat One', 'Arial Black', sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('TIPS', w / 2, h / 2 + 4); });
  tj.add(mesh(new T.CylinderGeometry(0.0557, 0.0557, 0.046, 24, 1, true, -0.62, 1.24), std({ map: tl, roughness: 0.8 })).translateY(0.062));
  const coinM = [MT.brass, MT.steel, std({ color: 0xb87333, metalness: 1, roughness: 0.3, envMapIntensity: 1.8 })], coinG = new T.CylinderGeometry(0.011, 0.011, 0.0022, 18);
  for (let i = 0; i < 44; i++) { const a = i * 2.4, r = 0.006 + (i % 5) * 0.0078, c = mesh(coinG, coinM[i % 3]); c.position.set(Math.cos(a) * r, 0.009 + Math.floor(i / 5) * 0.0036 + (i % 5) * 0.0005, Math.sin(a) * r); c.rotation.set(rnd(-0.35, 0.35), rnd(0, 3), rnd(-0.35, 0.35)); c.visible = false; tj.add(c); tipJar.coins.push(c); }
  for (let i = 0; i < 3; i++) { const n = rbox(0.062, 0.0016, 0.026, 0.0006, std({ color: [0x2f6a45, 0x3f7a4a, 0x2a5f52][i], roughness: 0.85 })); n.position.set(-0.012 + i * 0.012, 0.062 + i * 0.008, -0.012 + i * 0.01); n.rotation.set(1.25, i * 1.1, 0.25 * (i - 1)); n.visible = false; tj.add(n); tipJar.notes.push(n); }
  shadows(tj); for (let i = 0; i < 5; i++) { const c = mesh(coinG, coinM[i % 3]); c.visible = false; scene.add(c); tipJar.fly.push({ m:c, t:9, d:0, from:V(0, 0, 0) }); }
  inter({ id:'tipjar', x:TIPJAR.x, z:TIPJAR.z, size:[0.15, 0.18, 0.15], tap() { if (held || S.jar <= 0.001) return nope(); S.money += S.jar; S.jar = 0; sfx('coin'); jarLook(); save(); posDraw(); } });
  });

  /* waste bin on the bar, behind the scales: tap it with a cup in hand to throw the cup away */
  station('bin', () => {
  const bn = grp(BIN.x, TOP, BIN.z);
  bn.add(lathe([[0, 0], [0.07, 0], [0.075, 0.004], [0.082, 0.2], [0.083, 0.204], [0.079, 0.204], [0.0775, 0.2], [0.071, 0.012], [0, 0.012]], MT.steel));
  bn.add(lathe([[0.076, 0.165], [0.0845, 0.166], [0.0865, 0.19], [0.086, 0.207], [0.08, 0.2095], [0.0745, 0.203], [0.072, 0.17]], MT.rubber, 40));
  bn.add(mesh(new T.CylinderGeometry(0.0765, 0.0705, 0.19, 36, 1, true), new T.MeshBasicMaterial({ color: 0x050505, side: T.BackSide })).translateY(0.107)); bn.add(put(mesh(new T.CircleGeometry(0.07, 28), new T.MeshBasicMaterial({ color: 0x050505 })), 0, 0.0125, 0, new T.Group()));
  bn.children[3].rotation.x = -Math.PI / 2; shadows(bn);
  inter({ id:'bin', x:BIN.x, z:BIN.z, size:[0.18, 0.25, 0.18], tap() {
    const c = held; if (!c || c.kind !== 'cup') return nope();
    held = null; c.slot = null; c.trash = 0.55; c.rest = V(BIN.x, TOP + 0.3, BIN.z); c.binAt = BIN; sfx('pick'); } });
  });

  /* ticket printer and rail */
  station('tickets', () => {
  const pr = grp(PRN.x, TOP, PRN.z); put(rbox(0.14, 0.11, 0.17, 0.016, MT.black), 0, 0.055, 0, pr); put(box(0.09, 0.004, 0.012, std({ color: 0x050505, roughness: 0.5 })), 0, 0.111, 0.03, pr); put(sph(0.004, new T.MeshBasicMaterial({ color: 0x5cff8a }), 8, 6), 0.05, 0.1, 0.086, pr); shadows(pr);
  const rx1 = PRN.x + 0.14, rx2 = PRN.x + 0.76, rz = PRN.z - 0.02, ry = TOP + 0.285; const rb = cyl(0.006, 0.006, rx2 - rx1 + 0.04, MT.steel, 14); rb.rotation.z = Math.PI / 2; shadows(put(rb, (rx1 + rx2) / 2, ry, rz)); const rb2 = rbox(rx2 - rx1 + 0.04, 0.016, 0.012, 0.004, MT.steelD); shadows(put(rb2, (rx1 + rx2) / 2, ry - 0.012, rz + 0.008));
  for (const x of [rx1 - 0.01, rx2 + 0.01]) { shadows(put(cyl(0.006, 0.006, 0.285, MT.steel, 12), x, TOP + 0.1425, rz)); shadows(put(cyl(0.022, 0.026, 0.008, MT.steel, 20), x, TOP + 0.004, rz)); }
  for (let i = 0; i < 5; i++) { const x = rx1 + 0.07 + i * 0.12, s = { id:'rail' + i, pos:V(x, ry - 0.078, rz + 0.016), q:new T.Quaternion(), ticket:null }; RAIL.push(s);
    inter({ id:'rail' + i, x, y:ry - 0.15, z:rz + 0.016, size:[0.11, 0.16, 0.05], tap() { if (held && held.kind === 'ticket') { const f = s.ticket ? RAIL.find(q => !q.ticket) : s; if (!f) return nope(); const e = held; held = null; spotTicket(e, f); sfx('put'); } else if (!held && s.ticket) take(s.ticket); else nope(); } }); }
  });

  /* milk on ice */
  station('milk', () => {
  const ig = grp(X.milk, TOP, Z.milk); put(rbox(0.26, 0.07, 0.2, 0.012, MT.steel), 0, 0.035, 0, ig); put(box(0.235, 0.004, 0.175, std({ color: 0x9fb4bc, roughness: 0.2, metalness: 0.3 })), 0, 0.066, 0, ig);
  for (let i = 0; i < 16; i++) { const ic = rbox(0.022, 0.02, 0.022, 0.005, MT.glass); ic.position.set(rnd(-0.1, 0.1), 0.072 + Math.random() * 0.008, rnd(-0.07, 0.07)); ic.rotation.set(Math.random(), Math.random() * 3, Math.random()); ig.add(ic); } shadows(ig);
  const mt = canvasTex(256, 512, (g, w, h) => { g.fillStyle = '#fbfaf6'; g.fillRect(0, 0, w, h); g.fillStyle = '#2f5f9a'; g.fillRect(0, h * 0.62, w, h * 0.38); g.beginPath(); g.ellipse(w / 2, h * 0.62, w * 0.6, 40, 0, 0, 6.3); g.fill(); g.fillStyle = '#2f5f9a'; g.font = "400 78px 'Bagel Fat One', 'Arial Black', sans-serif"; g.textAlign = 'center'; g.fillText('MILK', w / 2, 170); g.font = "500 30px 'DM Mono', monospace"; g.fillText('whole 3%', w / 2, 220); g.fillStyle = '#fbfaf6'; g.fillText('1 litre', w / 2, 440); });
  const mg = new T.Group(), mm = std({ map: mt, roughness: 0.55 }), mw = std({ color: 0xfbfaf6, roughness: 0.55 }); const mb = mesh(new T.BoxGeometry(0.07, 0.165, 0.07), [mm, mm, mw, mw, mm, mm]); mb.position.y = 0.0825;
  const gs = new T.Shape(); gs.moveTo(-0.035, 0); gs.lineTo(0.035, 0); gs.lineTo(0, 0.032); gs.lineTo(-0.035, 0); const gab = mesh(new T.ExtrudeGeometry(gs, { depth: 0.07, bevelEnabled: false }), mw); gab.position.set(0, 0.165, -0.035);
  const fin = box(0.004, 0.014, 0.07, mw); fin.position.set(0, 0.201, 0); const capm = cyl(0.011, 0.011, 0.012, std({ color: 0x2f5f9a, roughness: 0.5 }), 16); capm.position.set(-0.019, 0.186, 0); capm.rotation.z = 0.74; mg.add(mb, gab, fin, capm);
  MILK = tool('milk', mg, X.milk, TOP + 0.068, Z.milk, { rate:40, spout:V(-0.03, 0.19, 0), tilt:1.5 });
  inter({ id:'milk', x:X.milk, z:Z.milk, size:[0.26, 0.28, 0.2], tap: homeTap(MILK, () => S.stock.milk > 1) });
  });

  /* milk frother */
  const mkJug = (r, h, m) => { const g = new T.Group(); g.add(lathe([[0, 0.004], [r - 0.006, 0.004], [r - 0.004, 0], [r, 0.002], [r + 0.001, h - 0.006], [r + 0.003, h], [r + 0.001, h + 0.002], [r - 0.003, h - 0.002], [r - 0.004, 0.01], [0, 0.01]], m));
    const sp = mesh(new T.ConeGeometry(0.014, 0.03, 12, 1, true), m); sp.rotation.z = 1.25; sp.position.set(-r - 0.004, h - 0.012, 0); sp.material.side = T.DoubleSide; g.add(sp); g.add(tube([[r, h - 0.02, 0], [r + 0.034, h - 0.022, 0], [r + 0.04, h * 0.5, 0], [r + 0.03, h * 0.22, 0], [r + 0.002, h * 0.2, 0]], 0.006, m === MT.steel ? MT.steel : MT.black, 20));
    const surf = mesh(new T.CircleGeometry(r - 0.004, 32), std({ color: 0xfdfaf2, roughness: 0.35 })); surf.rotation.x = -Math.PI / 2; surf.visible = false; g.add(surf); return { g, surf }; };
  const jugState = () => ({ milk:0, temp:5, foam:0, coarse:0, done:false, running:false, stopAt:65 });
  const jugInter = (e, id, gear, x, z) => inter({ id, x, z, gear, size:[0.17, 0.2, 0.15], lift:0.02,
    tap() { if (held === MILK) return nope(); if (!held && e.jug.running) return nope(); homeTap(e)(); },
    hold() { return held === MILK && !e.rest && S.stock.milk > 0 && !e.jug.running && !e.jug.done; },
    holdStart() { W.act = { e:MILK, pos:pourPose(MILK, x, e.home.y + e.jh + 0.1, z, 1.5), rz:1.5 }; },
    holdTick(dt) { if (!posed()) return; const J = e.jug, dm = Math.min(Math.min(40, 10 + 40 * W.holdT) * dt, S.stock.milk, e.max - J.milk); if (dm <= 0) return; J.milk += dm; J.temp = 5; S.stock.milk -= dm; pourFx(tipOf(MILK), V(x, e.home.y + 0.02 + e.jh * clamp(J.milk / e.max, 0, 1) * 0.6, z), 0xffffff, 0.004); W.snd.pour = true; },
    holdEnd() { W.act = null; } });
  station('frother', () => {
  const fb = gadd('frother', shadows(put(lathe([[0, 0], [0.066, 0], [0.07, 0.006], [0.068, 0.024], [0.04, 0.028], [0, 0.028]], MT.black), X.frother, TOP, Z.frother))); gadd('frother', shadows(put(cyl(0.015, 0.015, 0.008, MT.chrome, 20), X.frother, TOP + 0.016, Z.frother + 0.071))).rotation.x = Math.PI / 2;
  fLed = gadd('frother', put(cyl(0.009, 0.009, 0.0085, MT.led, 16), X.frother, TOP + 0.016, Z.frother + 0.0715)); fLed.rotation.x = Math.PI / 2;
  let jg = mkJug(0.052, 0.135, std({ color: 0x25272a, roughness: 0.35, metalness: 0.6 })); FR = tool('frother', jg.g, X.frother, TOP + 0.028, Z.frother, { jug: jugState(), rate:38, surf:jg.surf, jh:0.135, max:300, spout:V(-0.068, 0.13, 0), tilt:1.05 }); gadd('frother', jg.g);
  jugInter(FR, 'frother', 'frother', X.frother, Z.frother);
  inter({ id:'fswitch', x:X.frother, z:Z.frother + 0.09, gear:'frother', size:[0.09, 0.05, 0.05], tap() { const J = FR.jug; if (held === FR || FR.rest) return nope(); if (J.running) { J.running = false; J.done = J.temp > 40; return sfx('click'); } if (J.milk < 40 || J.done) return nope(); J.running = true; J.stopAt = rnd(62, 66); sfx('click'); } });
  });

  /* beans, hand grinder on a dosing scale, French press on a brew scale */
  station('beans', () => {
  const x = X.beans, z = Z.beans; BAGS.length = 0; gadd('beans', shadows(put(rbox(0.296, 0.014, 0.084, 0.006, MT.woodD), x, TOP + 0.007, z)));
  BEAN_ORDER.forEach((id, i) => { const bx = x - 0.108 + i * 0.072, g = bagMesh(BEANTYPES[id]), e = tool('bag', g, bx, TOP + 0.014, z, { bean:id, spout:V(-0.031, 0.116, 0), tilt:1.9, onTake() { setBean(id); } }); gadd('beans', g); BAGS.push(e);
    inter({ id:'bag-' + id, x:bx, z, gear:'beans', size:[0.07, 0.15, 0.06], live: () => beanHave(id) >= 0.1 || held === e, tap: homeTap(e, () => beanHave(id) >= 0.1) }); });
  });
  station('hg', () => {
  const hsc = makeScale('hgscale', X.hg, Z.hg, { gear:'press', w:0.15, steel:true, grp:'hgrinder', weight: () => held === HG || HG.rest ? 0 : HG.beans + HG.grounds, dose:{ get: () => S.hdose, set: v => { S.hdose = v; }, lo:8, hi:40, focus: () => hgFocus() } });
  const hgG = new T.Group(); hgG.add(lathe([[0, 0], [0.026, 0], [0.028, 0.004], [0.028, 0.072], [0.0265, 0.074], [0.0265, 0.078]], MT.black), lathe([[0.0265, 0.078], [0.029, 0.08], [0.029, 0.165], [0.027, 0.172], [0.008, 0.176], [0, 0.176]], MT.steel));
  hgCrank = new T.Group(); hgCrank.position.y = 0.178; const arm = rbox(0.13, 0.006, 0.018, 0.003, MT.steel); arm.position.x = 0.055; const kn = lathe([[0, 0], [0.01, 0], [0.016, 0.012], [0.015, 0.03], [0.008, 0.038], [0, 0.039]], MT.wood, 20); kn.position.set(0.112, 0.003, 0); hgCrank.add(arm, kn, cyl(0.007, 0.007, 0.012, MT.steel, 12)); hgG.add(hgCrank);
  hgDial = lcd(192, 72); const hd = mesh(new T.PlaneGeometry(0.04, 0.015), screenMat(hgDial.tex)); hd.position.set(0, 0.118, 0.0296); hgG.add(hd);
  HG = tool('hgrinder', hgG, X.hg, hsc.y, Z.hg, { beans:0, grounds:0, grind:780, spout:V(-0.03, 0.03, 0), dial:hd }); gadd('press', hgG);
  const hgFocus = () => setFocus('hgrinder', V(X.hg + 0.03, TOP + 0.37, Z.hg + 0.3), V(X.hg + 0.02, TOP + 0.14, Z.hg));
  inter({ id:'hgrinder', x:X.hg, z:Z.hg, gear:'press', size:[0.08, 0.19, 0.05], lift:0.032, grp:'hgrinder',
    tap() { if (held === HG) return putBack(); if (held || HG.rest) return nope(); if (HG.grounds > 0 && HG.beans < 0.5) return take(HG); if (!W.focus) return hgFocus(); nope(); },
    hold() { return !!held && held.kind === 'bag' && !HG.rest && beanHave(held.bean) > 0.05 && HG.beans + HG.grounds < S.hdose - 0.001; },
    holdStart() { W.act = { e:held, pos:pourPose(held, X.hg, TOP + 0.3, Z.hg, held.tilt), rz:held.tilt }; hgCrank.visible = false; },
    holdTick(dt) { if (!posed()) return; const left = S.hdose - HG.beans - HG.grounds, d = Math.min(Math.min(6, 1.5 + 9 * W.holdT) * dt, beanHave(held.bean), left); HG.beans += d; HG.bean = held.bean; beanTake(held.bean, d); if (left - d < 0.001) { HG.beans = Math.round((S.hdose - HG.grounds) * 10) / 10; sfx('beep'); } pourFx(tipOf(held), V(X.hg, TOP + 0.2, Z.hg), 0x1a0e06, 0.006); W.snd.pour = true; },
    holdEnd() { W.act = null; hgCrank.visible = true; stockLook(); } });
  inter({ id:'hgdial', x:X.hg, gear:'press', mesh:hd, grp:'hgrinder', live: () => held !== HG && !HG.rest, tap(h) { if (!W.focus) return hgFocus(); S.hclicks = clamp(S.hclicks + (h.uv && h.uv.x < 0.5 ? -1 : 1), 0, 30); sfx('click'); save(); } });
  inter({ id:'hgcrank', x:X.hg, z:Z.hg, gear:'press', size:[0.2, 0.07, 0.12], lift:0.19, grp:'hgrinder', live: () => held !== HG && !HG.rest, tap() { if (!W.focus) hgFocus(); } }); hgLean = hgFocus;
  });
  station('fp', () => {
  const psc = makeScale('fpscale', X.fp, Z.fp, { gear:'press', w:0.17, weight: () => held === FP || FP.rest ? 0 : FP.grounds + (FP.plunged ? FP.ml + FP.grounds * 2 : FP.water), timer: () => (FP.steeping || FP.plunged) && held !== FP && !FP.rest ? mmss(FP.t) : '' });
  const fg = new T.Group(); fg.add(lathe([[0, 0], [0.052, 0], [0.054, 0.004], [0.054, 0.014], [0.05, 0.016]], MT.chrome)); fpGrounds = cyl(0.046, 0.046, 0.012, MT.instant, 28); fpGrounds.position.y = 0.014; fpGrounds.visible = false; fpWater = cyl(0.046, 0.046, 1, liquidMat(0x2a1408), 28); fpWater.visible = false; fg.add(fpGrounds, fpWater);
  fpPlunger = new T.Group(); fpPlunger.add(put(cyl(0.003, 0.003, 0.17, MT.chrome, 8), 0, 0.085, 0, new T.Group()), cyl(0.0465, 0.0465, 0.006, MT.steelD, 28), put(lathe([[0, 0], [0.012, 0.002], [0.017, 0.012], [0.013, 0.024], [0, 0.026]], MT.black, 20), 0, 0.17, 0, new T.Group())); fpPlunger.children[0].position.y = 0.085; fpPlunger.children[2].position.y = 0.17; fpPlunger.position.y = 0.16; fg.add(fpPlunger);
  fg.add(lathe([[0, 0.176], [0.03, 0.178], [0.05, 0.174], [0.054, 0.168], [0.052, 0.164]], MT.chrome), tube([[0.052, 0.15, 0], [0.09, 0.15, 0], [0.098, 0.09, 0], [0.088, 0.035, 0], [0.054, 0.03, 0]], 0.007, MT.black, 22));
  for (const a of [0.9, 2.3, 4.0, 5.4]) { const st = box(0.008, 0.15, 0.003, MT.chrome); st.position.set(Math.cos(a) * 0.0505, 0.09, Math.sin(a) * 0.0505); st.rotation.y = -a + Math.PI / 2; fg.add(st); }
  fg.add(lathe([[0.047, 0.012], [0.0485, 0.016], [0.0485, 0.165], [0.05, 0.168], [0.0475, 0.166], [0.0465, 0.016]], MT.glass));
  FP = tool('press', fg, X.fp, psc.y, Z.fp, { grounds:0, grind:0, water:0, wtemp:0, t:0, steeping:false, plunged:false, ml:0, temp:0, r:null, p:null, rate:45, spout:V(-0.056, 0.17, 0), tilt:1.2 }); gadd('press', fg);
  inter({ id:'press', x:X.fp, z:Z.fp, gear:'press', size:[0.15, 0.24, 0.14], lift:0.032, grp:'press',
    tap() {
      if (held === FP) return putBack(); if (FP.rest) return nope();
      if (held === HG) { if (FP.grounds > 0 || FP.water > 0 || FP.plunged || HG.grounds <= 0) return nope(); FP.grounds = HG.grounds; FP.grind = HG.grind; FP.bean = HG.bean; HG.grounds = 0; psc.tare = 0; W.act = { e:HG, pos:V(X.fp + 0.09, TOP + 0.34, Z.fp), rz:1.9, until:W.t + 0.55 }; sfx('spoon'); setTimeout(() => { if (held === HG) putBack(); }, 600); return; }
      if (held) return nope(); if (FP.steeping && !FP.plunged) { if (!W.focus) setFocus('press', V(X.fp + 0.03, TOP + 0.33, Z.fp + 0.3), V(X.fp + 0.01, TOP + 0.13, Z.fp)); return; } if (FP.plunged || FP.grounds > 0) return take(FP); nope();
    },
    hold() { return held === K && !FP.rest && K.water > 0 && FP.grounds > 0 && !FP.plunged && FP.water < 420; },
    holdStart() { W.act = { e:K, pos:pourPose(K, X.fp, TOP + 0.33, Z.fp, 0.9), rz:0.9 }; fpPlunger.visible = false; },
    holdTick(dt) { if (!posed()) return; const dm = Math.min(Math.min(55, 12 + 55 * W.holdT) * dt, K.water, 420 - FP.water); if (dm <= 0) return; FP.wtemp = (FP.wtemp * FP.water + K.temp * dm) / (FP.water + dm); FP.water += dm; K.water -= dm; FP.steeping = true; pourFx(tipOf(K), V(X.fp, TOP + 0.06 + 0.13 * clamp(FP.water / 420, 0, 1), Z.fp), 0xd8eef5, 0.004); W.snd.pour = true; },
    holdEnd() { W.act = null; fpPlunger.visible = true; } });
  });

  /* espresso corner: grinder */
  station('eg', () => {
  const eg = gadd('espresso', grp(X.eg, TOP, Z.eg - 0.06)); put(rbox(0.15, 0.27, 0.2, 0.02, MT.black), 0, 0.135, 0, eg); put(rbox(0.155, 0.012, 0.21, 0.005, MT.steel), 0, 0.006, 0.0, eg);
  put(lathe([[0.03, 0], [0.034, 0.004], [0.078, 0.1], [0.08, 0.12], [0.078, 0.12], [0.076, 0.1], [0.032, 0.006]], MT.glass), 0, 0.272, 0, eg); hopperBeans = put(lathe([[0, 0], [0.03, 0], [0.066, 0.08], [0, 0.085]], MT.beans, 28), 0, 0.276, 0, eg);
  put(rbox(0.05, 0.05, 0.07, 0.008, MT.steel), 0, 0.2, 0.12, eg); for (const s of [-1, 1]) put(rbox(0.008, 0.008, 0.1, 0.003, MT.steel), s * 0.034, 0.1, 0.14, eg);
  const hs = rbox(0.134, 0.088, 0.012, 0.005, MT.black); hs.rotation.x = -0.5; put(hs, 0, 0.262, 0.098, eg); shadows(eg);
  egLcd = lcd(256, 160); const egd = mesh(new T.PlaneGeometry(0.12, 0.075), screenMat(egLcd.tex)); egd.rotation.x = -0.5; put(egd, 0, 0.2652, 0.1035, eg);
  EG = { beans:0, bean:null };
  const egFocus = () => setFocus('egrinder', V(X.eg, TOP + 0.4, Z.eg + 0.26), V(X.eg, TOP + 0.262, Z.eg + 0.04));
  // display rows: what is in the hopper, the weight to stop at, the grind setting
  inter(Object.assign({ id:'egpanel', x:X.eg, gear:'espresso', mesh:egd, grp:'egrinder', tap() { if (!W.focus) egFocus(); } },
    arrowHold(uv => uv.y > 0.64 || (uv.x > 0.3 && uv.x < 0.7) ? null : uv.y > 0.31 ? { get: () => S.edose, set: v => { S.edose = v; }, step:0.1, lo:7, hi:24, dir:uv.x < 0.5 ? -1 : 1 } : { get: () => S.egrind, set: v => { S.egrind = v; }, step:1, lo:0, hi:70, dir:uv.x < 0.5 ? -1 : 1 })));
  inter({ id:'egrinder', x:X.eg, gear:'espresso', size:[0.17, 0.2, 0.3], z:Z.eg - 0.01, grp:'egrinder',
    tap() { if (!held) { if (!W.focus) egFocus(); return; } nope(); },
    hold() { if (held && held.kind === 'bag') return beanHave(held.bean) > 0.05 && EG.beans < S.edose - 0.001; return held === PF && !PF.spent && PF.tamp == null && EG.beans > 0.001 && PF.dose < 24; },
    holdStart() { if (held.kind === 'bag') { W.act = { e:held, pos:pourPose(held, X.eg, TOP + 0.5, Z.eg - 0.06, held.tilt), rz:held.tilt }; return; }
      W.act = { e:PF, pos:V(X.eg, TOP + 0.108, Z.eg + 0.075), rz:0 }; W.egOut = 1e9; setFocus('egdose', V(X.eg + 0.03, TOP + 0.31, Z.eg + 0.4), V(X.eg, TOP + 0.16, Z.eg + 0.05)); },
    holdTick(dt) { if (!posed()) return;
      if (held.kind === 'bag') { const left = S.edose - EG.beans, d = Math.min(Math.min(6, 1.5 + 9 * W.holdT) * dt, beanHave(held.bean), left); EG.beans += d; EG.bean = held.bean; beanTake(held.bean, d); if (left - d < 0.001) { EG.beans = S.edose; sfx('beep'); } pourFx(tipOf(held), V(X.eg, TOP + 0.3, Z.eg - 0.06), 0x1a0e06, 0.006); W.snd.pour = true; stockLook(); return; }
      const d = Math.min(4 * dt, EG.beans, 24 - PF.dose); PF.dose += d; EG.beans -= d; PF.bean = EG.bean; prepSeed(); PF.grind = 100 + S.egrind * 5; W.snd.grind = true; if (EG.beans < 0.001) { EG.beans = 0; PF.dose = Math.round(PF.dose * 10) / 10; sfx('beep'); } pfLook(); stockLook(); pourFx(V(X.eg, TOP + 0.176, Z.eg + 0.075), V(X.eg, TOP + 0.14, Z.eg + 0.075), 0x1a0e06, 0.006); },
    holdEnd() { W.act = null; if (held === PF) { PF.dose = Math.round(PF.dose * 10) / 10; W.egOut = W.t + 1.1; } stockLook(); } });
  });
  /* tamping mat with calibrated tamper, knock box */
  station('tamp', buildPrep);
  station('knock', () => {
  const kbx = gadd('espresso', grp(X.knock, TOP, Z.knock + 0.02)); for (const p of [[0.15, 0.09, 0.008, 0, 0.045, 0.08], [0.15, 0.09, 0.008, 0, 0.045, -0.08], [0.008, 0.09, 0.168, 0.071, 0.045, 0], [0.008, 0.09, 0.168, -0.071, 0.045, 0], [0.15, 0.008, 0.168, 0, 0.004, 0]]) put(box(p[0], p[1], p[2], MT.black), p[3], p[4], p[5], kbx);
  const kbar = cyl(0.012, 0.012, 0.16, MT.rubber, 14); kbar.rotation.x = Math.PI / 2; put(kbar, 0, 0.082, 0, kbx); put(cyl(0.06, 0.06, 0.02, MT.instant, 20), 0.01, 0.018, 0.01, kbx); shadows(kbx);
  inter({ id:'knock', x:X.knock, z:Z.knock + 0.02, gear:'espresso', size:[0.16, 0.16, 0.18], tap() { if (held !== PF || PF.dose <= 0) return nope(); PF.dose = 0; PF.tamp = null; PF.spent = false; PF.cl = null; PF.seed = null; PF.tilt = 0; PF.tiltS = 0; PF.mound = 1; pfLook(); sfx('knock'); W.kick = W.t + 0.16; W.act = { e:PF, pos:V(X.knock, TOP + 0.11, Z.knock + 0.06), rz:Math.PI, until:W.t + 0.3 }; } });
  });
  /* machine */
  station('mach', () => {
  const mg2 = gadd('espresso', grp(X.mach, TOP, Z.mach)), gx = X.group - X.mach, wx = X.wand - X.mach;
  put(rbox(0.62, 0.36, 0.3, 0.025, MT.steel), 0, 0.23, -0.2, mg2); put(rbox(0.62, 0.12, 0.27, 0.02, MT.steel), 0, 0.35, 0.05, mg2); put(rbox(0.6, 0.2, 0.012, 0.004, MT.black), 0, 0.2, -0.046, mg2);
  put(rbox(0.62, 0.035, 0.34, 0.01, MT.black), 0, 0.0175, 0.02, mg2); const grate = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#9aa1a4'; g.fillRect(0, 0, w, h); g.fillStyle = '#1a1c1e'; for (let i = 0; i < 20; i++) g.fillRect(8, 6 + i * 6.2, w - 16, 2.6); }); put(mesh(new T.PlaneGeometry(0.58, 0.24), std({ map: grate, metalness: 0.9, roughness: 0.35 })), 0, 0.0356, 0.06, mg2).rotation.x = -Math.PI / 2;
    for (const z of [-0.33, -0.07]) { const r = cyl(0.005, 0.005, 0.6, MT.chrome, 10); r.rotation.z = Math.PI / 2; put(r, 0, 0.43, z, mg2); } for (const s of [-1, 1]) { const r = cyl(0.005, 0.005, 0.26, MT.chrome, 10); r.rotation.x = Math.PI / 2; put(r, s * 0.3, 0.43, -0.2, mg2); }
  put(lathe([[0, 0.06], [0.03, 0.06], [0.032, 0.03], [0.042, 0.026], [0.042, 0.006], [0.036, 0], [0, 0]], MT.chrome), gx, 0.232, 0.06, mg2);
  const gauge = canvasTex(128, 128, (g) => { g.fillStyle = '#f4f1ea'; g.beginPath(); g.arc(64, 64, 62, 0, 6.3); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 3; for (let i = 0; i <= 16; i++) { const a = Math.PI * 0.75 + i / 16 * Math.PI * 1.5; g.beginPath(); g.moveTo(64 + Math.cos(a) * 46, 64 + Math.sin(a) * 46); g.lineTo(64 + Math.cos(a) * (i % 4 ? 53 : 58), 64 + Math.sin(a) * (i % 4 ? 53 : 58)); g.stroke(); } g.strokeStyle = '#2f9a5a'; g.lineWidth = 6; g.beginPath(); g.arc(64, 64, 40, Math.PI * 0.75 + 8 / 16 * Math.PI * 1.5, Math.PI * 0.75 + 10 / 16 * Math.PI * 1.5); g.stroke(); g.fillStyle = '#111'; g.font = "500 15px monospace"; g.textAlign = 'center'; g.fillText('bar', 64, 100); });
  put(cyl(0.034, 0.034, 0.012, MT.chrome, 28), 0.13, 0.35, 0.186, mg2).rotation.x = Math.PI / 2; put(mesh(new T.CircleGeometry(0.03, 32), std({ map: gauge, roughness: 0.4 })), 0.13, 0.35, 0.1925, mg2);
  needle = grp(0.13, 0.35, 0.194, mg2); put(box(0.002, 0.024, 0.001, new T.MeshBasicMaterial({ color: 0xc5392a })), 0, 0.01, 0, needle); needle.rotation.z = 2.356;
  put(cyl(0.026, 0.026, 0.012, MT.chrome, 28), gx, 0.35, 0.186, mg2).rotation.x = Math.PI / 2; brewLamp = put(cyl(0.019, 0.019, 0.013, new T.MeshBasicMaterial({ color: 0x5a3c10 }), 24), gx, 0.35, 0.1868, mg2); brewLamp.rotation.x = Math.PI / 2;
  knob = put(lathe([[0, 0], [0.02, 0], [0.024, 0.006], [0.022, 0.03], [0.014, 0.036], [0, 0.037]], MT.black, 32), wx - 0.02, 0.35, 0.186, mg2); knob.rotation.x = Math.PI / 2;
  put(tube([[wx - 0.02, 0.3, 0.12], [wx - 0.02, 0.27, 0.15], [wx + 0.0, 0.16, 0.17], [wx + 0.02, 0.085, 0.17]], 0.005, MT.chrome, 20), 0, 0, 0, mg2); put(lathe([[0, 0], [0.004, 0], [0.0065, 0.006], [0.0065, 0.016], [0.005, 0.018]], MT.chrome, 12), wx + 0.021, 0.068, 0.17, mg2); shadows(mg2);
  const pg = new T.Group(); pg.add(lathe([[0, 0], [0.012, 0], [0.03, 0.006], [0.034, 0.01], [0.035, 0.03], [0.039, 0.032], [0.039, 0.036], [0.031, 0.036], [0.03, 0.012], [0, 0.012]], MT.chrome));
  pfPuck = cyl(0.0298, 0.0298, 0.012, MT.instant, 28); pfPuck.position.y = 0.022; pfPuck.visible = false; pg.add(pfPuck); buildBed(pg); const hdl = lathe([[0, 0], [0.011, 0], [0.013, 0.02], [0.016, 0.06], [0.017, 0.1], [0.013, 0.118], [0, 0.12]], MT.black, 20); hdl.rotation.x = Math.PI / 2; hdl.position.set(0, 0.022, 0.036); pg.add(hdl);
  for (const s of [-1, 1]) pg.add(put(cyl(0.004, 0.003, 0.014, MT.chrome, 8), s * 0.012, -0.006, 0, new T.Group()));
  PF = tool('pf', pg, X.group, TOP + 0.196, Z.mach + 0.06, { dose:0, grind:0, tamp:null, chBase:0, spent:false, force:0 }); gadd('espresso', pg);
  E = { pump:false, t:0, mass:0, flow:0, p:null };
  inter({ id:'group', x:X.group, z:Z.mach + 0.15, gear:'espresso', size:[0.1, 0.07, 0.1], lift:0.19, tap() { if (held === PF) return putBack(); if (held || E.pump || PF.rest) return nope(); take(PF); } });
  const tsc = makeScale('trayscale', X.group, Z.mach + 0.06, { gear:'espresso', w:0.13, h:0.012, y:0.036, steel:true, weight: () => TRAY && TRAY.cup ? cupMass(TRAY.cup) : 0, timer: () => E.t > 0 ? E.t.toFixed(1) + ' s' : '' });
  TRAY = slot('tray', X.group, tsc.y, Z.mach + 0.06, 'tray', null, 'espresso'); TRAY.scale = tsc; TRAY.tspot = ticketSpot('tray', X.group - 0.2, Math.min(Z.mach + 0.26, -0.04));
  inter({ id:'brew', x:X.group, z:Z.mach + 0.2, gear:'espresso', size:[0.08, 0.08, 0.04], lift:0.31, tap() { if (E.pump) return stopShot(); if (held === PF || PF.rest || PF.dose <= 0 || PF.tamp == null || PF.spent || !TRAY.cup) return nope(); startShot(); } });
  inter({ id:'wand', x:X.wand, z:Z.mach + 0.16, gear:'espresso', size:[0.12, 0.26, 0.12], lift:0.04, grp:'wand',
    tap() { if (W.steam) return; if (held !== PT || PT.jug.milk < 60 || PT.jug.done) return nope(); startSteam(); },
    hold() { return !!W.steam && W.steam.valve; }, holdTick() { W.steam.stretch = true; }, holdEnd() { if (W.steam) W.steam.stretch = false; } });
  inter({ id:'knob', x:X.wand - 0.02, z:Z.mach + 0.21, gear:'espresso', size:[0.08, 0.08, 0.06], lift:0.31, grp:'wand', tap() { const st = W.steam; if (!st) return nope(); if (st.valve) { st.valve = false; endSteam(); unfocus(); } else { st.valve = true; sfx('click'); } } });
  });
  station('tester', buildTester); station('guide', buildGuide);
  station('pitcher', () => {
  const jg = mkJug(0.043, 0.11, MT.steel); PT = tool('pitcher', jg.g, X.pitcher, TOP, Z.pitcher, { jug: jugState(), rate:42, surf:jg.surf, jh:0.11, max:350, spout:V(-0.06, 0.105, 0), tilt:1.05 }); gadd('espresso', jg.g);
  thermo = { c:document.createElement('canvas'), last:-1 }; thermo.c.width = thermo.c.height = 128; thermo.tex = new T.CanvasTexture(thermo.c); thermo.tex.encoding = T.sRGBEncoding;
  const th = new T.Group(); th.add(cyl(0.021, 0.021, 0.006, MT.chrome, 24), put(mesh(new T.CircleGeometry(0.019, 28), screenMat(thermo.tex)), 0, 0.0035, 0, new T.Group())); th.children[1].rotation.x = -Math.PI / 2; th.children[1].position.y = 0.0035; th.position.set(0.02, 0.118, 0.036); th.rotation.x = 0.5; PT.mesh.add(th, put(cyl(0.0015, 0.0015, 0.1, MT.chrome, 6), 0.02, 0.066, 0.03, new T.Group()));
  jugInter(PT, 'pitcher', 'espresso', X.pitcher, Z.pitcher);
  });
}

/* ---------- station logic ---------- */
function jarLook() { const n = Math.min(tipJar.coins.length, Math.round(S.jar / 0.12)); tipJar.coins.forEach((c, i) => { c.visible = i < n; }); tipJar.notes.forEach((m, i) => { m.visible = S.jar >= (i + 1) * 2.5; }); }
function tossTip(c, tip) { // coins arc from the customer into the jar
  S.jar += tip; const n = Math.min(tipJar.fly.length, Math.max(1, Math.ceil(tip / 0.2))), p = c.rig.root.position;
  for (let i = 0; i < n; i++) { const f = tipJar.fly[i]; f.t = 0; f.d = i * 0.09; f.from.set(p.x + 0.12, 1.12, p.z + 0.28); }
  save(); posDraw();
}
function jugReset(J) { J.milk = 0; J.temp = 5; J.foam = 0; J.coarse = 0; J.done = false; J.running = false; }
function pressReset() { Object.assign(FP, { grounds:0, grind:0, water:0, wtemp:0, t:0, steeping:false, plunged:false, ml:0, temp:0, r:null, p:null, pl:0 }); }
function plunge() { FP.plunged = true; FP.p = { grind:FP.grind, dose:FP.grounds, water:FP.water, temp:FP.wtemp, time:FP.t, bean:FP.bean }; FP.r = fpResult(FP.p, dayShift() * 3); FP.ml = Math.max(0, FP.water - 2 * FP.grounds); FP.temp = FP.wtemp - 8; sfx('put'); }
function puckChannel() { let c = rnd(0.02, 0.06) + 0.16 * clumpMean() + Math.max(0, (PF.tilt || 0) - 0.03) * 1.2; if (PF.tamp < 10) c += (10 - PF.tamp) * 0.05; if (PF.dose > 20) c += (PF.dose - 20) * 0.12; if (PF.dose < 16) c += (16 - PF.dose) * 0.08; return c; }
function pfLook(press) {
  pfPuck.visible = PF.dose > 0.3; if (!pfPuck.visible) return bedLook(0); const k = PF.tamp != null || PF.spent ? 1 : (press || 0), f = clamp(PF.dose / 18, 0.2, 1.3);
  pfPuck.scale.y = f * (1.7 - 0.7 * k); pfPuck.position.y = 0.012 + 0.006 * pfPuck.scale.y; pfPuck.material = PF.spent ? MT.rubber : (groundsMat || MT.instant); bedLook(k);
}
function startShot() { const c = TRAY.cup; E.p = { grind:PF.grind, dose:PF.dose, pressure:9, channel:Math.min(0.6, PF.chBase), tamp:PF.tamp, bean:PF.bean, clump:clumpMean(), tilt:PF.tilt || 0 }; E.flow = semiFlow(E.p, dayShift()); E.pump = true; E.t = 0; E.mass = 0; if (!c.brew) c.brew = { type:'esp', ml:0, r:null, p:E.p }; sfx('click'); }
function stopShot() {
  if (!E.pump) return; E.pump = false; const c = TRAY.cup, p = E.p;
  if (c && E.t > 5) { const drip = Math.min(E.flow * 1.2, c.cap - cupVol(c)); c.brew.ml += drip; E.mass += drip; cupLook(c); }
  p.yield = E.mass; p.time = E.t; p.tempActual = 93; if (c && c.brew) { c.brew.p = p; c.brew.r = shotResult(p); } PF.spent = true; pfLook(); sfx('click');
}
function startSteam() { W.steam = { valve:false, since:99, stretch:false }; W.act = { e:PT, pos:V(X.wand + 0.021 - 0.0, TOP + 0.012, Z.mach + 0.17), rz:0 }; setFocus('wand', V(X.wand + 0.02, TOP + 0.4, Z.mach + 0.52), V(X.wand, TOP + 0.16, Z.mach + 0.12)); }
function endSteam() { const st = W.steam; if (!st) return; const J = PT.jug; if (st.used) { if (J.foam > 0.03 && st.since < 5) J.coarse += (5 - st.since) / 5 * 0.3; J.done = true; } W.steam = null; W.act = null; }
function drawThermo(t) {
  const v = Math.round(t); if (v === thermo.last) return; thermo.last = v; const g = thermo.c.getContext('2d'), a0 = Math.PI * 0.75, span = Math.PI * 1.5, ang = x => a0 + clamp(x, 0, 100) / 100 * span;
  g.fillStyle = '#f7f4ec'; g.fillRect(0, 0, 128, 128); g.lineWidth = 12; g.strokeStyle = '#3f9467'; g.beginPath(); g.arc(64, 64, 46, ang(55), ang(65)); g.stroke(); g.strokeStyle = '#c5392a'; g.beginPath(); g.arc(64, 64, 46, ang(70), ang(100)); g.stroke();
  g.strokeStyle = '#111'; g.lineWidth = 2; for (let i = 0; i <= 10; i++) { const a = ang(i * 10); g.beginPath(); g.moveTo(64 + Math.cos(a) * 52, 64 + Math.sin(a) * 52); g.lineTo(64 + Math.cos(a) * 60, 64 + Math.sin(a) * 60); g.stroke(); }
  g.lineWidth = 5; g.lineCap = 'round'; const a = ang(t); g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + Math.cos(a) * 48, 64 + Math.sin(a) * 48); g.stroke(); g.fillStyle = '#111'; g.beginPath(); g.arc(64, 64, 7, 0, 6.3); g.fill(); thermo.tex.needsUpdate = true;
}
function stockLook() {
  const fill = (m, f) => { m.scale.y = clamp(f, 0.03, 1); m.position.y = 0.008 + 0.046 * m.scale.y; };
  fill(JAR.fill, S.stock.instant / 100); fill(SUGAR.fill, S.stock.sugar / 250);
  stackCups.forEach((c, i) => { c.visible = i < S.stock.cups; }); smallCups.forEach((c, i) => { c.visible = i < S.stock.small; });
  hopperBeans.scale.setScalar(clamp(0.2 + EG.beans / 60, 0.2, 0.8)); hopperBeans.visible = EG.beans > 0.2; beanLook();
}
function applyGear() { jarLook(); for (const g in GEARGRP) GEARGRP[g].forEach(m => { m.visible = own(g); }); for (const g in NOGEAR) NOGEAR[g].forEach(m => { m.visible = !own(g); }); stockLook(); pfLook(); beanLook(); testDraw(); }
const _s = new T.Vector3();
function updateStations(dt) {
  if (S.play) for (const k in PLAYSTOCK) S.stock[k] = PLAYSTOCK[k];
  for (const e of BAGS) e.mesh.visible = own('beans') && (beanHave(e.bean) >= 0.1 || held === e || !!e.rest); // an empty bag is gone from the tray
  guard('tester', testTick); guard('checklist', guideTick, dt); guard('prep', updatePrep, dt);
  // kettle
  if (K.on && held !== K) { const target = own('kettle2') ? S.ktemp : 100; K.temp += (S.realtime ? 526 : 3200) / Math.max(K.water, 150) * dt; W.snd.boil = K.temp > 50; if (K.temp >= target) { K.temp = target; if (!own('kettle2')) { K.on = false; sfx('click'); } } }
  else K.temp -= (K.temp - 22) * dt / (S.realtime ? 900 : 95);
  kLed.material = K.on ? MT.ledOn : MT.led; kLevel.scale.y = clamp(K.water / 1000, 0.02, 1); kLevel.position.y = 0.038 + 0.047 * kLevel.scale.y;
  if (own('kettle2')) kLcd.set3((K.water > 20 ? Math.round(K.temp) : '--') + '°C', '–', (K.on ? 'ON ' : 'OFF ') + S.ktemp + '°', '+');
  if (K.temp > 72 && K.water > 20) { K.mesh.localToWorld(_s.copy(K.spout)); steam(_s.x, _s.y + 0.01, _s.z, (K.temp - 70) * 0.7, dt, 0.05); }
  // frother
  let J = FR.jug;
  if (J.running) { J.temp += ACC(2) * 393 / Math.max(J.milk, 80) * dt; J.foam = Math.min(0.5, J.foam + ACC(2) * 0.055 * dt); W.snd.steam = true; if (J.temp >= J.stopAt) { J.running = false; J.done = true; sfx('bell'); } } else if (J.milk > 0) J.temp -= (J.temp - 22) * dt / 300;
  fLed.material = J.running ? MT.ledOn : MT.led;
  for (const e of [FR, PT]) { const j = e.jug; e.surf.visible = j.milk > 1; if (j.milk > 1) e.surf.position.y = 0.014 + (e.jh - 0.022) * clamp(j.milk * (1 + j.foam) / (e.max * 1.45), 0.04, 1); if (j.temp > 50 && j.milk > 1 && e !== held) steam(e.mesh.position.x, e.mesh.position.y + e.jh, e.mesh.position.z, 5, dt, 0.035); }
  // steam wand
  if (W.steam) { const st = W.steam; J = PT.jug; W.act.pos.y = TOP + (st.stretch ? -0.012 : 0.012);
    if (st.valve) { J.temp = Math.min(99, J.temp + ACC(2) * 393 / J.milk * dt); st.used = true; W.snd.steam = true; steam(X.wand + 0.021, TOP + 0.1, Z.mach + 0.17, 14, dt, 0.03);
      if (st.stretch) { J.foam += ACC(2) * 0.05 * dt; if (J.temp > 40) J.coarse += ACC(2) * 0.06 * dt; st.since = 0; W.snd.pour = true; } else st.since += dt * ACC(2);
      if (J.temp >= 99) { st.valve = false; endSteam(); unfocus(); } } }
  else if (PT.jug.milk > 0) PT.jug.temp -= (PT.jug.temp - 22) * dt / 300;
  drawThermo(PT.jug.milk > 1 ? PT.jug.temp : 20); knob.rotation.z = lerp(knob.rotation.z, W.steam && W.steam.valve ? 1.6 : 0, 0.2);
  // press
  if (FP.steeping && !FP.plunged && !(FP.pl > 0.02)) FP.t += dt * ACC(12); // the clock stops once you start to press if (FP.plunged) FP.temp -= (FP.temp - 22) * dt / 320;
  const lv = FP.plunged ? FP.ml : FP.water; fpWater.visible = lv > 2; if (lv > 2) { const hh = 0.148 * clamp(lv / 420, 0.03, 1); fpWater.scale.y = hh; fpWater.position.y = 0.016 + hh / 2; fpWater.material.color.setHex(FP.t > 20 || FP.plunged ? 0x2a1408 : 0x6b3a17); }
  fpGrounds.visible = FP.grounds > 0 && lv <= 2; fpPlunger.position.y = lerp(fpPlunger.position.y, lerp(0.16, 0.02, FP.plunged ? 1 : (FP.pl || 0)), 0.3);
  if (FP.water > 20 && FP.wtemp > 60 && held !== FP) steam(FP.mesh.position.x, FP.mesh.position.y + 0.18, FP.mesh.position.z, 4, dt, 0.035);
  hgDial.set3('', '‹', String(S.hclicks), '›');
  // espresso
  if (E.pump) { const c = TRAY.cup, s = dt * ACC(3); E.t += s; W.snd.pump = true;
    if (c && E.t > 5) { const room = c.cap - cupVol(c), dm = Math.min(E.flow * s * (1 + rnd(-0.06, 0.06)), room); if (dm > 0) { cupHeat(c, dm, 88); c.brew.ml += dm; E.mass += dm; cupLook(c); const sc = c.small ? 0.62 : 1; for (const k of [-1, 1]) pourFx(V(X.group + k * 0.012, TOP + 0.186, Z.mach + 0.06), V(X.group + k * 0.006, TOP + 0.07 + (0.012 + clamp(cupVol(c) / c.cap, 0, 1) * 0.097) * sc, Z.mach + 0.06), 0x4a2a12, 0.0016); } if (room <= 0.5) stopShot(); }
    if (E.t >= 60) stopShot(); }
  needle.rotation.z = lerp(needle.rotation.z, 2.356 - (E.pump ? Math.min(1, E.t / 4) * 9 / 16 * 4.712 : 0), 0.12); brewLamp.material.color.setHex(E.pump ? 0xffc04a : 0x5a3c10);
  if (own('espresso')) { const top = EG.beans > 0.04 ? 'HOPPER ' + EG.beans.toFixed(1) + ' g' : PF.dose > 0.04 && !PF.spent ? 'GROUND ' + PF.dose.toFixed(1) + ' g' : 'ADD BEANS';
    egLcd.custom(top + '|' + S.edose + '|' + S.egrind, (g, w, h) => { const f = px => `500 ${px}px 'DM Mono', 'Courier New', monospace`; g.textAlign = 'center'; g.font = f(27); g.fillText(top, w / 2, 30); g.globalAlpha = 0.35; g.fillRect(10, 56, w - 20, 2); g.globalAlpha = 1;
      g.font = f(25); g.fillText('STOP AT ' + S.edose.toFixed(1), w / 2, 86); g.fillText('GRIND ' + S.egrind, w / 2, 136); g.font = `700 44px 'DM Mono', monospace`; for (const y of [84, 134]) { g.fillText('‹', 20, y); g.fillText('›', w - 20, y); } }); }
  // scales
  for (const sc of SCALES) { const w = sc.weight() - sc.tare, tm = sc.timer ? sc.timer() : '', txt = (Math.abs(w) < 0.05 ? '0.0' : w.toFixed(1)) + ' g';
    if (!sc.dose) { sc.lcd.set(txt, tm || 'TARE'); continue; } const tg = sc.dose.get().toFixed(1);
    sc.lcd.custom(txt + '|' + tg, (g, w2, h) => { g.textAlign = 'right'; g.font = `500 ${h * 0.5}px 'DM Mono', 'Courier New', monospace`; g.fillText(txt, w2 - 10, h * 0.3); g.textAlign = 'center'; g.font = `500 ${h * 0.24}px 'DM Mono', monospace`; g.fillText('STOP AT ' + tg, w2 / 2, h * 0.78); g.font = `700 ${h * 0.4}px 'DM Mono', monospace`; g.fillText('‹', 20, h * 0.76); g.fillText('›', w2 - 20, h * 0.76); }); }
  // cups: cooling, steam, served cups leave with the customer
  for (let i = CUPS.length - 1; i >= 0; i--) { const c = CUPS[i]; if (c.trash == null) continue; c.trash -= dt; if (c.trash < 0.34 && c.rest.y > TOP + 0.1) { c.rest = V(c.binAt.x, TOP + 0.03, c.binAt.z); } if (c.trash <= 0) { removeCup(c); sfx('put'); } }
  for (const c of CUPS) { if (cupVol(c) > 1) { c.temp -= (c.temp - 22) * dt / (S.realtime ? 1500 : 260); if (c.temp > 55) { c.mesh.getWorldPosition(_s); steam(_s.x, _s.y + (c.small ? 0.07 : 0.115), _s.z, (c.temp - 45) * 0.14, dt, 0.03); } } }
  for (const f of tipJar.fly) { if (f.t > f.d + 0.55) { if (f.m.visible) { f.m.visible = false; beep(2600 + Math.random() * 900, 0.09, 'triangle', 0.05); jarLook(); } continue; } f.t += dt; const k = clamp((f.t - f.d) / 0.55, 0, 1); f.m.visible = k > 0;
    f.m.position.set(lerp(f.from.x, TIPJAR.x, k), lerp(f.from.y, TOP + 0.13, k) + Math.sin(k * Math.PI) * 0.16, lerp(f.from.z, TIPJAR.z, k)); f.m.rotation.set(k * 9, 0, k * 6); }
  // teaspoon animation
  if (spoon.t < 0.7 && spoon.to && held) {
    spoon.t += dt; const k = spoon.t / 0.7, a = held.mesh.position, c = spoon.to.mesh.position, e = clamp((k - 0.2) / 0.5, 0, 1), up = Math.sin(e * Math.PI) * 0.06;
    spoon.g.visible = true; spoon.g.position.set(lerp(a.x, c.x, e), lerp(a.y + 0.15, c.y + 0.16, e) + up + (k < 0.2 ? -0.05 * (1 - k / 0.2) : 0), lerp(a.z, c.z, e)); spoon.g.rotation.set(0, 0.6, k > 0.75 ? (k - 0.75) * 9 : 0); spoon.load.visible = k < 0.8;
    if (k > 0.78 && !spoon.dumped) { spoon.dumped = true; for (const gp of grains) { gp.m.visible = true; gp.life = 0.5; gp.m.position.copy(spoon.g.position); gp.v.set(rnd(-0.05, 0.05), -0.2, rnd(-0.05, 0.05)); } }
    if (spoon.t >= 0.7) { spoon.g.visible = false; spoon.dumped = false; }
  } else if (spoon.g.visible) { spoon.g.visible = false; spoon.dumped = false; }
  for (const gp of grains) if (gp.life > 0) { gp.life -= dt; gp.v.y -= 2.5 * dt; gp.m.position.addScaledVector(gp.v, dt); if (gp.life <= 0) gp.m.visible = false; }
}

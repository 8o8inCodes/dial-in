/* ===== Shop: where everything stands on the bar, layout edit mode, colour themes, playground ===== */
const X = {}, Z = {}, PRN = { x:0, z:0 }, TIPJAR = { x:0, z:0 }, BIN = { x:0, z:0 };
const BAR = { x1:-3.8, x2:3.8, z1:-0.93, z2:0.05 };
// id, name, default x, default z, footprint [x1, x2, z1, z2] around that origin, grab height, gear it belongs to, lock
const STN = [
  ['sink', 'Sink', -2.55, WZ, [-0.22, 0.22, -0.27, 0.18], 0, null, 'fixed'],
  ['kettle', 'Kettle', -2.02, WZ, [-0.15, 0.14, -0.11, 0.21], 0.24],
  ['caddy', 'Coffee and sugar', -1.65, WZ, [-0.17, 0.17, -0.08, 0.08], 0.17],
  ['cups', 'Cups', -1.3, WZ, [-0.06, 0.06, -0.06, 0.06], 0.26],
  ['mat1', 'Scale', -0.98, WZ, [-0.105, 0.105, -0.1, 0.19], 0.07],
  ['mat2', 'Scale', -0.64, WZ, [-0.105, 0.105, -0.1, 0.19], 0.07],
  ['milk', 'Milk', -0.3, WZ, [-0.135, 0.135, -0.105, 0.105], 0.27],
  ['pos', 'Tablet', 0.1, WZ - 0.12, [-0.13, 0.13, -0.12, 0.09], 0.36],
  ['frother', 'Milk frother', 0.44, WZ, [-0.085, 0.105, -0.08, 0.1], 0.17, 'frother'],
  ['beans', 'Bean bags', 0.703, WZ, [-0.15, 0.15, -0.045, 0.045], 0.14, 'beans'],
  ['hg', 'Hand grinder', 0.94, WZ, [-0.08, 0.08, -0.08, 0.17], 0.26, 'press'],
  ['fp', 'French press', 1.27, WZ, [-0.09, 0.105, -0.09, 0.19], 0.24, 'press'],
  ['small', 'Small cups', 1.58, WZ, [-0.045, 0.045, -0.045, 0.045], 0.18, 'espresso'],
  ['eg', 'Espresso grinder', 1.88, WZ, [-0.09, 0.09, -0.17, 0.11], 0.42, 'espresso'],
  ['tamp', 'Tamping mat', 2.17, WZ, [-0.09, 0.09, -0.035, 0.115], 0.1, 'espresso'],
  ['knock', 'Knock box', 2.4, WZ, [-0.08, 0.08, -0.07, 0.11], 0.1, 'espresso'],
  ['mach', 'Espresso machine', 2.92, WZ, [-0.32, 0.32, -0.36, 0.22], 0.46, 'espresso'],
  ['pitcher', 'Milk pitcher', 3.42, WZ, [-0.07, 0.09, -0.055, 0.055], 0.13, 'espresso'],
  ['serve0', 'Pickup 1', -1.9, SZ, [-0.25, 0.27, -0.1, 0.1], 0.08, null, 'z'],
  ['serve1', 'Pickup 2', -0.45, SZ, [-0.25, 0.27, -0.1, 0.1], 0.08, null, 'z'],
  ['serve2', 'Pickup 3', 1.05, SZ, [-0.25, 0.27, -0.1, 0.1], 0.08, null, 'z'],
  ['tickets', 'Ticket printer', -1.5, -0.8, [-0.08, 0.8, -0.09, 0.08], 0.3],
  ['bin', 'Bin', -0.81, -0.6, [-0.09, 0.09, -0.09, 0.09], 0.21],
  ['tipjar', 'Tip jar', 0.42, -0.8, [-0.065, 0.065, -0.065, 0.065], 0.15],
  ['tester', 'Coffee tester', -3.25, WZ, [-0.19, 0.2, -0.13, 0.1], 0.4, 'tester'],
  ['guide', 'Recipe checklist', 0.645, -0.8, [-0.14, 0.14, -0.12, 0.085], 0.44, 'tester'],
].map(a => ({ id:a[0], name:a[1], x0:a[2], z0:a[3], f:a[4], h:a[5], gear:a[6] || null, lock:a[7] || null, x:a[2], z:a[3], objs:[], tape:null }));
const ST = {}; STN.forEach(s => { ST[s.id] = s; });
const clampSt = (s, x, z) => ({ x: clamp(x, BAR.x1 - s.f[0], BAR.x2 - s.f[1]), z: clamp(z, BAR.z1 - s.f[2], BAR.z2 - s.f[3]) });
const hiddenSt = s => s.gear === 'tester' && !S.play; // the tester only exists in the playground
function blocker(s, x, z) { // the station this one would sit on at x, z
  for (const o of STN) if (o !== s && !hiddenSt(o) && x + s.f[0] < o.x + o.f[1] - 1e-4 && x + s.f[1] > o.x + o.f[0] + 1e-4 && z + s.f[2] < o.z + o.f[3] - 1e-4 && z + s.f[3] > o.z + o.f[2] + 1e-4) return o;
  return null;
}
function applyLayout() {
  for (const s of STN) {
    const l = S.layout[s.id]; s.x = s.x0; s.z = s.z0;
    if (l && s.lock !== 'fixed' && isFinite(l.x) && isFinite(l.z)) { const c = clampSt(s, l.x, s.lock === 'z' ? s.z0 : l.z); s.x = c.x; s.z = c.z; }
    X[s.id] = s.x; Z[s.id] = s.z;
  }
  // a station whose spot is taken (the tester, after the bar was rearranged in the shop) moves to the nearest free patch
  const rank = s => s.gear === 'tester' ? 0 : S.layout[s.id] ? 2 : 1; // whatever you placed yourself stays put
  for (const s of STN.slice().sort((a, b) => rank(a) - rank(b))) { if (s.lock === 'fixed' || hiddenSt(s) || !blocker(s, s.x, s.z)) continue; let best = null;
    for (const z of [s.z, s.z0, -0.2, -0.55, -0.75]) for (let x = BAR.x1; x <= BAR.x2; x += 0.05) { const c = clampSt(s, x, s.lock === 'z' ? s.z0 : z); if (!blocker(s, c.x, c.z)) { const d = Math.abs(c.x - s.x) + Math.abs(c.z - s.z) * 10; if (!best || d < best.d) best = { x: c.x, z: c.z, d }; } }
    if (best) { s.x = best.x; s.z = best.z; X[s.id] = s.x; Z[s.id] = s.z; } }
  X.jar = X.caddy - 0.09; X.sugar = X.caddy + 0.09; Z.jar = Z.sugar = Z.caddy; X.group = X.mach - 0.12; X.wand = X.mach + 0.24;
  PRN.x = X.tickets; PRN.z = Z.tickets; TIPJAR.x = X.tipjar; TIPJAR.z = Z.tipjar; BIN.x = X.bin; BIN.z = Z.bin; for (let i = 0; i < 3; i++) SPOTX[i] = X['serve' + i];
}
let CUR_ST = null, barMark = 0, redrawMark = 0;
function station(id, fn) { const s = ST[id], a = scene.children.length; CUR_ST = id; fn(); CUR_ST = null; s.objs = scene.children.slice(a); }

/* ---------- empty the bar, tear it down, build it again ---------- */
function resetWorld() {
  endHold(); held = null; W.act = null; W.steam = null; for (const e of MOVS) if (e.freeI) { dropInter(e.freeI); e.freeI = null; e.rest = null; }
  for (const c of CUPS.slice()) removeCup(c); for (const t of TICKETS.slice()) dropTicket(t.order);
  K.water = 0; K.temp = 20; K.on = false; K.lid.visible = true; jugReset(FR.jug); jugReset(PT.jug); pressReset(); HG.beans = 0; HG.grounds = 0; EG.beans = 0; EG.bean = null; PREP.aim = null;
  Object.assign(PF, { dose:0, grind:0, tamp:null, chBase:0, spent:false, force:0, cl:null, seed:null, tilt:0, tiltS:0, mound:1, docked:false, rest:null }); PREP.tool = null; Object.assign(E, { pump:false, t:0, mass:0, flow:0, p:null });
  TEST.res = null; TEST.sig = ''; SCALES.forEach(s => { s.tare = 0; }); hgCrank.visible = true; fpPlunger.visible = true; pfLook();
}
function clearBar() {
  const keep = new Set(Object.values(MT)); keep.add(HITMAT); keep.add(TICKET_HIT);
  for (const o of scene.children.slice(barMark)) {
    scene.remove(o);
    o.traverse(c => { if (c.geometry) c.geometry.dispose(); const ms = c.material ? (Array.isArray(c.material) ? c.material : [c.material]) : []; for (const m of ms) if (!keep.has(m)) { if (m.map) m.map.dispose(); m.dispose(); } });
  }
  INTERS.length = 0; HITS.length = 0; MOVS.length = 0; SCALES.length = 0; CUPS.length = 0; SLOTS.length = 0; RAIL.length = 0; TICKETS.length = 0; EDIT_HITS.length = 0; REDRAW.length = redrawMark;
  for (const k in TSPOT) delete TSPOT[k]; STN.forEach(s => { s.objs = []; s.tape = null; });
}
function buildBar() { applyLayout(); buildStations(); buildPOS(); buildEdit(); applyGear(); }
function rebuildBar() { resetWorld(); clearBar(); buildBar(); posDraw(); updateMovables(1); }

/* ---------- layout edit mode: tape outlines on the counter, drag a thing to move it ---------- */
const EDIT_HITS = [], TAPE = { idle:0xefe4c8, drag:0xf0b33a, bad:0xd8402c };
function buildEdit() {
  EDIT_HITS.length = 0; if (!W.edit.on) return;
  for (const s of STN) {
    if (s.lock === 'fixed' || hiddenSt(s)) continue;
    const w = s.f[1] - s.f[0], d = s.f[3] - s.f[2], cx = (s.f[0] + s.f[1]) / 2, cz = (s.f[2] + s.f[3]) / 2, owned = !s.gear || own(s.gear), t = 0.014, hh = owned ? s.h : 0.03;
    const g = grp(s.x, TOP, s.z), m = new T.MeshBasicMaterial({ color: TAPE.idle }); s.tape = m.color;
    for (const r of [[w, t, 0, -d / 2 + t / 2], [w, t, 0, d / 2 - t / 2], [t, d, -w / 2 + t / 2, 0], [t, d, w / 2 - t / 2, 0]]) put(box(r[0], 0.0012, r[1], m), cx + r[2], 0.0018, cz + r[3], g);
    if (!owned) { // gear not bought yet: a taped-off patch with its name on it
      const tex = canvasTex(256, Math.max(48, Math.round(256 * d / w)), (c, cw, ch) => { c.fillStyle = '#e9dfc6'; c.fillRect(0, 0, cw, ch); c.fillStyle = '#13201e'; c.textAlign = 'center'; c.textBaseline = 'middle'; const fs = Math.min(34, ch * 0.24); c.font = `700 ${fs}px 'Familjen Grotesk', 'Trebuchet MS', sans-serif`; const ws = s.name.split(' '), half = Math.ceil(ws.length / 2), l1 = ws.slice(0, half).join(' '), l2 = ws.slice(half).join(' '); c.fillText(l1, cw / 2, ch / 2 - (l2 ? fs * 0.95 : fs * 0.4)); if (l2) c.fillText(l2, cw / 2, ch / 2 + fs * 0.1); c.font = `500 ${fs * 0.62}px 'DM Mono', monospace`; c.fillText('not bought', cw / 2, ch / 2 + fs * (l2 ? 1.15 : 0.75)); });
      const pl = mesh(new T.PlaneGeometry(w - 2 * t, d - 2 * t), std({ map: tex, roughness: 0.85 })); pl.rotation.x = -Math.PI / 2; put(pl, cx, 0.0012, cz, g); pl.receiveShadow = true;
    }
    const hb = mesh(new T.BoxGeometry(w, hh, d), HITMAT); put(hb, cx, hh / 2, cz, g); hb.userData.st = s; EDIT_HITS.push(hb); s.objs.push(g);
  }
}
function pickEdit(cx, cy) {
  ndc.set(cx / window.innerWidth * 2 - 1, -(cy / window.innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
  const h = ray.intersectObjects(EDIT_HITS, false)[0]; return h ? { st: h.object.userData.st, pt: h.point } : null;
}
const _pl2 = new T.Plane(new T.Vector3(0, 1, 0), 0);
function dragStart(p) {
  const s = p.st; W.edit.drag = p; s.base = s.objs.map(o => o.position.clone()); s.movs = MOVS.filter(e => s.objs.indexOf(e.mesh) >= 0); s.homes = s.movs.map(e => e.home.clone());
  p.nx = s.x; p.nz = s.z; p.bad = false; s.tape.setHex(TAPE.drag); sfx('pick');
}
function dragMove(p) {
  const s = p.st; ndc.set(p.x / window.innerWidth * 2 - 1, -(p.y / window.innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera); _pl2.constant = -p.py;
  if (!ray.ray.intersectPlane(_pl2, _hp)) return;
  const c = clampSt(s, Math.round((_hp.x - p.ox) * 100) / 100, s.lock === 'z' ? s.z0 : Math.round((_hp.z - p.oz) * 100) / 100), dx = c.x - s.x, dz = c.z - s.z; p.nx = c.x; p.nz = c.z;
  s.objs.forEach((o, i) => o.position.set(s.base[i].x + dx, s.base[i].y, s.base[i].z + dz)); s.movs.forEach((e, i) => e.home.set(s.homes[i].x + dx, s.homes[i].y, s.homes[i].z + dz));
  const b = blocker(s, c.x, c.z); p.bad = !!b; s.tape.setHex(b ? TAPE.bad : TAPE.drag);
  if (W.edit.blk && W.edit.blk !== b) W.edit.blk.tape.setHex(TAPE.idle); W.edit.blk = b && b.tape ? b : null; if (W.edit.blk) b.tape.setHex(TAPE.bad);
}
function dragEnd(p, cancel) {
  const s = p.st; W.edit.drag = null; if (W.edit.blk) { W.edit.blk.tape.setHex(TAPE.idle); W.edit.blk = null; }
  if (!cancel && !p.bad && (p.nx !== s.x || p.nz !== s.z)) { S.layout[s.id] = { x:Math.round(p.nx * 1000) / 1000, z:Math.round(p.nz * 1000) / 1000 }; save(); sfx('put'); return rebuildBar(); }
  s.objs.forEach((o, i) => o.position.copy(s.base[i])); s.movs.forEach((e, i) => e.home.copy(s.homes[i])); s.tape.setHex(TAPE.idle); if (p.bad && !cancel) nope();
}
function editFrame(dt) { // dragging near a screen edge walks you along the bar
  const p = W.edit.drag; if (!p) return; const u = p.x / window.innerWidth, pan = u < 0.1 ? -1 : u > 0.9 ? 1 : 0; if (!pan) return;
  P.x = clamp(P.x + pan * 1.5 * dt, -3.55, 3.55); camera.position.x = P.x; camera.updateMatrixWorld(); dragMove(p);
}
const shopIdle = () => W.phase === 'closed' && !CUSTS.length;
function enterEdit() { if (!shopIdle()) return nope(); W.edit.on = true; unfocus(); rebuildBar(); }
function exitEdit() { W.edit.on = false; W.edit.drag = null; unfocus(); rebuildBar(); }
function resetLayout() { S.layout = {}; save(); unfocus(); rebuildBar(); }

/* ---------- playground: its own save, every machine unlocked, stock that never runs out ---------- */
function switchMode(play) {
  if (!shopIdle() || W.edit.on) return nope();
  save(); const keep = {}; PREFS.forEach(k => { keep[k] = S[k]; });
  adopt(readKey(play ? PLAY_KEY : SAVE_KEY), play); Object.assign(S, keep); save();
  rebuildBar(); sfx('bell');
}
function hardReset() {
  try { [SAVE_KEY, PLAY_KEY, PREF_KEY].forEach(k => localStorage.removeItem(k)); } catch (e) { /* storage unavailable */ }
  for (const c of CUSTS) scene.remove(c.rig.root); CUSTS.length = 0; W.phase = 'closed'; W.toSpawn = 0; W.stats = null; W.edit.on = false; W.edit.drag = null;
  const keep = { sound:S.sound, quality:S.quality }; adopt(null, false); Object.assign(S, keep); save();
  POS.confirm = false; applyTheme(); unfocus(); rebuildBar(); openSign.set(false);
}

/* ---------- colour themes ---------- */
const SWATCH = {
  wall:  [['Pine', '#133632'], ['Ink', '#151c2e'], ['Plum', '#36203a'], ['Brick', '#6e2f22'], ['Olive', '#3f4322'], ['Slate', '#39434a'], ['Teal', '#1d5a63'], ['Rose', '#a9676a'], ['Sand', '#b8a482'], ['Chalk', '#d6d1c4']],
  tile:  [['Pine', '#17403d'], ['Navy', '#1b2b4d'], ['Plum', '#4a2748'], ['Brick', '#8a3a26'], ['Mustard', '#b88a1f'], ['Sage', '#74906f'], ['Teal', '#1f6f78'], ['Blush', '#c98d86'], ['White', '#e4e0d5'], ['Black', '#17191b']],
  floor: [['Cream', '#e7dfcc', '#d9cfb6'], ['Checker', '#e9e4d8', '#2a2c2e'], ['Terracotta', '#b9694a', '#a85a3e'], ['Slate', '#5b6468', '#4e575b'], ['Sage', '#c9d2bf', '#aebaa3'], ['Blush', '#e8cfc6', '#d9b9ae'], ['Concrete', '#b8b6b0', '#aeaca6'], ['Navy check', '#e4e0d5', '#27365a']],
  wood:  [['Walnut', '#8b5a35', '#4f2f18', '#b98452', '#4a2c18'], ['Oak', '#b48a55', '#7a5630', '#d8b47e', '#6b4a28'], ['Maple', '#d9bd8c', '#a88a5a', '#efdcb4', '#8a6a40'], ['Cherry', '#8a3f2a', '#4f1e12', '#b5644a', '#4a1f14'],
          ['Teak', '#a06a2c', '#5e3a12', '#c8924e', '#553413'], ['Ash', '#b9b2a6', '#847d72', '#d8d2c8', '#5e584f'], ['Ebony', '#2e2622', '#141010', '#4a3f38', '#1a1412']],
  accent:[['Red', '#c5392a'], ['Amber', '#e9ab33'], ['Orange', '#e3742b'], ['Pink', '#e26d9a'], ['Violet', '#7a4fc0'], ['Cobalt', '#2a56b0'], ['Mint', '#5fc7a2'], ['Lime', '#9ac23c'], ['White', '#efece4'], ['Black', '#1a1b1d']],
};
const SURF = [['wall', 'Walls'], ['tile', 'Bar tiles'], ['floor', 'Floor'], ['wood', 'Wood'], ['accent', 'Accent']];
const PRESETS = [['House', [0, 0, 0, 0, 0]], ['Midnight', [1, 1, 3, 6, 1]], ['Bakery', [8, 7, 5, 2, 3]], ['Nordic', [9, 8, 6, 5, 5]], ['Diner', [9, 9, 1, 3, 0]], ['Jungle', [4, 5, 4, 4, 7]]];
const swatch = k => SWATCH[k][clamp(S.theme[k] | 0, 0, SWATCH[k].length - 1)];
const NEON = { fill:'#ff6a4a', line:'#ffd9c8', glow:'#ff4a2a' }, _tc = new T.Color(), _hsl = {};
function applyTheme() {
  const wall = swatch('wall')[1], fl = swatch('floor'), wd = swatch('wood'), ac = swatch('accent')[1];
  MT.wall.color.set(wall); MT.wallD.color.set(wall).lerp(_tc.set('#ffffff'), 0.07);
  ROOM.drawTile(swatch('tile')[1]); ROOM.drawFloor(fl[1], fl[2]);
  const wt = MT.wood.map; drawWood(wt.image.getContext('2d'), 512, 512, wd[1], wd[2], wd[3]); wt.needsUpdate = true; MT.woodD.color.set(wd[4]);
  MT.red.color.set(ac);
  _tc.set(ac).getHSL(_hsl); NEON.fill = '#' + _tc.setHSL(_hsl.h, _hsl.s, 0.64).getHexString(); NEON.line = '#' + _tc.setHSL(_hsl.h, _hsl.s, 0.9).getHexString(); NEON.glow = '#' + _tc.setHSL(_hsl.h, _hsl.s, 0.55).getHexString();
  if (openSign) openSign.set(W.phase === 'open');
}
function setTheme(k, i) { S.theme[k] = i; applyTheme(); save(); }
function setPreset(p) { SURF.forEach((s, i) => { S.theme[s[0]] = p[i]; }); applyTheme(); save(); }

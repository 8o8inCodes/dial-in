/* ===== Player, input, interaction framework, focus view, sound ===== */
const PZ = 0.62, EYE = 1.5;
const COARSE = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
const P = { jx:0, jy:0, x:-0.12, z:PZ, yaw:0, pitch: window.innerWidth < window.innerHeight ? -0.36 : -0.3, walk:null, keys:{} };
const INTERS = [], HITS = [], MOVS = [];
const HITMAT = new T.MeshBasicMaterial({ visible:false });
let held = null;
const W = { phase:'closed', hold:null, holdT:0, act:null, snd:{}, t:0, steam:null, cid:0, oid:1, toSpawn:0, spawnT:0, total:0, handled:0, stats:null,
            focus:null, focusLast:null, fk:0, fullWarn:false, fps:60, fpsT:0, qLevel:2, edit:{ on:false, drag:null, blk:null } };

function inter(d) {
  if (d.y == null) d.y = TOP; if (d.z == null) d.z = WZ;
  if (d.mesh) d.hit = d.mesh;
  else { const s = d.size || [0.22, 0.26, 0.22]; d.hit = mesh(new T.BoxGeometry(s[0], s[1], s[2]), HITMAT); d.hit.position.set(d.x, d.y + s[1] / 2 + (d.lift || 0), d.z); scene.add(d.hit); }
  d.hit.userData.inter = d; d.st = CUR_ST; HITS.push(d.hit);
  if (!d.on) d.on = () => !d.gear || own(d.gear);
  INTERS.push(d); return d;
}
function movable(e) { e.mesh.position.copy(e.home); scene.add(e.mesh); shadows(e.mesh); MOVS.push(e); return e; }
function take(e) { if (e.freeI) { dropInter(e.freeI); e.freeI = null; e.rest = null; } held = e; sfx('pick'); if (e.onTake) e.onTake(); }
function putBack() { if (!held || held.kind === 'cup' || held.kind === 'ticket') return nope(); if (W.steam) endSteam(); const e = held; held = null; if (e.onBack) e.onBack(); sfx('put'); }
function nope() { sfx('nope'); W.shake = W.t + 0.25; }
function setFocus(id, pos, tgt) { W.focus = { id, pos, tgt }; W.focusLast = W.focus; P.walk = null; }
function unfocus() { if (!W.focus) return; const id = W.focus.id; W.focus = null; if (id === 'wand' && W.steam) endSteam(); if (id === 'pos') posLeave(); if (id === 'prep') prepLeave(); }

const ray = new T.Raycaster(), ndc = new T.Vector2(), _pl = new T.Plane(new T.Vector3(0, 1, 0), -TOP), _hp = new T.Vector3();
function pickAt(cx, cy) {
  ndc.set(cx / window.innerWidth * 2 - 1, -(cy / window.innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
  for (const h of ray.intersectObjects(HITS, false)) { const d = h.object.userData.inter; if (W.edit.on && d.id !== 'pos') continue; if (d.on() && (!d.live || d.live())) return { d, dist: h.distance, uv: h.uv }; }
  return null;
}
function doTap(h) {
  const d = h.d;
  if (h.dist > REACH && !W.focus) { P.walk = { x: clamp(d.x, -3.5, 3.5), then: () => { if (d.tap) d.tap(h); } }; return; }
  if (d.tap) d.tap(h);
}
function endHold() { const d = W.hold; if (!d) return; W.hold = null; if (d.holdEnd) d.holdEnd(); save(); }

const ptr = {};
canvas.addEventListener('pointerdown', e => {
  audioKick(); try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  const p = { x0:e.clientX, y0:e.clientY, x:e.clientX, y:e.clientY, t0:performance.now(), moved:false, mode:'look' };
  if (W.edit.on && !W.focus) { const h = W.edit.drag ? null : pickEdit(e.clientX, e.clientY); if (h) { p.mode = 'edit'; p.st = h.st; p.py = h.pt.y; p.ox = h.pt.x - h.st.x; p.oz = h.pt.z - h.st.z; } }
  else if (!W.hold) { const h = pickAt(e.clientX, e.clientY);
    if (h && (h.dist <= REACH || W.focus) && h.d.hold && h.d.hold(h)) { p.mode = 'hold'; W.hold = h.d; W.holdT = 0; W.fullWarn = false; if (h.d.holdStart) h.d.holdStart(h); } // a pressed control (display arrow, pour) comes first
    else if (riteLive()) p.mode = 'rite';
    else if (h && h.dist <= REACH && (h.d.id === 'hgcrank' || h.d.id === 'hgrinder') && crankReady()) { p.mode = 'rite'; p.crank = true; } } // grab the grinder handle from where you stand
  ptr[e.pointerId] = p;
});
canvas.addEventListener('pointermove', e => {
  const p = ptr[e.pointerId]; if (!p) return;
  if (p.mode === 'rite') { const dx = e.clientX - p.x, dy = e.clientY - p.y; if (!p.moved && Math.hypot(e.clientX - p.x0, e.clientY - p.y0) > (e.pointerType === 'touch' ? 14 : 6)) p.moved = true; p.x = e.clientX; p.y = e.clientY; if (p.moved) { if (p.crank && !W.focus && crankReady()) hgLean(); guard('gesture', () => riteDrag(p, dx, dy)); } return; }
  if (p.mode === 'edit') { // drag a piece of gear across the counter
    if (!p.moved && Math.hypot(e.clientX - p.x0, e.clientY - p.y0) > (e.pointerType === 'touch' ? 10 : 6)) { p.moved = true; dragStart(p); }
    p.x = e.clientX; p.y = e.clientY; if (p.moved) dragMove(p); return;
  }
  if (p.mode === 'look') {
    if (!p.moved && Math.hypot(e.clientX - p.x0, e.clientY - p.y0) > (e.pointerType === 'touch' ? 12 : 7)) { p.moved = true; if (W.focus && W.focus.id !== 'pos') unfocus(); }
    if (p.moved && W.focus && W.focus.id === 'pos') posDrag(e.clientY - p.y);
    else if (p.moved) { const k = 2.4 / Math.max(320, Math.min(window.innerWidth, 900)); P.yaw -= (e.clientX - p.x) * k; P.pitch = clamp(P.pitch - (e.clientY - p.y) * k, -1.3, 0.5); }
  }
  p.x = e.clientX; p.y = e.clientY;
});
function pointerEnd(e, cancel) {
  const p = ptr[e.pointerId]; if (!p) return; delete ptr[e.pointerId];
  if (p.mode === 'hold') return endHold();
  if (p.mode === 'edit' && p.moved) return dragEnd(p, cancel);
  if (p.mode === 'rite' && p.moved) return guard('gesture', () => riteRelease(p));
  if (cancel || p.moved || performance.now() - p.t0 > (p.mode === 'rite' ? 1500 : e.pointerType === 'touch' ? 900 : 600)) return;
  const h = pickAt(e.clientX, e.clientY);
  if (W.focus && W.focus.id === 'prep' && PREP.tool && (!h || h.d.grp !== 'prep')) return prepTool(null);
  if (W.focus && (!h || h.d.grp !== W.focus.id)) { unfocus(); if (!h) return; }
  if (h) return doTap(h);
  if (!ray.ray.intersectPlane(_pl, _hp) || _hp.z < -1.1 || _hp.z > 0.3) return;
  if (held && held.kind !== 'ticket' && onCounter(_hp)) { const e = held, p = _hp.clone(); if (p.distanceTo(camera.position) <= REACH) layThing(e, p); else P.walk = { x: clamp(p.x, -3.5, 3.5), then: () => { if (held === e) layThing(e, p); } }; return; }
  if (held && held.kind === 'ticket') { const e = held, p = _hp.clone(); if (p.distanceTo(camera.position) <= REACH) layTicket(e, p); else P.walk = { x: clamp(p.x, -3.5, 3.5), then: () => { if (held === e) layTicket(e, p); } }; return; }
  P.walk = { x: clamp(_hp.x, -3.5, 3.5), then: null };
}
canvas.addEventListener('pointerup', e => pointerEnd(e, false));
canvas.addEventListener('pointercancel', e => pointerEnd(e, true));
canvas.addEventListener('contextmenu', e => e.preventDefault());
/* move stick, touch devices only */
const joy = $('#joy'), knobEl = joy.firstElementChild; let joyId = null, jc = null;
function moveJoy(e) { let dx = (e.clientX - jc.x) / 40, dy = (e.clientY - jc.y) / 40; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } P.jx = dx; P.jy = dy; knobEl.style.transform = `translate(${dx * 28}px,${dy * 28}px)`; }
joy.addEventListener('pointerdown', e => { audioKick(); try { joy.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ } joyId = e.pointerId; const r = joy.getBoundingClientRect(); jc = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; moveJoy(e); e.preventDefault(); });
joy.addEventListener('pointermove', e => { if (e.pointerId === joyId) moveJoy(e); });
const joyEnd = e => { if (e.pointerId !== joyId) return; joyId = null; P.jx = P.jy = 0; knobEl.style.transform = ''; };
joy.addEventListener('pointerup', joyEnd); joy.addEventListener('pointercancel', joyEnd); joy.addEventListener('contextmenu', e => e.preventDefault());
window.addEventListener('keydown', e => { P.keys[e.key.toLowerCase()] = true; if (e.key === 'Escape') unfocus(); });
window.addEventListener('keyup', e => { P.keys[e.key.toLowerCase()] = false; });
window.addEventListener('blur', () => { P.keys = {}; P.jx = P.jy = 0; endHold(); if (W.edit.drag) { const p = W.edit.drag; for (const k in ptr) if (ptr[k] === p) delete ptr[k]; dragEnd(p, true); } });

const _v = new T.Vector3(), _q = new T.Quaternion(), _e = new T.Euler(), _o = new T.Object3D(), _bq = new T.Quaternion(), _bp = new T.Vector3();
function updatePlayer(dt) {
  const k = P.keys, mx = P.jx + (k.d || k.arrowright ? 1 : 0) - (k.a || k.arrowleft ? 1 : 0), mz = -P.jy + (k.w || k.arrowup ? 1 : 0) - (k.s || k.arrowdown ? 1 : 0);
  if (mx || mz) { P.walk = null; unfocus(); const s = Math.sin(P.yaw), c = Math.cos(P.yaw), sp = 2.2 * dt; P.x += (c * mx - s * mz) * sp; P.z += (-s * mx - c * mz) * sp; }
  if (P.walk) {
    const dx = P.walk.x - P.x, st = 3 * dt; P.z = lerp(P.z, PZ, 0.12); P.yaw = Math.atan2(Math.sin(P.yaw), Math.cos(P.yaw)); P.yaw = lerp(P.yaw, 0, 0.12);
    if (Math.abs(dx) <= st) { P.x = P.walk.x; const f = P.walk.then; P.walk = null; if (f) f(); } else P.x += Math.sign(dx) * st;
  }
  P.x = clamp(P.x, -3.55, 3.55); P.z = clamp(P.z, 0.32, 1.9);
  const bob = P.walk ? Math.sin(W.t * 11) * 0.008 : 0;
  camera.position.set(P.x, EYE + bob, P.z); camera.rotation.set(P.pitch, P.yaw, 0);
  W.fk = lerp(W.fk, W.focus ? 1 : 0, 1 - Math.exp(-dt * 9)); if (W.fk < 0.002) W.fk = 0;
  if (W.fk > 0 && W.focusLast) {
    const f = W.focusLast, e = W.fk * W.fk * (3 - 2 * W.fk); _bp.copy(camera.position); _bq.copy(camera.quaternion);
    _o.position.copy(f.pos); _o.lookAt(f.tgt); _o.rotateY(Math.PI); camera.position.lerpVectors(_bp, f.pos, e); camera.quaternion.slerpQuaternions(_bq, _o.quaternion, e);
  }
  if (W.kick > W.t) camera.position.y -= 0.004 * Math.sin((W.kick - W.t) / 0.16 * Math.PI); // a little thump you can feel
  camera.updateMatrixWorld();
}
function updateMovables(dt) {
  const k = 1 - Math.exp(-dt * 12), port = camera.aspect < 1, shake = W.shake && W.t < W.shake ? Math.sin(W.t * 60) * 0.008 : 0;
  for (const e of MOVS) {
    if (e === held) {
      if (W.act && W.act.e === e) { _v.copy(W.act.pos); if (W.act.q) _q.copy(W.act.q); else { _e.set(W.act.rx || 0, W.act.ry || 0, W.act.rz || 0); _q.setFromEuler(_e); } }
      else if (e.faceCam) { _v.set(port ? 0.055 : 0.16, port ? -0.105 : -0.05, port ? -0.25 : -0.24).applyQuaternion(camera.quaternion).add(camera.position); _q.copy(camera.quaternion); }
      else { _v.set((port ? 0.16 : 0.3) + shake, port ? -0.3 : -0.24, port ? -0.6 : -0.58).applyQuaternion(camera.quaternion).add(camera.position); _e.set(0, P.yaw, 0); _q.setFromEuler(_e); }
    } else { _v.copy(e.rest || e.home); if (e.restQ) _q.copy(e.restQ); else { _e.set(0, e.restRy || 0, 0); _q.setFromEuler(_e); } }
    e.mesh.position.lerp(_v, k); e.mesh.quaternion.slerp(_q, k);
  }
  if (W.act && W.act.until && W.t > W.act.until) W.act = null;
}

/* ---------- sound ---------- */
let AC = null, noiseBuf = null; const loops = {};
function audioKick() {
  if (!S.sound) return;
  if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); noiseBuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } catch (e) { AC = null; } }
  else if (AC.state === 'suspended') AC.resume().catch(() => {});
}
function beep(f, dur, type, vol, delay) {
  if (!AC || !S.sound) return; const t = AC.currentTime + (delay || 0), o = AC.createOscillator(), g = AC.createGain();
  o.type = type || 'sine'; o.frequency.value = f; g.gain.setValueAtTime(vol || 0.06, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + dur + 0.02);
}
function burst(freq, q, dur, vol, delay) {
  if (!AC || !S.sound) return; const t = AC.currentTime + (delay || 0), src = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  src.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); src.connect(f); f.connect(g); g.connect(AC.destination); src.start(t, Math.random() * 0.5, dur + 0.05);
}
function sfx(n) {
  if (n === 'pick') burst(1800, 1, 0.06, 0.05); else if (n === 'put') { burst(300, 1.2, 0.09, 0.14); beep(170, 0.07, 'sine', 0.05); }
  else if (n === 'coin') { beep(1320, 0.5, 'sine', 0.05); beep(1976, 0.6, 'sine', 0.035, 0.07); burst(3000, 2, 0.12, 0.04); }
  else if (n === 'nope') beep(120, 0.14, 'triangle', 0.07); else if (n === 'bad') { beep(196, 0.3, 'triangle', 0.05); beep(147, 0.4, 'triangle', 0.05, 0.18); }
  else if (n === 'click') burst(2400, 3, 0.03, 0.12); else if (n === 'tamp') { burst(900, 6, 0.04, 0.2); beep(260, 0.05, 'square', 0.04); }
  else if (n === 'bell') { beep(1568, 0.7, 'sine', 0.05); beep(2349, 0.5, 'sine', 0.025, 0.02); } else if (n === 'spoon') { burst(5200, 4, 0.05, 0.06); burst(4200, 4, 0.05, 0.05, 0.12); }
  else if (n === 'print') { for (let i = 0; i < 9; i++) burst(2600 + (i % 3) * 400, 5, 0.035, 0.06, i * 0.055); } else if (n === 'beep') beep(2000, 0.06, 'square', 0.025);
  else if (n === 'knock') { burst(180, 2, 0.12, 0.3); burst(180, 2, 0.1, 0.2, 0.16); }
}
const LOOPS = { pour:[1500, 0.8, 0.05], boil:[240, 0.7, 0.08], steam:[4600, 0.6, 0.07], grind:[650, 2.2, 0.1], pump:[105, 4, 0.13], tap:[2600, 0.7, 0.05] };
function updateLoops() {
  for (const n in LOOPS) {
    const on = !!W.snd[n] && !!AC && S.sound, L = loops[n];
    if (on && !L) { const c = LOOPS[n], src = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); src.buffer = noiseBuf; src.loop = true; f.type = 'bandpass'; f.frequency.value = c[0]; f.Q.value = c[1]; g.gain.value = c[2]; src.connect(f); f.connect(g); g.connect(AC.destination); src.start(); loops[n] = src; }
    else if (!on && L) { try { L.stop(); } catch (e) { /* ignore */ } delete loops[n]; }
  }
  W.snd = {};
}

/* ===== Menu data, customers, tickets, day cycle ===== */
const DRINKS = {
  black:     { name:'Black coffee', price:2.00, needs:[] },
  white:     { name:'White coffee', price:2.30, needs:[] },
  aulait:    { name:'Café au lait', price:3.50, needs:['frother'] },
  press:     { name:'French press', price:4.00, needs:['press'] },
  espresso:  { name:'Espresso', price:3.00, needs:['espresso'] },
  americano: { name:'Americano', price:3.50, needs:['espresso'] },
  cappuccino:{ name:'Cappuccino', price:4.50, needs:['espresso'], milk:{ amt:[90, 130], foam:[45, 70] } },
  latte:     { name:'Latte', price:5.00, needs:['espresso'], milk:{ amt:[170, 230], foam:[20, 35] } },
};
const DRINK_ORDER = ['black', 'white', 'aulait', 'press', 'espresso', 'americano', 'cappuccino', 'latte'];
const unlockedDrinks = () => DRINK_ORDER.filter(id => DRINKS[id].needs.every(own));
const GEAR = [
  { id:'frother', name:'Electric milk frother', price:25, desc:'Heats and whisks milk, stops near 65 °C. Adds Café au lait.' },
  { id:'kettle2', name:'Temperature-control kettle base', price:35, desc:'Shows the water temperature and holds the one you set.' },
  { id:'press', name:'Hand grinder, brew scale, French press', price:60, desc:'Real beans. Adds French press coffee. Buy beans too.' },
  { id:'espresso', name:'Espresso machine and grinder', price:180, desc:'Grinder, tamper, steam wand, pitcher. Adds Espresso, Americano, Cappuccino, Latte.' },
];
const SUPPLY = [
  { id:'instant', name:'Instant coffee', qty:100, unit:'g', price:3.0 }, { id:'milk', name:'Milk', qty:1000, unit:'g', price:1.5 },
  { id:'sugar', name:'Sugar', qty:250, unit:'g', price:1.0 }, { id:'cups', name:'Paper cups 300 ml', qty:20, unit:'', price:2.0 },
  { id:'beans', name:'Beans, medium roast', qty:250, unit:'g', price:6.0, gear:['press', 'espresso'] }, { id:'small', name:'Small cups 90 ml', qty:20, unit:'', price:1.5, gear:['espresso'] },
];
// sol: how easily the roast gives up its flavour. gk: how the grinder setting has to move to keep the same flow.
const BEANTYPES = {
  house:   { name:'House Blend', short:'HOUSE', roast:'Medium roast', from:'blend', notes:'milk chocolate and hazelnut', price:6, sol:1, gk:1, fpT:[92, 96], fpS:[210, 270], ratio:[1.8, 2.3], col:0x1a0e06, lab:['#1c2a28', '#e9ab33'],
             lead:'The easy one.', fp:'Press at 94 °C for four minutes.', esp:'Espresso 1:2 in 25 to 30 s.', espT:'25 to 30 s' },
  huila:   { name:'Colombia Huila', short:'HUILA', roast:'Medium-light roast', from:'washed', notes:'red apple and caramel', price:8, sol:0.91, gk:0.97, fpT:[93, 97], fpS:[225, 285], ratio:[1.9, 2.4], col:0x24140a, lab:['#7a2a1c', '#f5e6c8'],
             lead:'A little harder to extract.', fp:'Press a click finer at 95 °C for about 4:15.', esp:'Espresso a notch finer, run to 1:2.2.', espT:'26 to 31 s' },
  guji:    { name:'Ethiopia Guji', short:'GUJI', roast:'Light roast', from:'natural', notes:'blueberry and jasmine', price:9, sol:0.82, gk:0.93, fpT:[95, 99], fpS:[240, 320], ratio:[2.1, 2.6], col:0x2e1a0b, lab:['#31406e', '#f3d9e6'],
             lead:'Dense and stubborn.', fp:'Press with water just off the boil for 4:30 to 5:00.', esp:'Espresso much finer and longer, about 1:2.4 in 30 to 35 s.', espT:'30 to 35 s' },
  sumatra: { name:'Sumatra Mandheling', short:'SUMATRA', roast:'Dark roast', from:'wet-hulled', notes:'dark chocolate and cedar', price:7, sol:1.2, gk:1.07, fpT:[88, 92], fpS:[180, 240], ratio:[1.6, 2.0], col:0x0c0603, lab:['#17191b', '#d9a441'],
             lead:'Gives up its flavour fast, then turns bitter.', fp:'Press at 90 °C and plunge by 3:30.', esp:'Espresso coarser and short, about 1:1.8 in 22 to 26 s.', espT:'22 to 26 s' },
};
const BEAN_ORDER = ['house', 'huila', 'guji', 'sumatra'];
const beanOf = p => BEANTYPES[p && p.bean] || BEANTYPES.house;
function setBean(id) { if (BEANTYPES[id]) S.bean = id; } // the bag you last picked up: recipes and the checklist talk about that one
function buyBeans(id) { const b = BEANTYPES[id]; if (S.money < b.price) return; S.money -= b.price; if (W.stats) W.stats.spent += b.price; S.beanStock[id] = (S.beanStock[id] || 0) + 250; sfx('coin'); stockLook(); save(); }
const beanHave = id => S.play ? 250 : (S.beanStock[id] || 0);
function beanTake(id, d) { if (S.play) return; const v = (S.beanStock[id] || 0) - d; S.beanStock[id] = v < 0.06 ? 0 : v; }
const NAMES = ['Maya', 'Tom', 'Priya', 'Jonas', 'Lucia', 'Kenji', 'Amara', 'Felix', 'Noor', 'Elena', 'Marcus', 'Sofia', 'Dev', 'Ingrid', 'Omar', 'Hana', 'Leo', 'Zoe', 'Ravi', 'Clara', 'Yusuf', 'Anton', 'Talia', 'Bruno', 'Wren'];

/* ---------- people ---------- */
const CUSTS = [], SPOTX = [-1.9, -0.45, 1.05], CZ = -1.3;
const SKIN = [0xf0c6a0, 0xdfa67a, 0xc48452, 0x98603c, 0x6c4028, 0xf5d6bc], HAIR = [0x231712, 0x452a1c, 0x6a4220, 0x8a6a3a, 0x8f2f20, 0x9a9690, 0x18181c];
const SHIRT = [0xb93a2c, 0xd9a13a, 0x355f8e, 0xe4dccb, 0x6b4479, 0x2b7a5e, 0xc96d87, 0x3f4a53, 0xd57a2e, 0x8aa0a8], PANTS = [0x23272e, 0x2e3b52, 0x4a4036, 0x1c1c1f, 0x5b5f66];
const cap = (r, l, m) => mesh(new T.CapsuleGeometry(r, l, 8, 18), m);
function makePerson() {
  const skin = std({ color: pick(SKIN), roughness: 0.62 }), hair = std({ color: pick(HAIR), roughness: 0.5 }), shirt = std({ color: pick(SHIRT), roughness: 0.88 }), pants = std({ color: pick(PANTS), roughness: 0.9 });
  const dark = std({ color: 0x1a1210, roughness: 0.4 }), white = std({ color: 0xf4f2ee, roughness: 0.3 }), style = Math.floor(Math.random() * 5), sleeve = Math.random() < 0.5;
  const root = new T.Group(), hips = grp(0, 0.93, 0, root), J = {};
  const pel = sph(0.158, pants); pel.scale.set(1, 0.72, 0.7); hips.add(pel);
  for (const s of [-1, 1]) {
    const hip = grp(s * 0.085, -0.03, 0, hips); put(cap(0.07, 0.32, pants), 0, -0.22, 0, hip); const knee = grp(0, -0.44, 0, hip); put(cap(0.055, 0.32, pants), 0, -0.2, 0, knee); put(rbox(0.09, 0.06, 0.24, 0.026, MT.black), 0, -0.435, 0.045, knee);
    J[s < 0 ? 'lh' : 'rh'] = [hip, 'x']; J[s < 0 ? 'lk' : 'rk'] = [knee, 'x'];
  }
  const torso = grp(0, 0.02, 0, hips); J.tx = [torso, 'x'];
  const body = lathe([[0.001, 0], [0.148, 0.005], [0.156, 0.12], [0.164, 0.26], [0.188, 0.38], [0.182, 0.455], [0.15, 0.495], [0.07, 0.514], [0.001, 0.518]], shirt, 36); body.scale.z = 0.62; torso.add(body);
  put(cyl(0.052, 0.06, 0.06, skin, 20), 0, 0.525, 0, torso);
  const head = grp(0, 0.538, 0, torso); J.hx = [head, 'x']; J.hy = [head, 'y'];
  const skull = lathe([[0, 0], [0.034, 0.002], [0.058, 0.022], [0.076, 0.06], [0.088, 0.105], [0.092, 0.14], [0.089, 0.175], [0.076, 0.203], [0.05, 0.222], [0.02, 0.23], [0, 0.231]], skin, 40); skull.scale.set(0.96, 1, 1.08); put(skull, 0, -0.008, 0.002, head);
  for (const s of [-1, 1]) { const ear = sph(0.022, skin, 12, 10); ear.scale.set(0.5, 1, 0.7); put(ear, s * 0.094, 0.095, -0.005, head); put(sph(0.0155, white, 14, 10), s * 0.036, 0.118, 0.083, head); put(sph(0.0085, dark, 12, 8), s * 0.036, 0.118, 0.096, head); const br = rbox(0.034, 0.007, 0.01, 0.003, hair); br.rotation.z = -s * 0.1; put(br, s * 0.037, 0.143, 0.09, head); }
  const nose = sph(0.016, skin, 14, 10); nose.scale.set(0.8, 1.25, 1); put(nose, 0, 0.092, 0.102, head); put(rbox(0.042, 0.007, 0.008, 0.003, std({ color: 0x8a4038, roughness: 0.6 })), 0, 0.054, 0.09, head);
  if (style !== 4) { const h = mesh(new T.SphereGeometry(0.105, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.5), hair); h.scale.set(0.96, 1.08, 1.12); h.rotation.x = -0.42; put(h, 0, 0.118, -0.004, head); }
  if (style === 1) { const b = cap(0.085, 0.14, hair); b.scale.set(1.05, 1, 0.6); put(b, 0, 0.03, -0.062, head); }
  if (style === 2) put(sph(0.05, hair, 18, 14), 0, 0.215, -0.045, head);
  if (style === 3) { const b = mesh(new T.SphereGeometry(0.081, 24, 16, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.45), hair); b.scale.set(0.98, 0.9, 0.99); put(b, 0, 0.05, 0.02, head); }
  const arm = s => { const sh = grp(s * 0.2, 0.455, 0, torso); put(cap(0.047, 0.2, shirt), 0, -0.13, 0, sh); const el = grp(0, -0.27, 0, sh); put(cap(0.038, 0.19, sleeve ? shirt : skin), 0, -0.12, 0, el); const hd = sph(0.04, skin, 16, 12); hd.scale.set(0.8, 1.15, 0.55); put(hd, 0, -0.265, 0, el); return [sh, el]; };
  const L = arm(-1), R = arm(1); J.ls = [L[0], 'x']; J.lsz = [L[0], 'z']; J.le = [L[1], 'x']; J.rs = [R[0], 'x']; J.rsz = [R[0], 'z']; J.re = [R[1], 'x'];
  const hand = grp(0, -0.3, 0.03, R[1]);
  shadows(root, true, false); return { root, J, hand };
}
const REST = { lh:0, rh:0, lk:0, rk:0, tx:0, hx:0, hy:0, ls:0, lsz:0.07, le:-0.08, rs:0, rsz:-0.07, re:-0.08 };
function animPerson(c, dt) {
  const t = Object.assign({}, REST), tm = c.t + c.id * 1.7, k = 1 - Math.exp(-dt * 10); let bob = 0;
  if (c.state === 'in' || c.state === 'out') {
    c.ph += dt * 6.4; const s = Math.sin(c.ph);
    t.lh = -s * 0.5; t.rh = s * 0.5; t.lk = Math.max(0, Math.sin(c.ph + 2.1)) * 0.85; t.rk = Math.max(0, Math.sin(c.ph + 2.1 + Math.PI)) * 0.85; t.ls = s * 0.42; t.le = -0.3; bob = Math.abs(Math.cos(c.ph)) * 0.022;
    if (c.cup) { t.rs = -0.42; t.re = -1.3; t.rsz = -0.05; } else { t.rs = -s * 0.42; t.re = -0.3; }
  } else if (c.state === 'wait') {
    t.tx = Math.sin(tm * 1.5) * 0.012; t.hy = Math.sin(tm * 0.45) * 0.28; t.hx = 0.04;
    if (c.patience < 0.22) { t.ls = -0.5; t.lsz = -0.62; t.le = -1.9; t.rs = -0.5; t.rsz = 0.62; t.re = -1.9; t.hy = Math.sin(tm * 2.6) * 0.22; bob = Math.max(0, Math.sin(tm * 9)) * 0.006; }
    else if (c.patience < 0.5 && (tm % 6.5) < 2.2) { t.ls = -0.62; t.lsz = -0.3; t.le = -1.75; t.hx = 0.42; t.hy = 0.3; }
  } else if (c.state === 'served') {
    if (c.t < 0.5) { t.tx = 0.32; t.rs = -1.2; t.re = -0.3; }
    else if (c.t < 1.6) { t.rs = -0.95; t.re = -2.05; t.hx = -0.12; }
    else { t.rs = -0.42; t.re = -1.3; if (c.score >= 70) t.hx = Math.sin(c.t * 11) * 0.2; else if (c.score < 45) { t.hy = Math.sin(c.t * 12) * 0.32; t.hx = 0.1; } }
  }
  for (const n in t) { const j = c.rig.J[n]; j[0].rotation[j[1]] = lerp(j[0].rotation[j[1]], t[n], k); }
  c.rig.root.position.y = bob;
  if (c.cup) { c.rig.root.updateMatrixWorld(true); c.rig.hand.getWorldQuaternion(_q); c.cup.mesh.quaternion.copy(_q.invert()); }
}
const custAt = i => CUSTS.find(c => c.spot === i && c.state === 'wait');
const patienceSecs = () => Math.max(120, 170 - S.day * 3) * (S.realtime ? 3 : 1);
function spawnCustomer() {
  const free = [0, 1, 2].filter(i => !CUSTS.some(c => c.spot === i && c.state !== 'out')); if (!free.length) return false;
  const spot = pick(free), x = SPOTX[spot], rig = makePerson();
  const c = { id:++W.cid, name:pick(NAMES.filter(n => !CUSTS.some(q => q.name === n))), spot, state:'in', rig, path:[V(2.88, 0, -5.4), V(x, 0, -2.5), V(x, 0, CZ)], pi:0, patience:1, pMax:patienceSecs(), order:null, t:0, ph:0, cup:null, score:0 };
  rig.root.position.set(2.88, 0, -7.8); scene.add(rig.root); CUSTS.push(c); W.toSpawn--; return true;
}
function leave(c) { c.state = 'out'; c.path = [V(SPOTX[c.spot], 0, -2.5), V(2.88, 0, -5.4), V(2.88, 0, -8)]; c.pi = 0; W.handled++; if (c.order) { dropTicket(c.order); c.order = null; } posDraw(); }
function genOrder(c) {
  const drink = pick(unlockedDrinks()), o = { id:W.oid++, drink, cust:c, sugar:0, strong:false };
  if (drink === 'black' || drink === 'white') { o.sugar = pick([0, 0, 1, 1, 2]); o.strong = Math.random() < 0.25; }
  else if (drink === 'aulait' || drink === 'press') o.sugar = pick([0, 0, 0, 1]);
  c.order = o; printTicket(o);
}
function updatePeople(dt) {
  if (W.phase === 'open' && W.toSpawn > 0) { W.spawnT -= dt; if (W.spawnT <= 0) { const waiting = CUSTS.filter(c => c.state === 'wait' || c.state === 'in').length; if (waiting >= (S.day <= 2 ? 2 : 3)) W.spawnT = 4; else if (spawnCustomer()) W.spawnT = rnd(12, 20) * Math.max(0.75, 1 - S.day * 0.02) * (S.realtime ? 2.5 : 1); else W.spawnT = 3; } }
  for (let i = CUSTS.length - 1; i >= 0; i--) {
    const c = CUSTS[i], m = c.rig.root; c.t += dt;
    if (c.state === 'in' || c.state === 'out') {
      const tgt = c.path[c.pi], dx = tgt.x - m.position.x, dz = tgt.z - m.position.z, d = Math.hypot(dx, dz), st = 1.35 * dt;
      if (d <= st) { m.position.x = tgt.x; m.position.z = tgt.z; c.pi++; } else { m.position.x += dx / d * st; m.position.z += dz / d * st; let a = Math.atan2(dx, dz) - m.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); m.rotation.y += a * Math.min(1, dt * 8); }
      if (c.pi >= c.path.length) {
        if (c.state === 'in') { c.state = 'wait'; c.t = 0; genOrder(c); }
        else { scene.remove(m); if (c.cup) { const k = CUPS.indexOf(c.cup); if (k >= 0) CUPS.splice(k, 1); } CUSTS.splice(i, 1); continue; }
      }
    } else if (c.state === 'wait') {
      m.rotation.y = lerp(m.rotation.y, 0, Math.min(1, dt * 6)); c.patience -= dt / c.pMax;
      if (c.patience <= 0) { S.ratings.push(1); if (S.ratings.length > 20) S.ratings.shift(); W.stats.walked++; addReview({ name:c.name, drink:DRINKS[c.order.drink].name, score:0, stars:1, taste:'Gave up waiting and walked out.', fix:'Serve faster, or take fewer steps per cup.', pay:0, tip:0 }); sfx('bad'); leave(c); }
    } else if (c.state === 'served') {
      if (c.t > 0.5 && c.take) { const cup = c.take; c.take = null; c.cup = cup; const k = MOVS.indexOf(cup); if (k >= 0) MOVS.splice(k, 1); if (cup.slot) { cup.slot.cup = null; cup.slot = null; } c.rig.hand.add(cup.mesh); cup.mesh.position.set(0, -0.05, 0.02); cup.mesh.rotation.set(1.3, 0, 0); cup.mesh.quaternion.setFromEuler(new T.Euler(1.35, 0, 0)); }
      if (c.t > 1.7 && c.tip) { tossTip(c, c.tip); c.tip = 0; }
      if (c.t > 2.7) leave(c);
    }
    animPerson(c, dt);
  }
  if (W.phase === 'open' && W.toSpawn === 0 && !CUSTS.length) endDay();
}
function startDay() {
  if (W.phase === 'open') return;
  W.phase = 'open'; W.total = Math.min(4 + S.day, 10) + (rep() >= 4.5 ? 1 : 0); W.toSpawn = W.total; W.handled = 0; W.spawnT = 2.5; W.clock = 0;
  W.stats = { served:0, walked:0, refunds:0, sales:0, tips:0, scores:[], spent:0 };
  if (S.stock.cups < 3 && S.money < 2) S.stock.cups += 6; if (S.stock.instant < 8 && S.money < 3) S.stock.instant += 24;
  S.summary = null; stockLook(); openSign.set(true); sfx('bell'); posDraw();
}
function endDay() {
  W.phase = 'closed'; const st = W.stats, avg = st.scores.length ? st.scores.reduce((a, b) => a + b, 0) / st.scores.length : 0;
  S.summary = { day:S.day, avg:Math.round(avg), served:st.served, walked:st.walked, refunds:st.refunds, sales:st.sales, tips:st.tips, spent:st.spent };
  S.money += S.jar; S.jar = 0; jarLook(); // the jar is counted into the till at close
  S.day++; openSign.set(false); save(); sfx('bell'); posGo('home');
}
function addReview(r) { S.reviews.unshift(r); if (S.reviews.length > 8) S.reviews.pop(); }

/* ---------- printed tickets ---------- */
const TICKETS = [], TSPOT = {};
function drawTicket(g, o) {
  g.fillStyle = '#fbf9f2'; g.fillRect(0, 0, 240, 416); g.fillStyle = '#111'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.fillRect(0, 0, 240, 132); g.fillStyle = '#fbf9f2'; g.font = "500 26px 'DM Mono', 'Courier New', monospace"; g.fillText('PICKUP', 120, 34); g.font = "700 96px 'DM Mono', 'Courier New', monospace"; g.fillText(String(o.cust.spot + 1), 120, 118);
  g.fillStyle = '#111'; g.font = "500 22px 'DM Mono', 'Courier New', monospace"; g.fillText('#' + String(o.id).padStart(3, '0') + '  ' + o.cust.name.toUpperCase(), 120, 166);
  g.fillRect(16, 178, 208, 2);
  const words = DRINKS[o.drink].name.toUpperCase().replace('É', 'E').split(' '); g.font = "700 38px 'DM Mono', 'Courier New', monospace"; let y = 226; for (const w of words) { g.fillText(w, 120, y); y += 42; }
  g.font = "500 26px 'DM Mono', 'Courier New', monospace"; const mods = []; if (o.strong) mods.push('STRONG'); if (o.drink === 'black' || o.drink === 'white' || o.sugar) mods.push(o.sugar ? o.sugar + ' SUGAR' : 'NO SUGAR');
  y += 4; for (const m of mods) { g.fillText('+ ' + m, 120, y); y += 32; }
  g.font = "400 18px 'DM Mono', 'Courier New', monospace"; g.fillText(o.time, 120, 400);
}
function printTicket(o) {
  const mins = 7 * 60 + Math.floor((W.clock || 0) / 4); o.time = String(Math.floor(mins / 60)).padStart(2, '0') + ':' + String(mins % 60).padStart(2, '0');
  const tex = canvasTex(240, 416, g => drawTicket(g, o)), geo = new T.PlaneGeometry(0.075, 0.13, 1, 10), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, 0.005 * Math.sin((p.getY(i) / 0.13 + 0.5) * 2.6)); geo.computeVertexNormals();
  const m = mesh(geo, std({ map: tex, roughness: 0.9, side: T.DoubleSide })); m.castShadow = true;
  const e = { kind:'ticket', order:o, mesh:m, faceCam:true, home:V(PRN.x, TOP + 0.12, PRN.z + 0.03), spot:null, redraw: () => { drawTicket(tex.image.getContext('2d'), o); tex.needsUpdate = true; } };
  m.position.copy(e.home); scene.add(m); MOVS.push(e); TICKETS.push(e); o.ticket = e;
  // the slip itself is the thing you tap to pick it up, wherever it hangs or lies
  const hp = mesh(new T.PlaneGeometry(0.11, 0.16), TICKET_HIT); m.add(hp);
  e.inter = inter({ id:'tk' + o.id, x:0, mesh:hp, live: () => held !== e, tap() { if (held) return nope(); e.inter.x = m.position.x; take(e); } });
  const free = RAIL.find(s => !s.ticket); if (free) spotTicket(e, free);
  sfx('print');
}
const TICKET_HIT = new T.MeshBasicMaterial({ visible:false, side:T.DoubleSide });
function layTicket(e, p) { // anywhere on the bar top
  if (e.spot) { e.spot.ticket = null; e.spot = null; } held = null;
  e.rest = V(clamp(p.x, -3.75, 3.75), TOP + 0.003 + TICKETS.indexOf(e) * 0.0004, clamp(p.z, -0.88, 0.0)); e.restQ = new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2, 0, rnd(-0.12, 0.12))); sfx('put');
}
function spotTicket(e, s) { if (e.spot) e.spot.ticket = null; e.spot = s; s.ticket = e; e.rest = s.pos.clone(); e.restQ = s.q.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(0, 0, rnd(-0.06, 0.06)))); }
function dropTicket(o) { const e = o.ticket; if (!e) return; o.ticket = null; if (e.inter) { let k = HITS.indexOf(e.inter.hit); if (k >= 0) HITS.splice(k, 1); k = INTERS.indexOf(e.inter); if (k >= 0) INTERS.splice(k, 1); } if (e.spot) e.spot.ticket = null; if (held === e) held = null; scene.remove(e.mesh); let i = MOVS.indexOf(e); if (i >= 0) MOVS.splice(i, 1); i = TICKETS.indexOf(e); if (i >= 0) TICKETS.splice(i, 1); }

/* ---------- serving ---------- */
function serveAt(i, cup) {
  const c = custAt(i); if (!c || cupVol(cup) < 5) return nope();
  held = null; const s = SLOTS.find(q => q.kind === 'serve' && q.idx === i); cup.rest = V(SPOTX[i], TOP + 0.002, SZ); cup.slot = null;
  const o = c.order, ev = judge(o, cup), price = DRINKS[o.drink].price; let pay = 0, tip = 0;
  if (ev.score >= 35) { pay = price; const base = ev.score >= 90 ? 0.3 : ev.score >= 80 ? 0.2 : ev.score >= 70 ? 0.12 : ev.score >= 55 ? 0.05 : 0; tip = Math.round(price * base * (0.5 + 0.5 * c.patience) * 20) / 20; }
  S.money += pay; c.tip = tip; S.ratings.push(ev.stars); if (S.ratings.length > 20) S.ratings.shift(); S.served++;
  const st = W.stats; if (st) { st.served++; st.sales += pay; st.tips += tip; st.scores.push(ev.score); if (!pay) st.refunds++; }
  addReview({ name:c.name, drink:DRINKS[o.drink].name, score:ev.score, stars:ev.stars, taste:ev.taste + (ev.cap ? ' ' + ev.cap : ''), fix:ev.fixes[0] || '', fix2:ev.fixes[1] || '', pay, tip, parts:ev.parts.filter(p => p.score < 0.85).slice(0, 4).map(p => p.label + ': ' + p.got + ' (want ' + p.want + ')') });
  W.last = { pay, tip, t:W.t }; dropTicket(o); c.order = null; c.state = 'served'; c.t = 0; c.take = cup; c.score = ev.score;
  sfx(pay ? 'coin' : 'bad'); save(); posDraw();
}

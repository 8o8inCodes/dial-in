/* ===== POS tablet on the bar: shop, recipes, reviews, settings. Drawn on its own screen, tapped in the world. ===== */
const POS = { page:'home', rects:[], recipe:null, confirm:false };
const RECIPES = {
  black: ['Cup on a scale. Tap the display to tare.', '2 level spoons of instant, 4 g. 3 spoons if the ticket says strong.', 'Sugar as printed on the ticket, 4 g a spoon.', 'Boil only the water you need. When the kettle clicks off, wait for the steam to calm: 80 to 92 °C.', 'Pour to about 195 g. Serve it hot.'],
  white: ['As black coffee, but stop the water at about 170 g.', 'Add a splash of cold milk, 20 to 45 g.', 'More milk than that and the cup goes lukewarm.'],
  aulait: ['2 spoons of instant in the cup.', 'About 110 g of water at 80 to 92 °C.', 'Pour roughly 120 g of milk into the frother and press its button. It stops near 65 °C.', 'Pour 90 to 140 g of the hot milk into the cup.'],
  press: ['Pick a bag of beans. Hold it over the hand grinder: it pours until the scale reaches the weight set on it, 20 g. Lean in and use the arrows on the scale to change that.', 'Set the dial to 20 to 24 clicks: coarse, like sea salt. Put your finger on the grinder handle and take it round and round until it spins free.', 'Tip the grounds into the press. Tare its scale.', 'Pour 300 g of water at 92 to 96 °C. The scale timer starts by itself.', 'At 4:00 tap the press, then drag down slowly to plunge. Pour it all into a cup.'],
  espresso: ['Pick a bag of beans and hold it over the grinder: it pours 18 g into the hopper and stops. The arrows on its display change that weight.', 'Take the portafilter from the group. Hold it under the grinder until the hopper is empty.', 'Set it on the tamp mat. Tap the needle tool, then drag in slow circles until every clump is gone.', 'Tap the tamper and drag straight down until it clicks, about 15 kg. Keep it level.', 'Tap the portafilter to lift it. Lock it into the group. Small cup on the tray scale.', 'Press the brew button. Stop at 36 g on the scale. Aim for 25 to 30 s.', 'Under 22 s is sour: grind finer, a lower number. Over 33 s is bitter: grind coarser.', 'Knock the spent puck into the knock box.'],
  americano: ['Pull a double espresso into a large cup: 18 g in, 36 g out, 25 to 30 s.', 'Move the cup to a scale and tare.', 'Add 100 to 140 g of hot water from the kettle.'],
  cappuccino: ['Pull a double espresso into a large cup.', 'Pour about 150 g of milk into the pitcher. Tap the steam wand with it.', 'Open the steam knob. Press and hold on the pitcher to lower it and stretch the milk, only while the thermometer is under 40 °C.', 'Let it roll. Close the knob in the green zone, 60 to 65 °C.', 'Pour 90 to 130 g. Cappuccino wants a thick cap: about 50 to 70% extra volume.'],
  latte: ['Pull a double espresso into a large cup.', 'Steam about 250 g of milk. Stretch only briefly for 20 to 35% extra volume, then roll to 60 to 65 °C.', 'Pour 170 to 230 g.'],
};
function buildPOS() {
  const c = document.createElement('canvas'); c.width = 720; c.height = 960; POS.c = c; POS.g = c.getContext('2d'); POS.tex = new T.CanvasTexture(c); POS.tex.encoding = T.sRGBEncoding; POS.tex.anisotropy = 8;
  station('pos', () => {
  const g = grp(X.pos, TOP, Z.pos); put(rbox(0.17, 0.012, 0.15, 0.006, MT.steel), 0, 0.006, 0, g); const armM = rbox(0.035, 0.2, 0.012, 0.004, MT.steel); armM.rotation.x = -0.38; put(armM, 0, 0.1, -0.03, g);
  const tg = grp(0, 0.2, 0, g); tg.rotation.x = -0.38; put(rbox(0.25, 0.335, 0.012, 0.005, MT.black), 0, 0, 0, tg);
  const scr = mesh(new T.PlaneGeometry(0.228, 0.304), screenMat(POS.tex)); put(scr, 0, 0, 0.0066, tg); shadows(g); scr.castShadow = false;
  const n = V(0, Math.sin(0.38), Math.cos(0.38)), cen = V(X.pos, TOP + 0.2, Z.pos);
  inter({ id:'pos', x:X.pos, z:Z.pos, mesh:scr, grp:'pos', tap(h) { if (!W.focus) return setFocus('pos', cen.clone().addScaledVector(n, 0.335), cen); posTap(h.uv); } });
  });
  REDRAW.push(posDraw);
}
function ptxt(s, x, y, size, col, align, weight, fam) { const g = POS.g; g.font = (weight || 500) + ' ' + size + "px " + (fam || "'Familjen Grotesk', 'Trebuchet MS', sans-serif"); g.fillStyle = col || '#13201e'; g.textAlign = align || 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, x, y); }
function pwrap(s, x, y, maxW, size, col, weight) {
  const g = POS.g; g.font = (weight || 400) + ' ' + size + "px 'Familjen Grotesk', 'Trebuchet MS', sans-serif"; g.fillStyle = col || '#13201e'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  let line = ''; for (const w of String(s).split(' ')) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { g.fillText(line, x, y); y += size * 1.28; line = w; } else line = t; }
  if (line) { g.fillText(line, x, y); y += size * 1.28; } return y;
}
function pbtn(x, y, w, h, label, fn, o) {
  o = o || {}; const g = POS.g; g.fillStyle = o.off ? '#d9d2c2' : (o.bg || '#f0b33a'); g.strokeStyle = '#13201e'; g.lineWidth = 3; const r = 14;
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); g.fill(); g.stroke();
  ptxt(label, x + w / 2, y + h / 2 + (o.size || 28) * 0.35, o.size || 28, o.off ? '#8d8676' : (o.fg || '#13201e'), 'center', 700); if (!o.off && fn) POS.rects.push({ x, y, w, h, fn });
}
function pstars(x, y, stars) { const g = POS.g; for (let i = 1; i <= 5; i++) { g.beginPath(); g.arc(x + i * 30, y, 10, 0, 6.3); g.fillStyle = stars >= i ? '#f0b33a' : stars >= i - 0.5 ? '#f7d99a' : '#e2dccd'; g.fill(); g.strokeStyle = '#13201e'; g.lineWidth = 2.5; g.stroke(); } }
const PAGES = {
  home() {
    ptxt(S.play ? 'Playground' : 'Day ' + S.day, 40, 190, S.play ? 54 : 64, '#13201e', 'left', 400, "'Bagel Fat One', 'Arial Black', sans-serif"); if (S.ratings.length) { pstars(420, 172, Math.round(rep() * 2) / 2); ptxt(rep().toFixed(1), 630, 182, 30, '#13201e', 'left', 600); }
    let y = 230;
    if (W.phase === 'open') { ptxt('Open. ' + W.handled + ' of ' + W.total + ' customers done.', 40, y + 28, 32, '#13201e', 'left', 600); y += 70; }
    else { pbtn(40, y, 410, 110, 'Open the shop', () => { startDay(); unfocus(); }, { size: 40 }); pbtn(466, y, 214, 110, S.play ? 'My shop' : 'Playground', () => switchMode(!S.play), { bg: '#fff', size: 28 });
      ptxt(S.play ? 'All free. The clipboard ticks off each step; the tester scores the cup.' : 'Playground: every machine unlocked, nothing costs money.', 40, y + 140, 21, '#5a6562'); y += 164; }
    const s = S.summary; if (s && W.phase !== 'open') { ptxt('Day ' + s.day + ' closed', 40, y + 30, 32, '#13201e', 'left', 700); y += 46; [['Served', s.served], ['Walked out', s.walked], ['Refunds', s.refunds], ['Average score', s.avg], ['Sales', money(s.sales)], ['Tips', money(s.tips)], ['Spent', money(s.spent)]].forEach((r, i) => { const cx = 40 + (i % 2) * 330, cy = y + 32 + Math.floor(i / 2) * 40; ptxt(r[0], cx, cy, 26, '#5a6562'); ptxt(String(r[1]), cx + 290, cy, 26, '#13201e', 'right', 700, "'DM Mono', monospace"); }); y += 180; }
    const r = S.reviews[0]; if (r) { POS.g.fillStyle = '#fff'; POS.g.fillRect(40, y, 640, 150); POS.g.strokeStyle = '#13201e33'; POS.g.strokeRect(40, y, 640, 150); ptxt('Last cup: ' + r.name + ', ' + r.drink, 60, y + 38, 26, '#13201e', 'left', 700); ptxt(String(r.score), 660, y + 44, 40, '#b9770e', 'right', 400, "'Bagel Fat One', sans-serif"); pwrap(r.taste, 60, y + 74, 600, 24, '#13201e'); ptxt(r.pay ? money(r.pay) + (r.tip ? ' + ' + money(r.tip) + ' tip' : '') : 'Refunded', 60, y + 138, 22, '#5a6562', 'left', 500, "'DM Mono', monospace"); y += 170; }
    if (y < 640) { y += 14; for (const l of ['Drag to look. Tap the counter to walk.', 'Tap a thing to pick it up. Tap its place to put it back.', 'Wrong cup? Drop it in the steel bin.', 'Tips land in the jar. Tap it to empty it into the till.', 'Tap any clear patch of counter to set down what you are holding.', 'Press and hold on a cup to pour. Hold to fill, grind, tamp.', 'Tickets print by the rail. Grab one, lay it by your cup.', 'Serve on the numbered mat the ticket names.']) y = pwrap(l, 40, y + 24, 640, 25, '#3d4a47') - 14; }
  },
  stock() {
    let y = 150; ptxt('Supplies', 40, y + 26, 40, '#13201e', 'left', 400, "'Bagel Fat One', sans-serif"); y += 54;
    const beanRow = () => { ptxt('Coffee beans', 40, y + 34, 30, '#13201e', 'left', 700); ptxt(S.play ? 'Four roasts, in bags on the bar' : BEAN_ORDER.filter(id => beanHave(id) >= 0.1).length + ' of 4 bags on the bar', 40, y + 68, 24, '#5a6562'); pbtn(410, y + 8, 270, 70, 'Bean shelf', () => { POS.page = 'beans'; }, { bg: '#fff', size: 26 }); y += 104; };
    if (S.play) { y = pwrap('Everything is free in the playground. Jars, milk, beans and cups refill themselves, so pour as much as you like.', 40, y + 40, 640, 28, '#5a6562') + 10; beanRow(); return; }
    for (const s of SUPPLY.filter(q => !q.gear || q.gear.some(own))) { if (s.id === 'beans') { beanRow(); continue; } ptxt(s.name, 40, y + 34, 30, '#13201e', 'left', 700); ptxt('You have ' + Math.round(S.stock[s.id]) + (s.unit ? ' ' + s.unit : ''), 40, y + 68, 24, '#5a6562'); pbtn(410, y + 8, 270, 70, s.qty + (s.unit ? ' ' + s.unit : '') + '  ' + money(s.price), () => { S.money -= s.price; S.stock[s.id] += s.qty; if (W.stats) W.stats.spent += s.price; sfx('coin'); stockLook(); save(); }, { off: S.money < s.price, size: 26 }); y += 104; }
  },
  beans() {
    let y = 150; ptxt('Bean shelf', 40, y + 26, 40, '#13201e', 'left', 400, "'Bagel Fat One', sans-serif"); y += 50;
    for (const id of BEAN_ORDER) { const b = BEANTYPES[id], have = beanHave(id), g = POS.g;
      g.fillStyle = b.lab[0]; g.fillRect(40, y + 12, 34, 44); g.fillStyle = b.lab[1]; g.fillRect(46, y + 40, 22, 4);
      ptxt(b.name, 88, y + 40, 28, '#13201e', 'left', 700); ptxt(b.roast + ', ' + b.from + '. ' + b.notes[0].toUpperCase() + b.notes.slice(1) + '.', 40, y + 78, 19, '#5a6562'); pwrap(b.lead + ' ' + b.fp + ' ' + b.esp, 40, y + 104, 476, 18, '#3d4a47');
      if (S.play) ptxt('free', 608, y + 62, 24, '#5a6562', 'center', 500, "'DM Mono', monospace"); else { pbtn(536, y + 12, 144, 56, money(b.price), () => buyBeans(id), { off: S.money < b.price, size: 24 }); ptxt('250 g bag', 608, y + 92, 17, '#5a6562', 'center', 500, "'DM Mono', monospace"); ptxt(have >= 0.1 ? 'on the bar: ' + Math.round(have) + ' g' : 'none left', 608, y + 116, 17, have >= 0.1 ? '#2b6a48' : '#a8321f', 'center', 500, "'DM Mono', monospace"); }
      y += 160; }
  },
  gear() {
    let y = 150; ptxt('Equipment', 40, y + 26, 40, '#13201e', 'left', 400, "'Bagel Fat One', sans-serif"); y += 50;
    for (const q of GEAR) { ptxt(q.name, 40, y + 34, 28, '#13201e', 'left', 700); pwrap(q.desc, 40, y + 66, 420, 22, '#5a6562'); pbtn(480, y + 22, 200, 70, S.play ? 'Unlocked' : own(q.id) ? 'Owned' : money(q.price), () => { S.money -= q.price; S.gear[q.id] = 1; if (W.stats) W.stats.spent += q.price; if (q.id === 'espresso' && S.stock.small < 1) S.stock.small = 10; sfx('coin'); applyGear(); save(); }, { off: own(q.id) || S.money < q.price, size: 28 }); y += 158; }
  },
  recipes() {
    let y = 150;
    if (POS.recipe) { ptxt(DRINKS[POS.recipe].name, 40, y + 30, 44, '#13201e', 'left', 400, "'Bagel Fat One', sans-serif"); y += 80; RECIPES[POS.recipe].forEach((s, i) => { ptxt((i + 1) + '.', 40, y, 26, '#b9770e', 'left', 700); y = pwrap(s, 80, y, 600, 26, '#13201e') + 12; }); if (DRINKS[POS.recipe].needs.some(n => n === 'press' || n === 'espresso') && S.bean !== 'house' && y < 660) { y += 6; ptxt('With ' + BEANTYPES[S.bean].name, 40, y, 23, '#b9770e', 'left', 700); pwrap(POS.recipe === 'press' ? BEANTYPES[S.bean].fp : BEANTYPES[S.bean].esp, 40, y + 28, 640, 22, '#3d4a47'); }
      pbtn(40, 770, 200, 60, 'All recipes', () => { POS.recipe = null; }, { bg: '#fff', size: 24 }); return; }
    ptxt('Recipes', 40, y + 26, 40, '#13201e', 'left', 400, "'Bagel Fat One', sans-serif"); y += 60;
    unlockedDrinks().forEach((d, i) => pbtn(40 + (i % 2) * 330, y + Math.floor(i / 2) * 104, 310, 84, DRINKS[d].name, () => { POS.recipe = d; }, { bg: '#fff', size: 28 }));
  },
  reviews() {
    let y = 150; ptxt('Reviews', 40, y + 26, 40, '#13201e', 'left', 400, "'Bagel Fat One', sans-serif"); y += 64;
    if (!S.reviews.length) { pwrap('Nobody has had a coffee yet. Every cup you serve shows up here with what was wrong with it.', 40, y + 20, 640, 28, '#5a6562'); return; }
    for (const r of S.reviews.slice(POS.rpage ? 3 : 0, POS.rpage ? 6 : 3)) {
      ptxt(r.name + ', ' + r.drink, 40, y + 8, 28, '#13201e', 'left', 700); ptxt(String(r.score), 680, y + 12, 40, '#b9770e', 'right', 400, "'Bagel Fat One', sans-serif"); pstars(10, y + 36, r.stars); y = pwrap(r.taste, 40, y + 76, 640, 24, '#13201e');
      for (const p of (r.parts || []).slice(0, 2)) y = pwrap('• ' + p, 40, y + 2, 640, 21, '#8a2a1c'); if (r.fix) y = pwrap('Next time: ' + r.fix, 40, y + 2, 640, 22, '#2b5a3c', 600); y += 30; if (y > 760) break;
    }
    if (S.reviews.length > 3) pbtn(480, 770, 200, 56, POS.rpage ? 'Newer' : 'Older', () => { POS.rpage = !POS.rpage; }, { bg: '#fff', size: 24 });
  },
  setup() {
    let y = 150; ptxt('Settings', 40, y + 26, 40, '#13201e', 'left', 400, "'Bagel Fat One', sans-serif"); y += 60;
    const row = (name, note, label, fn) => { ptxt(name, 40, y + 34, 30, '#13201e', 'left', 700); pwrap(note, 40, y + 66, 400, 22, '#5a6562'); pbtn(470, y + 14, 210, 70, label, fn, { bg: '#fff', size: 26 }); y += 132; };
    row('Sound', 'Kettle, pours, grinder, till.', S.sound ? 'On' : 'Off', () => { S.sound = !S.sound; if (S.sound) audioKick(); save(); });
    row('Real-time brewing', 'Off: waits are shortened. On: a four minute steep takes four minutes.', S.realtime ? 'On' : 'Off', () => { S.realtime = !S.realtime; save(); });
    row('Graphics', 'Auto lowers detail if the frame rate drops.', S.quality[0].toUpperCase() + S.quality.slice(1), () => { S.quality = { auto:'high', high:'low', low:'auto' }[S.quality]; W.qLevel = S.quality === 'low' ? 0 : 2; setQuality(W.qLevel); save(); });
    row('Start over', 'Erases the shop, the playground, colours and layout in this browser.', POS.confirm ? 'Really erase' : 'Erase', () => { if (!POS.confirm) { POS.confirm = true; return; } hardReset(); });
    if (W.err) { ptxt('Last fault (' + W.errN + ')', 40, y + 6, 20, '#a8321f', 'left', 700); pwrap(W.err, 40, y + 30, 640, 17, '#5a6562'); }
  },
  design() {
    let y = 150; ptxt('Design', 40, y + 26, 40, '#13201e', 'left', 400, "'Bagel Fat One', sans-serif"); y += 62;
    const g = POS.g, same = p => SURF.every((s, i) => (S.theme[s[0]] | 0) === p[i]);
    PRESETS.forEach((p, i) => { const x = 40 + (i % 3) * 217, py = y + Math.floor(i / 3) * 68, on = same(p[1]); pbtn(x, py, 206, 56, p[0], () => setPreset(p[1]), { bg: on ? '#f0b33a' : '#fff', size: 24 });
      SURF.forEach((s, k) => { const sw = SWATCH[s[0]][p[1][k]]; g.fillStyle = sw[1]; g.fillRect(x + 14 + k * 9, py + 40, 8, 8); }); });
    y += 152;
    for (const s of SURF) {
      ptxt(s[1], 40, y + 34, 24, '#13201e', 'left', 700); const list = SWATCH[s[0]], cur = clamp(S.theme[s[0]] | 0, 0, list.length - 1);
      list.forEach((sw, i) => { const x = 160 + i * 52, sz = 44; g.fillStyle = sw[1]; g.fillRect(x, y + 4, sz, sz);
        if (s[0] === 'floor') { g.fillStyle = sw[2]; g.beginPath(); g.moveTo(x + sz, y + 4); g.lineTo(x + sz, y + 4 + sz); g.lineTo(x, y + 4 + sz); g.closePath(); g.fill(); }
        g.lineWidth = i === cur ? 6 : 2; g.strokeStyle = i === cur ? '#f0b33a' : '#13201e55'; g.strokeRect(x, y + 4, sz, sz); if (i === cur) { g.lineWidth = 2; g.strokeStyle = '#13201e'; g.strokeRect(x - 4, y, sz + 8, sz + 8); }
        POS.rects.push({ x: x - 4, y, w: 52, h: 56, fn: () => setTheme(s[0], i) }); });
      ptxt(list[cur][0], 680, y + 66, 18, '#5a6562', 'right', 500, "'DM Mono', monospace"); y += 72;
    }
    y += 6; pbtn(40, y, 640, 72, 'Rearrange the bar', () => enterEdit(), { off: !shopIdle(), size: 30 });
    ptxt(shopIdle() ? 'Clears the counter and tapes it up. Drag gear to where you want it.' : 'Close the shop first: the bar is cleared when you rearrange it.', 40, y + 100, 20, '#5a6562');
  },
  layout() {
    const f = W.focus && W.focus.id === 'pos'; let y = 210; ptxt('Layout mode', 40, y, 72, '#13201e', 'left', 400, "'Bagel Fat One', 'Arial Black', sans-serif"); y += 64;
    for (const l of ['Drag a piece of gear across the counter.', 'Tape goes red where it does not fit.', 'Hold it at the edge of the screen to walk along the bar.', 'Pickup mats slide sideways only: customers stand behind them.', 'The sink is plumbed in. It stays.', 'Taped patches are gear you have not bought yet.']) y = pwrap(l, 40, y + 14, 640, 27, '#3d4a47');
    if (f) { pbtn(40, 700, 640, 104, 'Done', () => exitEdit(), { size: 44 }); pbtn(40, 826, 640, 70, 'Put everything back where it was', () => resetLayout(), { bg: '#fff', size: 26 }); }
    else { POS.g.fillStyle = '#f0b33a'; POS.g.fillRect(0, 700, 720, 260); ptxt('Tap here', 360, 810, 84, '#13201e', 'center', 400, "'Bagel Fat One', 'Arial Black', sans-serif"); ptxt('when you are done', 360, 884, 44, '#13201e', 'center', 700); }
  },
};
function posDraw() {
  if (!POS.g) return; const g = POS.g; POS.rects = []; g.fillStyle = '#f5f0e6'; g.fillRect(0, 0, 720, 960);
  g.fillStyle = '#163b39'; g.fillRect(0, 0, 720, 112); ptxt('Dial In', 36, 76, 54, '#f0b33a', 'left', 400, "'Bagel Fat One', 'Arial Black', sans-serif"); if (!W.edit.on) ptxt(S.play ? 'free play' : money(S.money), W.focus && W.focus.id === 'pos' ? 540 : 684, 74, S.play ? 34 : 44, '#f5f0e6', 'right', 500, "'DM Mono', monospace");
  if (W.edit.on) { PAGES.layout(); POS.tex.needsUpdate = true; return; }
  if (W.focus && W.focus.id === 'pos') pbtn(566, 26, 124, 62, 'Done', () => unfocus(), { bg: '#f5f0e6', size: 26 });
  PAGES[POS.page]();
  g.fillStyle = '#163b39'; g.fillRect(0, 848, 720, 112); const tabs = [['home', 'Today'], ['stock', 'Supplies'], ['gear', 'Gear'], ['recipes', 'Recipes'], ['reviews', 'Reviews'], ['design', 'Design'], ['setup', 'Settings']], tw = 720 / tabs.length;
  const curTab = POS.page === 'beans' ? 'stock' : POS.page;
  tabs.forEach((t, i) => { const x = i * tw; if (curTab === t[0]) { g.fillStyle = '#f0b33a'; g.fillRect(x + 4, 860, tw - 8, 88); } ptxt(t[1], x + tw / 2, 913, 21, curTab === t[0] ? '#13201e' : '#f5f0e6', 'center', 700); POS.rects.push({ x, y: 848, w: tw, h: 112, fn: () => { POS.page = t[0]; POS.recipe = null; POS.confirm = false; } }); });
  POS.tex.needsUpdate = true;
}
function posTap(uv) { if (!uv) return; const x = uv.x * 720, y = (1 - uv.y) * 960; for (let i = POS.rects.length - 1; i >= 0; i--) { const r = POS.rects[i]; if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) { sfx('beep'); r.fn(); posDraw(); return; } } }
function posGo(p) { POS.page = p; POS.recipe = null; posDraw(); }
function posLeave() { POS.page = 'home'; POS.recipe = null; POS.confirm = false; setTimeout(posDraw, 0); }
function posDrag() { /* pages fit one screen */ }

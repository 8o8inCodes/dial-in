/* ===== Coffee tester (playground): put a cup on the plate, read the verdict on its screen ===== */
const TEST = { target:'auto', res:null, rects:[], sig:'', slot:null, c:null, g:null, tex:null, note:'' };
const TW = 640, TH = 1200;
function buildTester() {
  const c = document.createElement('canvas'); c.width = TW; c.height = TH; TEST.c = c; TEST.g = c.getContext('2d'); TEST.tex = new T.CanvasTexture(c); TEST.tex.encoding = T.sRGBEncoding; TEST.tex.anisotropy = 8;
  const x = X.tester, z = Z.tester, g = gadd('tester', grp(x, TOP, z)), px = -0.1;
  // sensor plate with a sampling probe on a gooseneck
  put(rbox(0.16, 0.022, 0.18, 0.008, MT.black), px, 0.011, 0, g); put(cyl(0.052, 0.052, 0.004, MT.steel, 40), px, 0.024, 0, g); put(cyl(0.056, 0.056, 0.002, MT.brass, 40), px, 0.0225, 0, g);
  put(cyl(0.012, 0.014, 0.012, MT.chrome, 20), px - 0.062, 0.028, -0.07, g);
  put(tube([[px - 0.062, 0.03, -0.07], [px - 0.062, 0.2, -0.07], [px - 0.05, 0.245, -0.055], [px - 0.02, 0.25, -0.02], [px, 0.225, 0], [px, 0.19, 0]], 0.0045, MT.chrome, 36), 0, 0, 0, g);
  put(lathe([[0, 0], [0.004, 0.002], [0.007, 0.012], [0.007, 0.03], [0.0045, 0.034]], MT.brass, 16), px, 0.158, 0, g);
  // screen on a stand
  put(rbox(0.14, 0.012, 0.13, 0.006, MT.steel), 0.095, 0.006, -0.03, g); const arm = rbox(0.03, 0.2, 0.012, 0.004, MT.steel); arm.rotation.x = -0.3; put(arm, 0.095, 0.1, -0.055, g);
  const tg = grp(0.095, 0.205, -0.03, g); tg.rotation.x = -0.3; put(rbox(0.198, 0.356, 0.012, 0.005, MT.black), 0, 0, 0, tg);
  const scr = mesh(new T.PlaneGeometry(0.176, 0.33), screenMat(TEST.tex)); put(scr, 0, 0, 0.0066, tg); shadows(g); scr.castShadow = false;
  const n = V(0, Math.sin(0.3), Math.cos(0.3)), cen = V(x + 0.095, TOP + 0.205, z - 0.03);
  inter({ id:'tscreen', x: x + 0.095, z: z - 0.03, gear:'tester', mesh:scr, grp:'tester', tap(h) { if (!W.focus) return setFocus('tester', cen.clone().addScaledVector(n, camera.aspect < 1 ? 0.285 : 0.43), cen); testTap(h.uv); } });
  TEST.slot = slot('tester', x + px, TOP + 0.026, z, 'mat', null, 'tester'); TEST.slot.inter.grp = 'tester'; TEST.slot.onCup = c2 => { TEST.sig = ''; testCup(c2, true); };
  REDRAW.push(testDraw);
}
const cupSig = c => [Math.round(cupMass(c)), c.sugar, c.brew ? Math.round(c.brew.ml) + (c.brew.r ? 'r' : '') : ''].join('|');
function testTick() { // re-taste when something is added to the cup while it sits on the plate
  const s = TEST.slot, c = s && s.cup; if (!c || W.hold || !own('tester')) return; const sig = cupSig(c); if (sig !== TEST.sig) testCup(c, false);
}
function testCup(c, placed) {
  TEST.sig = cupSig(c); const vol = cupVol(c);
  if (vol < 5) { TEST.res = null; TEST.note = 'That cup is empty.'; if (placed) sfx('nope'); return testDraw(); }
  const mk = d => ({ drink:d, sugar:c.sugar, strong:(d === 'black' || d === 'white') && c.instant / vol * 100 > 2.5 });
  const cands = TEST.target !== 'auto' ? [TEST.target] : c.brew && c.brew.type === 'esp' ? ['espresso', 'americano', 'cappuccino', 'latte'] : c.brew && c.brew.type === 'fp' ? ['press'] : ['black', 'white', 'aulait'];
  let best = null; for (const d of cands) { const ev = judge(mk(d), c); if (!best || ev.score > best.ev.score) best = { d, ev }; }
  const ev = best.ev, tips = ev.fixes.filter(f => !/you served/.test(f)), dup = { 'Water temperature': /kettle|too cool|hotter|°C/, 'Milk temperature': /steam valve/, 'Milk texture': /foam|Stretch/i, 'Brew ratio': /shot earlier|run through|1:/ };
  for (const p of ev.parts) { if (p.score >= 0.95 || p.got === 'even' || /Extraction|Strength|strength|Puck/.test(p.label)) continue; const re = dup[p.label]; if (re && tips.some(t => re.test(t))) continue; tips.push(p.label + ': ' + p.got + '. Aim for ' + p.want + '.'); }
  if (ev.cap) tips.unshift(ev.cap);
  TEST.res = { drink:best.d, ev, tips:tips.slice(0, 4), secs:W.t - c.born, vol, temp:c.temp, bean:c.brew ? beanOf(c.brew.p).name : c.instant > 0 ? 'Instant' : '', strong:mk(best.d).strong };
  if (placed) sfx(ev.score >= 85 ? 'bell' : ev.score >= 50 ? 'beep' : 'bad'); testDraw();
}
function testDraw() {
  if (!TEST.g) return; const g = TEST.g, g0 = POS.g, bagel = "'Bagel Fat One', 'Arial Black', sans-serif", mono = "'DM Mono', monospace"; POS.g = g; TEST.rects = [];
  g.fillStyle = '#f5f0e6'; g.fillRect(0, 0, TW, TH); g.fillStyle = '#163b39'; g.fillRect(0, 0, TW, 96); ptxt('Coffee tester', 28, 66, 44, '#f0b33a', 'left', 400, bagel);
  const f = W.focus && W.focus.id === 'tester'; if (f) { g.fillStyle = '#f5f0e6'; g.strokeStyle = '#13201e'; g.lineWidth = 3; g.fillRect(500, 22, 116, 54); g.strokeRect(500, 22, 116, 54); ptxt('Done', 558, 58, 24, '#13201e', 'center', 700); TEST.rects.push({ x: 490, y: 0, w: 150, h: 96, fn: () => unfocus() }); }
  // what to judge the cup as
  g.fillStyle = '#e6dfcf'; g.fillRect(0, 96, TW, 78); ptxt('Judge it as', 28, 145, 24, '#5a6562', 'left', 600);
  ptxt('‹', 236, 150, 52, '#13201e', 'center', 700); ptxt('›', 604, 150, 52, '#13201e', 'center', 700); ptxt(TEST.target === 'auto' ? 'Best guess' : DRINKS[TEST.target].name, 420, 146, 30, '#13201e', 'center', 700);
  const opts = ['auto'].concat(DRINK_ORDER), step = k => () => { TEST.target = opts[(opts.indexOf(TEST.target) + k + opts.length) % opts.length]; const c = TEST.slot && TEST.slot.cup; if (c) testCup(c, false); };
  TEST.rects.push({ x: 180, y: 96, w: 150, h: 78, fn: step(-1) }, { x: 500, y: 96, w: 140, h: 78, fn: step(1) });
  const r = TEST.res;
  if (!r) {
    ptxt(TEST.note || 'No cup yet', 28, 270, 52, '#13201e', 'left', 400, bagel); let y = 330;
    for (const l of ['Make a drink, then stand the cup on the plate under the probe.', 'You get a score out of 100, how long the cup took from the moment you picked it off the stack, every number that was measured, and what to change.', 'Best guess works out which drink you were going for. Use the arrows to hold it to one recipe instead.', 'Sugar is scored as intended. The tester has no opinion on your sweet tooth.']) y = pwrap(l, 28, y + 20, 584, 27, '#3d4a47');
  } else {
    const ev = r.ev, col = ev.score >= 85 ? '#2b6a48' : ev.score >= 55 ? '#b9770e' : '#a8321f';
    ptxt(String(ev.score), 28, 300, 132, col, 'left', 400, bagel); const sx = ev.score === 100 ? 262 : ev.score >= 10 ? 196 : 122; ptxt('/100', sx, 300, 26, '#5a6562', 'left', 500, mono);
    pstars(sx + 62, 214, ev.stars); ptxt(DRINKS[r.drink].name + (r.strong ? ', strong' : ''), sx + 80, 262, 30, '#13201e', 'left', 700);
    g.fillStyle = '#163b39'; g.fillRect(28, 322, 584, 58); ptxt('Made in', 46, 361, 26, '#f5f0e6', 'left', 600); ptxt(mmss(r.secs), 160, 362, 32, '#f0b33a', 'left', 500, mono); ptxt(Math.round(r.vol) + ' ml   ' + Math.round(r.temp) + ' °C', 594, 361, 24, '#f5f0e6', 'right', 500, mono);
    let y = 414; if (r.bean) { ptxt(r.bean, 28, y, 22, '#5a6562', 'left', 600); y += 30; } y = pwrap(ev.taste, 28, y + 2, 584, 25, '#13201e', 600) + 8;
    for (const p of ev.parts) { // every measured number, with the target wherever it missed
      const ok = p.score >= 0.95 || p.got === 'even'; g.fillStyle = ok ? '#3f9467' : p.score >= 0.6 ? '#d99a1e' : '#c5392a'; g.beginPath(); g.arc(40, y + 4, 9, 0, 6.3); g.fill();
      ptxt(p.label, 62, y + 12, 23, '#13201e', 'left', 600); ptxt(p.got, 612, y + 12, 22, '#13201e', 'right', 500, mono); y += 33;
      if (!ok) { ptxt('want ' + p.want, 612, y + 4, 19, '#8a2a1c', 'right', 500, mono); y += 24; }
    }
    y += 8; g.fillStyle = '#13201e33'; g.fillRect(28, y, 584, 2); y += 34;
    if (!r.tips.length) { ptxt(ev.score >= 97 ? 'Nothing to fix.' : 'Close. Nothing worth changing.', 28, y + 6, 34, '#2b6a48', 'left', 400, bagel); pwrap('That is how it is supposed to taste. Now do it again, faster.', 28, y + 44, 584, 24, '#3d4a47'); }
    else { ptxt('Next time', 28, y + 4, 30, '#13201e', 'left', 400, bagel); y += 38; for (const t of r.tips) { if (y > TH - 50) break; ptxt('•', 30, y, 24, '#b9770e', 'left', 700); y = pwrap(t, 54, y, 558, 23, '#13201e') + 8; } }
  }
  POS.g = g0; TEST.tex.needsUpdate = true;
}
function testTap(uv) { if (!uv) return; const x = uv.x * TW, y = (1 - uv.y) * TH; for (const r of TEST.rects) if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) { sfx('beep'); r.fn(); testDraw(); return; } }

/* ===== Recipe checklist (playground): a clipboard that ticks each step as you actually do it ===== */
const GUIDE = { drink:'black', steps:null, sig:'', rects:[], c:null, g:null, tex:null, t:0, ok:0 };
const GW = 640, GH = 1040;
function buildGuide() {
  const c = document.createElement('canvas'); c.width = GW; c.height = GH; GUIDE.c = c; GUIDE.g = c.getContext('2d'); GUIDE.tex = new T.CanvasTexture(c); GUIDE.tex.encoding = T.sRGBEncoding; GUIDE.tex.anisotropy = 8;
  const x = X.guide, z = Z.guide, g = gadd('tester', grp(x, TOP, z)), tilt = 0.26;
  const tg = grp(0, 0.222, 0.02, g); tg.rotation.x = -tilt; put(rbox(0.272, 0.432, 0.008, 0.004, MT.wood), 0, 0, 0, tg);
  const paper = mesh(new T.PlaneGeometry(0.25, 0.40625), new T.MeshBasicMaterial({ map: GUIDE.tex, color: 0xf0f0f0, toneMapped: false })); put(paper, 0, -0.006, 0.0046, tg);
  put(rbox(0.09, 0.028, 0.012, 0.004, MT.brass), 0, 0.203, 0.008, tg); put(cyl(0.005, 0.005, 0.1, MT.chrome, 12), 0, 0.214, 0.012, tg).rotation.z = Math.PI / 2;
  const leg = rbox(0.03, 0.3, 0.008, 0.003, MT.woodD); leg.rotation.x = 0.3; put(leg, 0, 0.15, -0.058, g); put(rbox(0.272, 0.012, 0.02, 0.004, MT.woodD), 0, 0.006, 0.07, g);
  shadows(g); paper.castShadow = false;
  const n = V(0, Math.sin(tilt), Math.cos(tilt)), cen = V(x, TOP + 0.222, z + 0.02);
  inter({ id:'guide', x, z, gear:'tester', mesh:paper, grp:'guide', tap(h) { if (!W.focus) return setFocus('guide', cen.clone().addScaledVector(n, camera.aspect < 1 ? 0.38 : 0.46), cen); guideTap(h.uv); } });
  GUIDE.sig = ''; REDRAW.push(guideDraw);
}
const guideCup = () => { let b = null; for (const c of CUPS) if (c.trash == null && (!b || c.born > b.born)) b = c; return b; };
const rg = (v, lo, hi) => v < lo ? 'todo' : v > hi ? 'bad' : 'ok';
// every step is read off the bar as it stands: ok, todo, bad (overshot or wrong), wait, now
function guideSteps(d) {
  const c = guideCup(), st = [], add = (t, s, v) => st.push({ t, s, v: v || '' }), bk = d === 'press' ? (FP.bean || HG.bean) : (PF.bean || EG.bean), b = BEANTYPES[c && c.brew && c.brew.p && c.brew.p.bean] || BEANTYPES[bk] || BEANTYPES[S.bean] || BEANTYPES.house, gr = n => Math.round(n) + ' g', deg = n => Math.round(n) + ' °C';
  const kettle = (lo, hi, pouredT) => pouredT != null ? [pouredT >= lo - 0.5 && pouredT <= hi + 0.5 ? 'ok' : 'bad', 'poured at ' + deg(pouredT)] : K.water < 60 ? ['todo', K.water > 5 ? 'too little water' : 'kettle empty'] : K.temp < lo ? ['todo', deg(K.temp)] : K.temp > hi ? ['wait', deg(K.temp) + ', too hot'] : ['ok', deg(K.temp)];
  if (d === 'black' || d === 'white' || d === 'aulait') {
    const wt = d === 'black' ? [170, 230, 195] : d === 'white' ? [150, 195, 170] : [95, 125, 110];
    add('Take a cup, stand it on a scale, tap the display to tare', c && (c.slot && c.slot.scale || cupMass(c) > 0.5) ? 'ok' : 'todo');
    add('Instant coffee: 2 level spoons, 4 g', c ? rg(c.instant, 4, 4) : 'todo', c ? c.instant + ' g' + (c.instant > 4 ? ', strong' : '') : '');
    const k = kettle(80, 92, c && c.water > 5 ? c.waterT : null); add('Boil the kettle, then let it settle to 80 to 92 °C', k[0], k[1]);
    add('Pour water to about ' + wt[2] + ' g', c ? rg(c.water, wt[0], wt[1]) : 'todo', c ? gr(c.water) : '');
    if (d === 'white') add('A splash of cold milk, 20 to 45 g', c ? rg(c.milkCold, 18, 45) : 'todo', c ? gr(c.milkCold) : '');
    if (d === 'aulait') { const J = FR.jug, inCup = !!c && c.milkHot > 5;
      add('About 120 g of milk into the frother', inCup || J.done || J.running ? 'ok' : rg(J.milk, 100, 170), inCup ? '' : gr(J.milk));
      add('Press its button and wait for the bell', inCup || J.done ? 'ok' : J.running ? 'wait' : 'todo', !inCup && J.milk > 1 ? deg(J.temp) : '');
      add('Pour 90 to 125 g of the hot milk into the cup', c ? rg(c.milkHot, 90, 130) : 'todo', c ? gr(c.milkHot) : ''); }
  } else if (d === 'press') {
    const brew = c && c.brew && c.brew.type === 'fp' ? c.brew : null, p = brew ? brew.p : FP.plunged ? FP.p : null, inPress = FP.grounds > 0 || !!p, ground = inPress || HG.grounds > 0;
    const dose = p ? p.dose : FP.grounds > 0 ? FP.grounds : HG.beans + HG.grounds, clicks = inPress ? Math.round(((p ? p.grind : FP.grind) - 150) / 45) : ground ? Math.round((HG.grind - 150) / 45) : S.hclicks;
    add('Hold a bag of beans over the hand grinder: 20 g', rg(dose, 19, 21.5), dose.toFixed(1) + ' g' + (dose > 0.05 ? ', ' + b.name : ''));
    add('Grinder dial at 19 to 24 clicks: coarse', clicks >= 19 && clicks <= 24 ? 'ok' : ground ? 'bad' : 'todo', clicks + ' clicks' + (clicks < 19 ? ', too fine' : clicks > 24 ? ', too coarse' : ''));
    add('Take the grinder handle round and round until it spins free', inPress || (HG.grounds > 0 && HG.beans < 0.05) ? 'ok' : 'todo', !inPress && HG.beans > 0.05 ? HG.beans.toFixed(1) + ' g left' : '');
    add('Tip the grounds into the press. Tare its scale', inPress ? 'ok' : 'todo');
    const wet = FP.water > 5 || !!p, k = kettle(b.fpT[0], b.fpT[1], wet ? (p ? p.temp : FP.wtemp) : null); add('Kettle at ' + b.fpT[0] + ' to ' + b.fpT[1] + ' °C', k[0], k[1]);
    const w = p ? p.water : FP.water; add('Pour 300 g of water into the press', rg(w, 285, 318), gr(w));
    const t = p ? p.time : FP.t, inWin = t >= b.fpS[0] && t <= b.fpS[1];
    add('Tap the press, drag down to plunge between ' + mmss(b.fpS[0]) + ' and ' + mmss(b.fpS[1]), p ? (inWin ? 'ok' : 'bad') : FP.steeping && inWin ? 'now' : FP.steeping && t > b.fpS[1] ? 'bad' : FP.steeping ? 'wait' : 'todo', FP.steeping || p ? mmss(t) + (p ? '' : inWin ? ', plunge now' : t > b.fpS[1] ? ', too long' : '') : '');
    add('Pour it all into a cup', brew ? rg(brew.ml, 200, 999) : 'todo', brew ? Math.round(brew.ml) + ' ml' : '');
  } else {
    const brew = c && c.brew && c.brew.type === 'esp' ? c.brew : null, done = !!(brew && brew.r), p = brew ? brew.p : null, stale = PF.spent && !brew, big = d !== 'espresso';
    const dose = p ? p.dose : PF.dose, tamp = p ? p.tamp : PF.tamp, lo = b.ratio[0] * (dose || 18), hi = b.ratio[1] * (dose || 18);
    const hop = p ? p.dose : EG.beans + (stale ? 0 : PF.dose);
    add('Hold a bag of beans over the grinder: 18 g into the hopper', rg(hop, 17, 19), p ? '' : EG.beans.toFixed(1) + ' g in the hopper');
    add('Portafilter under the grinder until the hopper is empty', stale ? 'bad' : !p && EG.beans > 0.05 ? 'todo' : rg(dose, 17, 19), stale ? 'old puck inside, knock it out' : dose.toFixed(1) + ' g' + (dose > 0.05 ? ', ' + b.name : ''));
    const clump = p ? (p.clump || 0) : clumpMean(), tilt = p ? (p.tilt || 0) : (PF.tilt || 0), dosed = !stale && dose > 1;
    add('On the tamp mat: needle tool, slow circles until no clumps are left', !dosed ? 'todo' : clump < 0.2 ? 'ok' : tamp != null ? 'bad' : 'todo', !dosed ? '' : clump < 0.2 ? 'even' : clump < 0.5 ? 'a few clumps' : 'clumpy');
    add('Tamper: drag straight down to the click, about 15 kg', stale || tamp == null ? 'todo' : tamp >= 12 && tilt <= 0.045 ? 'ok' : 'bad', !stale && tamp != null ? Math.round(tamp) + ' kg' + (tamp < 12 ? ', too soft' : tilt > 0.045 ? ', crooked' : ', level') : '');
    const onTray = !!c && (!!brew || (TRAY.cup === c && held !== PF && !PF.rest && PF.tamp != null && !PF.spent)), wrong = !!c && c.small === big;
    add('Lock it in. ' + (big ? 'Large' : 'Small') + ' cup on the tray scale', onTray ? (wrong ? 'bad' : 'ok') : 'todo', c && (onTray || TRAY.cup === c) && wrong ? 'wrong cup size' : '');
    add('Press brew. Stop it at ' + Math.round(lo) + ' to ' + Math.round(hi) + ' g', done ? (brew.r.ratio >= b.ratio[0] - 0.06 && brew.r.ratio <= b.ratio[1] + 0.06 ? 'ok' : 'bad') : E.pump ? (E.mass >= lo - 3 ? 'now' : 'wait') : 'todo',
      done ? Math.round(brew.ml) + ' g in ' + brew.r.time.toFixed(0) + ' s' : E.pump ? E.mass.toFixed(0) + ' g, ' + E.t.toFixed(0) + ' s' + (E.mass >= lo - 3 ? ', stop now' : '') : 'aim for ' + b.espT);
    if (d === 'americano') add('Add 100 to 140 g of hot water from the kettle', c ? rg(c.water, 100, 140) : 'todo', c ? gr(c.water) : '');
    const m = DRINKS[d].milk;
    if (m) { const J = PT.jug, inCup = !!c && c.milkHot > 5, amt = d === 'latte' ? [220, 300, 250] : [130, 200, 150], foam = inCup ? c.foam * 100 : J.foam * 100, fOk = foam >= m.foam[0] && foam <= m.foam[1];
      add('About ' + amt[2] + ' g of milk into the pitcher', inCup || J.done || W.steam ? 'ok' : rg(J.milk, amt[0], amt[1]), inCup ? '' : gr(J.milk));
      add('Tap the wand with the pitcher. Open the knob. Close it at 60 to 65 °C', inCup ? (c.milkTemp >= 57 && c.milkTemp <= 66.5 ? 'ok' : 'bad') : J.done ? (J.temp >= 55 && J.temp <= 68 ? 'ok' : 'bad') : W.steam ? (J.temp >= 59 ? 'now' : 'wait') : 'todo', inCup ? deg(c.milkTemp) : J.milk > 1 ? deg(J.temp) + (W.steam && J.temp >= 59 ? ', close now' : '') : '');
      add('Stretch: hold on the pitcher under 40 °C for ' + m.foam[0] + ' to ' + m.foam[1] + '% foam', inCup || J.done ? (fOk ? 'ok' : 'bad') : fOk ? 'ok' : foam > m.foam[1] ? 'bad' : W.steam ? 'wait' : 'todo', (J.milk > 1 || inCup) ? Math.round(foam) + '% foam' : '');
      add('Pour ' + m.amt[0] + ' to ' + m.amt[1] + ' g into the cup', c ? rg(c.milkHot, m.amt[0], m.amt[1]) : 'todo', c ? gr(c.milkHot) : ''); }
  }
  const onT = !!c && !!TEST.slot && TEST.slot.cup === c; add('Stand the cup on the tester', onT ? 'ok' : 'todo', onT && TEST.res ? TEST.res.ev.score + ' / 100' : '');
  return st;
}
function guideTick(dt) {
  if (!GUIDE.g || !own('tester')) return; GUIDE.t -= dt; if (GUIDE.t > 0) return; GUIDE.t = 0.15;
  const st = guideSteps(GUIDE.drink), sig = GUIDE.drink + st.map(s => s.s + s.v).join('~'); if (sig === GUIDE.sig) return;
  const ok = st.filter(s => s.s === 'ok').length; if (GUIDE.sig && ok > GUIDE.ok) beep(1760, 0.09, 'sine', 0.035); GUIDE.ok = ok; GUIDE.sig = sig; GUIDE.steps = st; guideDraw();
}
const GCOL = { ok:'#2b6a48', bad:'#a8321f', wait:'#b9770e', now:'#b9770e', todo:'#5a6562' };
function guideBox(g, x, y, sz, s) {
  g.lineWidth = 3; g.strokeStyle = '#13201e'; g.fillStyle = s === 'ok' ? '#3f9467' : s === 'bad' ? '#c5392a' : s === 'now' ? '#f0b33a' : '#fffdf6'; g.fillRect(x, y, sz, sz); g.strokeRect(x, y, sz, sz);
  g.strokeStyle = '#fffdf6'; g.lineWidth = sz * 0.14; g.lineCap = 'round'; g.beginPath();
  if (s === 'ok') { g.moveTo(x + sz * 0.22, y + sz * 0.54); g.lineTo(x + sz * 0.43, y + sz * 0.74); g.lineTo(x + sz * 0.79, y + sz * 0.28); }
  else if (s === 'bad') { g.moveTo(x + sz * 0.27, y + sz * 0.27); g.lineTo(x + sz * 0.73, y + sz * 0.73); g.moveTo(x + sz * 0.73, y + sz * 0.27); g.lineTo(x + sz * 0.27, y + sz * 0.73); }
  g.stroke(); g.lineCap = 'butt';
}
function guideDraw() {
  if (!GUIDE.g) return; const g = GUIDE.g, g0 = POS.g, bagel = "'Bagel Fat One', 'Arial Black', sans-serif", mono = "'DM Mono', monospace"; POS.g = g; GUIDE.rects = [];
  const st = GUIDE.steps || (GUIDE.steps = guideSteps(GUIDE.drink)), f = W.focus && W.focus.id === 'guide', cur = st.findIndex(s => s.s === 'todo' || s.s === 'wait' || s.s === 'now'), bad = st.filter(s => s.s === 'bad').length, name = DRINKS[GUIDE.drink].name;
  g.fillStyle = '#fbf8ef'; g.fillRect(0, 0, GW, GH);
  if (!f) { // from where you stand: only the step you are on, large
    g.fillStyle = '#163b39'; g.fillRect(0, 60, GW, 150); ptxt('Checklist', 32, 112, 30, '#f5f0e6', 'left', 600); ptxt(name, 32, 184, 62, '#f0b33a', 'left', 400, bagel);
    if (cur < 0) { ptxt(bad ? bad + ' to fix' : 'All done', 32, 400, 96, bad ? GCOL.bad : GCOL.ok, 'left', 400, bagel); pwrap(bad ? 'Tap the board to see which steps went wrong.' : 'Every step ticked. Take a fresh cup to go again.', 32, 490, 580, 44, '#13201e', 600); }
    else { const s = st[cur]; ptxt('Step ' + (cur + 1) + ' of ' + st.length, 32, 290, 40, '#5a6562', 'left', 600); const y = pwrap(s.t, 32, 372, 580, 58, '#13201e', 700); if (s.v) { g.fillStyle = s.s === 'now' ? '#f0b33a' : '#efe8d6'; g.fillRect(0, y - 16, GW, 124); ptxt(s.v, 32, y + 68, s.v.length > 14 ? 50 : 76, s.s === 'now' ? '#13201e' : GCOL[s.s], 'left', 500, mono); } }
    const n = st.length, sz = Math.min(52, (GW - 64 - (n - 1) * 12) / n); st.forEach((s, i) => { const x = 32 + i * (sz + 12); guideBox(g, x, GH - 120, sz, s.s); if (i === cur) { g.fillStyle = '#f0b33a'; g.fillRect(x, GH - 120 + sz + 8, sz, 8); } });
  } else {
    g.fillStyle = '#163b39'; g.fillRect(0, 60, GW, 96); ptxt('Checklist', 28, 126, 44, '#f0b33a', 'left', 400, bagel);
    g.fillStyle = '#f5f0e6'; g.strokeStyle = '#13201e'; g.lineWidth = 3; g.fillRect(500, 82, 116, 54); g.strokeRect(500, 82, 116, 54); ptxt('Done', 558, 118, 24, '#13201e', 'center', 700); GUIDE.rects.push({ x: 480, y: 60, w: 160, h: 96, fn: () => unfocus() });
    g.fillStyle = '#e6dfcf'; g.fillRect(0, 156, GW, 78); ptxt('‹', 60, 211, 56, '#13201e', 'center', 700); ptxt('›', 580, 211, 56, '#13201e', 'center', 700); ptxt(name, 320, 206, 34, '#13201e', 'center', 700);
    const step = k => () => { GUIDE.drink = DRINK_ORDER[(DRINK_ORDER.indexOf(GUIDE.drink) + k + DRINK_ORDER.length) % DRINK_ORDER.length]; GUIDE.steps = guideSteps(GUIDE.drink); GUIDE.sig = ''; };
    GUIDE.rects.push({ x: 0, y: 156, w: 200, h: 78, fn: step(-1) }, { x: 440, y: 156, w: 200, h: 78, fn: step(1) });
    let y = 262;
    st.forEach((s, i) => {
      g.font = "600 25px 'Familjen Grotesk', 'Trebuchet MS', sans-serif"; let lines = 1, line = ''; for (const w of s.t.split(' ')) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > 530 && line) { lines++; line = w; } else line = t; }
      const h = lines * 32 + (s.v ? 28 : 0) + 14; if (i === cur) { g.fillStyle = '#fdeecb'; g.fillRect(0, y - 8, GW, h + 4); g.fillStyle = '#f0b33a'; g.fillRect(0, y - 8, 10, h + 4); }
      guideBox(g, 28, y, 34, s.s); const ty = pwrap(s.t, 82, y + 24, 530, 25, s.s === 'ok' ? '#5a6562' : '#13201e', 600); if (s.v) ptxt(s.v, 82, ty - 4, 22, GCOL[s.s], 'left', 500, mono); y += h + 6;
    });
    if (y < GH - 90 && DRINKS[GUIDE.drink].needs.some(q => q === 'press' || q === 'espresso')) { const b = BEANTYPES[GUIDE.drink === 'press' ? (FP.bean || HG.bean || S.bean) : (PF.bean || EG.bean || S.bean)] || BEANTYPES.house; g.fillStyle = '#13201e33'; g.fillRect(28, y + 2, 584, 2); ptxt(b.name + ', ' + b.roast.toLowerCase(), 28, y + 36, 22, '#b9770e', 'left', 700); pwrap(GUIDE.drink === 'press' ? b.fp : b.esp, 28, y + 64, 584, 21, '#3d4a47'); }
  }
  POS.g = g0; GUIDE.tex.needsUpdate = true;
}
function guideTap(uv) { if (!uv) return; const x = uv.x * GW, y = (1 - uv.y) * GH; for (const r of GUIDE.rects) if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) { sfx('beep'); r.fn(); guideDraw(); return; } }

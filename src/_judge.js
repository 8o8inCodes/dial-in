function judge(o, c) {
  const d = DRINKS[o.drink], parts = [], fixes = [];
  const add = (label, score, w, got, want, key) => parts.push({ label, score: clamp(score, 0, 1), w, got, want, key });
  const vol = cupVol(c), milk = c.milkCold + c.milkHot, sp = n => n + (n === 1 ? ' spoon' : ' spoons');
  const sugar = w => add('Sugar', c.sugar === o.sugar ? 1 : Math.abs(c.sugar - o.sugar) === 1 ? 0.35 : 0, w, sp(c.sugar), sp(o.sugar));
  const hot = () => add('Serving temperature', win(c.temp, 58, 85, 14), 8, Math.round(c.temp) + ' °C', '60 °C or hotter');
  let taste = '', cap = null, zero = false, r = c.brew && c.brew.r;
  if (o.drink === 'black' || o.drink === 'white' || o.drink === 'aulait') {
    const au = o.drink === 'aulait', str = vol > 0 ? c.instant / vol * 100 : 0, tw = o.strong ? [2.6, 3.6] : [1.7, 2.45];
    add('Coffee strength', c.instant > 0 ? win(str, tw[0], tw[1], 1.0) : 0, 28, c.instant + ' g in ' + Math.round(vol) + ' ml', o.strong ? '6 g per 200 ml' : '4 g per 200 ml', true);
    add('Cup volume', win(vol, au ? 200 : 170, au ? 270 : 235, 60), 12, Math.round(vol) + ' ml', au ? '200 to 270 ml' : '170 to 235 ml', true);
    add('Water temperature', c.water > 0 ? win(c.waterT, 78, 93, 12) : 0, 14, c.water > 0 ? Math.round(c.waterT) + ' °C' : 'no water', '80 to 92 °C, off the boil');
    if (au) { add('Hot milk', win(c.milkHot, 90, 140, 45), 18, Math.round(c.milkHot) + ' ml hot', '90 to 140 ml', true); add('Milk temperature', c.milkHot > 0 ? win(c.milkTemp, 55, 68, 12) : 0, 10, c.milkHot > 0 ? Math.round(c.milkTemp) + ' °C' : 'none', '55 to 68 °C'); }
    else if (o.drink === 'white') add('Milk', win(milk, 18, 45, 25), 16, Math.round(milk) + ' ml', '20 to 45 ml', true);
    else add('No milk', win(milk, 0, 3, 20), 16, milk > 3 ? Math.round(milk) + ' ml of milk' : 'none', 'none', true);
    sugar(12); hot();
    if (c.instant <= 0) { zero = true; cap = 'There is no coffee in this cup.'; taste = 'Hot water with ambitions.'; }
    else if (c.water > 0 && c.waterT > 96) taste = 'Scalded. Boiling water gives instant a burnt, bitter edge.';
    else if (c.water > 0 && c.waterT < 72) taste = 'Lukewarm and flat. Half the granules never dissolved.';
    else if (str < tw[0] - 0.3) taste = 'Thin and watery. Brown water, mostly.';
    else if (str > tw[1] + 0.5) taste = 'Harsh and muddy. Far too much powder.';
    else taste = 'As good as instant gets: hot, clean and honest.';
    if (c.instant > 0 && str < tw[0]) fixes.push('Stronger: add a spoon of coffee or pour less water.');
    if (str > tw[1]) fixes.push('Lighter: one spoon less, or more water.');
    if (c.water > 0 && c.waterT > 93) fixes.push('Let the kettle sit a few seconds after it clicks off. Aim for 80 to 92 °C.');
    if (c.water > 0 && c.waterT < 78) fixes.push('The water was too cool. Pour sooner after the boil.');
  } else if (o.drink === 'press') {
    if (!c.brew || c.brew.type !== 'fp') { zero = true; cap = 'There is no French press coffee in this cup.'; add('French press coffee', 0, 60, 'missing', 'brewed in the press', true); taste = 'Not what they ordered.'; }
    else {
      const p = c.brew.p, b = beanOf(p);
      add('Extraction', win(r.ey, 18.5, 21.5, 2.5), 34, r.ey.toFixed(1) + ' %', '18.5 to 21.5 %'); add('Strength', win(r.tds, 1.3, 1.7, 0.4), 24, r.tds.toFixed(2) + ' % TDS', '1.3 to 1.7 %');
      add('Cup size', win(c.brew.ml, 200, 290, 70), 8, Math.round(c.brew.ml) + ' ml', '200 to 290 ml', true); add('Water temperature', win(p.temp, b.fpT[0], b.fpT[1], 6), 9, Math.round(p.temp) + ' °C', b.fpT[0] + ' to ' + b.fpT[1] + ' °C');
      add('Steep time', win(p.time, b.fpS[0], b.fpS[1], 120), 9, mmss(p.time), mmss(b.fpS[0]) + ' to ' + mmss(b.fpS[1])); add('Clean cup', win(p.grind, 900, 9999, 300), 8, p.grind < 900 ? 'silty' : 'clean', 'coarse grind, no silt');
      taste = brewTaste(r.ey, 18.5, 21.5, r.tds, 1.3, 1.7, b) + (p.grind < 800 ? ' Gritty silt at the bottom.' : ''); brewFix(fixes, r.ey, 18.5, 21.5, r.tds, 1.3, 1.7, 'fp', b);
    }
    add('No milk', win(milk, 0, 3, 20), 6, milk > 3 ? Math.round(milk) + ' ml' : 'none', 'none'); sugar(8); hot();
  } else {
    if (!c.brew || c.brew.type !== 'esp' || !r) { zero = true; cap = 'There is no espresso in this cup.'; add('Espresso', 0, 60, 'missing', 'a double shot', true); taste = 'Not what they ordered.'; }
    else {
      const p = c.brew.p, b = beanOf(p);
      add('Extraction', win(r.ey, 18.5, 21.5, 2.5), 30, r.ey.toFixed(1) + ' %', '18.5 to 21.5 %'); add('Strength', win(r.tds, 8, 12, 3), 18, r.tds.toFixed(1) + ' % TDS', '8 to 12 %');
      add('Brew ratio', win(r.ratio, b.ratio[0], b.ratio[1], 0.8), 12, '1:' + r.ratio.toFixed(1), '1:' + b.ratio[0] + ' to 1:' + b.ratio[1], true); add('Dose', win(p.dose, 17, 19, 2.5), 6, p.dose.toFixed(1) + ' g', '17 to 19 g');
      add('Puck prep', 1 - 3 * p.channel, 10, p.channel > 0.2 ? 'channeled' : p.channel > 0.09 ? 'some channeling' : 'even', 'even flow');
      taste = p.channel > 0.2 ? 'Sour and bitter in the same sip. The water punched a channel through the puck.' : brewTaste(r.ey, 18.5, 21.5, r.tds, 8, 12, b);
      if (p.channel > 0.09 && p.clump > 0.3) fixes.push('Clumps in the bed. Stir the grounds with the needle tool until none are left, then tamp.');
      else if (p.channel > 0.09 && p.tilt > 0.045) fixes.push('The tamp was crooked. Drag straight down so the puck sits level.');
      else if (p.channel > 0.2) fixes.push(p.tamp < 10 ? 'Tamp firmer, about 15 kg.' : 'Keep the dose near 18 g so the puck seals.');
      brewFix(fixes, r.ey, 18.5, 21.5, r.tds, 8, 12, 'esp', b);
    }
    if (o.drink === 'americano') add('Hot water added', win(c.water, 100, 140, 60), 12, Math.round(c.water) + ' ml', '100 to 140 ml', true);
    else if (d.milk) {
      add('Milk temperature', c.milkHot > 0 ? win(c.milkTemp, 57, 66, 12) : 0, 12, c.milkHot > 0 ? Math.round(c.milkTemp) + ' °C' : 'none', '57 to 66 °C');
      add('Milk texture', c.milkHot > 0 ? win(c.foam * 100, d.milk.foam[0], d.milk.foam[1], 20) * (1 - Math.min(c.coarse, 0.7)) : 0, 14, Math.round(c.foam * 100) + '% foam' + (c.coarse > 0.25 ? ', big bubbles' : ''), d.milk.foam[0] + ' to ' + d.milk.foam[1] + '% foam, fine bubbles');
      add('Milk amount', win(c.milkHot, d.milk.amt[0], d.milk.amt[1], 45), 10, Math.round(c.milkHot) + ' ml', d.milk.amt[0] + ' to ' + d.milk.amt[1] + ' ml', true);
      if (c.milkHot > 0 && c.milkTemp > 70) { taste += ' The milk tastes cooked.'; fixes.push('Close the steam valve at 60 to 65 °C.'); }
      if (c.coarse > 0.25) { taste += ' Foam full of big soapy bubbles.'; fixes.push('Stretch only while the milk is under 40 °C, then let it roll.'); }
      if (c.milkHot > 0 && c.foam * 100 < d.milk.foam[0]) fixes.push('More foam: hold the stretch longer at the start.');
      if (c.foam * 100 > d.milk.foam[1]) fixes.push('Less foam: stretch for a shorter time.');
    } else add('Nothing added', win(milk + c.water, 0, 3, 20), 6, milk + c.water > 3 ? Math.round(milk + c.water) + ' ml extra' : 'straight', 'straight');
    sugar(5);
  }
  let score = parts.reduce((a, x) => a + x.score * x.w, 0) / parts.reduce((a, x) => a + x.w, 0) * 100;
  const miss = parts.find(x => x.key && x.score < 0.25);
  if (miss && !cap) { score = Math.min(score, 45); cap = 'That is not ' + (/^[AEIOU]/.test(d.name) ? 'an ' : 'a ') + d.name.toLowerCase() + '. ' + miss.label + ': ' + miss.got + '.'; }
  if (zero) score = Math.min(score, 20);
  score = Math.round(clamp(score, 0, 100));
  parts.forEach(x => { if (x.score < 0.6 && fixes.length < 4 && !/Extraction|Strength|strength|Water temp|Milk te|Puck/.test(x.label)) fixes.push(x.label + ': you served ' + x.got + ', they wanted ' + x.want + '.'); });
  return { score, stars: Math.max(0.5, Math.round(score / 10) / 2), parts, taste, fixes, cap };
}
function brewTaste(ey, lo, hi, tds, tlo, thi, b) {
  let t = ey < lo - 0.2 ? 'Sour, salty and thin. Under-extracted.' : ey > hi + 0.2 ? 'Bitter, dry and hollow. Over-extracted.' : 'Sweet and balanced. ' + b.notes[0].toUpperCase() + b.notes.slice(1) + ' come through.';
  if (tds < tlo) t += ' Watery body.'; else if (tds > thi) t += ' Heavy, almost syrupy.'; return t;
}
function brewFix(fixes, ey, lo, hi, tds, tlo, thi, m, b) {
  if (b && b !== BEANTYPES.house && (ey < lo - 0.2 || ey > hi + 0.2)) fixes.push(b.name + ' is a ' + b.roast.toLowerCase() + '. ' + (m === 'esp' ? b.esp : b.fp));
  if (ey < lo - 0.2) fixes.push(m === 'esp' ? 'Extract more: grind finer so the shot runs slower. Aim for ' + (b ? b.espT : '25 to 30 s') + '.' : 'Extract more: grind finer, use hotter water or steep longer.');
  if (ey > hi + 0.2) fixes.push(m === 'esp' ? 'Extract less: grind coarser, or stop the shot earlier.' : 'Extract less: grind coarser or plunge sooner.');
  if (tds < tlo && ey >= lo - 0.2) fixes.push(m === 'esp' ? 'Stronger: stop the shot earlier or dose more.' : 'Stronger: more coffee for the same water.');
  if (tds > thi && ey <= hi + 0.2) fixes.push(m === 'esp' ? 'Lighter: let a little more run through.' : 'Lighter: less coffee for the same water.');
}

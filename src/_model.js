/* brew model: extraction saturates near 30%, X = 1 lands on 20% */
const win = (v, lo, hi, tol) => (v >= lo && v <= hi) ? 1 : clamp(1 - (v < lo ? lo - v : v - hi) / tol, 0, 1);
const eyX = x => 30 * (1 - Math.pow(3, -Math.max(0, x)));
function semiFlow(p, shift) { return 1.6 * Math.pow(p.grind / ((251 + shift) * beanOf(p).gk), 3.5) * Math.pow(18 / p.dose, 1.5) * (1 + 1.5 * (p.channel || 0)); }
function shotResult(p) {
  const ratio = p.yield / p.dose, x = p.yield < 2 ? 0 : beanOf(p).sol * Math.pow(p.time / 27, 0.8) * Math.pow(ratio / 2, 0.2) * (1 - 0.45 * p.channel), ey = eyX(x);
  return { ey, tds: p.yield > 0 ? ey * p.dose / p.yield : 0, ratio, time: p.time };
}
function fpResult(p, shift) {
  const ratio = p.water / p.dose, x = beanOf(p).sol * Math.pow(Math.max(p.time, 1) / 240, 0.35) * Math.pow((1100 + shift) / p.grind, 0.5) * (1 + 0.02 * (p.temp - 94)) * Math.pow(ratio / 15, 0.15), ey = eyX(x);
  return { ey, tds: ey * p.dose / Math.max(1, p.water - 2 * p.dose), ratio, time: p.time, temp: p.temp };
}


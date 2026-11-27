/* ===== Main loop and boot ===== */
let lastTs = 0, posWas = false, testWas = false, guideWas = false, joyOff = null;
// a fault in one part is recorded and skipped: it must never stop the loop or the picture
function noteErr(e, where) { W.errN = (W.errN || 0) + 1; if (W.errN > 500) return; const m = (where || '') + ': ' + String(e && e.message || e).slice(0, 110) + ' ' + String(e && e.stack || '').split('\n').slice(0, 3).join(' ').replace(/https?:\/\/[^\s)]*\//g, '').slice(0, 170); if (m !== W.err) { W.err = m; try { console.error(m); } catch (x) { /* ignore */ } } }
const guard = (name, f, a) => { try { f(a); } catch (e) { noteErr(e, name); } };
function frame(ts) {
  requestAnimationFrame(frame);
  const raw = (ts - lastTs) / 1000 || 0, dt = Math.min(0.05, raw); lastTs = ts;
  W.t += dt; if (W.phase === 'open') W.clock = (W.clock || 0) + dt;
  guard('player', updatePlayer, dt); if (W.edit.drag) guard('edit', editFrame, dt);
  if (W.hold) guard('hold', () => { W.holdT += dt; if (!W.hold.hold()) endHold(); else if (W.hold.holdTick) W.hold.holdTick(dt); });
  guard('stations', updateStations, dt); guard('people', updatePeople, dt); guard('hands', updateMovables, dt); guard('steam', updateSteam, dt); guard('pour', updateStreams); guard('loops', updateLoops);
  guard('screens', () => { const pf = !!(W.focus && W.focus.id === 'pos'); if (pf !== posWas) { posWas = pf; posDraw(); } const tf = !!(W.focus && W.focus.id === 'tester'); if (tf !== testWas) { testWas = tf; testDraw(); } const gf = !!(W.focus && W.focus.id === 'guide'); if (gf !== guideWas) { guideWas = gf; guideDraw(); }
    const jo = !COARSE || !!W.focus; if (jo !== joyOff) { joyOff = jo; joy.classList.toggle('off', jo); } });
  guard('render', () => renderer.render(scene, camera));
  // drop detail when the device cannot keep up
  if (raw > 0 && raw < 1) { W.fps = lerp(W.fps, 1 / raw, 0.05); W.fpsT += raw; if (W.fpsT > 3 && S.quality === 'auto') { W.fpsT = 1.5; if (W.fps < 27 && W.qLevel > 0) { W.qLevel--; setQuality(W.qLevel); W.fps = 45; } } }
}
function start(hot) {
  loadSave(hot); resize(); buildMaterials(); keyLight = buildLights(); buildRoom(); buildFx(); applyTheme(); barMark = scene.children.length; redrawMark = REDRAW.length; buildBar();
  W.qLevel = S.quality === 'low' ? 0 : 2; if (S.quality === 'low') setQuality(0);
  updatePlayer(0); updateMovables(1); posDraw();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { REDRAW.forEach(f => f()); TICKETS.forEach(t => t.redraw()); }).catch(() => {});
  requestAnimationFrame(frame);
}
const hotApi = window.claude && window.claude.hot;
if (hotApi && hotApi.snapshot) hotApi.snapshot(() => S);
if (hotApi && hotApi.ready) hotApi.ready(start); else start(hotApi && hotApi.data ? hotApi.data : {});

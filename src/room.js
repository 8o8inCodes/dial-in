/* ===== Room: floor, walls, window, bar, lamps, furniture ===== */
const SINK = { x:-2.55, w:0.4, d:0.34 };
let openSign = null; const ROOM = {};
function worldUV(m, k) { // map texture by world position so separate slabs share one grain
  const g = m.geometry, p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + m.position.x) * k, (p.getZ(i) + m.position.z) * k + (p.getY(i)) * k);
  uv.needsUpdate = true; return m;
}
function buildRoom() {
  // floor: glazed tiles
  const shade = (hex, k) => '#' + new T.Color(hex).multiplyScalar(k).getHexString();
  const floorDraw = (g, w, a, b) => { const cols = [a, b]; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = cols[(i + j) % 2]; g.fillRect(i * 128, j * 128, 128, 128); g.fillStyle = 'rgba(0,0,0,0.035)'; for (let k = 0; k < 40; k++) g.fillRect(i * 128 + Math.random() * 128, j * 128 + Math.random() * 128, 2, 2); } g.strokeStyle = shade(new T.Color(a).lerp(new T.Color(b), 0.5).getHex(), 0.62); g.lineWidth = 3; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, w); g.moveTo(0, i * 128); g.lineTo(w, i * 128); g.stroke(); } };
  const ft = canvasTex(512, 512, (g, w) => floorDraw(g, w, '#e7dfcc', '#d9cfb6')); ROOM.drawFloor = (a, b) => { floorDraw(ft.image.getContext('2d'), 512, a, b); ft.needsUpdate = true; };
  const fb = canvasTex(512, 512, (g, w) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, w); g.strokeStyle = '#000'; g.lineWidth = 4; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, w); g.moveTo(0, i * 128); g.lineTo(w, i * 128); g.stroke(); } }, false);
  [ft, fb].forEach(t => { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(4.4, 4.4); });
  const floor = mesh(new T.PlaneGeometry(8.8, 9), std({ map: ft, bumpMap: fb, bumpScale: 0.002, roughness: 0.22, metalness: 0 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; put(floor, 0, 0, -1.9);
  const pave = mesh(new T.PlaneGeometry(60, 14), std({ color: 0x8e9692, roughness: 0.95 })); pave.rotation.x = -Math.PI / 2; put(pave, 0, -0.02, -13.4);
  const ceil = mesh(new T.PlaneGeometry(8.8, 9), MT.ceil); ceil.rotation.x = Math.PI / 2; put(ceil, 0, 3.2, -1.9);
  for (const z of [-5.2, -3.6, -2.0, -0.4, 1.2]) put(box(8.8, 0.16, 0.14, MT.woodD), 0, 3.12, z);
  // walls and wainscot
  const FZ = -6.3, wallBox = (w, h, d, x, y, z, m) => shadows(put(box(w, h, d, m || MT.wall), x, y, z), false, true);
  wallBox(0.12, 3.2, 9, -4.4, 1.6, -1.9); wallBox(0.12, 3.2, 9, 4.4, 1.6, -1.9); wallBox(8.8, 3.2, 0.12, 0, 1.6, 2.55);
  wallBox(0.03, 0.95, 9, -4.33, 0.475, -1.9, MT.wallD); wallBox(0.03, 0.95, 9, 4.33, 0.475, -1.9, MT.wallD); wallBox(8.8, 0.95, 0.03, 0, 0.475, 2.48, MT.wallD);
  wallBox(0.05, 0.04, 9, -4.31, 0.97, -1.9, MT.woodD); wallBox(0.05, 0.04, 9, 4.31, 0.97, -1.9, MT.woodD);
  wallBox(6.3, 0.9, 0.16, -1.25, 0.45, FZ, MT.wallD); wallBox(8.8, 0.72, 0.16, 0, 2.84, FZ); wallBox(0.4, 1.6, 0.16, -4.2, 1.7, FZ); wallBox(0.5, 1.6, 0.16, 1.95, 1.7, FZ); wallBox(0.84, 2.5, 0.16, 3.98, 1.25, FZ);
  // window frames, glass, sill
  const frame = (w, h, x, y) => shadows(put(box(w, h, 0.09, MT.woodD), x, y, FZ + 0.02));
  frame(5.8, 0.07, -1.05, 0.93); frame(5.8, 0.07, -1.05, 2.47); for (const x of [-3.95, -2.1, -0.2, 1.7]) frame(0.07, 1.54, x, 1.7);
  put(box(5.7, 1.5, 0.01, MT.glass), -1.05, 1.7, FZ); shadows(put(rbox(5.9, 0.04, 0.24, 0.012, MT.wood), -1.05, 0.9, FZ + 0.1));
  frame(0.08, 2.5, 2.22, 1.25); frame(0.08, 2.5, 3.54, 1.25); frame(1.4, 0.08, 2.88, 2.5);
  const door = grp(3.5, 0, FZ + 0.02); door.rotation.y = -1.3; shadows(put(rbox(1.22, 2.36, 0.05, 0.01, MT.woodD), -0.63, 1.2, 0, door)); put(box(0.92, 1.4, 0.052, MT.glass), -0.63, 1.5, 0, door); put(cyl(0.012, 0.012, 0.4, MT.brass), -1.1, 1.05, 0.05, door);
  // street beyond the glass
  const facade = hex => canvasTex(256, 512, (g, w, h) => { g.fillStyle = hex; g.fillRect(0, 0, w, h); for (let r = 0; r < 6; r++) for (let c = 0; c < 3; c++) { g.fillStyle = Math.random() < 0.3 ? '#f3e2ae' : '#5f7f8c'; g.fillRect(28 + c * 76, 30 + r * 78, 48, 54); g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(28 + c * 76, 30 + r * 78, 48, 6); } });
  [[-8, 7, '#b9a892'], [-4.2, 8.5, '#a8b3ac'], [-0.2, 6.5, '#c2a78c'], [3.8, 9, '#9fb0b4'], [7.8, 7.2, '#b5a69a']].forEach(b => put(mesh(new T.BoxGeometry(3.8, b[1], 2.4), std({ map: facade(b[2]), roughness: 0.9 })), b[0], b[1] / 2, -17.5));
  [[-4.2, 0xc5392a], [3.8, 0xe9ab33]].forEach(a => put(box(3, 0.08, 1.1, std({ color: a[1], roughness: 0.8 })), a[0], 2.5, -15.9));
  // bar: tiled front both sides, wood top with a real cut-out for the sink
  const tileDraw = (g, w, hex) => { g.fillStyle = hex; g.fillRect(0, 0, w, w); g.strokeStyle = shade(hex, 0.55); g.lineWidth = 3; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); } for (let r = 0; r < 4; r++) for (let c = 0; c <= 2; c++) { g.beginPath(); g.moveTo(c * 128 + (r % 2) * 64, r * 64); g.lineTo(c * 128 + (r % 2) * 64, r * 64 + 64); g.stroke(); } };
  const tile = canvasTex(256, 256, (g, w) => tileDraw(g, w, '#17403d')); ROOM.drawTile = hex => { tileDraw(tile.image.getContext('2d'), 256, hex); tile.needsUpdate = true; };
  tile.wrapS = tile.wrapT = T.RepeatWrapping;
  // the cabinet is built around the sink so the basin is a real hole, not a lid on a solid block
  const tileM = std({ map: tile, roughness: 0.25 }), bx1 = SINK.x - SINK.w / 2 - 0.004, bx2 = SINK.x + SINK.w / 2 + 0.004, bz1 = WZ - SINK.d / 2 - 0.004, bz2 = WZ + SINK.d / 2 + 0.004;
  const body = (x1, x2, z1, z2, h) => { const m = put(box(x2 - x1, h, z2 - z1, tileM), (x1 + x2) / 2, h / 2, (z1 + z2) / 2), g = m.geometry, p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { const wx = p.getX(i) + m.position.x, wy = p.getY(i) + m.position.y, wz = p.getZ(i) + m.position.z; if (Math.abs(n.getZ(i)) > 0.5) uv.setXY(i, wx * 2, wy * 2.08); else if (Math.abs(n.getX(i)) > 0.5) uv.setXY(i, wz * 2, wy * 2.08); else uv.setXY(i, wx * 2, wz * 2); }
    uv.needsUpdate = true; return shadows(m, true, true); };
  body(-3.8, bx1, -0.88, 0.02, 0.96); body(bx2, 3.8, -0.88, 0.02, 0.96); body(bx1, bx2, -0.88, bz1, 0.96); body(bx1, bx2, bz2, 0.02, 0.96); body(bx1, bx2, bz1, bz2, 0.8);
  put(box(7.62, 0.1, 0.92, MT.woodD), 0, 0.05, -0.43);
  const slab = (x1, x2, z1, z2) => worldUV(shadows(put(box(x2 - x1, 0.045, z2 - z1, MT.wood), (x1 + x2) / 2, TOP - 0.0225, (z1 + z2) / 2), true, true), 0.5);
  const sx1 = SINK.x - SINK.w / 2, sx2 = SINK.x + SINK.w / 2, sz1 = WZ - SINK.d / 2, sz2 = WZ + SINK.d / 2;
  slab(-3.88, sx1, -0.96, 0.08); slab(sx2, 3.88, -0.96, 0.08); slab(sx1, sx2, -0.96, sz1); slab(sx1, sx2, sz2, 0.08);
  const nose = cyl(0.0225, 0.0225, 7.76, MT.wood, 16); nose.rotation.z = Math.PI / 2; put(nose, 0, TOP - 0.0225, 0.08); const nose2 = nose.clone(); put(nose2, 0, TOP - 0.0225, -0.96);
  const rail = cyl(0.018, 0.018, 7.2, MT.brass, 16); rail.rotation.z = Math.PI / 2; shadows(put(rail, 0, 0.2, -1.02)); for (const x of [-3.4, -1.7, 0, 1.7, 3.4]) put(cyl(0.012, 0.012, 0.13, MT.brass, 10), x, 0.2, -0.96).rotation.x = Math.PI / 2;
  // sink basin and tap
  const bw = 0.012, bd = 0.17, bg = grp(SINK.x, TOP, WZ);
  put(box(SINK.w, bd, bw, MT.steel), 0, -bd / 2, -SINK.d / 2 + bw / 2, bg); put(box(SINK.w, bd, bw, MT.steel), 0, -bd / 2, SINK.d / 2 - bw / 2, bg);
  put(box(bw, bd, SINK.d, MT.steel), -SINK.w / 2 + bw / 2, -bd / 2, 0, bg); put(box(bw, bd, SINK.d, MT.steel), SINK.w / 2 - bw / 2, -bd / 2, 0, bg); put(box(SINK.w, bw, SINK.d, MT.steelD), 0, -bd, 0, bg);
  put(cyl(0.022, 0.022, 0.004, MT.black, 20), 0, -bd + 0.008, 0, bg);
  [[SINK.w + 0.03, 0.02, 0, -SINK.d / 2 - 0.004], [SINK.w + 0.03, 0.02, 0, SINK.d / 2 + 0.004]].forEach(r => put(box(r[0], 0.004, r[1], MT.chrome), r[2], 0.002, r[3], bg));
  [[-SINK.w / 2 - 0.004], [SINK.w / 2 + 0.004]].forEach(r => put(box(0.02, 0.004, SINK.d + 0.028, MT.chrome), r[0], 0.002, 0, bg));
  shadows(put(tube([[0, 0, -0.23], [0, 0.2, -0.23], [0, 0.31, -0.2], [0, 0.33, -0.1], [0, 0.27, -0.03]], 0.011, MT.chrome), 0, 0, 0, bg)); put(cyl(0.02, 0.024, 0.03, MT.chrome), 0, 0.015, -0.23, bg);
  const lever = cyl(0.006, 0.006, 0.07, MT.chrome, 10); lever.rotation.z = 1.1; put(lever, 0.045, 0.06, -0.23, bg);
  shadows(bg, false, true);
  // pendant lamps over the bar
  for (const x of [-2.4, 0, 2.4]) {
    put(cyl(0.004, 0.004, 0.9, MT.black, 8), x, 2.75, -0.5);
    shadows(put(lathe([[0.02, 0.2], [0.03, 0.19], [0.06, 0.12], [0.15, 0.02], [0.17, 0], [0.165, 0], [0.145, 0.018], [0.055, 0.115], [0.022, 0.18]], std({ color: 0x1c2a28, roughness: 0.35, metalness: 0.6, side: T.DoubleSide })), x, 2.12, -0.5), false, false);
    put(sph(0.04, new T.MeshBasicMaterial({ color: 0xfff0c8 }), 16, 12), x, 2.19, -0.5);
    const pl = new T.PointLight(0xffd29a, 0.9, 5, 2); pl.position.set(x, 2.1, -0.5); scene.add(pl);
  }
  // tables and stools
  [[-2.8, -4.3], [-0.6, -4.9]].forEach(t => {
    const g = grp(t[0], 0, t[1]); put(lathe([[0, 0.76], [0.4, 0.76], [0.41, 0.75], [0.41, 0.73], [0.4, 0.72], [0.05, 0.71], [0.03, 0.68], [0.025, 0.06], [0.05, 0.03], [0.22, 0.012], [0.23, 0], [0, 0]], MT.wood, 48), 0, 0, 0, g);
    [[-0.66, 0.1], [0.62, -0.2]].forEach(s => put(lathe([[0, 0.48], [0.16, 0.48], [0.17, 0.465], [0.16, 0.45], [0.03, 0.44], [0.018, 0.4], [0.018, 0.03], [0.13, 0.012], [0.14, 0], [0, 0]], MT.red, 36), s[0], 0, s[1], g)); shadows(g);
  });
  // plant by the window
  const pg = grp(-3.75, 0, -5.7); put(lathe([[0, 0], [0.15, 0], [0.2, 0.36], [0.21, 0.38], [0.19, 0.38], [0.16, 0.32], [0, 0.32]], std({ color: 0xb85a3a, roughness: 0.8 }), 32), 0, 0, 0, pg);
  const leafM = std({ color: 0x2f7a4a, roughness: 0.55, side: T.DoubleSide });
  for (let i = 0; i < 14; i++) { const l = sph(0.11, leafM, 12, 8); l.scale.set(0.42, 1.9 + Math.random(), 0.1); const a = i * 2.4, tl = 0.2 + Math.random() * 0.6; l.position.set(Math.sin(a) * tl * 0.22, 0.62 + Math.random() * 0.25, Math.cos(a) * tl * 0.22); l.rotation.set(Math.cos(a) * tl * 0.7, a, -Math.sin(a) * tl * 0.7); pg.add(l); } shadows(pg);
  // back shelf with stock
  for (const y of [1.45, 2.0]) shadows(put(rbox(5.4, 0.04, 0.3, 0.01, MT.wood), 0, y, 2.33));
  for (let i = 0; i < 10; i++) { const m = [MT.kraft, MT.white, MT.red, MT.kraft, MT.gold][i % 5]; shadows(put(rbox(0.2, 0.3, 0.12, 0.02, m), -2.3 + i * 0.5, 1.62 + (i % 2) * 0.55, 2.33)); }
  // lit sign in the window, reads from inside
  const draw = (g, on) => { g.clearRect(0, 0, 512, 192); g.strokeStyle = on ? NEON.line : '#4a3a36'; g.fillStyle = on ? NEON.fill : '#3c2c2a'; g.lineWidth = 8; g.lineJoin = 'round'; if (on) { g.shadowColor = NEON.glow; g.shadowBlur = 26; } else g.shadowBlur = 0; g.strokeRect(22, 22, 468, 148); g.font = "400 110px 'Bagel Fat One', 'Arial Black', sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('OPEN', 256, 104); };
  const st = canvasTex(512, 192, g => draw(g, false)); openSign = { tex: st, set(on) { draw(st.image.getContext('2d'), on); st.needsUpdate = true; } }; REDRAW.push(() => openSign.set(W.phase === 'open'));
  put(mesh(new T.PlaneGeometry(1.2, 0.45), new T.MeshBasicMaterial({ map: st, transparent: true, toneMapped: false })), 0.75, 2.0, FZ + 0.12);
}

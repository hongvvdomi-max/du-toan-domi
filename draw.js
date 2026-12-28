// Bản vẽ trình bày khổ A3 ngang, dựng bằng SVG từ kết quả design() trong calc.js.
'use strict';
const VN = (x, d = 0) => x.toLocaleString('vi-VN', {minimumFractionDigits: 0, maximumFractionDigits: d});
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
// Màu nhà chọn trong nhóm sáng, ấm. Không có xanh dương, cam, đỏ tươi vì đó là màu của tấm pin và tuyến cáp.
const LOOK = {
  roof: {do: ['Đỏ ngói', '#b4634a'], xam: ['Xám sáng', '#b9bfc4'], kem: ['Kem', '#e2d6bd'], reu: ['Xanh rêu', '#7f9179']},
  wall: '#efe7d8', panel: '#1d3f73', frame: '#6d7680',
  dc: '#e58a00', grid: '#c8322b', back: '#2c8a57', ct: '#7b4fa3', dcn: '#2f3438', link: '#f0b45a', pe: '#9aa60e', luoi: '#3c4650', cab: {db: '#ff6b00', main: '#4b5a68', prio: '#2c8a57'}, bess: '#6b7785',
};
const tint = (hex, k) => '#' + [1, 3, 5].map(i => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k))).toString(16).padStart(2, '0')).join('');
const T = (x, y, s, size = 14, o = '') => `<text x="${x}" y="${y}" font-size="${size}" ${o}>${esc(s)}</text>`;
const LN = (x1, y1, x2, y2, c, w = 2, o = '') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}" ${o}/>`;

// Nhà mẫu 3D: kích thước mái lấy đúng số đã nhập, tường và cửa là minh họa.
function house(R, yaw, box, color) {
  if (R.zs) R = geom(R).B.reduce((a, b) => b.G.L * b.G.W > a.G.L * a.G.W ? b : a).R;      // chỉ dùng khi chưa có ảnh 3D: vẽ Zone lớn nhất
  const [bx, by, bw, bh] = box, ph = ROOFS[R.roofT].pitch * Math.PI / 180, L = R.len, s = R.s, G3 = geom(R), flat = G3.flat;
  const W = G3.W, H = R.floors * floorOf(R), rise = s * Math.sin(ph);
  const sec = flat ? [[0, 0], [W, 0], [W, H], [0, H]] : R.faces === 2 ? [[0, 0], [W, 0], [W, H], [W / 2, H + rise], [0, H]] : [[0, 0], [W, 0], [W, H + rise], [0, H]];
  const th = yaw * Math.PI / 180, el = 34 * Math.PI / 180, C = [L / 2, W / 2, H / 2];
  const rot = ([x, y, z]) => { const a = x - C[0], b = y - C[1]; return [a * Math.cos(th) - b * Math.sin(th), a * Math.sin(th) + b * Math.cos(th), z]; };
  const pr = p => { const [x, y, z] = rot(p); return [x, -(z * Math.cos(el) + y * Math.sin(el))]; };
  const extent = [...[0, L].flatMap(x => sec.map(([y, z]) => [x, y, z])), ...(R.roofT === 'khung' ? [[0, W, G3.top], [L, W, G3.top]] : []), [-1.5, -3, 0], [L + 3, -3, 0], [L + 3, W + 1.5, 0]].map(pr);
  const xs = extent.map(p => p[0]), ys = extent.map(p => p[1]), k = Math.min(bw / (Math.max(...xs) - Math.min(...xs)), bh / (Math.max(...ys) - Math.min(...ys)));
  const ox = bx + bw / 2 - k * (Math.max(...xs) + Math.min(...xs)) / 2, oy = by + bh / 2 - k * (Math.max(...ys) + Math.min(...ys)) / 2;
  const P = p => { const [x, y] = pr(p); return [+(ox + k * x).toFixed(1), +(oy + k * y).toFixed(1)]; };
  const poly = (pts, fill, st = '#5b5348', w = .8) => `<polygon points="${pts.map(P).join(' ')}" fill="${fill}" stroke="${st}" stroke-width="${w}" stroke-linejoin="round"/>`;
  const path = (pts, c, w) => `<polyline points="${pts.map(P).join(' ')}" fill="none" stroke="#fff" stroke-width="${w + 2.5}" stroke-linejoin="round"/><polyline points="${pts.map(P).join(' ')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
  const seen = pts => {               // mặt quay về phía người xem
    const [a, b, c] = pts.map(rot), u = b.map((v, i) => v - a[i]), v = c.map((q, i) => q - a[i]);
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const m = pts.reduce((t, p) => t.map((q, i) => q + p[i] / pts.length), [0, 0, 0]), rc = rot(m), ctr = rot(C);
    if (n.reduce((t, q, i) => t + q * (rc[i] - ctr[i]), 0) < 0) n = n.map(q => -q);
    return -n[1] * Math.cos(el) + n[2] * Math.sin(el) > 1e-6;
  };
  const shade = {front: .97, right: .86, back: .8, left: .9}, out = [];
  out.push(poly([[-1.5, -3, 0], [L + 3, -3, 0], [L + 3, W + 1.5, 0], [-1.5, W + 1.5, 0]], '#dfe3dc', 'none'));
  const pane = (at, u0, u1, z0, z1, fill, w = .7) => poly([at(u0, z0), at(u1, z0), at(u1, z1), at(u0, z1)], fill, '#5b5348', w);
  const openings = (at, len, top, door) => {
    let g = ''; const n = Math.max(1, Math.min(9, Math.floor(len / 3.2))), fh = H / R.floors;
    for (let f = 0; f < R.floors; f++) for (let i = 0; i < n; i++) {
      const c = len * (i + .5) / n, z = f * fh;
      if (R.type === 'prod') { g += door && i === n >> 1 ? pane(at, c - 1.4, c + 1.4, 0, Math.min(3.6, fh - .3), '#a9a194') : pane(at, c - 1.1, c + 1.1, fh * .68, fh * .84, '#cfdcda'); }
      else if (door && f === 0 && i === 0) g += pane(at, c - .6, c + .6, 0, 2.3, '#8a6a4b');
      else g += pane(at, c - .65, c + .65, z + 1, z + 2.3, '#cfdcda');
    }
    return g;
  };
  // Cụm thiết bị nằm ở tường hồi bên phải.
  const E = {y: W * .5, z: Math.max(1.2, H - 2.5)}, xR = L + .05, at = (y, z) => [xR, y, z];
  const gear = () => {
    const g = [], y = E.y, z = E.z, eave = [xR, W * .5, flat ? H : R.faces === 2 ? H + rise * .9 : H + rise * .45];
    g.push(path([eave, at(y + .2, z + 1)], LOOK.dc, 2.4));
    g.push(path([at(y - .5, z), at(y - .5, 1.6), at(W * .14, 1.6)], LOOK.grid, 2.6));
    if (R.batt) g.push(path([at(y - .15, z), at(y - .15, .9), at(W * .14, .9)], LOOK.back, 2.6));
    g.push(pane(at, y - .2, y + .6, z, z + 1, '#fff', 1.1), pane(at, y - 1.1, y - .4, z, z + 1, '#d9dde0', 1.1));
    if (R.batt) g.push(pane(at, y + .8, y + 1.7, z - .5, z + .9, '#f3ecd9', 1.1));
    g.push(pane(at, W * .14 - .45, W * .14 + .45, .6, 2, '#d9dde0', 1.1));
    return g.join('');
  };
  const wall = (pts, k, after = '') => seen(pts) ? out.push(poly(pts, tint(LOOK.wall, shade[k])) + after) : 0;
  const topB = sec[2][1];
  wall([[0, W, 0], [L, W, 0], [L, W, topB], [0, W, topB]], 'back', '');
  wall(sec.map(([y, z]) => [0, y, z]), 'left', '');
  wall([[0, 0, 0], [L, 0, 0], [L, 0, H], [0, 0, H]], 'front', openings((x, z) => [x, -.03, z], L, H, true));
  const right = sec.map(([y, z]) => [L, y, z]), showGear = seen(right);
  wall(right, 'right', gear());
  const quads = (face, lift) => face.map(q => poly([[q.u, q.v], [q.u + q.w, q.v], [q.u + q.w, q.v + q.h], [q.u, q.v + q.h]].map(([u, v]) => lift(u, v)), LOOK.panel, '#dfe6ee', .7)).join('');
  if (flat) {
    const deck = (z, o = 0) => [[-o, -o, z], [L + o, -o, z], [L + o, W + o, z], [-o, W + o, z]];
    out.push(poly(deck(H), color));
    for (const b of frameOf(R, G3).bars) out.push(LN(...P(b.a), ...P(b.b), LOOK.frame, b.k === 'keo' || b.k === 'cot' ? 2 : 1.2));
    out.push(quads(R.layout[0], (u, v) => G3.roof(0, u, v, .05)));
  } else {
    const c = Math.cos(ph), t = Math.sin(ph), F = [(u, v) => [u, v * c, H + v * t], (u, v) => [u, W - v * c, H + v * t]];
    for (let i = R.faces - 1; i >= 0; i--) { const f = F[i], q = [[0, 0], [L, 0], [L, s], [0, s]].map(([u, v]) => f(u, v));
      if (!seen(q)) continue;
      let ribs = ''; const step = R.roofT === 'ton' ? 1 : .6;
      if (R.roofT === 'ton') for (let u = step; u < L; u += step) ribs += LN(...P(f(u, 0)), ...P(f(u, s)), tint(color, .86), .7);
      else for (let v = step; v < s; v += step) ribs += LN(...P(f(0, v)), ...P(f(L, v)), tint(color, .82), .7);
      out.push(poly(q, tint(color, i ? .9 : 1)) + ribs + quads(R.layout[i] ?? [], (u, v) => { const p = f(u, v); return [p[0], p[1], p[2] + .1]; })); }
  }
  const tag = (p, n, dx, dy) => { const [x, y] = P(p); return `${LN(x, y, x + dx, y + dy, '#142741', 1)}<circle cx="${x + dx}" cy="${y + dy}" r="12" fill="#142741"/><text x="${x + dx}" y="${y + dy + 5}" font-size="13" font-weight="700" fill="#fff" text-anchor="middle">${n}</text>`; };
  const q = R.layout[0]?.[0];
  if (q) { const p = flat ? G3.roof(0, q.u + .5, q.v + .5, .06) : [q.u + .5, (q.v + .5) * Math.cos(ph), H + (q.v + .5) * Math.sin(ph)]; out.push(tag(p, 1, -36, -40)); }
  if (showGear) out.push(tag(at(E.y + .4, E.z + .5), 2, 58, -24), tag(at(W * .14, 1.3), 3, 50, 30));
  return out.join('');
}

// Chữ tự xuống dòng. Trả về [svg, y của dòng tiếp theo].
const wrapT = (x, y, str, size, w, o = '', lh = 1.45) => { const max = Math.floor(w / (size * .54)), L = []; let l = ''; for (const t of String(str).split(' ')) { if (l && (l + ' ' + t).length > max) { L.push(l); l = t; } else l = l ? l + ' ' + t : t; } if (l) L.push(l); return [L.map((t, i) => T(x, +(y + i * size * lh).toFixed(1), t, size, o)).join(''), y + L.length * size * lh]; };
const INK = 'fill="#142741"', MUTE = 'fill="#495c70"', B7 = 'font-weight="700"', B6 = 'font-weight="600"', MID = 'text-anchor="middle"', END = 'text-anchor="end"';
const mmN = x => VN(Math.round(x * 1000)), box = (x, y, w, h, o = 'fill="none" stroke="#142741" stroke-width="1"') => `<rect x="${+x.toFixed(1)}" y="${+y.toFixed(1)}" width="${+Math.max(0, w).toFixed(1)}" height="${+Math.max(0, h).toFixed(1)}" ${o}/>`;
const pl = (pts, c, w = 2, o = '') => `<polyline points="${pts.map(p => p.map(v => +v.toFixed(1)).join()).join(' ')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" ${o}/>`;
// Đường kích thước theo kiểu bản vẽ xây dựng: vạch chéo hai đầu, số mm ở giữa.
function dim(x1, y1, x2, y2, t, size = 13) {
  const v = Math.abs(x1 - x2) < .1, k = 4, tick = (x, y) => LN(x - k, y + k, x + k, y - k, '#142741', 1.4), cx = (x1 + x2) / 2, cy = (y1 + y2) / 2;
  return LN(x1, y1, x2, y2, '#142741', .8) + tick(x1, y1) + tick(x2, y2) + (v ? `<text transform="translate(${+(cx - 6).toFixed(1)} ${+cy.toFixed(1)}) rotate(-90)" font-size="${size}" ${MID} ${INK}>${esc(t)}</text>` : T(+cx.toFixed(1), +(cy - 6).toFixed(1), t, size, `${MID} ${INK}`));
}
// Tỷ lệ chẵn để đo được trên bản in A3 và trong Domi Note. Một đơn vị bản vẽ là 1/72 inch.
const SCALES = [20, 25, 40, 50, 75, 100, 125, 150, 200, 250, 300, 400, 500, 750, 1000, 1500, 2000], PLAN = [90, 130, 700, 560];
function planScale(R) { const m = Math.min(PLAN[2] / R.len, PLAN[3] / (R.s * R.faces)); return SCALES.find(x => 2834.6457 / x <= m) ?? 5000; }
// Hướng mặt mái trước nhìn ra. Mặt trước nằm phía dưới bản vẽ, nên từ đó suy ra hướng Bắc.
const HUONG = {N: ['Nam', 180], DN: ['Đông Nam', 135], D: ['Đông', 90], DB: ['Đông Bắc', 45], B: ['Bắc', 0], TB: ['Tây Bắc', 315], T: ['Tây', 270], TN: ['Tây Nam', 225]};
const north = (x, y, R) => { const a = 180 - HUONG[R.huong ?? 'N'][1] + (R.turn ?? 0), t = a * Math.PI / 180; return `<circle cx="${x}" cy="${y}" r="27" fill="#fff" stroke="#142741" stroke-width="1.2"/><g transform="translate(${x} ${y}) rotate(${a})"><polygon points="0,-34 9,14 0,7 -9,14" fill="#142741"/></g>` + T(+(x + 46 * Math.sin(t)).toFixed(1), +(y - 46 * Math.cos(t) + 6).toFixed(1), 'B', 17, `${B7} ${MID} ${INK}`); };
// Hai mặt mái vẽ liền nhau ở nóc, nhìn từ trên xuống: mặt sau ở trên, mặt trước ở dưới. Số trong tấm là chuỗi, thứ tự tấm.
function planView(R) {
  const [bx, by, bw, bh] = PLAN, F = R.faces, k = 2834.6457 / planScale(R), w = R.len * k, h = R.s * k, x = bx + (bw - w) / 2, y0 = by + (bh - h * F) / 2, end = y0 + h * F, Y = (i, v) => i ? y0 + v * k : end - v * k, rl = railsOf(R), num = {}; let g = '';
  for (const {f, s, ids} of stringsOf(R)) ids.forEach((i, n) => { num[f + '-' + i] = `${s + 1}.${n + 1}`; });
  for (let i = 0; i < F; i++) {
    const y = i ? y0 : end - h, l = R.layout[i] ?? [];
    g += box(x, y, w, h, 'fill="#f6f3ec" stroke="#5b5348" stroke-width="1.5"') + box(x + R.edge * k, y + R.edge * k, w - 2 * R.edge * k, h - 2 * R.edge * k, 'fill="none" stroke="#a39a88" stroke-dasharray="5 4"');
    if (!i) for (const o of R.cut ?? []) { const w = o.w * k, h = o.d * k, a = x + o.u * k, b = Y(0, o.v + o.d); g += box(a, b, w, h, 'fill="#e4dfd3" stroke="#5b5348" stroke-width="1.5"') + T(+(a + w / 2).toFixed(1), +(b + h / 2 + 5).toFixed(1), `${o.n} nằm trên`, 14, `${MID} ${B6} ${INK}`); }
    for (const [j, q] of l.entries()) { const pw = q.w * k, ph = q.h * k, px = x + q.u * k, py = Y(i, i ? q.v : q.v + q.h); g += box(px, py, pw, ph, `fill="${q.s < 0 ? '#e6e8ea' : q.s % 2 ? '#d3dff0' : '#eaf0f8'}" stroke="#1d3f73" stroke-width="1.2"`) + (pw > 24 && ph > 14 ? T(+(px + pw / 2).toFixed(1), +(py + ph / 2 + 4).toFixed(1), num[i + '-' + j] ?? 'Lẻ', Math.min(13, pw / 3), `${MID} ${B6} fill="#1d3f73"`) : ''); }
    for (const o of (R.obs ?? []).filter(o => (o.f || 0) === i)) { const w = o.w * k, h = o.d * k, a = x + o.u * k, b = Y(i, i ? o.v : o.v + o.d); g += box(a, b, w, h, 'fill="#d9d2c4" stroke="#5b5348" stroke-width="1.3"') + LN(+a.toFixed(1), +b.toFixed(1), +(a + w).toFixed(1), +(b + h).toFixed(1), '#8a7f6c', .8) + LN(+(a + w).toFixed(1), +b.toFixed(1), +a.toFixed(1), +(b + h).toFixed(1), '#8a7f6c', .8) + T(+(a + w / 2).toFixed(1), +(b + h / 2 + 4).toFixed(1), o.n, 11.5, `${MID} ${B6} ${INK} stroke="#fff" stroke-width="4" paint-order="stroke"`); }
    for (const q of rl) if (q.f === i) g += LN(+(x + q.a[0] * k).toFixed(1), +Y(i, q.a[1]).toFixed(1), +(x + q.b[0] * k).toFixed(1), +Y(i, q.b[1]).toFixed(1), '#7f8a93', 1.1, 'stroke-dasharray="7 3"');
    if (l.length) { const u0 = Math.min(...l.map(q => q.u)), u1 = Math.max(...l.map(q => q.u + q.w)), v0 = Math.min(...l.map(q => q.v)), v1 = Math.max(...l.map(q => q.v + q.h)), ya = Y(i, v0), yb = Y(i, v1), dx = x + w + 20;
      g += dim(dx, Math.min(ya, yb), dx, Math.max(ya, yb), mmN(v1 - v0)) + (i ? dim(x + u0 * k, y0 - 14, x + u1 * k, y0 - 14, mmN(u1 - u0)) : dim(x + u0 * k, end + 24, x + u1 * k, end + 24, mmN(u1 - u0))); }
    g += T(+x.toFixed(1), i ? +(y0 - 34).toFixed(1) : +(end + 68).toFixed(1), F === 2 ? `${i ? 'Mặt mái sau' : 'Mặt mái trước'}: ${R.onFace[i]} tấm` : `Mặt mái: ${R.onFace[i]} tấm`, 14, `${B6} ${INK}`);
  }
  if (F === 2) g += LN(x, y0 + h, x + w, y0 + h, '#5b5348', 3) + T(+(x + w + 40).toFixed(1), +(y0 + h + 5).toFixed(1), 'Nóc', 13, `${B6} ${INK}`);
  return g + dim(x, end + 48, x + w, end + 48, mmN(R.len)) + dim(x - 20, y0, x - 20, y0 + h, mmN(R.s)) + (F === 2 ? dim(x - 20, y0 + h, x - 20, end, mmN(R.s)) : '');
}

// Nhà kết hợp: nhìn từ trên xuống cả nhà, mặt trước ở dưới. Kích thước là hình chiếu bằng, số đo theo dốc nằm ở trang từng Zone.
function zonePlanScale(G) { const m = Math.min(PLAN[2] / G.L, (PLAN[3] - 20) / G.W); return SCALES.find(x => 2834.6457 / x <= m) ?? 5000; }
function zonePlan(R) {
  const G = geom(R), [bx, by, bw, bh] = PLAN, k = 2834.6457 / zonePlanScale(G), x0 = bx + (bw - G.L * k) / 2, y1 = by + (bh + G.W * k) / 2, P = p => [x0 + p[0] * k, y1 - p[1] * k], pg = (l, o) => `<polygon points="${l.map(p => P(p).map(v => v.toFixed(1)).join()).join(' ')}" ${o}/>`, num = {}; let g = '', lab = '';
  for (const {f, s, ids} of stringsOf(R)) ids.forEach((i, n) => { num[f + '-' + i] = `${s + 1}.${n + 1}`; });
  for (const b of [...G.B].sort((a, c) => !!a.host - !!c.host)) { const {L, W} = b.G, c = [[0, 0], [L, 0], [L, W], [0, W]].map(([x, y]) => zOut(b.z, x, y)); g += pg(c, `fill="${tint(LOOK.roof[zCol(b.z)][1], 1.12)}" fill-opacity=".55" stroke="#5b5348" stroke-width="1.6"`);
    if (!b.G.flat && b.R.faces === 2) { const [p, q] = [P(zOut(b.z, 0, W / 2)), P(zOut(b.z, L, W / 2))]; g += LN(...p.map(v => +v.toFixed(1)), ...q.map(v => +v.toFixed(1)), '#5b5348', 2.4); }
    if (!b.G.flat) for (let i = 0; i < b.R.faces; i++) { const v = b.G.s * .5, [p, q] = [G.roof(b.i * ZF + i, L - .5, v + .45, 0), G.roof(b.i * ZF + i, L - .5, v - .45, 0)].map(P), a = Math.atan2(q[1] - p[1], q[0] - p[0]), h = d => [q[0] - 8 * Math.cos(a + d), q[1] - 8 * Math.sin(a + d)].map(x => +x.toFixed(1)); g += LN(...p.map(v => +v.toFixed(1)), ...q.map(v => +v.toFixed(1)), '#5b5348', 1.3) + pl([h(.45), q, h(-.45)], '#5b5348', 1.3); } }
  R.layout.forEach((l, f) => l.forEach((q, j) => { const c = [[0, 0], [q.w, 0], [q.w, q.h], [0, q.h]].map(([a, b]) => G.roof(f, q.u + a, q.v + b, 0)), m = P(G.roof(f, q.u + q.w / 2, q.v + q.h / 2, 0)), pts = c.map(P), wd = Math.max(...pts.map(p => p[0])) - Math.min(...pts.map(p => p[0])), hg = Math.max(...pts.map(p => p[1])) - Math.min(...pts.map(p => p[1])); g += pg(c, `fill="${q.s < 0 ? '#e6e8ea' : q.s % 2 ? '#d3dff0' : '#eaf0f8'}" stroke="#1d3f73" stroke-width="1"`) + (wd > 17 && hg > 9 ? T(+m[0].toFixed(1), +(m[1] + 3.5).toFixed(1), num[f + '-' + j] ?? 'Lẻ', Math.min(11, wd / 2.6, hg), `${MID} ${B6} fill="#1d3f73"`) : ''); }));
  for (const o of R.obs ?? []) { const f = o.f || 0; if (fa(R, f).dead) continue; const c = [[0, 0], [o.w, 0], [o.w, o.d], [0, o.d]].map(([a, b]) => G.roof(f, o.u + a, o.v + b, 0)), m = P(G.roof(f, o.u + o.w / 2, o.v + o.d / 2, 0)); g += pg(c, 'fill="#d9d2c4" stroke="#5b5348" stroke-width="1.2"') + T(+m[0].toFixed(1), +(m[1] + 4).toFixed(1), o.n, 10.5, `${MID} ${B6} ${INK} stroke="#fff" stroke-width="3.5" paint-order="stroke"`); }
  for (const b of G.B) { const B = zBox(b.z), n = b.R.layout.reduce((t, l) => t + l.length, 0), low = G.B.some(q => q.host === b), p = P([B.x, low ? B.y : B.y + B.d]), t = `${b.z.name}: ${n} tấm`, w = t.length * 6.6 + 12; if (low) p[1] -= 25; lab += box(p[0] + 3, p[1] + 3, w, 19, 'rx="3" fill="#102541"') + T(+(p[0] + 9).toFixed(1), +(p[1] + 17).toFixed(1), t, 12, `${B6} fill="#fff"`); }
  const y = y1 + 26, x = x0 - 22; return g + lab + dim(x0, y, x0 + G.L * k, y, mmN(G.L)) + dim(x, y1 - G.W * k, x, y1, mmN(G.W)) + T(+(x0 + G.L * k / 2).toFixed(1), +(y + 24).toFixed(1), 'Mặt trước nhà', 13, `${MID} ${MUTE}`);
}

// Sơ đồ đấu nối một sợi. Inverter hybrid có hai ngõ AC: GRID và Backup. CT kẹp ở dây nguồn, phía lưới.
function route(R) {
  const C = LOOK, bat = R.batt > 0, ink = '#142741', mute = '#495c70';
  const way = (pts, c, w = 3, o = '') => `<polyline points="${pts.map(p => p.join()).join(' ')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" ${o}/>`;
  const gnd = (x, y) => LN(x, y, x, y + 9, C.pe, 2) + LN(x - 8, y + 9, x + 8, y + 9, C.pe, 2) + LN(x - 5, y + 13, x + 5, y + 13, C.pe, 2) + LN(x - 2, y + 17, x + 2, y + 17, C.pe, 2);
  const B = (x, y, w, h, t, sub = [], fill = '#fff', st = ink) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="${fill}" stroke="${st}" stroke-width="1.5"/>` + T(x + w / 2, y + 23, t, 15, `font-weight="700" text-anchor="middle" fill="${ink}"`) + sub.map((s, i) => T(x + w / 2, y + 42 + i * 17, s, 12.5, `text-anchor="middle" fill="${mute}"`)).join('');
  const lab = (x, y, s, c, a = 'start') => T(x, y, s, 12.5, `font-weight="600" text-anchor="${a}" fill="${c}" stroke="#fff" stroke-width="4" paint-order="stroke"`) , cb = (x, y) => `<rect x="${x - 9}" y="${y - 9}" width="18" height="18" fill="#fff" stroke="${ink}" stroke-width="1.3"/>` + LN(x - 5, y + 5, x + 5, y - 5, ink, 1.6);
  const arrow = (x, y, c, d) => `<polygon points="${{r: [[x, y], [x - 9, y - 5], [x - 9, y + 5]], d: [[x, y], [x - 5, y - 9], [x + 5, y - 9]], l: [[x, y], [x + 9, y - 5], [x + 9, y + 5]]}[d].map(p => p.join()).join(' ')}" fill="${c}"/>`;
  let g = '';
  // Các chuỗi pin, hai đầu mỗi chuỗi gom về một điểm rồi đi thẳng xuống tủ DB. Dây tiếp địa đi cặp.
  const ST = stringsOf(R).map(q => q.ids.length), m = ST.length > 4 ? 3 : ST.length, sw = (700 - (m - 1) * 22) / m, gx = 420;
  for (let i = 0; i < m; i++) { const x = 60 + i * (sw + 22), n = ST[i], pw = Math.min(34, sw / n), w = pw * n, y1 = 180 + i * 7;
    g += way([[x + 8, 150], [x + 8, y1], [gx - 7, y1], [gx - 7, 214]], C.dc, 2) + way([[x + w - 8, 150], [x + w - 8, y1 + 3.5], [gx + 7, y1 + 3.5], [gx + 7, 214]], C.dcn, 2);
    for (let j = 0; j < n; j++) { const a = x + j * pw + 1, b = pw - 2; g += `<rect x="${a.toFixed(1)}" y="118" width="${b.toFixed(1)}" height="34" fill="#fff" stroke="${C.panel}" stroke-width="1.2"/><polyline points="${a.toFixed(1)},118 ${(a + b / 2).toFixed(1)},130 ${(a + b).toFixed(1)},118" fill="none" stroke="${C.panel}" stroke-width="1"/>`; }
    g += T(+x.toFixed(1), 110, `Chuỗi ${i + 1}: ${n} tấm`, 13, `font-weight="600" fill="${ink}"`) + T(+(x + 16).toFixed(1), 168, '+', 15, `font-weight="700" fill="${C.dc}"`) + T(+(x + w - 26).toFixed(1), 168, '−', 15, `font-weight="700" fill="${C.dcn}"`); }
  g += T(760, 94, `${ST.length > m ? `Vẽ 3 trên ${ST.length} chuỗi. ` : ''}Tổng ${R.n} tấm, ${VN(R.kwp, 2)} kWp`, 13, `text-anchor="end" fill="${mute}"`);
  g += way([[gx - 7, 208], [gx - 7, 256]], C.dc, 3.4) + way([[gx + 7, 208], [gx + 7, 256]], C.dcn, 3.4) + way([[700, 152], [700, 222], [gx + 21, 222], [gx + 21, 256]], C.pe, 2) + `<circle cx="${gx - 7}" cy="208" r="4" fill="${C.dc}"/><circle cx="${gx + 7}" cy="208" r="4" fill="${C.dcn}"/>` + lab(gx - 20, 236, 'DC về tủ DB', C.dc, 'end') + lab(gx + 32, 240, 'PE nối rail', '#6f7805');
  // Tủ DB Solar và inverter cùng hàng
  g += B(300, 256, 220, bat ? 236 : 176, 'Tủ DB Solar', [], '#fff4ea', '#d25800');
  const IY = 256, IH = bat ? 236 : 176, row = [305, 365, 425];
  g += B(610, IY, 160, IH, R.hybrid ? 'Inverter hybrid' : 'Inverter hòa lưới', [`${R.units > 1 ? R.units + ' × ' : ''}${R.kw} kW, ${R.phase} pha`], '#eef5fb', '#005bac');
  const comp = (y, t, u) => `<rect x="312" y="${y - 17}" width="196" height="44" rx="4" fill="#fff" stroke="#e0b48f"/>` + cb(330, y + 5) + T(348, y + 1, t, 13, `font-weight="600" fill="${ink}"`) + T(348, y + 18, u, 12, `fill="${mute}"`);
  g += comp(row[0], 'CB và chống sét DC', `${R.strings} chuỗi`) + comp(row[1], `CB GRID ${R.grid.cb} A`, 'Chống sét AC') + (bat ? comp(row[2], `CB Backup ${R.back.cb} A`, 'Ngõ dự phòng') : '');
  g += way([[508, row[0]], [610, row[0]]], C.dc, 2.4) + way([[508, row[0] + 12], [610, row[0] + 12]], C.dcn, 2.4) + lab(559, row[0] - 7, 'DC (+)(−)', C.dc, 'middle');
  g += way([[610, row[1] + 5], [508, row[1] + 5]], C.grid) + lab(559, row[1] - 3, 'GRID', C.grid, 'middle') + T(620, row[0] + 10, 'PV', 12, `fill="${mute}"`) + T(620, row[1] + 9, 'GRID', 12, `fill="${mute}"`);
  if (bat) g += way([[610, row[2] + 5], [508, row[2] + 5]], C.back) + lab(559, row[2] - 3, 'BACKUP', C.back, 'middle') + T(620, row[2] + 9, 'BACKUP', 12, `fill="${mute}"`);
  const bot = IY + IH;
  // Pin lưu trữ đặt thấp hơn, dưới inverter
  if (bat) g += way([[680, bot], [680, 536]], C.dc, 2.4) + way([[692, bot], [692, 536]], C.dcn, 2.4) + cb(686, 513) + lab(702, 518, 'CB DC', ink) + way([[640, bot], [640, 536]], C.ct, 2, 'stroke-dasharray="6 4"') + lab(633, 518, 'BMS', C.ct, 'end') + B(600, 536, 170, 58, 'Pin lưu trữ', [`${VN(R.batt, 1)} kWh`], '#f3f4f5');
  // Phía lưới
  const my = 654, mh = 78;
  g += way([[312, row[1] + 5], [280, row[1] + 5], [280, my]], C.grid) + arrow(280, my, C.grid, 'd') + lab(272, 470, `GRID ${R.run} × ${R.grid.s} mm²${R.pe ? ' + PE' : ''}`, C.grid, 'end') + T(272, 487, `dài ${VN(R.dGrid, 1)} m`, 12.5, `text-anchor="end" fill="${mute}"`);
  if (bat) g += way([[470, bot], [470, 626], [660, 626], [660, my]], C.back) + arrow(660, my, C.back, 'd') + lab(478, 618, `Backup ${R.run} × ${R.back.s} mm², dài ${VN(R.dBack, 1)} m`, C.back);
  g += way([[72, 676], [118, 676]], C.luoi) + way([[196, 676], [240, 676]], C.luoi) + `<circle cx="218" cy="676" r="9" fill="#fff" stroke="${C.ct}" stroke-width="3"/>` + way([[218, 667], [218, 528], [586, 528], [586, bot - 14], [610, bot - 14]], C.ct, 2, 'stroke-dasharray="6 4"') + lab(210, 640, 'Kẹp CT', C.ct, 'end') + T(620, bot - 9, 'CT', 12, `fill="${mute}"`);
  g += LN(58, 646, 58, 732, C.luoi, 4) + LN(40, 660, 76, 660, C.luoi, 3) + LN(44, 672, 72, 672, C.luoi, 3) + T(36, 750, 'Lưới điện', 13, `font-weight="600" fill="${ink}"`) + B(118, my, 78, mh, 'Công tơ', ['2 chiều']);
  g += B(240, my, 210, mh, 'Tủ tổng', ['Gần điện lưới', 'Cấp điện tải thường'], '#eef1f4', C.cab.main) + (bat ? B(570, my, 200, mh, 'Tủ ưu tiên', ['Đèn, tủ lạnh, wifi, camera', 'Vẫn có điện khi mất lưới'], '#edf7f1', C.back) : '');
  g += way([[450, 694], [486, 694]], C.grid, 2) + arrow(490, 694, C.grid, 'r') + T(496, 690, 'Tải', 12.5, `fill="${ink}"`) + T(496, 706, 'thường', 12.5, `fill="${ink}"`);
  g += gnd(296 + 210, bot) + gnd(756, bot) + (bat ? gnd(756, 594) + gnd(756, my + mh) : '') + gnd(436, my + mh);
  return g;
}

// ---------- Hình minh họa thiết bị ----------
const picPV = (x, y, w, h, R) => { let g = box(x, y, w, h, 'fill="#1d3f73" stroke="#aeb8c0" stroke-width="3"'); for (let i = 1; i < 6; i++) g += LN(+(x + w * i / 6).toFixed(1), y + 2, +(x + w * i / 6).toFixed(1), y + h - 2, '#5c7dab', .7); for (let i = 1; i < 12; i++) g += LN(x + 2, +(y + h * i / 12).toFixed(1), x + w - 2, +(y + h * i / 12).toFixed(1), '#5c7dab', i === 6 ? 2 : .7); return g; };
const picInv = (x, y, w, h, t = '') => box(x, y, w, h, 'rx="7" fill="#fff" stroke="#5b6977" stroke-width="1.6"') + box(x + w * .28, y + h * .16, w * .44, h * .2, 'rx="3" fill="#eaf0f8" stroke="#5b6977"') + LN(x, +(y + h * .74).toFixed(1), x + w, +(y + h * .74).toFixed(1), '#5b6977', 1) + (t ? T(+(x + w / 2).toFixed(1), +(y + h * .55).toFixed(1), t, Math.min(13, w / 6), `${B7} ${MID} fill="#005bac"`) : '') + [0, 1, 2, 3, 4].map(i => box(x + w * (.16 + i * .15), y + h, w * .08, 6, 'fill="#142741"')).join('');
const picBat = (x, y, w, h, t = '') => box(x, y, w, h, 'rx="9" fill="#f3f4f5" stroke="#5b6977" stroke-width="1.6"') + box(x + w * .2, y + h * .08, w * .6, h * .1, 'rx="5" fill="#fff" stroke="#5b6977"') + LN(x, +(y + h * .26).toFixed(1), x + w, +(y + h * .26).toFixed(1), '#5b6977', 1) + (t ? T(+(x + w / 2).toFixed(1), +(y + h * .6).toFixed(1), t, Math.min(13, w / 6), `${B7} ${MID} ${INK}`) : '');
const picCab = (x, y, w, h, c, t = '') => box(x, y, w, h, `rx="4" fill="${c}" stroke="#142741" stroke-width="1.2"`) + box(x + w * .14, y + h * .2, w * .72, h * .26, 'rx="2" fill="#fff" stroke="#142741"') + [0, 1, 2, 3].map(i => box(x + w * (.2 + i * .155), y + h * .24, w * .11, h * .18, 'fill="#dfe3e8" stroke="#142741" stroke-width=".7"')).join('') + (t ? T(+(x + w / 2).toFixed(1), +(y + h * .76).toFixed(1), t, 12, `${B7} ${MID} fill="#fff"`) : '');
const gndS = (x, y, c = '#142741') => LN(x, y, x, y + 10, c, 1.6) + LN(x - 9, y + 10, x + 9, y + 10, c, 1.6) + LN(x - 6, y + 14, x + 6, y + 14, c, 1.6) + LN(x - 3, y + 18, x + 3, y + 18, c, 1.6);
const poleS = (x, y, h) => LN(x, y, x, y + h, '#3c4650', 5) + LN(x - 24, y + 14, x + 24, y + 14, '#3c4650', 3) + LN(x - 18, y + 28, x + 18, y + 28, '#3c4650', 3);
const tabP = (x, y, w, title, rows, rh = 26, c1 = .5, pic) => { let g = box(x, y, w, 28, 'fill="#102541"') + T(x + w / 2, y + 19, title, 13, `${B7} ${MID} fill="#fff"`), yy = y + 28; for (const [a, b] of rows) { const h = a === 'Hình ảnh' ? pic[0] : rh; g += box(x, yy, w, h, 'fill="none" stroke="#b9c4cf"') + LN(x + w * c1, yy, x + w * c1, yy + h, '#b9c4cf', 1) + T(x + w * c1 / 2, yy + h / 2 + 5, a, 13, `${MID} ${MUTE}`) + (a === 'Hình ảnh' ? pic[1](x + w * c1, yy, w * (1 - c1), h) : T(x + w * (1 + c1) / 2, yy + h / 2 + 5, b, 13, `${MID} ${B6} ${INK}`)); yy += h; } return [g, yy]; };
const invN = R => `${R.units > 1 ? R.units + ' × ' : ''}${R.inv.name}`, batN = R => `${R.bn > 1 ? R.bn + ' × ' : ''}${R.bess.name}`;

// ---------- Từng trang ----------
// Trình tự: bìa, thuyết minh và thông số, tổng hợp, phối cảnh, sơ đồ khối, sơ đồ đấu nối, mặt bằng, đấu chuỗi, mặt đứng, tiếp địa, chi tiết lắp, đường dây.
// Nhà kết hợp: Zone nào có tấm pin thì có trang riêng. Mã trang dạng mb@Z1, kt@Z2, lp@ngoi.
const zonesOn = R => R.zs ? R.zs.filter((z, i) => R.layout.slice(i * ZF, i * ZF + ZF).some(l => l.length)) : [], pageR = (R, x) => !x ? R : ROOFS[x] ? {...R, roofT: x} : (b => ({...b.R, onFace: b.R.layout.map(l => l.length), n: b.R.layout.reduce((t, l) => t + l.length, 0), one: b.z, cut: R.F[b.i * ZF].cut}))(geom(R).B.find(b => b.z.id === x));
const pagesOf = (R, quote) => [['bia', 'Bìa'], ['tm', 'Thuyết minh và thông số thiết bị'], ['th', 'Tổng hợp công suất và vật tư chính'], ['pc', 'Phối cảnh bố trí'], ['kh', 'Sơ đồ khối hệ thống'], ['dt', 'Sơ đồ đấu nối'], ...(R.site ? [['vt', 'Vị trí công trình trên ảnh vệ tinh']] : []), ['mb', R.zs ? 'Mặt bằng mái cả nhà' : 'Mặt bằng bố trí tấm pin'], ...zonesOn(R).map(z => ['mb@' + z.id, `Mặt bằng ${z.name}`]), ['ch', 'Chi tiết đấu nối chuỗi'], ['tn', 'Bảng tính chọn dây và bảo vệ'], ['md', 'Mặt đứng lắp đặt thiết bị'], ['td', 'Chi tiết tiếp địa'], ...(R.zs ? zonesOn(R).filter(z => z.roofT === 'khung').map(z => ['kt@' + z.id, `Khung thép ${z.name}`]) : R.roofT === 'khung' ? [['kt', 'Khung thép đỡ tấm pin']] : []), ...(R.zs ? [...new Set(zonesOn(R).map(z => z.roofT))].map(t => ['lp@' + t, `Chi tiết lắp trên ${ROOFS[t].name.toLowerCase()}`]) : [['lp', 'Chi tiết lắp tấm pin']]), ['dd', 'Đường đi của dây'], ...(quote ? [['bg', 'Bảng chào giá']] : [])];
// Ảnh 3D mỗi trang cần: [góc nhìn, rộng, cao, nền, có nhãn]
const shotsOf = (key, R) => ({bia: [['all', 629, 842, '#f7f4ee']], pc: [['all', 549, 320, '#ffffff'], ['plan', 549, 320, '#ffffff'], ['inv', 549, 320, '#ffffff'], ['xray', 549, 320, '#ffffff']], dd: [['xray', 740, 690, '#ffffff', 1]]})[key] ?? [];
const takeShots = (v, key, R, k) => Object.fromEntries(shotsOf(key, R).map(([id, w, h, bg, lab]) => { const q = v.shot(id, w, h, k, bg); return [id, lab ? q : {...q, labels: []}]; }));

const PG = {
  tm(R, info) {
    const p = R.panel, m3 = w => w.map(x => VN(x * 1000)).join(' × ') + ' mm', day = R.gen / 365, dm = x => VN(x / 365, 1), rows = a => a.filter(r => r[0] === 'Hình ảnh' || r[1]), X = 36, X2 = 636, W = 518; let g = '', y = 122;
    const B = (h, t) => { const [a, y2] = wrapT(X + 14, y + 21, t, 13.5, 540, INK); g += `<circle cx="${X + 4}" cy="${y - 5}" r="3" fill="#ffbc51"/>` + T(X + 14, y, h, 14.5, `${B7} ${INK}`) + a; y = y2 + 12; };
    B(`Công suất DC ${VN(R.kwp, 2)} kWp`, `${R.n} tấm ${p.brand} ${p.w} Wp, chia ${R.strings} chuỗi, hiệu suất tấm ${VN(p.eff, 2)}%.`);
    B(`Công suất AC ${VN(R.ac)} kW, ${R.phase} pha`, `${invN(R)}, ${R.hybrid ? 'loại hybrid, có ngõ cấp điện dự phòng' : 'loại bám tải, dừng khi mất điện lưới'}. Tỷ lệ DC trên AC là ${VN(R.ratio, 2)}.`);
    if (R.batt) B(`Pin lưu trữ ${VN(R.batt, 1)} kWh`, `${batN(R)}, công nghệ LFP${R.bess.cyc ? `, khoảng ${VN(R.bess.cyc)} lần sạc xả` : ''}.`);
    B(`Sản lượng trung bình ${VN(day, 1)} kWh mỗi ngày, ${VN(R.gen / 12)} kWh mỗi tháng`, `Ban ngày: điện mặt trời cấp thẳng cho nhà khoảng ${dm(R.direct)} kWh${R.batt ? `, phần dư sạc vào pin. Ban đêm: nhà dùng từ pin khoảng ${dm(R.fromBatt)} kWh, hết pin thì tự lấy điện lưới` : `, phần dư khoảng ${dm(R.spare)} kWh. Ban đêm: dùng điện lưới`}.`);
    const im = f => [78, (x, y, w, h) => f(x + w / 2, y + 8, h - 16)], a = tabP(X, Math.max(y + 6, 420), 554, 'THÔNG SỐ KỸ THUẬT TẤM PIN', rows([['Mã sản phẩm', p.model], ['Hình ảnh'], ['Kích thước', `${mmN(p.a)} × ${mmN(p.b)} × 30 mm`], ['Trọng lượng', p.kg && VN(p.kg, 1) + ' kg'], ['Công suất cực đại', p.w + ' Wp'], ['Hiệu suất', VN(p.eff, 2) + '%'], ['Điện áp hở mạch Voc', VN(p.voc, 2) + ' V'], ['Dòng ngắn mạch Isc', p.isc && VN(p.isc, 2) + ' A']]), 25, .46, im((x, y, h) => picPV(x - h * p.b / p.a / 2, y, h * p.b / p.a, h)));
    const v = R.inv, b = tabP(X2, 104, W, 'THÔNG SỐ KỸ THUẬT INVERTER', rows([['Mã sản phẩm', v.model], ['Hình ảnh'], ['Kích thước', v.dim0 ? 'Theo catalogue hãng' : m3(v.w3)], ['Trọng lượng', v.kg && VN(v.kg, 1) + ' kg'], ['Công suất AC danh định', VN(R.kw) + ' kW'], ['Điện áp DC cao nhất', R.vmax && VN(R.vmax) + ' V'], ['Số chuỗi cắm được', v.ns && v.ns + ' chuỗi'], ['Hiệu suất', v.eff && VN(v.eff, 1) + '%'], ['Cấp bảo vệ', v.ip], ['Bảo hành', v.bh && v.bh + ' năm'], ['Số lượng', R.units + ' bộ']]), 24, .5, im((x, y, h) => { const w = Math.min(h * v.w3[0] / v.w3[1], 170); return picInv(x - w / 2, y, w, h - 6); }));
    g += a[0] + b[0]; if (R.batt) { const q = R.bess; g += tabP(X2, b[1] + 14, W, 'THÔNG SỐ KỸ THUẬT PIN LƯU TRỮ', rows([['Mã sản phẩm', q.name], ['Hình ảnh'], ['Kích thước', q.dim0 ? 'Theo catalogue hãng' : m3(q.w3)], ['Trọng lượng', q.kg && VN(q.kg) + ' kg'], ['Dung lượng', VN(q.kwh, 2) + ' kWh mỗi bộ'], ['Loại pin', 'LFP, ' + (q.hv ? 'điện áp cao' : 'điện áp thấp')], ['Cấp bảo vệ', q.ip], ['Số lần sạc xả', q.cyc && 'Khoảng ' + VN(q.cyc)], ['Số lượng', R.bn + ' bộ']]), 23, .5, im((x, y, h) => { const w = Math.min(h * q.w3[0] / q.w3[1], 170); return picBat(x - w / 2, y, w, h); }))[0]; }
    return g + T(36, 786, 'Thông số lấy theo tài liệu hãng và nhà phân phối, đối chiếu catalogue của đúng lô hàng khi nhận.', 12.5, MUTE);
  },
  th(R) {
    const S = [['Công suất tấm pin', `${VN(R.kwp, 2)} kWp`], ['Công suất inverter', `${VN(R.ac)} kW, ${R.phase} pha`], ['Tỷ lệ DC trên AC', VN(R.ratio, 2)], ['Số chuỗi pin', `${R.strings} chuỗi`], ['Số tấm mỗi chuỗi', [...new Set(R.sizes)].sort((a, b) => b - a).join(', ') + ' tấm'], ['Điện áp chuỗi lúc lạnh', `${VN(R.vocCold)} V`], ...(R.batt ? [['Pin lưu trữ', `${VN(R.batt, 1)} kWh`]] : []), ['Diện tích tấm pin', `${VN(R.n * R.panel.a * R.panel.b, 1)} m²`], ['Sản lượng mỗi năm', `${VN(R.gen)} kWh`], ['Dùng tại chỗ', `${VN(R.used / R.gen * 100)}%`], ['Dòng AC, CB tổng', `${VN(R.grid.I, 1)} A, ${R.grid.cb} A`]];
    const main = ['pv', 'inv', 'bess', 'steel', 'rail', 'foot_ton', 'hook', 'foot_bt', 'patU', 'mid', 'end', 'dcp', 'dcn', 'mc4', 'grid', 'gpe', 'back', 'bpe', 'ct', 'hdpe', 'pvc', 'tray50', 'db', 'prio', 'meas', 'cv6', 'rod'], L = main.map(k => R.items.find(i => i.id === k)).filter(Boolean), h = Math.min(27, 620 / L.length), X = 420, cx = [X, X + 44, X + 594, X + 664], y0 = 132;
    return tabP(36, 104, 350, 'TỔNG HỢP CÔNG SUẤT', S, 34, .54)[0] + box(X, 104, 734, 28, 'fill="#102541"') + ['STT', 'Vật tư chính', 'Đơn vị', 'Số lượng'].map((t, i) => T(i === 3 ? 1146 : cx[i] + 8, 123, t, 13, `${B7} fill="#fff" ${i === 3 ? END : ''}`)).join('')
      + L.map((q, i) => { const y = y0 + i * h, t = y + h / 2 + 4.5, nm = q.name.length > 74 ? q.name.slice(0, 72) + '…' : q.name; return (i % 2 ? box(X, y, 734, h, 'fill="#f7f4ee"') : '') + T(cx[0] + 14, t, i + 1, 13, INK) + T(cx[1] + 8, t, nm, 13, `${B6} ${INK}`) + T(cx[2] + 8, t, q.unit, 13, INK) + T(1146, t, VN(q.qty, 2), 13, `${B7} ${END} ${INK}`) + LN(X, y + h, 1154, y + h, '#d5dce4', 1); }).join('')
      + T(36, 786, 'Cáp và ống đã cộng 10% dự phòng, chốt lại sau khảo sát. Danh sách đầy đủ nằm trong file Excel.', 12.5, MUTE);
  },
  pc(R, info) { const N = [['all', 'Tổng thể công trình'], ['plan', 'Nhìn từ trên mái'], ['inv', 'Khu vực đặt inverter'], ['xray', 'Đường dây trong nhà']]; return N.map(([k, t], i) => { const x = 36 + (i % 2) * 569, y = 96 + (i >> 1) * 350, q = info.pics?.[k]; return (q ? `<image href="${q.url}" x="${x}" y="${y}" width="549" height="320"/>` : i ? '' : house(R, info.yaw, [x + 10, y + 10, 529, 300], LOOK.roof[info.col][1])) + box(x, y, 549, 320, 'fill="none" stroke="#b9c4cf"') + T(x + 274, y + 340, t, 14, `${MID} ${B6} ${INK}`); }).join(''); },
  kh(R) {
    const C = LOOK, w = pl, bat = R.batt > 0, lab = (x, y, t, o = '') => T(x, y, t, 13, `${B7} ${INK} ${o}`), sub = (x, y, t, o = '') => T(x, y, t, 12, `${MUTE} ${o}`); let g = box(36, 92, 1118, 46, 'fill="#102541"') + T(595, 122, `ĐIỆN MẶT TRỜI ${bat ? 'CÓ PIN LƯU TRỮ' : R.hybrid ? 'HYBRID' : 'BÁM TẢI'}, ${VN(R.kwp, 2)} kWp${bat ? `, ${VN(R.batt, 1)} kWh` : ''}`, 19, `${B7} ${MID} fill="#fff"`) + box(36, 138, 1118, 640, 'fill="#f4f6f8"');
    // Dây vẽ trước, thiết bị đè lên trên.
    g += w([[120, 290], [120, 420], [352, 420]], C.dc, 2.6) + w([[300, 290], [300, 408], [352, 408]], C.dcn, 2.6) + w([[80, 290], [80, 640]], C.pe, 2) + w([[80, 560], [400, 560], [400, 500]], C.pe, 2) + w([[448, 404], [520, 404], [520, 360]], C.dc, 2.6) + w([[448, 416], [532, 416], [532, 360]], C.dcn, 2.6)
      + w([[448, 442], [560, 442], [560, 360]], C.grid, 2.8) + w([[430, 500], [430, 530], [870, 530], [870, 480]], C.grid, 2.8) + w([[900, 380], [900, 330]], C.grid, 2.8) + w([[900, 250], [900, 210], [1070, 210]], C.luoi, 3)
      + (bat ? w([[448, 466], [574, 466], [574, 360]], C.back, 2.8) + w([[412, 500], [412, 716], [840, 716]], C.back, 2.8) + w([[600, 360], [600, 560]], C.dc, 2.8) + w([[612, 360], [612, 560]], C.dcn, 2.8) + w([[634, 360], [634, 560]], C.ct, 1.8, 'stroke-dasharray="6 4"') : '') + w([[640, 300], [780, 300], [780, 230], [884, 230]], C.ct, 1.8, 'stroke-dasharray="6 4"') + w([[955, 430], [1000, 430]], C.grid, 2.4) + (bat ? w([[955, 716], [1000, 716]], C.back, 2.4) : '');
    // Mảng pin nhìn nghiêng
    const n = Math.min(R.n, 24), cols = Math.min(6, Math.ceil(n / 2)), rows = Math.ceil(n / cols), pw = 210 / cols, ph = 104 / rows; for (let i = 0; i < n; i++) { const c = i % cols, r = Math.floor(i / cols), sk = 46, P = (a, b) => `${(60 + sk * (1 - b / rows) + a * pw).toFixed(1)},${(176 + b * ph).toFixed(1)}`; g += `<polygon points="${P(c, r)} ${P(c + 1, r)} ${P(c + 1, r + 1)} ${P(c, r + 1)}" fill="${C.panel}" stroke="#dfe6ee" stroke-width="1.4"/>`; }
    g += w([[72, 281], [310, 281]], '#8f9aa3', 4) + lab(60, 166, `Hệ tấm pin ${VN(R.kwp, 2)} kWp`) + sub(130, 312, `${R.n} tấm ${R.panel.brand} ${R.panel.w} Wp`) + sub(130, 330, `${R.strings} chuỗi`);
    g += picCab(352, 380, 96, 120, C.cab.db) + lab(400, 368, 'Tủ DB Solar', MID) + picInv(500, 200, 140, 154, R.inv.brand) + lab(570, 184, `Inverter ${R.hybrid ? 'hybrid' : 'bám tải'}`, MID) + sub(656, 250, `${R.units > 1 ? R.units + ' × ' : ''}${VN(R.kw)} kW, ${R.phase} pha`) + sub(656, 268, R.inv.model);
    if (bat) g += picBat(560, 560, 110, 150, R.bess.brand) + lab(686, 600, 'Pin lưu trữ') + sub(686, 620, `${VN(R.batt, 1)} kWh`) + sub(686, 638, batN(R)) + picCab(840, 660, 116, 110, C.cab.prio) + lab(898, 650, 'Tủ ưu tiên', MID) + lab(1010, 712, 'Tải ưu tiên') + sub(1010, 730, 'Đèn, tủ lạnh, wifi') + sub(1010, 748, 'Có điện khi mất lưới');
    g += picCab(840, 380, 116, 100, C.cab.main) + lab(968, 398, 'Tủ tổng') + lab(1010, 436, 'Tải thường') + sub(1010, 454, 'Máy lạnh, nước nóng') + box(872, 250, 56, 80, 'rx="5" fill="#fff" stroke="#142741" stroke-width="1.4"') + box(880, 260, 40, 20, 'fill="#eaf0f8" stroke="#142741"') + T(900, 275, 'kWh', 11, `${B6} ${MID} ${INK}`) + lab(940, 286, 'Công tơ 2 chiều') + `<circle cx="900" cy="230" r="9" fill="#fff" stroke="${C.ct}" stroke-width="3"/>` + sub(886, 212, 'Kẹp CT', END) + poleS(1096, 160, 170) + lab(1096, 352, 'Lưới điện', MID) + w([[640, 230], [700, 230], [700, 178]], '#7d8a97', 1.4, 'stroke-dasharray="3 4"') + box(676, 146, 48, 30, 'rx="5" fill="#fff" stroke="#7d8a97"') + T(700, 166, 'App', 12, `${B6} ${MID} ${INK}`) + sub(732, 166, 'Theo dõi qua điện thoại');
    g += LN(80, 640, 80, 700, '#b06a2c', 5) + T(94, 664, 'Tiếp địa hệ thống', 13, `${B7} ${INK}`) + T(94, 682, 'Cọc D14, dài 1,2 m', 12, MUTE);
    const L = [['DC (+)', C.dc], ['DC (−)', C.dcn], ['GRID', C.grid], ...(bat ? [['Backup', C.back]] : []), ['Tín hiệu', C.ct], ['Tiếp địa', C.pe]]; g += L.map(([t, c], i) => LN(60 + i * 100, 754, 88 + i * 100, 754, c, 4) + T(94 + i * 100, 759, t, 12, INK)).join('');
    return g;
  },
  dt(R) {
    const L = [['Cáp DC cực dương', LOOK.dc], ['Cáp DC cực âm', LOOK.dcn], ['Cáp AC GRID', LOOK.grid], ...(R.batt ? [['Cáp AC Backup', LOOK.back]] : []), [R.batt ? 'Cáp CT, truyền thông BMS' : 'Cáp CT', LOOK.ct], ['Dây tiếp địa', LOOK.pe], ['Dây nguồn điện lực', LOOK.luoi]];
    return route(R) + T(800, 128, 'Khối lượng cáp', 18, `${B7} ${INK}`) + R.cables.map((c, i) => T(800, 164 + i * 58, c[0], 13.5, INK) + T(800, 184 + i * 58, c[1], 13, MUTE) + T(1150, 184 + i * 58, `${VN(c[2])} m`, 16, `${B7} ${END} ${INK}`) + LN(800, 196 + i * 58, 1150, 196 + i * 58, '#d5dce4', 1)).join('') + L.map(([t, c], i) => LN(800, 500 + i * 28, 840, 500 + i * 28, c, 5) + T(854, 505 + i * 28, t, 14.5, INK)).join('') + wrapT(800, 726, 'Khối lượng đã cộng 10% dự phòng. Vị trí cổng và dòng CB đối chiếu sách hướng dẫn của đúng model inverter trước khi thi công.', 12.5, 350, MUTE)[0];
  },
  // Bảng tính điện: mỗi dòng ghi rõ cách tính, kết quả, yêu cầu và căn cứ.
  tn(R) {
    const L = elecRows(R), G = [...new Set(L.map(r => r[0]))], n = L.length + G.length, h = Math.min(24, 640 / n), z = Math.min(12.5, h * .56), cx = [36, 212, 624, 764, 940, 990], ok = (y, v) => v === null ? T(965, y + h * .68, 'Chờ', z, `${MID} ${B6} fill="#a86a00"`) : v ? pl([[958, y + h * .5], [963, y + h * .7], [972, y + h * .28]], LOOK.back, 2.4) : T(965, y + h * .68, 'Sai', z, `${MID} ${B7} fill="${LOOK.grid}"`); let y = 118;
    let g = box(36, 90, 1118, 28, 'fill="#102541"') + ['Hạng mục', 'Cách tính', 'Kết quả', 'Yêu cầu', 'Đạt', 'Căn cứ'].map((t, i) => T(cx[i] + 8, 109, t, 13, `${B7} fill="#fff"`)).join('');
    for (const k of G) { g += box(36, y, 1118, h, 'fill="#f7f4ee"') + T(44, +(y + h * .7).toFixed(1), k, z + .5, `${B7} ${INK}`); y += h;
      for (const q of L.filter(r => r[0] === k)) { const t = +(y + h * .68).toFixed(1); g += T(cx[0] + 8, t, q[1], z, INK) + T(cx[1] + 8, t, q[2], z, MUTE) + T(cx[2] + 8, t, q[3], z, `${B7} ${INK}`) + T(cx[3] + 8, t, q[4], z, INK) + ok(y, q[5]) + T(cx[5] + 8, t, q[6], z - 1.2, MUTE) + LN(36, +(y + h).toFixed(1), 1154, +(y + h).toFixed(1), '#d5dce4', .8); y += h; } }
    return g + T(36, 780, 'Bộ IEC 60364 tương ứng với TCVN 7447. "Chờ" là mục cần số liệu khảo sát hoặc xác nhận của hãng. Người phụ trách điện kiểm tra lại trước khi thi công.', 12.5, MUTE);
  },
  mb(R) {
    if (R.zs) return PG.mbz(R);
    const X = 880, kv = [['Tấm pin', `${R.panel.brand} ${R.panel.w} Wp`], ['Số lượng', `${R.n} tấm`], ['Kích thước tấm', `${mmN(R.panel.a)} × ${mmN(R.panel.b)}`], ['Đặt tấm', R.f.dir === 'doc' ? 'Dọc theo dốc' : 'Nằm ngang'], ['Hai rail cách nhau', mmN(railGap(Math.max(R.panel.a, R.panel.b)))], ['Khe giữa hai tấm', '20'], ['Chừa mép mái', mmN(R.edge)], ...(R.one ? [['Loại mái', ROOFS[R.roofT].name], ['Độ dốc', `${VN(R.pitch)}°`]] : [['Mặt trước nhìn hướng', HUONG[R.huong ?? 'N'][0]]]), ['Tỷ lệ trên giấy A3', `1:${planScale(R)}`]];
    let g = planView(R) + north(1092, 158, R.one ? {huong: R.huong, turn: (R.one.r || 0) * 90} : R) + kv.map(([a, b], i) => T(X, 262 + i * 31, a, 13.5, MUTE) + T(1154, 262 + i * 31, b, 13.5, `${B6} ${END} ${INK}`) + LN(X, 271 + i * 31, 1154, 271 + i * 31, '#d5dce4', 1)).join('');
    const clamp = (cx, two) => { const y = 630, r = 56; return `<circle cx="${cx}" cy="${y}" r="${r}" fill="#fff" stroke="#142741"/>` + box(cx - 44, y + 14, 88, 14, 'fill="#d5dce4" stroke="#142741"') + (two ? box(cx - 46, y - 14, 37, 28, 'fill="#eaf0f8" stroke="#1d3f73"') + box(cx + 9, y - 14, 37, 28, 'fill="#eaf0f8" stroke="#1d3f73"') + box(cx - 14, y - 20, 28, 6, 'fill="#8f9aa3" stroke="#142741"') + LN(cx, y - 24, cx, y + 20, '#142741', 3) : box(cx - 46, y - 14, 44, 28, 'fill="#eaf0f8" stroke="#1d3f73"') + pl([[cx - 10, y - 17], [cx + 10, y - 17], [cx + 10, y + 14]], '#5b6977', 5) + LN(cx + 4, y - 22, cx + 4, y + 20, '#142741', 3)) + T(cx, y + 76, two ? 'Kẹp giữa' : 'Kẹp cuối', 13, `${MID} ${B6} ${INK}`); };
    return g + clamp(946, 0) + clamp(1086, 1) + T(X, 752, 'Kích thước ghi bằng mm.', 12.5, MUTE) + T(X, 770, 'Số trong tấm: số chuỗi, số thứ tự tấm.', 12.5, MUTE);
  },
  mbz(R) {
    const G = geom(R), X = 880, kv = [['Tấm pin', `${R.panel.brand} ${R.panel.w} Wp`], ['Số lượng', `${R.n} tấm, ${VN(R.kwp, 2)} kWp`], ['Đặt tấm', R.f.dir === 'doc' ? 'Dọc theo dốc' : 'Nằm ngang'], ['Chừa mép mái', mmN(R.edge)], ['Mặt trước nhìn hướng', HUONG[R.huong ?? 'N'][0]], ['Tỷ lệ trên giấy A3', `1:${zonePlanScale(G)}`]];
    let y = 262 + kv.length * 31 + 16, g = zonePlan(R) + north(1092, 158, R) + kv.map(([a, b], i) => T(X, 262 + i * 31, a, 13.5, MUTE) + T(1154, 262 + i * 31, b, 13.5, `${B6} ${END} ${INK}`) + LN(X, 271 + i * 31, 1154, 271 + i * 31, '#d5dce4', 1)).join(''); const h = Math.min(46, (744 - y) / G.B.length);
    for (const b of G.B) { const n = b.R.layout.reduce((t, l) => t + l.length, 0); g += T(X, y + 14, b.z.name + (b.host ? ', trên ' + b.host.z.name : ''), 13.5, `${B7} ${INK}`) + T(1154, y + 14, `${n} tấm`, 13.5, `${B6} ${END} ${INK}`) + (h > 30 ? T(X, y + 32, `${ROOFS[b.z.roofT].name}, ${mmN(b.G.L)} × ${mmN(b.G.W)}${b.R.pitch ? `, dốc ${VN(b.R.pitch)}°` : ''}`, b.z.roofT === 'khung' ? 11 : 12, MUTE) : ''); y += h; }
    return g + T(X, 770, 'Hình chiếu bằng, kích thước ghi bằng mm.', 12.5, MUTE);
  },
  ch(R) {
    const ST = stringsOf(R), p = R.panel, show = ST.slice(0, 3), nmax = Math.max(...show.map(s => s.ids.length)), pw = Math.min(74, 960 / nmax), ph = Math.min(118, pw * 1.7, 408 / show.length - 46); let g = '', y = 132;
    for (const [i, s] of show.entries()) { const n = s.ids.length, x0 = 60, my = y + ph * .62; for (let j = 0; j < n; j++) { const x = x0 + j * pw; g += box(x, y, pw - 3, ph, 'fill="#f4f7fb" stroke="#142741" stroke-width="1.4"') + LN(x - 4, y + ph * .24, x + pw + 1, y + ph * .24, '#8f9aa3', 5) + LN(x - 4, y + ph * .82, x + pw + 1, y + ph * .82, '#8f9aa3', 5) + T(+(x + pw / 2 - 1.5).toFixed(1), y + ph * .5, j + 1, 11, `${MID} ${MUTE}`) + box(x + pw * .24 - 2.5, my, 5, 7, 'fill="#142741"') + box(x + pw * .72 - 2.5, my, 5, 7, 'fill="#142741"'); if (j < n - 1) g += pl([[x + pw * .72, my], [x + pw * .72, my - 14], [x + pw * 1.24, my - 14], [x + pw * 1.24, my]], '#142741', 2); }
      const xe = x0 + n * pw, xr = Math.max(xe + 20, 1000); g += pl([[x0 + pw * .24, my], [x0 + pw * .24, y - 10], [xr, y - 10]], LOOK.dcn, 2) + pl([[xe - pw * .28, my], [xe - pw * .28, y + ph + 10], [xr, y + ph + 10]], LOOK.dc, 2) + T(xr + 8, y - 5, `PV${i + 1} (−)`, 13, `${B7} fill="${LOOK.dcn}"`) + T(xr + 8, y + ph + 15, `PV${i + 1} (+)`, 13, `${B7} fill="${LOOK.dc}"`) + T(xr + 8, y + ph / 2 + 5, `${n} tấm`, 13, `${B6} ${INK}`); y += ph + 44; }
    const sz = [...new Set(R.sizes)].sort((a, b) => b - a).slice(0, 3), row = (t, f, d) => [t, f(1), ...sz.map(f)].map((v, i) => i ? v == null ? 'Theo catalogue' : VN(v, d) : v), T0 = [['Số tấm nối tiếp', 1, ...sz].map(String), row('Công suất tối đa, Wp', n => n * p.w, 0), row('Dòng ngắn mạch Isc, A', () => p.isc, 2), row('Điện áp hở mạch Voc, V', n => n * p.voc, 1), row('Dòng làm việc Imp, A', () => p.imp, 2), row('Điện áp làm việc Vmp, V', n => p.vmp ? n * p.vmp : null, 1)], ty = 552, cw = 128, c0 = 220;
    g += box(36, ty, c0 + cw * (sz.length + 1), 28, 'fill="#102541"') + T(44, ty + 19, 'Tại điều kiện chuẩn STC, 25°C', 13, `${B7} fill="#fff"`) + ['1 tấm', ...sz.map(n => `Chuỗi ${n} tấm`)].map((t, i) => T(36 + c0 + cw * (i + .5), ty + 19, t, 13, `${B7} ${MID} fill="#fff"`)).join('') + T0.map((r, k) => r.map((v, i) => T(i ? 36 + c0 + cw * (i - .5) : 44, ty + 48 + k * 28, v, 13, i ? `${MID} ${B6} ${INK}` : INK)).join('') + LN(36, ty + 56 + k * 28, 36 + c0 + cw * (sz.length + 1), ty + 56 + k * 28, '#d5dce4', 1)).join('');
    const mc = (x, y) => box(x, y - 9, 30, 18, 'rx="3" fill="#3a444e"') + box(x + 30, y - 7, 34, 14, 'fill="#5b6977"') + box(x + 64, y - 3, 22, 6, 'fill="#c9a24a"') + box(x + 100, y - 10, 36, 20, 'rx="2" fill="#5b6977"') + box(x + 136, y - 9, 30, 18, 'rx="3" fill="#3a444e"') + LN(x - 26, y, x, y, '#142741', 5) + LN(x + 166, y, x + 192, y, '#142741', 5);
    return g + mc(900, 640) + T(983, 684, 'Đầu nối MC4, bấm cos đúng kìm', 13, `${MID} ${B6} ${INK}`) + T(983, 704, 'Hai đầu nối cùng một hãng', 12.5, `${MID} ${MUTE}`) + T(1154, 112, ST.length > 3 ? `Vẽ 3 trên ${ST.length} chuỗi, các chuỗi còn lại nối tương tự.` : '', 12.5, `${END} ${MUTE}`) + T(36, 782, `Voc lúc lạnh của chuỗi dài nhất khoảng ${VN(R.vocCold)} V${R.vmax ? `, inverter chịu tối đa ${VN(R.vmax)} V` : ''}. Thứ tự nối theo số ghi trên Mặt bằng.`, 13, INK);
  },
  md(R, info) {
    const G = geom(R), D = devices(R, info.V ?? {}, G), ref = D.find(q => q.kind === 'inv'), on = D.filter(q => q.w === ref.w && q.kind !== 'meter' && Math.abs(q.u - ref.u) < 6), a = Math.min(...on.map(q => q.u - q.w3[0] / 2)) - .5, b = Math.max(...on.map(q => q.u + q.w3[0] / 2)) + .5, top = Math.max(2.6, ...on.map(q => q.z + q.w3[1] + .4)), k = Math.min(720 / (b - a), 570 / top), x0 = 90 + (720 - (b - a) * k) / 2, y0 = 736, X = u => x0 + (u - a) * k, Y = z => y0 - z * k; let g = LN(60, y0, 850, y0, '#142741', 2);
    for (let x = 64; x < 846; x += 14) g += LN(x, y0 + 9, x + 9, y0, '#8f9aa3', .8);
    const line = on.filter(q => q.id !== 'main' && q.id !== 'prio' && q.kind !== 'bess').sort((p, q) => p.u - q.u), low = Math.min(...line.map(q => q.z)), yt = Y(low - .2);
    if (line.length) { const l = X(line[0].u - line[0].w3[0] / 2), r = X(line[line.length - 1].u + line[line.length - 1].w3[0] / 2); g += box(l, yt, r - l, .05 * k, 'fill="#c9d0d7" stroke="#142741"'); for (const q of line) for (const d of [-.08, 0, .08]) g += LN(+(X(q.u + d * q.w3[0] / .4)).toFixed(1), +Y(q.z).toFixed(1), +(X(q.u + d * q.w3[0] / .4)).toFixed(1), +yt.toFixed(1), '#142741', 2); const dbx = X(on.find(q => q.id === 'db')?.u ?? line[0].u); g += box(dbx - .025 * k, 128, .05 * k, Y(on.find(q => q.id === 'db')?.z + (on.find(q => q.id === 'db')?.w3[1] ?? 0) || low) - 128, 'fill="#e4e8ec" stroke="#142741"'); const pb = on.filter(q => q.kind === 'bess'); for (const q of pb) if (Y(q.z + q.w3[1]) > yt) g += LN(+X(Math.min(Math.max(q.u, line[0].u), line[line.length - 1].u)).toFixed(1), +(yt + .05 * k).toFixed(1), +X(q.u).toFixed(1), +Y(q.z + q.w3[1]).toFixed(1), LOOK.dc, 3); }
    for (const q of on) { const x = X(q.u - q.w3[0] / 2), y = Y(q.z + q.w3[1]), w = q.w3[0] * k, h = q.w3[1] * k; g += q.kind === 'inv' ? picInv(x, y, w, h - 4, R.inv.brand) : q.kind === 'bess' ? picBat(x, y, w, h, R.bess.brand) : picCab(x, y, w, h, LOOK.cab[q.id] ?? '#4b5a68');
      const nm = q.kind === 'inv' ? q.id === 'inv1' ? 'Inverter' : '' : q.kind === 'bess' ? q.id.endsWith('1') || q.id === 'bess' ? 'Pin lưu trữ' : '' : q.name; g += q.id === 'main' || q.id === 'prio' ? T(+(x + w / 2).toFixed(1), +(y + h + 18).toFixed(1), nm, 12.5, `${MID} ${B6} ${INK}`) : q.id === 'db' ? T(+(x - 8).toFixed(1), +(y + 14).toFixed(1), nm, 12.5, `${END} ${B6} ${INK}`) : T(+(x + w / 2).toFixed(1), +(q.kind === 'bess' ? y + h - 10 : y + h * .9).toFixed(1), nm, Math.min(12, w / 6), `${MID} ${B6} ${INK}`); }
    for (let i = 1; i < line.length; i++) { const p = line[i - 1], q = line[i], l = p.u + p.w3[0] / 2, r = q.u - q.w3[0] / 2; if (r - l > .03 && i < 5) g += dim(X(l), Y(Math.max(p.z + p.w3[1], q.z + q.w3[1])) - 12, X(r), Y(Math.max(p.z + p.w3[1], q.z + q.w3[1])) - 12, mmN(r - l)); }
    const xl = X(a) + 6; g += dim(xl, y0, xl, Y(low), mmN(low)) + (line.length ? dim(xl + 30, Y(low), xl + 30, yt, '200', 11) : ''); const mxz = Math.max(...on.map(q => q.z + q.w3[1])); g += dim(X(b) - 6, y0, X(b) - 6, Y(mxz), mmN(mxz)) + LN(X(b) - 60, Y(mxz), X(b), Y(mxz), '#8f9aa3', .8, 'stroke-dasharray="4 3"') + LN(X(a), Y(low), X(line[0]?.u ?? a), Y(low), '#8f9aa3', .8, 'stroke-dasharray="4 3"');
    const seen = new Set(), rows = on.filter(q => { const t = q.kind + (q.kind === 'cab' ? q.id : ''); return !seen.has(t) && seen.add(t); }).map(q => [q.kind === 'inv' ? `Inverter ${R.inv.brand}` : q.kind === 'bess' ? 'Pin lưu trữ' : q.name, q.real || q.kind === 'cab' ? q.w3.map(x => VN(x * 1000)).join(' × ') : 'Theo catalogue']);
    return g + T(880, 122, 'Thiết bị, rộng × cao × sâu', 14.5, `${B7} ${INK}`) + rows.map(([p, q], i) => T(880, 154 + i * 32, p, 13, MUTE) + T(1154, 154 + i * 32, q, 13, `${B6} ${END} ${INK}`) + LN(880, 163 + i * 32, 1154, 163 + i * 32, '#d5dce4', 1)).join('') + ['Tủ DB và inverter thẳng mép trên.', 'Máng cáp nằm dưới đáy thiết bị 200 mm.', ...(R.batt ? ['Pin đặt thấp, tránh nắng và nước hắt.'] : []), 'Tránh lắp nơi nắng chiếu thẳng, dễ cháy.', 'Chừa khoảng hở theo sách của hãng.', 'Kích thước ghi bằng mm.'].map((t, i) => `<circle cx="884" cy="${400 + i * 28}" r="3" fill="#ffbc51"/>` + T(896, 405 + i * 28, t, 13, INK)).join('') + T(455, 778, `Nhìn thẳng vào ${G.B ? wallName(G, ref.w) : WALLS[ref.w].toLowerCase()}`, 13, `${MID} ${B6} ${INK}`);
  },
  td(R) {
    const c = LOOK.pe, w = pl; let g = '', hs = R.batt > 0; const n = Math.min(12, R.n), cl = Math.min(6, n); for (let i = 0; i < n; i++) g += picPV(60 + (i % cl) * 52, 130 + Math.floor(i / cl) * 92, 48, 88);
    const pb = 130 + Math.ceil(n / cl) * 92; g += LN(52, 158, 60 + cl * 52 + 4, 158, '#8f9aa3', 5) + LN(52, 192, 60 + cl * 52 + 4, 192, '#8f9aa3', 5) + picInv(610, 140, 130, 170, 'Inverter') + (hs ? picBat(840, 170, 120, 150, 'Pin lưu trữ') : '') + picCab(450, 170, 96, 130, LOOK.cab.db, 'DB Solar') + T(60, 120, `${R.n} tấm pin${R.n > n ? ', vẽ một phần' : ''}`, 13, `${B6} ${INK}`);
    g += w([[90, pb], [90, 420], [675, 420]], c, 3) + w([[498, 300], [498, 420]], c, 3) + w([[675, 316], [675, 420]], c, 3) + (hs ? w([[900, 320], [900, 420], [675, 420]], c, 3) : '') + w([[560, 420], [560, 560]], c, 3) + T(104, 400, 'CV 6 mm², đi cặp cáp DC', 13, `${B6} ${INK}`) + T(690, 400, `PE ${R.peS} mm²`, 13, `${B6} ${INK}`) + T(60, pb + 24, 'Nối rail và khung tấm', 13, INK).replace('x="60"', 'x="104"');
    g += box(470, 520, 180, 40, 'rx="4" fill="#fff" stroke="#142741" stroke-width="1.4"') + T(560, 545, 'Hộp kiểm tra tiếp địa', 13, `${MID} ${B6} ${INK}`) + LN(300, 610, 820, 610, '#142741', 2) + box(300, 610, 520, 160, 'fill="#efe7d8"') + w([[560, 560], [560, 640]], c, 3) + `<polygon points="553,636 567,636 567,740 560,758 553,740" fill="#b06a2c" stroke="#6d3f17"/>` + T(584, 690, 'Cọc tiếp địa D14, L = 1,2 m', 13, `${B6} ${INK}`) + T(320, 632, 'Mặt đất', 12.5, MUTE);
    const L = [['Khung tấm', 'Lá tiếp địa cắn qua lớp nhôm, 1 lá mỗi tấm'], ['Rail', '1 đầu nối mỗi thanh, nối thông bằng CV 6 mm²'], ['Inverter', 'Vít PE trên vỏ máy và chân PE ngõ AC'], ...(hs ? [['Pin lưu trữ', 'Vít PE trên vỏ, về cùng thanh PE tủ DB']] : []), ['Chống sét DC, AC', 'Về thanh PE trong tủ DB Solar'], ['Điện trở đất', 'Đo và ghi biên bản, thường yêu cầu không quá 4 ohm']];
    return g + L.map(([a, b], i) => { const y = 470 + i * 52; return T(860, y, a, 13.5, `${B7} ${INK}`) + wrapT(860, y + 18, b, 12.5, 300, MUTE)[0]; }).join('');
  },
  kt(R) {
    const G = geom(R), F = frameOf(R, G); if (!F.n) return ''; const u = F.bars.find(b => b.k === 'keo').a[0], sec = F.bars.filter(b => Math.abs(b.a[0] - u) < 1e-6 && Math.abs(b.b[0] - u) < 1e-6), xg = F.bars.filter(b => b.k === 'xago'), ys = sec.flatMap(b => [b.a[1], b.b[1]]), zs = sec.flatMap(b => [b.a[2], b.b[2]]), y0 = Math.min(...ys) - .3, y1 = Math.max(...ys) + .3, zt = Math.max(...zs) + .4 - G.H, k = Math.min(720 / (y1 - y0), 330 / zt), X = y => 90 + (720 - (y1 - y0) * k) / 2 + (y - y0) * k, Y = z => 470 - (z - G.H) * k; let g = box(70, 470, 760, 12, 'fill="#d5cdbd" stroke="#142741"');
    for (const b of sec) g += LN(+X(b.a[1]).toFixed(1), +Y(b.a[2]).toFixed(1), +X(b.b[1]).toFixed(1), +Y(b.b[2]).toFixed(1), STEEL[b.k][1], b.k === 'keo' || b.k === 'cot' ? 5 : 3);
    for (const b of xg) g += box(X(b.a[1]) - 4, Y(b.a[2]) - 4, 8, 8, `fill="#fff" stroke="${STEEL.xago[1]}" stroke-width="2"`); const keo = sec.find(b => b.k === 'keo'), off = .12 * k; g += LN(+X(keo.a[1]).toFixed(1), +(Y(keo.a[2]) - off).toFixed(1), +X(keo.b[1]).toFixed(1), +(Y(keo.b[2]) - off).toFixed(1), LOOK.panel, 6);
    const cot = sec.filter(b => b.k === 'cot').sort((a, b) => a.a[1] - b.a[1]); for (const [i, b] of cot.entries()) { g += box(X(b.a[1]) - 9, 466, 18, 4, 'fill="#142741"'); if (!i || i === cot.length - 1) { const dx = i ? 26 : -26; g += dim(X(b.a[1]) + dx, 470, X(b.a[1]) + dx, Y(Math.max(b.a[2], b.b[2])), mmN(Math.abs(b.b[2] - b.a[2]))); } if (i) g += dim(X(cot[i - 1].a[1]), 506, X(b.a[1]), 506, mmN(b.a[1] - cot[i - 1].a[1])); }
    g += T(450, 532, 'Mặt cắt theo chiều dốc', 13.5, `${MID} ${B6} ${INK}`); const n = F.n, l = xg[0], L = l.b[0] - l.a[0], kx = Math.min(700 / L, 150 / F.span), xs0 = 100 + (700 - L * kx) / 2, us = [...new Set(F.bars.filter(b => b.k === 'keo').map(b => +b.a[0].toFixed(3)))], vs = xg.map(b => b.a[1]), v0 = Math.min(...vs), Xp = x => xs0 + (x - l.a[0]) * kx, Yp = y => 730 - (y - v0) * kx;
    for (const x of us) g += LN(+Xp(x).toFixed(1), +(Yp(v0) + 10).toFixed(1), +Xp(x).toFixed(1), +(Yp(Math.max(...vs)) - 10).toFixed(1), STEEL.keo[1], 4); for (const y of vs) g += LN(+Xp(l.a[0]).toFixed(1), +Yp(y).toFixed(1), +Xp(l.b[0]).toFixed(1), +Yp(y).toFixed(1), STEEL.xago[1], 2.4); for (let i = 1; i < us.length && i < 8; i++) g += dim(Xp(us[i - 1]), 756, Xp(us[i]), 756, mmN(us[i] - us[i - 1])); g += T(450, 780, 'Mặt bằng kèo và xà gồ', 13.5, `${MID} ${B6} ${INK}`);
    const kv = [['Số kèo', F.n + ' kèo'], ['Cột mỗi kèo', F.posts + ' cột'], ['Hàng xà gồ', F.xs + ' hàng'], ['Chân thấp, chân cao', `${mmN(F.low)}, ${mmN(F.high)}`], ['Tổng thép hộp', `${VN(F.total)} m`], ...Object.entries(F.len).map(([q, v]) => [q === 'giang' ? 'Giằng, thanh đứng, xiên' : q === 'chong' ? 'Chống góc, nối đầu cột' : STEEL[q][0], VN(v, 1) + ' m'])];
    return g + kv.map(([a, b], i) => T(870, 134 + i * 34, a, 13.5, MUTE) + T(1154, 134 + i * 34, b, 13.5, `${B6} ${END} ${INK}`) + LN(870, 144 + i * 34, 1154, 144 + i * 34, '#d5dce4', 1)).join('') + [...['keo', 'xago', 'giang', 'chong'].filter(q => F.len[q]).map(q => STEEL[q])].map(([t, c], i) => LN(870, 500 + i * 28, 906, 500 + i * 28, c, 5) + T(918, 505 + i * 28, t === 'Kèo' ? 'Kèo và cột' : t, 13, INK)).join('') + wrapT(870, 650, 'Thép hộp mạ kẽm, mối hàn làm sạch và sơn kẽm. Quy cách thép, bản mã và bu lông neo phải tính chịu gió, chịu lực trước khi thi công.', 13, 284, INK)[0];
  },
  // Chi tiết lắp tấm pin: bốn tấm nguyên trên mái, kẹp giữa nằm đúng ở khe giữa hai tấm. Bốn vòng tròn là mặt cắt phóng to.
  lp(R, info) {
    const roof = LOOK.roof[info?.col ?? {ton: 'xam', ngoi: 'do', bt: 'kem', khung: 'kem'}[R.roofT]][1], AL = '#cfd6dc', DK = '#5b6977', INKC = '#142741', e = .07, {w, h} = R.f, hz = h >= w, n1 = v => +v.toFixed(1);
    const foot = {ton: ['Chân L trên sóng tôn', 'Vít vào xà gồ, có đệm cao su'], ngoi: ['Móc inox dưới ngói', 'Bắt vào rui, ngói úp lại như cũ'], bt: ['Chân L trên sàn bê tông', 'Bu lông nở, bơm keo chống thấm'], khung: ['Pat U trên xà gồ', 'Siết bu lông inox 304']}[R.roofT];
    const W = 2 * w + e, H = 2 * h + e, ra = 1.05, m = .35, rw = W + ra + m, rh = H + 2 * m, k = Math.min(600 / (rw * 1 + rh * .42), 436 / (rh * .72 + rw * .16)), x0 = 595 - (rw - rh * .42) * k / 2, y0 = 112 + Math.max(0, 436 - (rh * .72 + rw * .16) * k) / 2;
    const P = (a, b, z = 0) => [n1(x0 + (a + m) * k - (b + m) * .42 * k), n1(y0 + (b + m) * .72 * k + (a + m) * .16 * k - z)], poly = (l, f, s = INKC, sw = 1) => `<polygon points="${l.map(p => p.join()).join(' ')}" fill="${f}" stroke="${s}" stroke-width="${sw}" stroke-linejoin="round"/>`, line = (a, b, c, sw, o) => LN(...a, ...b, c, sw, o); let g = '';
    // Mái
    const A0 = -m, A1 = W + ra, B0 = -m, B1 = H + m; g += poly([P(A0, B0), P(A1, B0), P(A1, B1), P(A0, B1)], roof, '#5b5348', 1.2);
    if (R.roofT === 'ton') for (let a = A0; a < A1 - .1; a += .22) g += poly([P(a, B0), P(a + .07, B0), P(a + .07, B1), P(a, B1)], tint(roof, 1.1), 'none', 0) + line(P(a + .07, B0), P(a + .07, B1), tint(roof, .74), 1.3);
    else if (R.roofT === 'ngoi') { for (let b = B0 + .33; b < B1; b += .33) g += line(P(A0, b), P(A1, b), tint(roof, .78), 1.4); for (let a = A0 + .3; a < A1; a += .3) g += line(P(a, B0), P(a, B1), tint(roof, .9), .7); }
    else if (R.roofT === 'khung') for (const b of [.1, .5, .9].map(t => B0 + (B1 - B0) * t)) g += line(P(A0, b), P(A1, b), STEEL.xago[1], 6);
    // Bốn tấm mẫu, rail lấy đúng cách chia của bản thiết kế
    const L = [0, 1].flatMap(r => [0, 1].map(c => ({u: c * (w + e), v: r * (h + e), w, h}))), ps = L.map(q => ({...q, b: H - q.v - q.h})), z = 15, V = v => H - v, rail = [], gapL = railGap(hz ? h : w), off = ((hz ? h : w) - gapL) / 2;
    for (const i of [0, 1]) for (const t of [off, off + gapL]) rail.push(i * ((hz ? h : w) + e) + t);
    const Rp = (r, s, z) => hz ? P(s, V(r), z) : P(r, V(s), z), end = hz ? [-.2, W + ra - .12] : [-.2, H + .22], step = (end[1] - end[0] - .3) / 3;
    for (const r of rail) { for (let i = 0; i < 4; i++) { const [x, y] = Rp(r, end[0] + .15 + i * step, 0); g += box(x - 9, y - 3, 18, 5, 'fill="#2f3438"') + box(x - 5, y - 13, 9, 12, `fill="${DK}" stroke="${INKC}" stroke-width=".8"`); }
      const a = Rp(r, end[0], z - 5), b = Rp(r, end[1], z - 5); g += line(a, b, INKC, 9) + line(a, b, AL, 7) + line([a[0], a[1] - 1], [b[0], b[1] - 1], '#8f9aa3', 1.2); }
    for (const q of ps) { const c = (a, b, zz = z + 6) => P(q.u + a * w, q.b + b * h, zz), nx = hz ? 6 : 12, ny = hz ? 12 : 6; g += poly([c(0, 1), c(1, 1), c(1, 1, z), c(0, 1, z)], '#8f9aa3', INKC, .8) + poly([c(1, 0), c(1, 1), c(1, 1, z), c(1, 0, z)], '#a9b3bb', INKC, .8) + poly([c(0, 0), c(1, 0), c(1, 1), c(0, 1)], LOOK.panel, '#eef2f6', 3.4);
      for (let i = 1; i < nx; i++) g += line(c(i / nx, .012), c(i / nx, .988), '#6f8fbd', .8); for (let i = 1; i < ny; i++) g += line(c(.02, i / ny), c(.98, i / ny), '#6f8fbd', (hz ? i === 6 : i === 3) ? 1.8 : .8); g += poly([c(0, 0), c(1, 0), c(1, 1), c(0, 1)], 'none', INKC, .7); }
    // Kẹp: giữa hai tấm là kẹp giữa, hai đầu dãy là kẹp cuối
    const S = hz ? w : h, clip = (r, s, mid) => { const l = mid ? .085 : .05, t = .075, q = [[r - t, s - l], [r + t, s - l], [r + t, s + l], [r - t, s + l]].map(([a, b]) => Rp(a, b, z + 9)), o = Rp(r, s, z + 10); return poly(q, mid ? '#ffbc51' : '#ffd998', INKC, 1.2) + `<circle cx="${o[0]}" cy="${o[1]}" r="2.6" fill="${INKC}"/>`; };
    for (const r of rail) g += clip(r, -.03, 0) + clip(r, S + e / 2, 1) + clip(r, 2 * S + e + .03, 0);
    // Vòng chi tiết
    const Rr = 84, ring = (cx, cy, l, t, s, at, knee = []) => { const to = knee[0] ?? at, d = Math.hypot(to[0] - cx, to[1] - cy), way = [[cx + (to[0] - cx) / d * Rr, cy + (to[1] - cy) / d * Rr], ...knee, at]; return [`<circle cx="${cx}" cy="${cy}" r="${Rr}" fill="#fbfcfd" stroke="${LOOK.back}" stroke-width="2.4"/><g transform="translate(${cx} ${cy}) scale(1.18) translate(${-cx} ${-cy})">`, '</g>' + pl(way, '#fff', 5) + pl(way, LOOK.back, 2.2) + `<circle cx="${at[0]}" cy="${at[1]}" r="4.5" fill="${LOOK.back}" stroke="#fff" stroke-width="1.4"/><circle cx="${cx - 62}" cy="${cy - 62}" r="13" fill="${LOOK.back}"/>` + T(cx - 62, cy - 57, l, 15, `${B7} ${MID} fill="#fff"`) + T(cx, cy + 105, t, 14.5, `${B7} ${MID} ${INK}`) + T(cx, cy + 123, s, 12.5, `${MID} ${MUTE}`)]; };
    const fr = (x, y, d) => box(d > 0 ? x : x - 46, y, 46, 5, `fill="${LOOK.panel}"`) + pl(d > 0 ? [[x + 1, y], [x + 1, y + 33], [x + 16, y + 33]] : [[x - 1, y], [x - 1, y + 33], [x - 16, y + 33]], DK, 4) + LN(d > 0 ? x : x - 46, y - 1.5, d > 0 ? x + 46 : x, y - 1.5, '#eef2f6', 2), prof = (x, y) => `<path d="M${x - 17} ${y}h11v5h-5v9h22v-9h-5v-5h11v36h-34z" fill="${AL}" stroke="${INKC}" stroke-width="1.3" stroke-linejoin="round"/>` + box(x - 10, y + 20, 20, 11, `fill="#fbfcfd" stroke="${INKC}"`);
    const bolt = (x, y1, y2) => box(x - 7, y1 - 8, 14, 8, `rx="1.5" fill="#8f9aa3" stroke="${INKC}"`) + box(x - 2.5, y1, 5, y2 - y1, `fill="#8f9aa3" stroke="${INKC}" stroke-width=".8"`) + box(x - 9.5, y2 - 4, 19, 6, `fill="${DK}" stroke="${INKC}" stroke-width=".8"`);
    const cL = 128, cR = 1062, t1 = 192, t2 = 424, rA = rail[3], rB = rail[2], [a, aL] = ring(cL, t1, 'A', 'Kẹp giữa', 'Ở khe giữa hai tấm, giữ cả hai', Rp(hz ? rA : rail[0], S + e / 2, z + 10), hz ? [[330, 92], [P(S + e / 2, 0)[0] + 16, 92]] : []), [b, bL] = ring(cR, t1, 'B', 'Kẹp cuối', 'Ở hai đầu dãy, giữ một tấm', Rp(rA, 2 * S + e + .03, z + 10)), [c, cLn] = ring(cR, t2, 'C', foot[0], foot[1], hz ? Rp(rail[1], end[0] + .15 + 3 * step, 2) : Rp(rail[3], end[0] + .12, 0)), [d, dL] = ring(cL, t2, 'D', 'Rail nhôm', `Hai rail cách nhau ${mmN(gapL)} mm`, Rp(rail[hz ? 1 : 0], end[0] + .04, z - 5));
    { const x = cL, y = t1 - 18; g += a + fr(x - 12, y, -1) + fr(x + 12, y, 1) + prof(x, y + 36) + bolt(x, y - 9, y + 50) + `<path d="M${x - 25} ${y - 9}h50v7h-15v14h-20v-14h-15z" fill="#ffbc51" stroke="${INKC}" stroke-width="1.3" stroke-linejoin="round"/>` + T(x - 40, y + 21, 'Tấm 1', 11, `${MID} ${B6} ${INK}`) + T(x + 41, y + 21, 'Tấm 2', 11, `${MID} ${B6} ${INK}`) + aL; }
    { const x = cR, y = t1 - 18; g += b + fr(x - 8, y, -1) + prof(x + 6, y + 36) + `<path d="M${x - 24} ${y - 9}h32v38h16v7h-23v-38h-25z" fill="#ffbc51" stroke="${INKC}" stroke-width="1.3" stroke-linejoin="round"/>` + bolt(x + 14, y + 29, y + 50) + T(x - 38, y + 21, 'Tấm', 11, `${MID} ${B6} ${INK}`) + T(x + 48, y + 50, 'Rail', 11, `${MID} ${B6} ${INK}`) + bL; }
    { const x = cR, y = t2; g += c; let q = '';
      if (R.roofT === 'ton') q += `<path d="M${x - 58} ${y + 46}h12l10-16h46l10 16h30" fill="none" stroke="${INKC}" stroke-width="6" stroke-linejoin="round"/><path d="M${x - 58} ${y + 46}h12l10-16h46l10 16h30" fill="none" stroke="${roof}" stroke-width="3.6" stroke-linejoin="round"/>`; else if (R.roofT === 'ngoi') q += box(x - 40, y + 44, 74, 14, `fill="#b58a5a" stroke="${INKC}"`) + `<path d="M${x - 58} ${y + 14}q30 16 56 12l4 10q-32 4-60-12z M${x + 2} ${y + 22}q26 12 50 6l3 9q-28 6-54-5z" fill="${roof}" stroke="${INKC}"/>`; else q += box(x - 56, y + 30, 112, 14, `fill="${roof}" stroke="${INKC}"`);
      const hold = prof(x + 26, y - 44) + box(x - 6, y - 26, 28, 5, `fill="#8f9aa3" stroke="${INKC}" stroke-width=".8"`) + box(x - 12, y - 30, 7, 13, `rx="1.5" fill="${DK}" stroke="${INKC}"`);
      if (R.roofT === 'ngoi') g += q + pl([[x - 30, y + 42], [x - 14, y + 42], [x - 14, y + 33], [x + 2, y + 18], [x + 2, y - 48]], INKC, 9) + pl([[x - 30, y + 42], [x - 14, y + 42], [x - 14, y + 33], [x + 2, y + 18], [x + 2, y - 47]], AL, 6.4) + box(x - 28, y + 34, 5, 21, `fill="#8f9aa3" stroke="${INKC}" stroke-width=".8"`) + hold + T(x + 34, y + 14, 'Ngói', 11, `${MID} ${B6} ${INK}`) + cLn;
      else g += q + box(x - 34, y + 22, 46, 6, 'fill="#22282d"') + `<path d="M${x - 34} ${y + 22}v-8h32v-58h9v66z" fill="${AL}" stroke="${INKC}" stroke-width="1.3" stroke-linejoin="round"/>` + box(x - 20, y + 4, 12, 9, `rx="1.5" fill="#8f9aa3" stroke="${INKC}"`) + box(x - 16.5, y + 22, 5, 34, `fill="#8f9aa3" stroke="${INKC}" stroke-width=".8"`) + `<polygon points="${x - 17},${y + 56} ${x - 11},${y + 56} ${x - 14},${y + 64}" fill="${INKC}"/>` + hold + T(x + 36, y + 12, R.roofT === 'khung' ? 'Pat U' : 'Đệm', 11, `${MID} ${B6} ${INK}`) + (R.roofT === 'khung' ? '' : T(x + 36, y + 25, 'cao su', 11, `${MID} ${B6} ${INK}`)) + cLn; }
    { const x = cL, y = t2 - 24, dx = 46, dy = -22, v = pts => pts.map(([a, b]) => `${a},${b}`).join(' '), q = (l, f) => `<polygon points="${v(l)}" fill="${f}" stroke="${INKC}" stroke-width="1.1" stroke-linejoin="round"/>`, X = x - 22, Y = y + 8; g += d + q([[X + 17, Y], [X + 17 + dx, Y + dy], [X + 17 + dx, Y + dy + 36], [X + 17, Y + 36]], '#a9b3bb') + q([[X - 17, Y], [X - 17 + dx, Y + dy], [X - 6 + dx, Y + dy], [X - 6, Y]], '#e8ecef') + q([[X + 6, Y], [X + 6 + dx, Y + dy], [X + 17 + dx, Y + dy], [X + 17, Y]], '#e8ecef') + q([[X - 6, Y + 5], [X - 6 + dx, Y + dy + 5], [X + 6 + dx, Y + dy], [X + 6, Y]], '#8f9aa3') + prof(X, Y) + T(x, y + 70, 'Rãnh trượt đai ốc', 11, `${MID} ${B6} ${INK}`) + dL; }
    // Các bước
    const Y = 572, st = [[foot[0], foot[1]], ['Lắp rail', 'Căn thẳng hàng, siết đủ lực'], ['Đặt tấm, siết kẹp', 'Khe giữa hai tấm 20 mm, đấu MC4'], ['Tiếp địa, đo kiểm', '1 lá tiếp địa mỗi tấm, đo điện áp chuỗi']]; g += box(36, Y, 1118, 28, 'fill="#102541"') + T(50, Y + 19, 'Các bước lắp đặt', 14, `${B7} fill="#fff"`);
    st.forEach(([t, s], i) => { const cx = 176 + i * 280, y = Y + 94, B = (dx, w0, o) => box(cx + dx, y - 26, w0, 9, o); g += box(cx - 92, y + 22, 184, 8, `fill="${roof}" stroke="#5b5348"`); for (const q of [-62, 62]) g += box(cx + q - 5, y + 2, 10, 20, `fill="${DK}" stroke="${INKC}"`) + box(cx + q - 10, y + 18, 20, 4, 'fill="#22282d"'); if (i) g += box(cx - 86, y - 8, 172, 10, `fill="${AL}" stroke="${INKC}"`); else for (const q of [-62, 62]) g += pl([[cx + q, y - 34], [cx + q, y - 8]], INKC, 2.6) + `<polygon points="${cx + q - 5},${y - 10} ${cx + q + 5},${y - 10} ${cx + q},${y}" fill="${INKC}"/>`;
      if (i > 1) { g += B(-80, 74, `fill="${LOOK.panel}" stroke="${INKC}"`) + B(6, 74, `fill="${LOOK.panel}" stroke="${INKC}"`) + box(cx - 80, y - 17, 74, 9, `fill="#a9b3bb" stroke="${INKC}"`) + box(cx + 6, y - 17, 74, 9, `fill="#a9b3bb" stroke="${INKC}"`) + box(cx - 12, y - 31, 24, 5, `fill="#ffbc51" stroke="${INKC}"`) + box(cx - 2, y - 27, 4, 26, `fill="${INKC}"`); for (const q of [-1, 1]) g += pl([[cx + q * 74, y - 29], [cx + q * 84, y - 29], [cx + q * 84, y - 8]], '#c98a1e', 4); }
      if (i === 3) g += pl([[cx - 34, y - 8], [cx - 34, y + 13], [cx + 34, y + 13]], LOOK.pe, 3) + pl([[cx + 40, y - 46], [cx + 50, y - 36], [cx + 70, y - 60]], LOOK.back, 5);
      g += T(cx, Y + 150, `${i + 1}. ${t}`, 14, `${B7} ${MID} ${INK}`) + T(cx, Y + 169, s, 12.5, `${MID} ${MUTE}`); });
    return g + T(36, 780, 'Mỗi khe giữa hai tấm có 2 kẹp giữa, mỗi dãy có 4 kẹp cuối. Trên hình khe được vẽ rộng hơn thật cho dễ nhìn. Lực siết theo tài liệu của hãng tấm pin và hãng kẹp.', 12.5, MUTE);
  },
  dd(R, info) {
    const q = info.pics?.xray, G = geom(R), run = routes(R, G, devices(R, info.V ?? {}, G), info.V?.way).filter(t => !t.inner && !['pe', 'luoi'].includes(t.tag)), y = 330;
    const L = [['Cáp DC cực dương', LOOK.dc], ['Cáp DC cực âm', LOOK.dcn], ['Cáp AC GRID', LOOK.grid], ...(R.batt ? [['Cáp AC Backup', LOOK.back]] : []), [R.batt ? 'Cáp CT, BMS' : 'Cáp CT', LOOK.ct], ['Dây tiếp địa', LOOK.pe], ['Nguồn điện lực', LOOK.luoi]];
    return (q ? photo(q, 36, 92) : house(R, info.yaw, [50, 110, 710, 660], LOOK.roof[info.col][1])) + L.map(([t, c], i) => LN(800, 120 + i * 27, 840, 120 + i * 27, c, 5) + T(854, 125 + i * 27, t, 14, INK)).join('') + T(800, y, 'Chiều dài đo trên mô hình', 16, `${B7} ${INK}`) + run.map((t, i) => T(800, y + 34 + i * 31, t.wires ? `${t.name}, mỗi dây` : t.name, 13, MUTE) + T(1150, y + 34 + i * 31, `${VN(t.len, 1)} m`, 14, `${B6} ${END} ${INK}`) + LN(800, y + 43 + i * 31, 1150, y + 43 + i * 31, '#d5dce4', 1)).join('') + T(800, 776, 'Tường, cửa và nội thất là minh họa.', 12.5, MUTE);
  },
  bg(R, info) {
    const cx = [36, 74, 556, 728, 782, 880, 1012, 1154], h = Math.min(44, 520 / R.quote.length), y0 = 178, r = (i, y, s, o = '', z = 13) => T(cx[i + 1] - 8, y, s, z, `${END} ${INK} ${o}`), long = q => q.note.length > 86 ? q.note.slice(0, 84) + '…' : q.note;
    return T(595, 112, 'BẢNG CHÀO GIÁ HỆ THỐNG ĐIỆN MẶT TRỜI MÁI NHÀ', 21, `${B7} ${MID} fill="#b3201a"`) + T(36, 138, info.owner ? `Kính gửi: ${info.owner}` : 'Kính gửi: Quý khách hàng', 14, INK) + T(1154, 138, `Ngày lập: ${new Date().toLocaleDateString('vi-VN')}`, 14, `${END} ${INK}`)
      + box(36, y0 - 26, 1118, 28, 'fill="#102541"') + ['STT', 'Thiết bị, hạng mục', 'Hãng', 'Đơn vị'].map((t, i) => T(cx[i] + (i ? 8 : 4), y0 - 7, t, 13, `${B6} fill="#fff"`)).join('') + ['Khối lượng', 'Đơn giá, đ', 'Thành tiền, đ'].map((t, i) => T(cx[i + 5] - 8, y0 - 7, t, 13, `${B6} ${END} fill="#fff"`)).join('')
      + R.quote.map((q, i) => { const y = y0 + 2 + i * h; return T(cx[0] + 6, y + 17, i + 1, 13, INK) + T(cx[1] + 8, y + 17, q.name, 13.5, `${B6} ${INK}`) + (h > 34 ? T(cx[1] + 8, y + 33, long(q), 11.5, MUTE) : '') + T(cx[2] + 8, y + 17, q.brand, 12.5, INK) + T(cx[3] + 8, y + 17, q.unit, 13, INK) + r(4, y + 17, VN(q.qty, 2)) + r(5, y + 17, VN(q.price)) + r(6, y + 17, VN(q.sum)) + LN(36, y + h, 1154, y + h, '#d5dce4', 1); }).join('')
      + (y => box(36, y, 1118, 34, 'fill="#f7f4ee"') + T(cx[1] + 8, y + 23, 'TỔNG GIÁ TRỊ TẠM TÍNH', 15, `${B7} ${INK}`) + T(1146, y + 23, VN(R.total) + ' đ', 17, `${B7} ${END} ${INK}`) + T(36, y + 56, 'Khối lượng cáp và ống là tạm tính, chốt sau khảo sát. Thuế GTGT xác nhận theo từng hạng mục.', 12.5, MUTE))(y0 + 4 + R.quote.length * h);
  },
  bia(R, info) {
    const s = info.pics?.all, logo = info.logo || 'logo.webp';
    return `<rect x="560" width="630" height="842" fill="#f7f4ee"/>` + (s ? photo(s, 561, -30) : house(R, info.yaw, [600, 110, 550, 560], LOOK.roof[info.col][1])) + `<image href="${logo}" x="64" y="56" width="144" height="72"/>` + T(232, 87, 'Creating The Green Future', 18, `${B6} fill="#102541"`)
      + `<path d="M232 110 C320 90 400 124 504 100 C400 132 320 98 232 110 Z" fill="#ffbc51"/><path d="M232 117 C320 99 400 131 504 107 C400 137 320 105 232 117 Z" fill="${LOOK.back}"/>`
      + T(64, 262, 'THIẾT KẾ CƠ SỞ', 46, `${B7} fill="#102541"`) + T(64, 302, 'Hệ thống điện mặt trời mái nhà', 21, INK) + LN(64, 330, 136, 330, '#ffbc51', 4) + (info.name ? wrapT(64, 368, info.name, 17, 440, `${B6} ${INK}`)[0] : '')
      + [['Công suất', `${VN(R.kwp, 2)} kWp`], ['Tấm pin', `${R.n} tấm ${R.panel.name}`], ['Inverter', `${R.phase} pha, ${R.units > 1 ? R.units + ' × ' : ''}${VN(R.kw)} kW`], ...(R.batt ? [['Pin lưu trữ', `${VN(R.batt, 1)} kWh`]] : [])].map(([a, b], i) => T(64, 440 + i * 42, a, 15, MUTE) + T(504, 440 + i * 42, b, 17, `${B6} ${END} ${INK}`) + LN(64, 454 + i * 42, 504, 454 + i * 42, '#d5dce4', 1)).join('')
      + T(64, 640, 'Chủ đầu tư', 14, MUTE) + T(64, 665, info.owner || '................................', 17, `${B6} ${INK}`) + T(64, 710, 'Đơn vị thực hiện', 14, MUTE) + T(64, 735, 'DOMI SOLAR', 17, `${B7} ${INK}`) + T(504, 710, 'Ngày lập', 14, `${END} ${MUTE}`) + T(504, 735, new Date().toLocaleDateString('vi-VN'), 17, `${B6} ${END} ${INK}`)
      + `<rect y="782" width="1190" height="60" fill="#102541"/><rect y="779" width="1190" height="3" fill="#ffbc51"/>` + T(900, 818, 'www.domisolar.com', 16, `${END} fill="#ffffff"`) + T(1126, 818, 'Hotline: 0917 636 338', 16, `${B6} ${END} fill="#ffbc51"`);
  },
};
// Ảnh 3D kèm nhãn viết bằng chữ thật, nên tìm được trong file PDF.
const photo = (q, x, y) => `<image href="${q.url}" x="${x}" y="${y}" width="${q.w}" height="${q.h}"/>` + q.labels.map(l => LN((x + l.x).toFixed(1), (y + l.y).toFixed(1), (x + l.lx).toFixed(1), (y + l.ly).toFixed(1), '#142741', 1)).join('') + q.labels.map(l => `<rect x="${(x + l.bx).toFixed(1)}" y="${(y + l.by).toFixed(1)}" width="${l.w.toFixed(1)}" height="${l.h}" rx="3" fill="#fff"/><circle cx="${(x + l.bx + 8).toFixed(1)}" cy="${(y + l.by + l.h / 2).toFixed(1)}" r="3.5" fill="${l.c}"/>` + T((x + l.bx + 15).toFixed(1), (y + l.by + 14.3).toFixed(1), l.s, 12, `${B6} ${INK}`)).join('');
// info: {owner, name, col màu mái, yaw, no, total, pics ảnh 3D, logo, V vị trí đã kéo}
function sheet(R, key, info) {
  const title = pagesOf(R, true).find(p => p[0] === key)[1], [pk, px] = key.split('@'), body = PG[pk](pageR(R, px), px && ROOFS[px] ? {...info, col: zCol(R.zs.find(z => z.roofT === px))} : info), frame = key === 'bia' ? '' : `<image href="${info.logo || 'logo.webp'}" x="1070" y="18" width="84" height="42"/>` + T(36, 50, title.toUpperCase(), 22, `${B7} fill="#102541"`) + LN(36, 72, 1154, 72, '#ffbc51', 2.5) + LN(36, 800, 1154, 800, '#d5dce4', 1) + T(36, 822, `DOMI SOLAR${info.name ? ', ' + info.name : ''}`, 12.5, MUTE) + T(1154, 822, `Trang ${info.no} / ${info.total}`, 12.5, `${END} ${MUTE}`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1190 842" role="img" aria-label="Bản vẽ: ${title}"><rect width="1190" height="842" fill="#fff"/>${body}${frame}</svg>`;
}

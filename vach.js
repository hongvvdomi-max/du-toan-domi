// Vách thiết bị, trục xuống, mặt cắt và khu đất, nhà xung quanh. Chỉ có số, không vẽ. Mọi lựa chọn nằm trong V (S.V) nên lưu, hoàn tác cùng công trình.
// V.vach = {k: 'vuong' vách trong nhà vuông góc với tường ngoài | 'hoc' hốc âm vào tường, w, u, b: chỗ gắn trên tường ngoài (bỏ trống là tự đặt), f: mặt lắp thiết bị nhìn về phía nào, len: chiều dài tự nhập, mo: false là không khoét tường}
// V.truc = {k: 'ong' ống ngoài tường | 'gen' hộp gen trong nhà, x, y: chỗ đứng trong khối nhà có tủ DB}
// V.dcg = {Z2: 1}: nhà có dây DC đi riêng, không vào tuyến chung
// V.cat = {x, y: tâm mặt cắt, a: hướng mở, g: góc mở, h: cắt cao tới đâu}. V.dat = {w: phía đường, y: sân trước, d: đường, h: vỉa hè, c: cổng}
'use strict';
const VS = 1e4, VACH = {'': 'Trên tường ngoài', vuong: 'Vách trong nhà', hoc: 'Hốc âm vào tường'}, TRUC = {'': 'Tự động, theo tường ngoài', ong: 'Ống ngoài tường', gen: 'Hộp gen trong nhà'}, VT = .1;
const wrapS = (d, P) => { d = ((d % P) + P) % P; return d > P / 2 ? d - P : d; };
// Khối nhà nằm sau đoạn tường ngoài w. Nhà một mái thì cả nhà là một khối.
const blockAtW = (G, w) => G.B ? G.walls[w].b : null, deepOf = (G, w) => { const b = blockAtW(G, w), g = b?.G ?? G, k = b ? G.walls[w].w : w; return k % 2 ? g.L : g.W; };
// Vách là một mặt tường thêm vào sau các tường ngoài: số thứ tự nw, vị trí trên vòng nhà mã bằng VS + u, u tính từ chỗ gắn vào tường ngoài.
// need: {len: bề ngang cần cho cụm thiết bị, d: bề sâu, z: mép trên, w, u: chỗ tự đặt, f}
function setVach(V, G, need) {
  const nw = G.nw ??= G.len.length; G.len.length = G.start.length = G.N.length = nw; G.wall = G.wall0 ??= G.wall; G.at = G.at0 ??= G.at; G.V = null; const v = V?.vach; if (!v?.k || !need) return null;
  let p = v.w == null ? null : wallOf(G, v); if (!p || !(p.w < nw)) p = {w: need.w, u: need.u}; const w = p.w, n = G.N[w], t = [-n[1], n[0]], fh = blockAtW(G, w)?.G.fh ?? G.fh, hoc = v.k === 'hoc', want = Math.max(.8, need.len, v.len || 0), z1 = hoc ? Math.min(fh - .15, G.H - .2, need.z + .35) : fh - .13;
  let q; if (hoc) { const len = Math.max(.8, Math.min(want, G.len[w] - .3)), u = Math.max(len / 2 + .15, Math.min(G.len[w] - len / 2 - .15, p.u)), dp = Math.min(.9, need.d + .12), u0 = u - len / 2, [x, y] = G.wall0(w, u0, 0, -dp); q = {len, u, u0, dp, N: n, o: [x, y], d: t, f: 1, gates: [{t: -.04, S: G.start[w] + u0 - .04}, {t: len + .04, S: G.start[w] + u0 + len + .04}]}; }
  else { const len = Math.max(.8, Math.min(want, deepOf(G, w) - .25)), f = v.f ?? need.f ?? -1, u = Math.max(.3, Math.min(G.len[w] - .3, p.u)), [x, y] = G.wall0(w, u, 0), N = [t[0] * f, t[1] * f]; q = {len, u, N, f, o: [x + N[0] * VT / 2, y + N[1] * VT / 2], d: [-n[0], -n[1]], gates: [{t: 0, S: G.start[w] + u}]}; }
  Object.assign(q, {k: v.k, need: need.len, w, n, t, z1, fh, pw: nw, S: G.start[w] + q.u, side: [[0, -1], [1, 0], [0, 1], [-1, 0]].findIndex(a => a[0] === Math.round(q.N[0]) && a[1] === Math.round(q.N[1])), mo: v.mo !== false});
  G.len.push(q.len); G.start.push(VS); G.N.push(q.N); G.V = q;
  const face = (u, z, off = 0) => [q.o[0] + q.d[0] * u + q.N[0] * off, q.o[1] + q.d[1] * u + q.N[1] * off, z];
  G.wall = (i, u, z, off) => i === nw ? face(u, z, off) : G.wall0(i, u, z, off); G.at = (S, z, off) => S > VS - 50 ? face(S - VS, z, off) : G.at0(S, z, off); return q;
}
const inV = (G, S) => !!G.V && S > VS - 50;
// ---------- Cụm thiết bị ----------
// Các món đi chung khi dời cả cụm. Có vách thì là mọi món trên vách, không có vách thì là tủ DB, inverter, pin và tủ nào đặt cạnh chúng.
const rigDevs = (V, G, D) => D[0] ? D.filter(d => d.kind !== 'meter' && d.w === D[0].w && (G.V?.pw === d.w || d.id === 'db' || d.kind !== 'cab' || V.tu === 'inv' || V.pos?.[d.id])) : [];
// Cụm đang gắn ở tường ngoài nào, chỗ nào.
const rigAt = (G, D) => G.V ? {w: G.V.w, u: G.V.u} : {w: D[0].w, u: D[0].u};
// Dời cả cụm tới tường w, chỗ u (chỗ của vách, không có vách thì của tủ DB). Sửa thẳng vào V.
function rigTo(V, G, D, w, u) {
  if (G.V) { const {b, ...o} = V.vach, s = saveWall(G, {w, u: Math.max(.3, Math.min(G.len[w] - .3, u)), z: 0}); delete s.z; V.vach = {...o, ...s}; if (V.cat) V.cat = {h: V.cat.h}; }
  else { const db = D[0], M = rigDevs(V, G, D), a = .1 + db.u - Math.min(...M.map(q => q.u - q.w3[0] / 2)), b = G.len[w] - .1 - Math.max(...M.map(q => q.u + q.w3[0] / 2)) + db.u, x = a > b ? Math.max(.1 + db.w3[0] / 2, Math.min(a, G.len[w] - db.w3[0] / 2 - .1)) : Math.max(a, Math.min(b, u)), pos = {...V.pos}; for (const q of M) if (q === db || pos[q.id]) pos[q.id] = saveWall(G, {w, u: x + q.u - db.u, z: q.z}); V.pos = pos; }
  V.use = true;
}
// Đi giữa vách và tường ngoài: dọc vách tới chỗ gắn, xuyên qua tường, rồi theo tường ngoài như cũ.
function aroundV(G, a, b, z, off, rev) {
  if (inV(G, a) && inV(G, b)) return [G.at(a, z, off), G.at(b, z, off)]; if (!inV(G, a)) return aroundV(G, b, a, z, off, rev).reverse();
  const q = G.V, best = q.gates.map(g => ({g, S: q.k === 'hoc' ? g.S : g.S + q.f * (VT / 2 + off)})).sort((m, n) => Math.abs(a - VS - m.g.t) + Math.abs(wrapS(m.S - b, G.P)) - Math.abs(a - VS - n.g.t) - Math.abs(wrapS(n.S - b, G.P)))[0];
  return [G.at(a, z, off), G.at(VS + best.g.t, z, off), ...around(G, best.S, b, z, off, rev)];
}
// Chỗ của thiết bị quy về vòng tường ngoài, để so gần xa.
const outS = (G, q) => q.w === G.V?.pw ? (G.V.k === 'hoc' ? G.start[G.V.w] + G.V.u0 + q.u : G.V.S) : G.start[q.w] + q.u;
// Tủ DB nằm trên vách: cáp DC và PE tính như có một tủ giả trên tường ngoài ngay chỗ gắn vách, rồi nối tiếp đoạn đi dọc vách vào tủ thật.
function vachWires(R, G, D, db, way, o, run) {
  const q = G.V, on = D.filter(d => d.w === q.pw), top = db.z + db.w3[1], out = D.filter(d => d.w !== q.pw), over = Math.max(...on.map(d => d.z + d.w3[1])), z = q.k === 'hoc' ? q.z1 + .06 : Math.max(over + .12, Math.min(q.fh - .16, over + .5)), hoc = q.k === 'hoc', f = q.f;
  const vb = {...db, w: q.w, u: hoc ? q.u0 + db.u : q.u, z: z - db.w3[1], ...(hoc ? {} : {w3: [.4, db.w3[1], .2]})}, X = hoc ? o.X : {...o.X, pvn: f * .11, pvp: f * .14}, u0 = G.start[q.w] + vb.u, k = ['dc', 'dcn', 'pe'], tx = {dc: o.X.pvp, dcn: o.X.pvn, pe: o.X.pvp + .03 * o.sg};
  const tail = c => { const x = VS + db.u + tx[c], r = k.filter(m => tx[m] < tx[c]).length, zi = z - .035 * (2 - r); return hoc ? [G.at(x, z, .06), G.at(x, top, .06)] : off => [[...G.at(u0 + f * (VT / 2 + off), zi, .06)], G.at(VS, zi, off), G.at(x, zi, off), ...(off > .07 ? [G.at(x, top + .05, off), G.at(x, top + .05, .06)] : []), G.at(x, top, .06)]; }, off0 = {dc: .09, dcn: .06, pe: .12}, T = Object.fromEntries(k.map(c => [c, hoc ? tail(c) : tail(c)(off0[c])]));
  const last = c => G.at(u0 + (c === 'dc' ? X.pvp : c === 'dcn' ? X.pvn : 0), z, .06), more = [o.more[0] + pathLen([last('dc'), ...T.dc]), o.more[1] + pathLen([last('dcn'), ...T.dcn])], G0 = Object.assign(Object.create(G), {len: G.len.slice(0, G.nw), start: G.start.slice(0, G.nw), N: G.N.slice(0, G.nw), V: null, wall: G.wall0, at: G.at0}), L = run(R, G0, out, vb, way, {...o, X, h: hoc ? o.h : f * .2, sg: hoc ? o.sg : f, more, over: Math.max(z, hoc ? o.over : 0)});
  // Dây PE xếp làn bên nào thì vào vách theo đúng làn đó.
  const endPE = p => { if (hoc) return T.pe; const e = p[0], a = G.wall0(q.w, q.u, 0), d = Math.abs((e[0] - a[0]) * q.t[0] + (e[1] - a[1]) * q.t[1]) - VT / 2; return tail('pe')(Math.max(.02, d)); };
  for (const r of L) { if (r.dc) { for (const s of r.dc.runs) if (s.drop) s.p = [...s.p, ...T[s.c]]; const e = r.dc.best[r.dc.best.length - 1], c = dist(e, last('dc')) <= dist(e, last('dcn')) ? 'dc' : 'dcn'; r.dc.best = Object.assign([...r.dc.best, ...T[c]], {L: r.dc.best.L}); } if (r.pe) for (const s of r.pe.runs) if (s.drop) s.p = [...endPE(s.p).slice().reverse(), ...s.p]; }
  return Object.assign(L, {tail: T});
}
// ---------- Trục xuống ----------
// Hộp gen đứng trong khối nhà có tủ DB. x, y theo trục riêng của khối. Chưa đặt thì nằm sát phía trong, gần tủ DB.
const homeB = (G, db) => blockAtW(G, db.w === G.V?.pw ? G.V.w : db.w);
function trucAt(V, G, db) {
  const b = homeB(G, db), g = b?.G ?? G, t = V?.truc, e = .22, lim = ([x, y]) => [Math.max(e, Math.min(g.L - e, x)), Math.max(e, Math.min(g.W - e, y))]; let p = t?.x != null ? [t.x, t.y] : null;
  if (!p) { const q = G.V, a = db.w === q?.pw ? q.k === 'vuong' ? [...G.wall(q.pw, Math.min(q.len - .3, db.u), 0, 0)].map((v, i) => i < 2 ? v - q.N[i] * .35 : v) : G.wall(q.pw, db.u + db.w3[0] / 2 + .4, 0, -.35) : G.wall(db.w, db.u, 0, -.35); p = b ? zIn(b.z, a[0], a[1]) : a.slice(0, 2); }
  const l = lim(p); return {b, g, l, p: b ? zOut(b.z, ...l) : l};
}
// Độ cao mặt mái tại điểm (x, y) của khối, chỗ dây chạy.
const roofZ = (g, faces, x, y) => g.flat ? g.H + .03 : g.H + (faces === 2 ? Math.min(y, g.W - y) : y) * Math.tan(g.ph) + .04;
// Thay đoạn mép mái và tường của nhà có tủ DB bằng: chạy trên mái tới miệng hộp gen, thả thẳng trong hộp, rồi đi trên trần về tủ.
function trucWires(R, G, D, db, V, L, o, way) {
  const gone = r => !!G.dcg?.[r.id], r0 = G.B ? L.find(q => q.home) : L[0], r = r0 && (r0.dc || r0.pe) && !(G.B && gone(r0)) ? r0 : null, more = G.B ? L.filter(q => !q.home && q.knee && !gone(q)) : []; if (!r && !more.length) return L;
  const T = trucAt(V, G, db), {b, g, l} = T, faces = b?.R.faces ?? R.faces, top = db.z + db.w3[1], w = db.w, n = G.N[w], t = [-n[1], n[0]], fh = g.fh, tx = {dc: o.X.pvp, dcn: o.X.pvn, pe: o.X.pvp + .03 * o.sg}, put = p => b ? b.put(p) : p, inn = p => b ? blkIn(b, p) : p, thin = P => P.filter((p, i) => !i || dist(p, P[i - 1]) > 1e-4), LN = ['dc', 'dcn', 'pe'];
  const zb = Math.max(top + .2, Math.min(fh - .2, way.dcz ?? fh - .25)), x3 = c => l[0] + (LN.indexOf(c) - 1) * .04;
  // Đoạn cuối: thả trong hộp gen tới cao độ zi, đi trên trần về ngay trên tủ DB rồi vào tủ.
  const foot = (c, y, zi) => { const A = put([x3(c), y, 0]), a = [A[0], A[1], zi], Q = G.wall(w, db.u + tx[c], zi, .06), m = (Q[0] - a[0]) * t[0] + (Q[1] - a[1]) * t[1]; return [a, [a[0] + t[0] * m, a[1] + t[1] * m, zi], Q, G.at(G.start[w] + db.u + tx[c], top, .06)]; };
  const route = (c, p0) => { const [x0, y0, z0] = inn(p0), x = x3(c), y = l[1], z = roofZ(g, faces, x0, y0), P = [p0]; if (Math.abs(z0 - z) > .02) P.push(put([x0, y0, z]));
    P.push(put([x, y0, z])); if (!g.flat && faces === 2 && (y0 - g.W / 2) * (y - g.W / 2) < 0) P.push(put([x, g.W / 2, roofZ(g, faces, x, g.W / 2)])); P.push(put([x, y, roofZ(g, faces, x, y)])); return thin([...P, ...foot(c, y, zb - LN.indexOf(c) * .035)]); };
  // Đổi khúc đuôi của các dây xuống trong một nhà. cutOf trả về [chỗ bắt đầu đổi, các điểm mới từ chỗ đó].
  const swap = (q, cutOf) => {
    if (q.dc) { let sum = 0; const cut = {}; for (const s of q.dc.runs) if (s.drop) { const [k, N] = cutOf(s.c, s.p, s), old = s.p.slice(k); sum += pathLen(N) - pathLen(old); cut[s.c] = [old, N]; s.p = [...s.p.slice(0, k), ...N]; } q.dc.sum += sum * q.dc.n;
      const B = q.dc.best; for (const c of ['dc', 'dcn']) { const i = cut[c] ? B.findIndex(p => dist(p, cut[c][0][0]) < 1e-4) : -1; if (i >= 0) { q.dc.best = Object.assign([...B.slice(0, i), ...cut[c][1]], {L: B.L + pathLen(cut[c][1]) - pathLen(cut[c][0])}); break; } } }
    if (q.pe) for (const s of q.pe.runs) if (s.drop) { const P = s.p.slice().reverse(), [k, N] = cutOf('pe', P, s); s.p = [...P.slice(0, k), ...N].reverse(); }
    if (q.roof) q.roof.len = q.dc ? q.dc.sum / (2 * q.dc.n) : 0; };
  if (r) swap(r, (c, P) => [0, route(c, P[0])]);
  // Nhà khác đi chung: theo tuyến sát dưới mái tới ngang hộp gen, chui qua tường vào trên trần rồi xuống trong hộp. Nhà nằm trên mái có miệng hộp thì chạy trên sàn mái tới miệng hộp.
  let up = r ? 1 : 0, zt = 0; const bend = b ? bendOf(cutsOf(R.F[b.i * ZF].cut)) : p => p, clear = b && !R.F[b.i * ZF].cut.some(c => l[0] > c.u - .2 && l[0] < c.u + c.w + .2 && l[1] > c.v - .2 && l[1] < c.v + c.d + .2);
  more.forEach((q, j) => { const y = l[1] + Math.min(.1, .04 * (j + 1)) * (l[1] > g.W / 2 ? -1 : 1);
    if (q.blk.host === b && g.flat && clear) { up = 1; q.roof.dz0 = q.roof.dz; return swap(q, (c, P, s) => { const k = s.i0 - 1, p0 = P[k], [x0, y0] = inn(p0), z = roofZ(g, faces, x0, y0), mid = bend([[x0, y0, z], [x3(c), y0, z], [x3(c), y, z]]); return [k, thin([p0, ...mid.map(put), ...foot(c, y, zb - LN.indexOf(c) * .035)])]; }); }
    const K = q.knee, A = put([l[0], y, 0]); let best = null;
    for (let i = 0; i < (G.nw ?? G.len.length); i++) { if (G.walls[i].b !== b || G.len[i] < .4) continue; const N = G.N[i], e = [-N[1], N[0]], p = G.wall(i, 0, 0), u = Math.max(.15, Math.min(G.len[i] - .15, (A[0] - p[0]) * e[0] + (A[1] - p[1]) * e[1])), f = G.wall(i, u, 0), S = G.start[i] + u, c = Math.abs(wrapS(S - K.dc.S, G.P)) + Math.abs(f[0] - A[0]) + Math.abs(f[1] - A[1]); if (!best || c < best.c - .01) best = {c, S, N, e, i, u}; }
    if (!best) return; zt = Math.max(zt, K.dc.z, K.pe.z);
    swap(q, (c, P) => { const k = K[c], i = P.findIndex(p => dist(p, k.p) < 1e-4); if (i < 0) return [P.length - 1, P.slice(-1)]; const H = put([x3(c), y, 0]), {N, e} = best, w0 = G.wall(best.i, 0, 0), u = Math.max(.1, Math.min(G.len[best.i] - .1, (H[0] - w0[0]) * e[0] + (H[1] - w0[1]) * e[1])), S = G.start[best.i] + u, W0 = G.at(S, k.z, k.off), d = (H[0] - W0[0]) * N[0] + (H[1] - W0[1]) * N[1];
      return [i, thin([...around(G, k.S, S, k.z, k.off), W0, [W0[0] + N[0] * d, W0[1] + N[1] * d, k.z], [H[0], H[1], k.z], ...foot(c, y, Math.min(k.z, zb - LN.indexOf(c) * .035))])]; }); });
  if (r?.roof) r.roof.dz = zb; if (L.main) L.main.dz = zb; const z1 = up ? roofZ(g, faces, ...l) + (b?.z0 ?? 0) : zt + .1; L.truc = {p: T.p, l, z0: zb - .1, z1, b: b?.z.id}; return L;
}
// ---------- Khoét tường để nhìn vào vách ----------
// Danh sách ô khoét: {b: khối, w: tường của khối, u0, u1, z0, z1}. Vách trong nhà: ô ở tường đối diện và ở tường gắn vách, phía trước mặt thiết bị.
function holesOf(G) {
  const q = G.V; if (!q) return []; const loc = i => G.B ? {b: G.walls[i].b.i, w: G.walls[i].w, a: G.walls[i].a} : {b: 0, w: i, a: 0}, mk = (i, a, c, z0, z1) => { const s = loc(i), n = G.len[i]; a = Math.max(.18, Math.min(a, c)); c = Math.min(n - .18, c); return c - a > .3 ? [{b: s.b, w: s.w, u0: s.a + a, u1: s.a + c, z0, z1}] : []; };
  if (q.k === 'hoc') { const s = loc(q.w); return [{b: s.b, w: s.w, u0: s.a + q.u0, u1: s.a + q.u0 + q.len, z0: .02, z1: q.z1, hoc: 1}]; } if (!q.mo) return [];
  const out = [], z1 = q.fh - .3, base = G.wall0(q.w, q.u, 0), tip = G.wall(q.pw, q.len, 0); let best = null;
  for (let i = 0; i < G.nw; i++) { const n = G.N[i]; if (n[0] * q.N[0] + n[1] * q.N[1] < .9) continue; const o = G.wall0(i, 0, 0), t = [-n[1], n[0]], d = (o[0] - base[0]) * n[0] + (o[1] - base[1]) * n[1], a = (base[0] - o[0]) * t[0] + (base[1] - o[1]) * t[1], c = (tip[0] - o[0]) * t[0] + (tip[1] - o[1]) * t[1], u0 = Math.max(0, Math.min(a, c)), u1 = Math.min(G.len[i], Math.max(a, c)); if (d > .4 && u1 - u0 > .6 && (!best || d < best.d)) best = {d, i, u0, u1}; }
  if (best) out.push(...mk(best.i, best.u0, best.u1 + .2, .05, z1)); const e = Math.min(best ? best.d : 3, 4); out.push(...(q.f > 0 ? mk(q.w, q.u + .25, q.u + e, .05, z1) : mk(q.w, q.u - e, q.u - .25, .05, z1))); return out;
}
// ---------- Mặt cắt ----------
// Hai mặt cắt đứng gặp nhau ở tâm (x, y), mở về hướng a, góc mở g. Phần nhà nằm giữa hai mặt cắt được bỏ đi. h: 'tang' chỉ tầng có vách, 'tuong' hết tường, 'mai' cả mái.
const rad = d => d * Math.PI / 180, CATH = {tang: 'Tầng trệt', tuong: 'Hết tường', mai: 'Cả mái'};
function catOf(V, G, D) {
  const c = V?.cat ?? {}, q = G.V, db = D[0]; let x, y, a, g = 90; const ang = v => Math.atan2(v[1], v[0]) * 180 / Math.PI;
  if (q?.k === 'vuong') { const p = G.wall(q.pw, q.len + .3, 0, -VT - .12); [x, y] = p; a = ang([q.N[0] + q.n[0], q.N[1] + q.n[1]]); }
  else { const w = q ? q.w : db?.w ?? 1, n = G.N[w], s = [n[1], -n[0]], u = q ? q.u0 : Math.max(.2, (db?.u ?? 1) - (db?.w3[0] ?? 0) / 2 - .6), d = Math.min(deepOf(G, w) * .8, 5), p = G.wall0(w, u, 0, -d); [x, y] = p; a = ang([n[0] * .35 + s[0], n[1] * .35 + s[1]]); g = 120; const e = G.wall0(w, u - .02, 0, 0), k = ang([e[0] - x, e[1] - y]); a = k + wrapS(ang(s) - k, 360) / Math.abs(wrapS(ang(s) - k, 360) || 1) * g / 2; }
  return {x: c.x ?? x, y: c.y ?? y, a: c.a ?? a, g: Math.max(30, Math.min(180, c.g ?? g)), h: CATH[c.h] ? c.h : 'tuong', auto: c.x == null && c.a == null && c.g == null};
}
const catDirs = c => [1, -1].map(s => [Math.cos(rad(c.a + s * c.g / 2)), Math.sin(rad(c.a + s * c.g / 2))]);
const catTop = (c, G) => c.h === 'mai' ? Infinity : c.h === 'tang' ? (G.V?.fh ?? G.fh) - .13 : G.H - (G.flat ? .16 : .02);
// Các mặt phẳng cắt [nx, ny, nz, d]: phần bị bỏ là phần nằm phía âm của tất cả các mặt.
const catPlanes = (c, G) => { const [e, f] = catDirs(c), h = catTop(c, G), P = [[-e[1], e[0]], [f[1], -f[0]]].map(n => [n[0], n[1], 0, -(n[0] * c.x + n[1] * c.y)]); P.push([0, 0, -1, .012]); if (h < 1e6) P.push([0, 0, 1, -h]); return P; };
const catGone = (c, G, p) => catPlanes(c, G).every(n => n[0] * p[0] + n[1] * p[1] + n[2] * p[2] + n[3] < 0);
// Vết cắt trên tường và sàn: để thấy rõ chỗ nhà bị cắt.
function catMarks(R, G, c) {
  const out = [], top = catTop(c, G), far = {}; catDirs(c).forEach((e, j) => { let end = 0; const X = [];
    for (const b of blocksOf(R, G)) { const g = b.G, C = [[0, 0], [g.L, 0], [g.L, g.W], [0, g.W]].map(p => b.put([...p, 0])); C.forEach((p, i) => { const q = C[(i + 1) % 4], d = [q[0] - p[0], q[1] - p[1]], k = e[0] * d[1] - e[1] * d[0]; if (Math.abs(k) < 1e-6) return; const w = [p[0] - c.x, p[1] - c.y], s = (w[0] * d[1] - w[1] * d[0]) / k, u = (w[0] * e[1] - w[1] * e[0]) / k; if (s < .02 || u < -1e-6 || u > 1 + 1e-6) return; end = Math.max(end, s); X.push(s);
      const P = [c.x + e[0] * s, c.y + e[1] * s], y = blkIn(b, [...P, 0])[1], hw = g.flat ? g.H : g.H + (b.R.faces === 2 ? Math.min(y, g.W - y) : y) * Math.tan(g.ph), z0 = b.z0 || 0, z1 = Math.min(z0 + hw, top); if (z1 > z0 + .05) out.push({k: 'tuong', a: [...P, z0], b: [...P, z1], n: [d[0] / Math.hypot(...d), d[1] / Math.hypot(...d)]}); });
      const mid = X.sort((a, b) => a - b); if (!b.host && mid.length) for (let f = 1; f < b.R.floors; f++) { const z = f * g.fh - .06; if (z > top) break; const lo = mid.length > 1 && !blockHas(b, c) ? mid[0] : 0, hi = mid[mid.length - 1]; out.push({k: 'san', a: [c.x + e[0] * lo, c.y + e[1] * lo, z], b: [c.x + e[0] * hi, c.y + e[1] * hi, z]}); } X.length = 0; }
    far[j] = end; }); return {bars: out, far: [far[0] || 2, far[1] || 2]};
}
const blockHas = (b, c) => { const p = blkIn(b, [c.x, c.y, 0]); return p[0] > 0 && p[0] < b.G.L && p[1] > 0 && p[1] < b.G.W; };
// ---------- Khu đất ----------
const DAT = {w: 0, y: 3, h: 2, d: 8, c: 4}, datOf = V => ({...DAT, ...V?.dat});
// Mép ngoài cùng của nhà về phía đường, và khoảng nhà chiếm dọc theo đường.
function datBox(G, d) {
  const w = d.w, n = [[0, -1], [1, 0], [0, 1], [-1, 0]][w], t = [-n[1], n[0]], C = [[0, 0], [G.L, 0], [G.L, G.W], [0, G.W]], o = Math.max(...C.map(p => p[0] * n[0] + p[1] * n[1])), T = C.map(p => p[0] * t[0] + p[1] * t[1]), a = Math.min(...T), b = Math.max(...T);
  return {n, t, o, a, b, at: (s, k, z = 0) => [n[0] * (o + k) + t[0] * s, n[1] * (o + k) + t[1] * s, z], back: Math.min(...C.map(p => p[0] * n[0] + p[1] * n[1]))};
}
// Tường ngoài nhìn ra đường: sát đường nhất, rồi tới đoạn dài nhất.
// Nhà xung quanh: hai bên và phía sau khu đất, chỉ để hình dung. Tính theo B.at: s dọc đường, k ra phía đường.
// X: nhà mẫu người dùng đã sửa, {off: 1} là bỏ hết, {mã căn: {del: 1}} là đã xóa, {mã căn: {a: độ}} là đã xoay, thuận chiều kim đồng hồ nhìn từ trên.
function nearHomes(G, d, X = {}) {
  if (X.off) return [];
  const B = datBox(G, d), lo = B.a - 1.35, hi = B.b + 1.35, bk = B.back - B.o - 1.2, far = Math.max(14, (B.b - B.a) * .9), L = [], W = [5.4, 6.8, 5, 7.4], F = [2, 1, 2, 1];
  for (const e of [1, -1]) for (let i = 0, s = 0; i < 6; i++) { const j = (i + (e < 0 ? 1 : 0)) % 4, w = W[j], a = e > 0 ? hi + s : lo - s - w; s += w + .15; if (s > far) break; L.push({id: (e > 0 ? 'p' : 't') + i, s0: a, s1: a + w, k0: -.3 * (i % 3), k1: Math.min(bk, -7) + (i % 2), fl: F[j], roof: j % 2}); }
  for (let i = 0, s = lo - 6; s < hi + 5; i++) { const w = W[(i + 2) % 4] + 1; L.push({id: 's' + i, s0: s, s1: s + w, k0: Math.min(bk, -7) - 2.2, k1: Math.min(bk, -7) - 9, fl: F[(i + 3) % 4], roof: (i + 1) % 2, back: 1}); s += w + .3; }
  return L.filter(q => !X[q.id]?.del).map(q => ({...q, a: X[q.id]?.a || 0, h: q.fl * 3.3 + .4}));
}
const roadWall = (G, d) => { const B = datBox(G, d), L = Array.from({length: G.nw ?? G.len.length}, (_, i) => i).filter(i => G.N[i][0] * B.n[0] + G.N[i][1] * B.n[1] > .9), k = i => { const p = (G.wall0 ?? G.wall)(i, 0, 0); return p[0] * B.n[0] + p[1] * B.n[1]; }; return L.sort((a, b) => (Math.abs(k(b) - k(a)) > .5 ? k(b) - k(a) : 0) || G.len[b] - G.len[a])[0] ?? 0; };
// Trụ điện đứng trên vỉa hè, thẳng công tơ, tránh cổng chính. Chỉ dùng khi công tơ ở phía đường.
const datPole = (G, m, d) => { const B = datBox(G, d); if (G.N[m.w][0] * B.n[0] + G.N[m.w][1] * B.n[1] < .9) return null; const p = G.wall(m.w, m.u, 0), s = p[0] * B.t[0] + p[1] * B.t[1], mid = (B.a + B.b) / 2, k = s < mid ? Math.min(s, mid - d.c / 2 - .6) : Math.max(s, mid + d.c / 2 + .6); return B.at(k, d.y + .45).slice(0, 2); };
// Mặt tường sát điểm p nhất, tính cả mặt vách.
const nearV = (G, p) => { const q = G.V; if (q && p[2] < q.z1 + .1) { const a = p[0] - q.o[0], b = p[1] - q.o[1], n = a * q.N[0] + b * q.N[1], u = a * q.d[0] + b * q.d[1]; if (n > -.05 && n < .3 && u > .02 && u < q.len + .3) return q.pw; } return nearW(G, p[0], p[1]); };
if (typeof module !== 'undefined') module.exports = {rigAt, rigDevs, rigTo, CATH, DAT, TRUC, VACH, VS, VT, aroundV, blockAtW, blockHas, catDirs, catGone, catMarks, catOf, catPlanes, catTop, datBox, datOf, datPole, deepOf, holesOf, homeB, inV, nearHomes, nearV, outS, rad, roadWall, roofZ, setVach, trucAt, trucWires, vachWires, wrapS};

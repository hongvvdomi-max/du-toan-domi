// Thang leo sắt và lối đi rửa pin. Sơn vàng an toàn. Chỉ có số, không vẽ.
// Lối đi nằm chung danh sách vật đặt trên mái (obs), nên tấm pin tự tránh. Mặt lối đi song song mặt tấm pin.
// Thang: th = [{id, b nhà, w tường của nhà đó, u cách góc tường, k kiểu, z0 chân thang so với chỗ đứng, up phần nhô khỏi mép}].
'use strict';
const LADDER = 'Thang leo sắt', isWalk = o => o?.n === WALK, WALKW = .5, WALKGAP = .06, SAFEC = '#ffc400';
const THK = {dat: 'Từ đất lên mái', san: 'Từ sân thượng lên khung'}, TH = {w: .45, hop: .05, tron: .032, buoc: .3, cach: .18, up: 1, min: 1};
const wkLen = o => Math.max(o.w, o.d), wkM = L => +(L ?? []).filter(isWalk).reduce((t, o) => t + wkLen(o), 0).toFixed(2);

// Khối nhà sau đoạn tường ngoài w, tường nào của khối, và đoạn đầu tường tính theo khối.
const thBlock = (R, G, w) => G.B ? {b: G.walls[w].b, sw: G.walls[w].w, a: G.walls[w].a} : {b: blocksOf(R, G)[0], sw: w, a: 0};
const thKinds = (R, G, w) => { const g = thBlock(R, G, w).b.G; return g.flat && !g.tl && g.leg >= 1.2 ? ['san', 'dat'] : ['dat']; };
// Khung trên khối b phủ từ đâu tới đâu, tính theo tấm pin và lối đi.
function thFrame(b) { const l = [...(b.R.layout?.[0] ?? []).map(q => [q.u, q.u + q.w, q.v, q.v + q.h]), ...(b.R.obs ?? []).filter(isWalk).map(o => [o.u, o.u + o.w, o.v, o.v + o.d])]; if (!l.length) return null; return {u0: Math.min(...l.map(q => q[0])) - .08, u1: Math.max(...l.map(q => q[1])) + .08, v0: Math.min(...l.map(q => q[2])) - .08, v1: Math.max(...l.map(q => q[3])) + .08}; }
// Mép phải leo tới: cao độ, chỗ đứng bên dưới, độ lùi so với mặt tường. gap: khe từ lan can tới mép khung.
function thEdge(R, G, w, u, k) {
  const {b, sw, a} = thBlock(R, G, w), g = b.G, t = u + a, [x, y] = [[t, 0], [g.L, t], [g.L - t, g.W], [0, g.W - t]][sw], tn = Math.tan(g.ph);
  if (k === 'san') { const F = thFrame(b), c = Math.cos(g.ph), D = b.z0 + g.H; if (!F) return {top: D + g.leg, foot: D, off: -.12, gap: 0, b};
    const gap = [F.v0 * c, g.L - F.u1, g.W - F.v1 * c, F.u0][sw], v = Math.max(F.v0, Math.min(F.v1, y / c)), z = g.roof(0, x, v, .03)[2]; return {top: b.z0 + z, foot: D, off: -Math.max(.12, gap - .12), gap, b}; }
  return {top: b.z0 + (g.flat ? g.H + (g.leg >= 1.2 ? .9 : .25) : g.H + (b.R.faces === 2 ? Math.min(y, g.W - y) : y) * tn), foot: 0, off: TH.cach, gap: null, b};
}
// Chỗ đứng hiện tại của từng thang và các thanh để vẽ. k: ray thanh đứng, bac tay thang, do bát gắn tường.
function thAt(R, G, t) {
  const q = wallOf(G, {b: t.b, w: t.w, u: t.u}); if (!q || q.w == null || q.w >= (G.nw ?? G.len.length)) return null; const L = G.len[q.w], m = Math.min(L / 2, TH.w / 2 + .1), u = Math.max(m, Math.min(L - m, q.u)), ks = thKinds(R, G, q.w), k = ks.includes(t.k) ? t.k : 'dat', E = thEdge(R, G, q.w, u, k), up = t.up ?? TH.up, z1 = E.top + up, z0 = Math.max(E.foot, Math.min(z1 - TH.min, E.foot + (t.z0 ?? 0)));
  return {w: q.w, u, k, ks, z0, z1: Math.max(z1, z0 + TH.min), edge: E.top, foot: E.foot, off: E.off, gap: E.gap, b: E.b, len: +(Math.max(z1, z0 + TH.min) - z0).toFixed(2)};
}
function thangOf(R, G) {
  return (R.th ?? []).flatMap((t, i) => {
    const q = thAt(R, G, t); if (!q) return []; const P = (s, z, o = q.off) => G.wall(q.w, q.u + s, z, o), h = TH.w / 2, bars = [-h, h].map(s => ({k: 'ray', a: P(s, q.z0), b: P(s, q.z1)})), n = Math.floor((Math.min(q.z1 - .1, Math.max(q.edge, q.z0 + .5)) - q.z0) / TH.buoc + 1e-6);
    for (let j = 1; j <= n; j++) bars.push({k: 'bac', a: P(-h, q.z0 + j * TH.buoc), b: P(h, q.z0 + j * TH.buoc)});
    // Bát gắn tường không quá 2 m một cặp. Thang trên sân thượng thì tựa vào mép khung.
    if (q.k === 'dat') { const lo = q.z0 + .3, hi = q.edge - (q.b.G.flat ? .15 : .25), c = Math.max(1, Math.ceil((hi - lo) / 2)); if (hi > lo) for (let j = 0; j <= c; j++) for (const s of [-h, h]) { const z = lo + (hi - lo) * j / c; bars.push({k: 'do', a: P(s, z, 0), b: P(s, z)}); } }
    else if (q.gap > .2) for (const s of [-h, h]) bars.push({k: 'do', a: P(s, q.edge - .03), b: P(s, q.edge - .03, -q.gap - .02)});
    return [{...q, i, id: t.id, bars, nb: n}];
  });
}
// Dời thang: o.w, o.u là chỗ mới trên tường. o.z0, o.z1 là cao độ mới của chân hoặc đầu thang. Gần mức chuẩn thì tự khớp.
function thPull(R, G, t, o) {
  const r = v => +v.toFixed(2); if (o.u != null) { const {z, ...p} = saveWall(G, {w: o.w, u: Math.max(0, Math.min(G.len[o.w], o.u)), z: 0}), n = {...t, ...p}; if (!p.b) delete n.b; return n; }
  const q = thAt(R, G, t); if (!q) return t; const n = {...t}; if (o.z1 != null) { const v = Math.max(q.z0 + TH.min, Math.min(q.edge + 3, o.z1)) - q.edge; if (Math.abs(v - TH.up) < .12) delete n.up; else n.up = r(v); }
  if (o.z0 != null) { const v = Math.max(0, Math.min(q.z1 - TH.min, o.z0) - q.foot); if (v < .12) delete n.z0; else n.z0 = r(v); } return n;
}
// Tổng mét thang, dùng cho khối lượng. Tab Dự toán chưa có mặt bằng thì vẫn tính được theo cỡ nhà.
function thM(d) {
  if (!d.th?.length) return 0; const F = d.F ?? (d.zs ? zRoofs({...d, edge: d.edge ?? EDGE}) : null), R = {...d, F, s: d.s ?? (F ? F[0].s : d.area / d.faces / d.len), f: d.f ?? (F ? F[0].f : {}), layout: d.layout ?? []}; if (!F && !d.f) R.f = fitFace(d.len, R.s, d.panel, d.roofT, d.dir, d.edge, frOf(d));
  return +thangOf(R, geom(R)).reduce((t, q) => t + q.len, 0).toFixed(1);
}
// Chỗ tự chọn cho thang mới: ưu tiên ngay đầu lối đi, rồi tới tường không có thiết bị. busy: các thiết bị trên tường.
function thFree(R, G, k, busy = []) {
  const nw = G.nw ?? G.len.length, side = i => G.side ? G.side(i) : i, ok = (w, u) => G.len[w] > 1 && u > .4 && u < G.len[w] - .4 && !busy.some(q => q.w === w && Math.abs(q.u - u) < q.w3[0] / 2 + .6), L = [];
  for (const o of (R.obs ?? []).filter(isWalk)) { const f = o.f || 0, ends = o.w >= o.d ? [[o.u, o.v + o.d / 2], [o.u + o.w, o.v + o.d / 2]] : [[o.u + o.w / 2, o.v], [o.u + o.w / 2, o.v + o.d]]; for (const e of ends) { const p = deckAt(G, f, ...e), w = nearW(G, p[0], p[1]), s = G.wall(w, 0, 0), n = G.N[w], u = (p[0] - s[0]) * -n[1] + (p[1] - s[1]) * n[0]; if (Math.abs((p[0] - s[0]) * n[0] + (p[1] - s[1]) * n[1]) < 1.6 && ok(w, u) && side(w)) L.push([0, w, u]); } }
  for (let w = 0; w < nw; w++) { const ks = thKinds(R, G, w); if (k && !ks.includes(k)) continue; for (const t of [.8, .5, .2]) { const u = G.len[w] * t; if (ok(w, u)) { const E = thEdge(R, G, w, u, k ?? ks[0]); L.push([1 + ({0: 3, 1: 1, 2: 0, 3: 2}[side(w)] ?? 2) + (E.gap != null ? Math.max(0, .6 - E.gap) * 8 : E.top / 4), w, u]); } } }
  L.sort((a, b) => a[0] - b[0]); const q = L[0] ?? [0, 0, G.len[0] / 2], kk = thKinds(R, G, q[1]); const {z, ...p} = saveWall(G, {w: q[1], u: q[2], z: 0}); return {k: k && kk.includes(k) ? k : kk[0], ...p};
}

// ---------- Lối đi rửa pin ----------
// Điểm trên mặt lối đi. Mái dốc và khung thép: song song mặt tấm pin. Mái bê tông: kê trên sàn.
function wkPt(G, f, u, v, h = 0) { const b = blockOf3(G, f), g = b?.G ?? G, k = b ? f % ZF : f, p = g.flat && (g.tl || !g.leg) ? [u, v * Math.cos(g.ph), g.H + .1 + h] : g.roof(k, u, v, (g.flat ? .06 : .1) + h); return b ? b.put(p) : p; }
// Các thanh của lối đi. ray: thép hộp hai bên, nan: nan ngang chống trượt, chan: chân kê xuống mái.
function wkBars(G, o) {
  const f = o.f || 0, hz = o.w >= o.d, l = hz ? o.w : o.d, c = hz ? o.d : o.w, P = (s, t, h) => hz ? wkPt(G, f, o.u + s, o.v + t, h) : wkPt(G, f, o.u + t, o.v + s, h), out = [], g = blockOf3(G, f)?.G ?? G, khung = g.flat && !g.tl && g.leg > 0, n = Math.max(2, Math.round(l / .12)), m = Math.max(1, Math.ceil(l / 1.2)), up = (h => { const a = P(0, 0, 0), b = P(0, 0, 1); return b.map((x, i) => x - a[i]); })();
  for (const t of [.02, c - .02]) { out.push({k: 'ray', a: P(0, t, 0), b: P(l, t, 0), up}); if (!khung) for (let i = 0; i <= m; i++) { const s = .1 + (l - .2) * i / m; out.push({k: 'chan', a: P(s, t, -.02), b: P(s, t, -.1), up}); } }
  for (let i = 0; i <= n; i++) { const s = .02 + (l - .04) * i / n; out.push({k: 'nan', a: P(s, .02, .025), b: P(s, c - .02, .025), up}); }
  return out;
}
// Chỗ tự chọn: dải chạy dọc cụm tấm pin mà không làm mất tấm nào, tránh sát diềm mái vì dễ ngã. Không có thì chọn chỗ mất ít tấm nhất.
function wkFree(R, f) {
  const Q = fa(R, f), l = R.layout?.[f] ?? [], O = R.obs ?? [], e = .05, W = WALKW, r = v => +v.toFixed(2), C = [];
  if (!l.length) return {o: {f, u: .3, v: r(Math.max(0, Q.s / 2 - W / 2)), w: r(Math.max(1, Q.len - .6)), d: W}, mat: 0};
  const u0 = Math.min(...l.map(q => q.u)), u1 = Math.max(...l.map(q => q.u + q.w)), v0 = Math.min(...l.map(q => q.v)), v1 = Math.max(...l.map(q => q.v + q.h)), vs = [...new Set(l.map(q => +(q.v + q.h).toFixed(2)))].sort((a, b) => a - b), mid = vs[Math.max(0, Math.ceil(vs.length / 2) - 1)];
  const hz = v => ({f, u: r(Math.max(0, u0)), v: r(v), w: r(Math.min(Q.len, u1) - Math.max(0, u0)), d: W}), dc = u => ({f, u: r(u), v: r(Math.max(0, v0)), w: W, d: r(Math.min(Q.s, v1) - Math.max(0, v0))}), g = WALKGAP + .01;
  if (vs.length > 1) C.push([0, hz(mid + g)]); C.push([.1, hz(v1 + g)], [.2, hz(v0 - g - W)], [.3, dc(u1 + g)], [.35, dc(u0 - g - W)], [.5, hz(mid + g)], [.6, hz(e)], [.7, hz(Q.s - W - e)]);
  const all = F => capOn({...R, obs: F ? [...O, F] : O}, f), n0 = Math.min(all(), l.length), L = C.filter(([, o]) => o.u >= -1e-6 && o.v >= -1e-6 && o.u + o.w <= Q.len + 1e-6 && o.v + o.d <= Q.s + 1e-6 && !O.some(q => (q.f || 0) === f && o.u < q.u + q.w && q.u < o.u + o.w && o.v < q.v + q.d && q.v < o.v + o.d)).map(([p, o]) => { const s = o => ({...o, n: WALK, h: .12}), hit = l.filter(q => overObs(q, [s(o)], f, .05)).length; return {o, mat: Math.max(0, n0 - all(s(o))), p: p + (hit ? .05 : 0) + (o.v < .2 || o.w < o.d && (o.u < .2 || o.u + o.w > Q.len - .2) ? .25 : 0)}; });
  return L.sort((a, b) => a.mat - b.mat || a.p - b.p)[0] ?? {o: {f, u: .3, v: .05, w: r(Math.max(1, Q.len - .6)), d: W}, mat: 0};
}
// Kéo một đầu lối đi: end 0 là đầu gần gốc, 1 là đầu kia. Ngắn nhất 0,6 m, không ra khỏi mái.
function wkPull(R, o, end, du, dv) { const F = fa(R, o.f || 0), hz = o.w >= o.d, [p, l, m] = hz ? ['u', 'w', F.len] : ['v', 'd', F.s], x = hz ? du : dv, a = o[p], b = o[p] + o[l], r = v => +v.toFixed(2), lo = Math.max(.6, (hz ? o.d : o.w) + .01), A = end ? a : Math.max(0, Math.min(b - lo, a + x)), B = end ? Math.min(m, Math.max(a + lo, b + x)) : b; return {...o, [p]: r(A), [l]: r(B - A)}; }
function wkTurn(R, o) { const F = fa(R, o.f || 0), w = Math.min(o.d, F.len), d = Math.min(o.w, F.s), r = v => +v.toFixed(2); return {...o, w: r(w), d: r(d), u: r(Math.max(0, Math.min(F.len - w, o.u + (o.w - w) / 2))), v: r(Math.max(0, Math.min(F.s - d, o.v + (o.d - d) / 2)))}; }
if (typeof module !== 'undefined') module.exports = {LADDER, isWalk, wkM, thM, thangOf, thPull, thAt, thFree, thKinds, wkBars, wkFree, wkPull, wkTurn, wkPt, SAFEC};

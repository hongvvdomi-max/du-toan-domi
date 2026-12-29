// Hình học của công trình, vị trí thiết bị và đường dây. Chỉ có số, không vẽ, nên kiểm được bằng node.
// Trục giống SketchUp: x dọc nóc, y vào trong, z lên cao; đơn vị mét. Tường: 0 trước, 1 phải, 2 sau, 3 trái.
'use strict';
const WALLS = ['Tường trước', 'Tường phải', 'Tường sau', 'Tường trái'];
// Mã có trong danh mục Domi v2.1. Cỡ nào không có ở đây thì trang ghi rõ "chưa có mã".
const CATALOG = {
  inv: {'Hyb-1F': [5, 6, 8, 10], 'Hyb-3P': [5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50], 'OnGrid-1F': [3, 5, 6, 8, 10], 'OnGrid-3P': [10, 15, 20, 30, 40, 50, 60, 75, 100, 125, 150, 185, 250, 320, 350]},
  invSize: {'Invt-Hyb-1F-5kW': [.33, .58, .232], 'Invt-Hyb-3P-5kW': [.415, .516, .18]},
};
// Chiều cao một tầng: lấy số người dùng khai, chưa khai thì nhà xưởng 7 m, nhà khác 3,4 m.
const floorOf = R => Math.min(15, Math.max(2.5, R.floorH ?? (R.type === 'prod' ? 7 : 3.4)));
function geom(R) {
  if (R.zs) return zGeom(R);          // nhà kết hợp: ghép từ hình học của từng Zone
  const ph = (R.pitch ?? ROOFS[R.roofT].pitch) * Math.PI / 180, L = R.len, s = R.s, flat = R.roofT === 'bt' || R.roofT === 'khung', fh = floorOf(R);
  const W = (flat ? 1 : R.faces) * s * Math.cos(ph), H = R.floors * fh, rise = s * Math.sin(ph), tl = R.roofT === 'bt' && R.f?.tl || 0, leg = R.roofT === 'khung' ? R.leg ?? LEG : tl ? R.f.low : 0, v0 = R.roofT === 'khung' && R.layout?.[0]?.length ? Math.min(...R.layout[0].map(q => q.v)) : 0, deck = R.roofT === 'khung' ? H + leg + .06 - v0 * Math.sin(ph) : H + .35;
  const len = [L, W, L, W], start = [0, L, L + W, 2 * L + W], P = 2 * (L + W), N = [[0, -1], [1, 0], [0, 1], [-1, 0]], c = Math.cos(ph), t = Math.sin(ph);
  const base = (w, u) => [[u, 0], [L, u], [L - u, W], [0, W - u]][w];
  // Điểm trên mặt mái f: u dọc nóc, v từ diềm lên nóc, h cách mặt mái.
  // Khung: cụm tấm bắt đầu ở đúng độ cao chân thấp, phía trước cụm thì dây nằm trên sàn.
  // Mái bằng có khung nghiêng: mỗi dãy là một mặt nghiêng riêng, chỗ thấp nhất của dãy nào cũng cao bằng nhau. Ngoài dãy là mặt sàn.
  // Danh sách dãy đọc từ chỗ đứng của tấm. Đang kéo tấm thì gọi re() để đọc lại.
  let RK = null; const racks = () => RK ??= tl ? flipRacks(racksOf(R.layout?.[0] ?? []), R.f.st) : [], tn = Math.tan(tl * Math.PI / 180), sn = Math.sin(tl * Math.PI / 180), cs = Math.cos(tl * Math.PI / 180);
  const rackAt = (u, v, L = racks(), e = .15) => { const C = L.filter(k => u > k.u0 - e && u < k.u1 + e && v > k.v0 - e && v < k.v1 + e); if (C.length < 2) return C[0]; let b = null, m = e; for (const k of C) for (const q of k.pv) { const d = Math.max(q.u - u, u - q.u - q.w, q.v - v, v - q.v - q.h, 0); if (d < m) { m = d; b = k; } } return b; };
  const onRack = k => k?.s < 0 ? (u, v, h = 0) => [u, v + h * sn, H + leg + .06 + (k.v1 - v) * tn + h * cs] : k ? (u, v, h = 0) => [u, v - h * sn, H + leg + .06 + (v - k.v0) * tn + h * cs] : (u, v, h = 0) => [u, v, H + h], pl = (f, u, v, L) => tl ? onRack(rackAt(u, v, L)) : (a, b, h) => roof(f, a, b, h);
  const roof = (f, u, v, h = 0) => tl ? onRack(rackAt(u, v))(u, v, h) : flat ? [u, v * c - h * t, Math.max(H + .03, deck + v * t + h * c)] : f === 0 ? [u, v * c - h * t, H + v * t + h * c] : [u, W - v * c + h * t, H + v * t + h * c];
  const wall = (w, u, z, off = 0) => { const [x, y] = base(w, u); return [x + N[w][0] * off, y + N[w][1] * off, z]; };
  const at = (S, z, off = 0) => { S = ((S % P) + P) % P; let w = 3; while (w && S < start[w] - 1e-9) w--; const u = S - start[w];
    if (u < 1e-6) { const [x, y] = base(w, 0), q = N[(w + 3) % 4]; return [x + (N[w][0] + q[0]) * off, y + (N[w][1] + q[1]) * off, z]; } return wall(w, u, z, off); };
  return {L, W, H, fh, rise, s, ph, flat, deck, leg, len, start, P, N, roof, wall, at, tl, pl, onRack, racks, re: () => { RK = null; }, top: tl ? Math.max(H + .35, H + leg + .1 + Math.max(0, ...racks().map(k => k.v1 - k.v0)) * tn) : flat ? deck + rise : H + rise};
}
// Khung thép hộp trên sân thượng, theo cấu tạo Domi đang làm: kèo dốc chạy theo chiều dốc, xà gồ gác ngang kèo, tấm pin kẹp trên xà gồ.
// leg là chiều cao chân phía thấp. Chân thấp: kèo đơn, cột trước thấp cột sau cao, thanh chống góc, giằng nối chân cột theo chiều dốc.
// Chân cao (đi lại được bên dưới): kèo hai lớp cao 300 mm, thanh đứng chia đều, đầu vươn có thanh xiên về cột, giằng ngang nối các cột.
// Trả về các thanh {k: loại, a, b: hai đầu trong không gian}. keo: kèo, cot: cột, xago: xà gồ, giang: giằng, thanh đứng, thanh xiên.
const LEG = 2.4;
function frameOf(R, G) {
  if (G.B) { const L = G.B.map(b => ({b, F: frameOf(b.R, b.G)})).filter(q => q.F.n), sum = k => L.reduce((t, q) => t + q.F[k], 0); return {...(L[0]?.F ?? {}), bars: L.flatMap(({b, F}) => F.bars.map(q => ({...q, z: b.z.id, a: b.put(q.a), b: b.put(q.b)}))), n: sum('n'), total: sum('total'), kg: sum('kg'), be: sum('be'), list: L}; }
  const all = R.layout[0] ?? []; if (mtOf(R) !== 'khung' || !all.length) return {bars: [], n: 0};
  if (!G.tl) return frameOne(R, G, all, (u, v, h) => G.roof(0, u, v, h));
  // Mái bằng: mỗi dãy một khung riêng. Số liệu ghi trên bản vẽ lấy theo dãy lớn nhất.
  const S = G.racks().map(k => ({k, F: frameOne(R, G, k.pv, G.onRack(k))})), big = S.reduce((a, b) => b.k.pv.length > a.k.pv.length ? b : a), sum = q => S.reduce((t, s) => t + s.F[q], 0), len = {}; for (const {F} of S) for (const q in F.len) len[q] = (len[q] ?? 0) + F.len[q];
  return {...big.F, bars: S.flatMap(s => s.F.bars), n: sum('n'), total: sum('total'), kg: sum('kg'), be: sum('be'), len, sets: S.length, one: big.F, rack: big.k, kinds: rackKinds(S.map(s => s.k))};
}
// Cỡ các dãy: [['2 × 5 tấm', số dãy]]. Dãy khuyết tấm thì ghi số tấm.
const rackSize = k => { const r = new Set(k.pv.map(q => Math.round(q.v * 20))).size, c = new Set(k.pv.map(q => Math.round(q.u * 20))).size; return r * c === k.pv.length ? `${r} × ${c} tấm` : `${k.pv.length} tấm`; };
const rackKinds = L => { const by = {}; for (const k of L) { const t = rackSize(k); by[t] = (by[t] ?? 0) + 1; } return Object.entries(by).sort((a, b) => b[1] - a[1]); };
// Một khung đỡ các tấm l. at: điểm trên mặt nghiêng của khung.
function frameOne(R, G, l, at) {
  const st = R.fr ?? '', al = !!FRAMES[st]?.al, low3 = st === 'thap', out = [];
  const u0 = Math.min(...l.map(q => q.u)) - .08, u1 = Math.max(...l.map(q => q.u + q.w)) + .08, v0 = Math.min(...l.map(q => q.v)) - .08, v1 = Math.max(...l.map(q => q.v + q.h)) + .08, tall = FRAMES[st] ? st === 'cao' : G.leg >= 1.2, B = .05;
  const add = (k, a, b) => out.push({k, a, b}), nk = Math.max(2, Math.ceil((u1 - u0 - .6) / (al ? 1.4 : tall ? 3 : 2.4)) + 1), us = Array.from({length: nk}, (_, i) => u0 + .3 + (u1 - u0 - .6) * i / (nk - 1)), span = v1 - v0;
  // Xà gồ: tấm dọc thì nằm ngay dưới hai điểm kẹp của mỗi hàng tấm, tấm ngang thì chia đều không quá 1,2 m.
  const rl = railsOf({...R, layout: [l]}), xs = l.every(q => q.h >= q.w) ? [...new Set(rl.map(q => +q.a[1].toFixed(2)))].sort((a, b) => a - b) : Array.from({length: Math.max(2, Math.ceil(span / 1.2) + 1)}, (_, i, n = Math.max(2, Math.ceil(span / 1.2) + 1)) => v0 + .15 + (span - .3) * i / (n - 1));
  if (al) return frameTri(R, G, {us, u0, u1, v0, v1, span, st}, at, add, out);
  for (const v of xs) add('xago', at(u0, v, 0), at(u1, v, 0));
  const hk = -B, over = tall ? Math.min(.9, span * .2) : Math.min(.45, span * .12), nc = Math.max(2, Math.ceil((span - 2 * over) / (tall ? 4.5 : 3)) + 1), vs = Array.from({length: nc}, (_, i) => v0 + over + (span - 2 * over) * i / (nc - 1)), foot = (u, v) => [...at(u, v, hk).slice(0, 2), G.H], low = .3;
  // Độ cao trục kèo ngay trên cột. Kèo nghiêng nên cột đi thẳng đứng từ sàn lên đúng trục kèo.
  for (const u of us) { const head = at(u, v0, hk), tail = at(u, v1, hk); add('keo', head, tail); for (const v of vs) { add('cot', foot(u, v), at(u, v, hk)); }
    if (tall) { const bot = v => { const p = at(u, v, hk); return [p[0], p[1], p[2] - low]; }, a = vs[0], n = Math.max(2, Math.round((v1 - a) / .554)); add('giang', bot(a), bot(v1)); add('giang', head, bot(a)); for (let i = 1; i <= n; i++) { const v = a + (v1 - a) * i / n; add('giang', bot(v), at(u, v, hk)); } }
    else if (!low3) { const z = G.H + .07; add('giang', [u, foot(u, vs[0])[1], z], [u, foot(u, vs[nc - 1])[1], z]); vs.forEach((v, i) => { const p = at(u, v, hk), h = p[2] - G.H; if (h < .35) return; const d = Math.min(.3, h * .5), s = i === nc - 1 ? -1 : 1; add('chong', [p[0], p[1], p[2] - d], at(u, v + s * d, hk)); }); } }
  if (!low3) for (const v of [vs[0], vs[nc - 1]]) for (const dz of tall ? [low, Math.min(1.2, G.leg * .5)] : [.03]) { const p = at(us[0], v, hk), q = at(us[nk - 1], v, hk); add(tall ? 'giang' : 'chong', [p[0], p[1], p[2] - dz], [q[0], q[1], q[2] - dz]); }
  const len = lenOf(out), zv = [vs[0], vs[nc - 1]].map(v => at(us[0], v, hk)[2] - G.H);
  return {bars: out, kg: frameKg(len, false), be: 0, n: nk, posts: nc, tall, over, span, width: u1 - u0, xs: xs.length, len, total: Object.values(len).reduce((a, b) => a + b, 0), step: tall ? (v1 - vs[0]) / Math.max(2, Math.round((v1 - vs[0]) / .554)) : 0, low: Math.min(...zv), high: Math.max(...zv)};
}
const lenOf = L => { const len = {}; for (const b of L) if (b.k !== 'be') len[b.k] = (len[b.k] ?? 0) + dist(b.a, b.b); return len; };
// Khối lượng khung ước theo mét thanh, kg/m. Thép hộp 50x100x1,8, 80x80x2, 50x50x1,5, 45x45x1,4, 40x40x1,4. Nhôm định hình khoảng 0,9 kg/m.
const KGM = {keo: 4.2, cot: 4.9, xago: 2.3, giang: 1.9, chong: 1.7}, BLOCK = 30, frameKg = (len, al) => Object.entries(len).reduce((t, [k, v]) => t + v * (al ? .9 : KGM[k] ?? 2), 0);
// Tam giác nhôm: thanh nằm sát sàn, thanh nghiêng đỡ rail, chống sau và chống giữa. Bản đối trọng đè khối bê tông lên hai đầu thanh nằm.
function frameTri(R, G, {us, u0, u1, v0, v1, span, st}, at, add, out) {
  const hk = -.05, z = G.H + .03, up = at(us[0], v1, hk)[2] > at(us[0], v0, hk)[2], lo = up ? v0 : v1, hi = up ? v1 : v0, k = up ? 1 : -1, back = hi - k * span * .12, mid = lo + k * span * .5;
  for (const u of us) { const y = v => at(u, v, hk)[1], f = v => [u, y(v), z]; add('keo', at(u, v0, hk), at(u, v1, hk)); add('giang', f(lo), f(hi)); add('cot', f(back), at(u, back, hk)); add('cot', f(lo + k * .06), at(u, lo + k * .06, hk)); add('chong', f(back - k * .05), at(u, mid, hk));
    if (st === 'doi') for (const v of [lo + k * .35, hi - k * .3]) add('be', [u - .2, y(v), z + .1], [u + .2, y(v), z + .1]); }
  const len = lenOf(out), zv = [lo, hi].map(v => at(us[0], v, hk)[2] - G.H); return {bars: out, kg: frameKg(len, true), be: out.filter(b => b.k === 'be').length, n: us.length, posts: 2, tall: false, over: 0, span, width: u1 - u0, xs: 0, len, total: Object.values(len).reduce((a, b) => a + b, 0), step: 0, low: zv[0], high: zv[1], u: [u0, u1], al: true};
}
// ---------- Bồn nước, máy nước nóng đặt trên mái ----------
// Hình của một vật: các thanh tròn {a, b, r, k}. P: bốn góc chân đế trên mái, P[0] tới P[1] dọc nóc, P[0] tới P[3] theo dốc. Trả về null thì vẽ khối hộp.
function obsShape(o, P) {
  const hot = /máy nước nóng/i.test(o.n), tank = /^bồn inox/i.test(o.n); if (!hot && !tank) return null; const at = (s, t, z = 0) => [0, 1, 2].map(i => P[0][i] + (P[1][i] - P[0][i]) * s + (P[3][i] - P[0][i]) * t + (i === 2 ? z : 0)), Z = P.map(p => p[2]), hi = Math.max(...Z), out = [], add = (k, a, b, r) => out.push({k, a, b, r}), fl = hi - Math.min(...Z) < .05, w = o.w, d = o.d;
  if (hot) { const r = .23, n = Math.max(6, Math.round((w - .35) / .07)), zt = fl ? Math.max(.6, o.h - r) : .34, t1 = 1 - r / d - .04, T = s => at(s, t1, zt); add('bon', T(.02), T(.98), r); for (let i = 0; i < n; i++) { const s = (.18 + (w - .36) * i / (n - 1)) / w; add('ong', at(s, .05, .12), [0, 1, 2].map((j, _, __, p = at(s, .05, .12), q = T(s)) => q[j] + (p[j] - q[j]) * .12), .027); }
    for (const s of [.1, .9]) { add('chan', at(s, .03, .03), at(s, t1, fl ? .06 : .05), .02); add('chan', at(s, t1, .02), T(s), .02); add('chan', at(s, .05, .08), T(s), .02); } add('chan', at(.08, .05, .1), at(.92, .05, .1), .025); return out; }
  const b = .35, z = hi + b, flat = p => [p[0], p[1], 0], c = at(.5, .5); if (/đứng/i.test(o.n)) { const r = Math.min(w, d) / 2; add('bon', [c[0], c[1], z], [c[0], c[1], z + o.h * .9], r); add('nap', [c[0], c[1], z + o.h * .9], [c[0], c[1], z + o.h], r * .35); for (const [s, t] of [[.18, .18], [.82, .18], [.82, .82], [.18, .82]]) { const p = at(s, t); add('chan', p, [p[0], p[1], z], .03); } return out; }
  const lie = w >= d, r = Math.min(o.h, lie ? d : w) / 2, A = lie ? at(.02, .5) : at(.5, .02), B2 = lie ? at(.98, .5) : at(.5, .98), zc = z + r; add('bon', [A[0], A[1], zc], [B2[0], B2[1], zc], r); add('nap', [c[0], c[1], zc + r * .9], [c[0], c[1], zc + r + .08], .22); for (const [s, t] of [[.16, .16], [.84, .16], [.84, .84], [.16, .84]]) { const p = at(s, t); add('chan', p, [p[0], p[1], zc], .03); } return out;
}
const FRW = {keo: [.05, .1], cot: [.08, .08], xago: [.05, .05], giang: [.045, .045], chong: [.04, .04], be: [.2, .15]}, FRA = {...FRW, keo: [.04, .06], cot: [.04, .04], giang: [.04, .04], chong: [.03, .03]};      // tiết diện thanh thép và thanh nhôm
const STEEL = {be: ['Khối bê tông đối trọng', '#8d9298'], keo: ['Kèo', '#b03a2e'], cot: ['Cột', '#b03a2e'], xago: ['Xà gồ', '#14647a'], giang: ['Giằng, thanh đứng, thanh xiên', '#1f4fe0'], chong: ['Thanh chống góc, thanh nối đầu cột', '#59646d']};
const CABINETS = [['Cabinet-40x60-1F', .4, .6, .2], ['Cabinet-40x60-3P', .4, .6, .25], ['Cabinet-60x80-3P', .6, .8, .25], ['Cabinet-80x100-3P', .8, 1, .3], ['Cabinet-100x120-3P', 1, 1.2, .4], ['Cabinet-120x200-3P', 1.2, 2, .6]];
const cabinet = (kw, phase) => CABINETS[phase === 1 ? 0 : kw <= 30 ? 1 : kw <= 120 ? 2 : kw <= 250 ? 3 : kw <= 500 ? 4 : 5];
// Vỏ tủ người dùng chọn được: cỡ tự chọn và mọi cỡ lớn hơn. V.vo giữ mã đã chọn của từng tủ.
const cabList = (kw, phase) => { const a = cabinet(kw, phase); return CABINETS.filter(c => c === a || c[1] > a[1]).slice(0, 4); };

// Chuỗi pin: nối tiếp theo từng hàng kiểu chữ chi, hai đầu chuỗi là cực dương và cực âm.
function stringsOf(R) {                 // mỗi tấm mang số chuỗi q.s từ calc.js, nên kéo tấm đi vẫn thuộc chuỗi cũ
  const out = {};
  R.layout.forEach((l, f) => { for (const i of zigzag(l)) if (l[i].s >= 0) (out[l[i].s] ??= {f, s: l[i].s, ids: []}).ids.push(i); });
  return Object.values(out);
}

// Trụ điện đứng ngoài nhà, gần góc nhà sát công tơ, luôn nằm phía trước mặt tường có công tơ nên dây không cắt qua nhà.
// Trụ đi theo công tơ. off: đoạn người dùng đã dời, luôn đứng phía ngoài tường có công tơ để dây không xuyên nhà.
function poleAt(G, meter, off = [0, 0]) {
  const [x] = G.wall(meter.w, meter.u, 0), right = meter.w === 1 || meter.w !== 3 && x > G.L / 2, a = (G.dat && datPole(G, meter, datOf({dat: G.dat}))) || (G.B ? zPole(G, meter) : [right ? G.L + .5 : -.5, meter.w === 2 ? G.W + 1.9 : -1.9]); if (!off[0] && !off[1]) return a;
  const n = G.N[meter.w], o = G.wall(meter.w, 0, 0), p = [Math.max(-25, Math.min(G.L + 25, a[0] + off[0])), Math.max(-25, Math.min(G.W + 25, a[1] + off[1]))], d = .5 - (p[0] - o[0]) * n[0] - (p[1] - o[1]) * n[1]; return d > 0 ? [p[0] + n[0] * d, p[1] + n[1] * d] : p;
}

// Nhà kết hợp: trụ đứng trước tường có công tơ, lệch ra ngoài góc nhà gần nhất nếu chỗ đó trống.
function zPole(G, m) { const p = G.wall(m.w, m.u, 0, 1.9), n = G.N[m.w], t = [-n[1], n[0]], out = q => G.boxes.every(b => q[0] < b.x - .4 || q[0] > b.x + b.w + .4 || q[1] < b.y - .4 || q[1] > b.y + b.d + .4), k = G.len[m.w] - m.u + .5, l = -(m.u + .5); for (const d of (k < -l ? [k, l] : [l, k]).filter(d => Math.abs(d) < 3)) { const q = [p[0] + t[0] * d, p[1] + t[1] * d]; if (out(q)) return q; } return p.slice(0, 2); }
// Góc nhà để đặt cụm thiết bị: a là tường bên trái góc, b là tường bên phải góc. Nhà một khối là góc trước bên phải.
function cornerOf(G, need) {
  if (!G.B) return [0, 1]; const n = G.len.length; let best = null;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (!G.convex(i)) continue; const c = (G.len[j] >= need ? 0 : 6) + (G.len[i] >= 1.2 ? 0 : 6) + (G.side(i) === 0 ? 0 : G.side(i) === 3 ? 2 : 3) + (G.walls[j].b.i ? 1 : 0) - Math.min(12, G.len[j]) * .02; if (!best || c < best.c) best = {c, i, j}; }
  return best ? [best.i, best.j] : [0, 1];
}
// Thiết bị treo tường. V.pos giữ vị trí người dùng đã kéo: {w: tường, u: tâm ngang, z: đáy}.
// Cả cụm nằm ở tầng trệt và bám theo tủ DB: inverter sát tủ DB, thẳng mép trên; pin lưu trữ đặt dưới nền trệt, ngay dưới inverter.
// Dời tủ DB thì inverter và pin đi theo, trừ món nào người dùng đã tự kéo riêng.
function devices(R, V, G) {
  setVach(null, G); G.truc = V.truc; G.dat = V.dat; G.dcg = V.dcg; const vk = V.vach?.k;
  const fam = `${R.hybrid ? 'Hyb' : 'OnGrid'}-${R.phase === 1 ? '1F' : '3P'}`, code = `Invt-${fam}-${R.kw}kW`, known = CATALOG.inv[fam].includes(R.kw), own = R.inv?.w3, real = own ?? CATALOG.invSize[code], k = Math.min(1.9, .85 + R.kw / 70), sz = real ?? [.42 * k, .52 * k, .22 * k];
  const c = cabinet(R.ac, R.phase), vo = id => cabList(R.ac, R.phase).find(q => q[0] === V.vo?.[id]) ?? c, cD = vo('db'), cM = vo('main'), cP = vo('prio'), big = false, bw = R.bess?.w3 ?? [.62, .82, .26], bn = R.batt ? Math.min(12, R.bn) : 0, bg = big ? .3 : .12, beside = !!vk || V.tu === 'inv'; let pos;      // beside: tủ tổng, tủ ưu tiên đặt chung chỗ với inverter
  const fix = q => { const p = pos[q.id]; if (p) Object.assign(q, {w: p.w, u: p.u, z: p.z}); return Object.assign(q, clampDev(q, G)); }, cab = (id, name, o) => fix({id, kind: 'cab', tag: 'tu', name, code: vo(id)[0], known: true, real: true, w3: vo(id).slice(1), ...o});
  const invs = Array.from({length: R.units}, (_, i) => ({id: 'inv' + (i + 1), kind: 'inv', tag: 'inv', name: `Inverter ${R.units > 1 ? i + 1 + ', ' : ''}${R.inv?.name ?? (R.hybrid ? 'hybrid' : 'hòa lưới')} ${VNn(R.kw)} kW`, code, known, real: !!real && !R.inv?.dim0, w3: sz}));
  const tall = Math.max(cD[2], sz[1]), need = cD[1] + .36 + R.units * (sz[0] + .4) + .1, cabs = beside ? .3 + cM[1] + .3 + (R.batt ? cP[1] + .3 : 0) : 0, [A, B] = cornerOf(G, need + cabs), w0 = need + cabs < G.len[B] - .8 || G.len[B] >= G.len[A] ? B : A, room = G.len[w0] - .3;
  // Tủ tổng và tủ ưu tiên ở góc nhà gần điện lưới, cùng tường với cụm inverter nếu đủ chỗ, không thì sang tường trước.
  const mw = .35 + cM[1] + (R.batt ? cP[1] + .45 : 0), xs = Math.max(G.len[w0] * .38, mw + .6), same = !beside && w0 === B && xs + need <= room + .3, xo = beside ? Math.max(cabs + .1, Math.min(Math.max(G.len[w0] * .3, cabs + .1), G.len[w0] - need - .1)) : same ? xs : Math.max(w0 === B ? .65 : .3, w0 === B ? Math.min(G.len[w0] * .38, G.len[w0] - need - .1) : .3);
  const zt = Math.min(Math.max(2.05, tall + (bn && bw[1] < 1.2 ? bw[1] + .45 : .6)), G.fh - .45, G.H - .4);
  // Có vách thì cả cụm, kể cả tủ tổng và tủ ưu tiên, nằm trên vách. Công tơ vẫn ở tường ngoài.
  const vq = vk ? setVach(V, G, {len: Math.max(cabs + need, bn ? bn * (bw[0] + bg) + .3 : 0) + .1, d: Math.max(sz[2], cD[3], cM[3], cP[3], bn ? bw[2] : 0), z: zt, w: w0, ...(vk === 'hoc' ? {u: xo + (need - cabs) / 2} : {f: w0 === B ? -1 : 1, u: w0 === B ? Math.min(G.len[w0] - .6, Math.max(2.4, G.len[w0] * .3)) : Math.max(.6, G.len[w0] - 2.4)})}) : null, w = vq ? vq.pw : w0, x = vq ? Math.max(.1, Math.min(cabs + .15, vq.len - need)) : xo;
  pos = G.B || vq || Object.values(V.pos ?? {}).some(p => p.v) ? Object.fromEntries(Object.entries(V.pos ?? {}).map(([k, p]) => [k, wallOf(G, p)]).filter(q => q[1])) : V.pos ?? {}; if (vq && pos.db && pos.db.w !== w) delete pos.db;
  const db = cab('db', 'Tủ DB Solar', {w, u: x + cD[1] / 2, z: zt - cD[2]});
  const m = beside ? w : same || w0 === A ? B : A, em = V.dat ? roadWall(G, datOf(V)) : -1, dir = beside ? -1 : m === B ? 1 : -1, gap = beside ? .3 : .45, u0 = beside ? db.u - (cD[1] + cM[1]) / 2 - .3 : m === B ? .35 + cM[1] / 2 : G.len[A] - .35 - cM[1] / 2, zm = q => Math.max(.2, 2 - q[2]);
  // Món chưa kéo tay mà vướng món khác thì tự nhích ngang tới chỗ trống gần nhất.
  const free = (q, busy) => { if (pos[q.id] || !hits(q, busy)) return q; for (let d = .1; d < G.len[q.w]; d += .1) for (const s of [1, -1]) { const t = {...q, u: q.u + s * d}; if (Math.abs(clampDev(t, G).u - t.u) < 1e-6 && !hits({...t, w3: [t.w3[0] + .16, t.w3[1], t.w3[2]]}, busy)) return t; } return q; };
  const main = free(cab('main', 'Tủ tổng', {w: m, u: u0, z: zm(cM)}), [db]), grid = [main]; if (R.batt) grid.push(free(cab('prio', 'Tủ ưu tiên', {w: m, u: u0 + dir * ((cM[1] + cP[1]) / 2 + gap), z: zm(cP)}), [db, main]));
  grid.push(fix({id: 'meter', kind: 'meter', tag: 'luoi', name: 'Công tơ điện lực', code: '', known: false, real: false, w3: [.24, .36, .14], ...(em >= 0 ? {w: em, u: ((a, b) => Math.abs(wrapS(a - b, G.P)) < Math.abs(wrapS(a - b - G.len[em], G.P)) ? .35 : G.len[em] - .35)(outS(G, main), G.start[em])} : {w: beside || m === B ? A : B, u: beside || m === B ? G.len[A] - .35 : .35}), z: 1.64}));
  // Xếp inverter về một bên tủ DB: bên phải trước, vướng thì bên trái. Hết tường thì lên hàng trên.
  const top = db.z + cD[2], row = s => { const x0 = db.u + s * (cD[1] / 2 + .36), out = []; let x = x0, lv = 0, bad = 0;
    for (const q of invs) { if ((s > 0 ? x + sz[0] > G.len[db.w] - .1 : x - sz[0] < .1) && x !== x0) { x = x0; lv++; } const p = {...q, w: db.w, u: x + s * sz[0] / 2, z: top - sz[1] + lv * (tall + .5)}, f = {...p, ...clampDev(p, G)}; bad += Math.abs(f.u - p.u) + Math.abs(f.z - p.z) > .01 ? 5 : 0; if (hits(f, [db, ...grid])) bad += 10; out.push(f); x += s * (sz[0] + .4); } return {out, bad: bad + lv}; };
  const a = row(1), b = a.bad ? row(-1) : a, row1 = []; for (const q of (b.bad < a.bad ? b : a).out) row1.push(free(fix(q), [db, ...grid, ...row1])); const out = [db, ...row1];
  if (bn) {
    const bl = bn * (bw[0] + bg) - bg, on = row1.filter(q => q.w === db.w), mid = on.length ? (Math.min(...on.map(q => q.u)) + Math.max(...on.map(q => q.u))) / 2 : db.u, lvl = Math.min(...on.map(q => q.z), 9), z = .1, busy = [...out, ...grid];
    // Chỗ đặt gần cụm nhất mà không vướng gì, chừa 0,2 m phía trên để đi dây.
    const ok = (w, u) => u - bl / 2 > .08 && u + bl / 2 < G.len[w] - .08 && !hits({id: 'bess', w, u, z, w3: [bl + .06, bw[1] + .2]}, busy); let at = null;
    const nw = G.nw, dw = vq ? vq.w : db.w; for (const w of [...(vq ? [vq.pw] : []), ...[0, 1, nw - 1, ...Array.from({length: nw - 3}, (_, i) => i + 2)].map(i => (dw + i) % nw)]) { const c0 = w === db.w ? mid : w === dw ? vq.u : w === (dw + 1) % nw ? 0 : G.len[w]; for (let d = 0; d <= G.len[w] && !at; d += .1) for (const s of [1, -1]) if (!at && ok(w, c0 + s * d)) at = [w, c0 + s * d]; if (at) break; }
    at ??= [db.w, mid]; for (let i = 0; i < bn; i++) out.push(fix({id: 'bess' + (i + 1), kind: 'bess', tag: 'bess', name: `${bn > 1 ? `BESS ${i + 1}, ` : 'Pin lưu trữ '}${R.bess ? R.bess.name + ' ' : ''}${VNn(R.batt / bn)} kWh`, code: '', known: false, real: !!R.bess?.w3 && !R.bess.dim0, w3: bw, w: at[0], u: at[1] - bl / 2 + bw[0] / 2 + i * (bw[0] + bg), z}));
  }
  return [...out, ...grid];
}
const VNn = x => x.toLocaleString('vi-VN', {maximumFractionDigits: 1});
const clampDev = (q, G) => ({u: Math.max(q.w3[0] / 2 + .05, Math.min(G.len[q.w] - q.w3[0] / 2 - .05, q.u)), z: Math.max(.02, Math.min((onV(G, q.w) ? G.V.z1 : G.H) - q.w3[1] - .05, q.z))});
const hits = (q, list) => list.find(o => o.id !== q.id && o.w === q.w && Math.abs(o.u - q.u) < (o.w3[0] + q.w3[0]) / 2 && o.z < q.z + q.w3[1] && q.z < o.z + o.w3[1]);

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), pathLen = p => p.slice(1).reduce((t, q, i) => t + dist(p[i], q), 0);
// Đi quanh tường ở cao độ z, tự chọn chiều ngắn hơn và bẻ đúng góc nhà. rev: đi vòng phía bên kia.
function around(G, a, b, z, off, rev) {
  if (inV(G, a) || inV(G, b)) return aroundV(G, a, b, z, off, rev);
  let d = ((b - a) % G.P + G.P) % G.P; if (d > G.P / 2) d -= G.P; if (rev) d += d > 0 ? -G.P : G.P;
  const cs = []; for (const s of G.start) for (const k of [-1, 0, 1]) { const x = s + k * G.P; if (d > 0 ? x > a + 1e-6 && x < a + d - 1e-6 : x < a - 1e-6 && x > a + d + 1e-6) cs.push(x); }
  cs.sort((x, y) => d > 0 ? x - y : y - x);
  return [a, ...cs, a + d].map(S => G.at(S, z, off));
}
// Dây trên một mái: gom các chuỗi và rail của mái đó, chạy tới mép mái rồi thả xuống đỉnh tủ db. Tính theo trục riêng của khối nhà.
// o: {sg, h: nửa bề ngang tủ có dấu, X: vị trí cổng trên tủ, more: đoạn cộng thêm vào chiều dài mỗi dây dương, âm}
function roofWires(R, G, D, db, way, o) {
  const {sg, h, X, bend = p => p} = o, O = .06, S = q => G.start[q.w] + q.u, top = q => q.z + q.w3[1], out = {};
  // Lên mái. Ba dây dương, âm và tiếp địa đi song song: mỗi dây một làn riêng trên mái, tới ngay trên cổng tủ DB thì rẽ vuông góc ra mép rồi thả thẳng xuống.
  // Làn chạy dọc mép nằm cao (HI), nhánh và đoạn rẽ nằm thấp (LO), nên chỗ băng qua nhau không dính vào nhau.
  const W = db.w, two = R.faces === 2 && !G.flat, side = W === 1 || W === 3, HI = .065, LO = .03, strs = R.n ? stringsOf(R) : [], rl = railsOf(R), kr = lift(R) - .025, off = G.flat ? .1 : O;
  const yOf = u => W === 1 ? u : G.W - u, fw = side ? (two && yOf(db.u) > G.W / 2 ? 1 : 0) : two && W === 2 ? 1 : 0, far = W === 2 && !two, r = G.tl ? (f, u, v, k) => [u, v, G.H + k] : (f, u, v, k) => G.roof(f, u, v, k), rk = (f, u, v, k) => G.roof(f, u, v, k), down = (f, u, v) => G.tl ? [rk(f, u, v, LO), r(f, u, v, LO)] : [r(f, u, v, LO)];      // khung nghiêng: dây từ dãy thả xuống sàn rồi mới chạy trên sàn
  const vOf = u => (fw ? G.W - yOf(u) : yOf(u)) / Math.cos(G.ph), rise = side && vOf(db.u + .01) > vOf(db.u), lane = {dc: {x: X.pvp}, dcn: {x: X.pvn}, pe: {x: !side || rise === sg > 0 ? X.pvp + .03 * sg : X.pvn - .03 * sg}};
  { const L = Object.values(lane), at = l => side ? vOf(db.u + l.x) : W === 0 ? db.u + l.x : G.L - db.u - l.x, A = L.map(at), max = side ? G.s : G.L, sh = Math.max(0, .06 - Math.min(...A)) - Math.max(0, Math.max(...A) - max + .06); L.forEach((l, i) => { l.a = A[i] + sh; });
    const [p, q] = [lane.dc, lane.dcn].sort((a, b) => a.a - b.a); p.e = .07; q.e = .105; lane.pe.e = .14; }
  // Dời ngang chỗ dây xuống mái: cả ba dây đi cùng nhau, giữ thứ tự và không ra khỏi mép mái.
  const dirU = side ? (rise ? 1 : -1) : W === 0 ? 1 : -1, wallU = l => side ? yBack(l.a) : W === 0 ? l.a : G.L - l.a; function yBack(a) { const y = a * Math.cos(G.ph), Y = fw ? G.W - y : y; return W === 1 ? Y : G.W - Y; }
  const aim = Object.values(lane).reduce((t, l) => t + l.a, 0) / 3, a0 = new Map(Object.values(lane).map(l => [l, l.a]));      // phần trên mái không đi theo khi chỉ dời dây trên tường
  if (way.dcu) { const L = Object.values(lane), max = side ? G.s : G.L, k = side ? 1 / Math.cos(G.ph) : 1, lo = Math.min(...L.map(l => l.a)), hi = Math.max(...L.map(l => l.a)), d = Math.max(.1 - lo, Math.min(max - .1 - hi, way.dcu * dirU * k)); for (const l of L) l.a += d; }
  const sft = way.dcu ? wallU(lane.dc) - db.u - lane.dc.x : 0, over = (() => { const a = Math.min(db.u, db.u + sft) - h * sg - .1, b = Math.max(db.u, db.u + sft) + h * sg + .1; return Math.max(top(db), ...D.filter(q => q.w === W && q.u + q.w3[0] / 2 > a && q.u - q.w3[0] / 2 < b).map(top)); })(), zr = Math.max(over + .16, Math.min(G.H - .3, way.dcz ?? over + .22));
  Object.values(lane).sort((a, b) => sft > 0 ? b.x - a.x : a.x - b.x).forEach((l, i) => { l.z = zr + i * .035; });
  // Làn bám sát đầu dãy tấm pin phía tủ DB, không chạy ra mép mái. Dãy tấm sát mép quá thì làn lùi vào trong mái.
  const pvAll = (R.layout ?? []).flat(), pvIn = R.layout?.[fw]?.length ? R.layout[fw] : pvAll, pvE = side ? pvAll : pvIn, has = pvAll.length > 0, hiS = W === 1 || far, lim = side ? G.L : G.s, cph = Math.cos(G.ph), Nw = G.N[W];
  const rim0 = !has ? hiS ? lim : 0 : hiS ? Math.min(lim - .16, Math.max(...pvE.map(q => side ? q.u + q.w : q.v + q.h))) : Math.max(.16, Math.min(...pvE.map(q => side ? q.u : q.v)));
  // Làn gặp khối chồng xây sát mép sân thượng thì lùi về phía trong, chạy sát chân khối đó.
  const rim = has ? (o.cuts ?? []).reduce((x, c) => { const [a, b, p, w] = side ? [c.v, c.v + c.d, c.u, c.w] : [c.u, c.u + c.w, c.v, c.d], q = hiS ? p - .3 : p + w + .3; return x > p - .28 && x < p + w + .28 && (hiS ? p + w > lim - .35 : p < .35) && pvE.some(q => (side ? q.v : q.u) < b) && pvE.some(q => (side ? q.v + q.h : q.u + q.w) > a) && q > .16 && q < lim - .16 ? q : x; }, rim0) : rim0, out1 = hiS === has ? 1 : -1, rop = way.rop ? out1 * (Math.max(out1 > 0 ? .1 : Math.min(rim, .3), Math.min(out1 > 0 ? Math.max(rim, lim - .3) : lim - .1, rim + out1 * way.rop)) - rim) : 0, lp = l => rim + out1 * (l.e + rop);
  // Chỗ rời làn (l.b) luôn nằm trong bề ngang dãy tấm. Có khung thép thì rời ngay ở cột ngoài cùng gần tủ DB nhất để đi men theo cột.
  const LS = Object.values(lane).sort((a, b) => a.a - b.a), mid = LS.reduce((t, l) => t + l.a, 0) / LS.length, aimB = aim + (way.rob ?? 0); let post = null, leave = has ? Math.max(Math.min(...pvIn.map(q => side ? q.v : q.u)) + .1, Math.min(Math.max(...pvIn.map(q => side ? q.v + q.h : q.u + q.w)) - .1, aim)) : aim;
  if (has && R.roofT === 'khung') { const P = frameOf(R, G).bars.filter(b => b.k === 'cot').map(b => b.a), o = p => p[0] * Nw[0] + p[1] * Nw[1], al = p => side ? p[1] / cph : p[0], mx = Math.max(...P.map(o)); for (const p of P) if (o(p) > mx - .01 && (!post || Math.abs(al(p) - aimB) < Math.abs(al(post) - aimB))) post = p; if (post) leave = al(post); }
  const leave0 = leave; if (way.rob && !post) leave = Math.max(.16, Math.min((side ? G.s : G.L) - .16, leave + way.rob)); const rob = post ? way.rob ?? 0 : leave - leave0;
  LS.forEach((l, i) => { l.i = i; l.b = leave + (post ? (i - 1) * .025 : a0.get(l) - aim); l.k = mid < leave ? 2 - i : i; });                // l.k: rẽ về phía nào thì xếp lớp theo phía đó, để ba dây không cắt nhau
  // Điểm trên làn tại vị trí t; đoạn rẽ từ làn ra mép mái rồi thả xuống đỉnh tủ DB.
  const onL = (l, t, k = HI, f = fw) => side ? r(f, lp(l), t, k) : r(f, t, lp(l), k);
  // Mái bằng: xuống theo cột (hoặc ngay đầu dãy tấm) tới sàn, nằm trên sàn men chân lan can, vượt lan can rồi xuống tường. Mái dốc: nằm trên mặt mái, men mép mái.
  const zs = G.H + .03, lip = G.H + (G.leg >= 1.2 ? .9 : .25) + .03, wuOf = p => [p[0], p[1], G.L - p[0], G.W - p[1]][W], rimZ = l => side ? r(fw, W === 1 ? G.L : 0, l.a, LO) : r(fw, l.a, far ? G.s : 0, LO);
  const ground = (l, u) => { const d = .09 + .03 * l.k, k = (l.i - 1) * .025; let p = onL(l, l.b, LO); if (post) { p = [post[0] + Nw[0] * .055 + (side ? 0 : k), post[1] + Nw[1] * .055 + (side ? k : 0)]; p.push(r(fw, p[0], p[1] / cph, LO)[2]); } const w = wuOf(p); return [p, [p[0], p[1], zs], G.wall(W, w, zs, -d), G.wall(W, u, zs, -d), G.wall(W, u, lip, -d), G.wall(W, u, lip, off), G.wall(W, u, G.H - .12, off), G.wall(W, u, G.H - .2, O)]; };
  const slope = (l, u, z) => { const d = .04 + .03 * l.k, m = hiS ? lim - d : d, at = t => side ? r(fw, m, t, LO) : r(fw, t, m, LO); return [at(l.b), at(l.a), G.wall(W, u, z, off)]; };
  const drop = l => { const e = rimZ(l), u = wuOf(e); return [onL(l, l.b), onL(l, l.b, LO), ...(G.flat ? ground(l, u) : slope(l, u, e[2])), ...(Math.abs(u - db.u - l.x) > .02 ? [G.wall(W, u, l.z, O), G.at(S(db) + l.x, l.z, O)] : []), G.at(S(db) + l.x, top(db), O)]; };
  const ze = G.flat ? lip : rimZ(lane.dc)[2];
  if (strs.length) {
    const runs = [], ext = {dc: {}, dcn: {}}; let sum = 0, best = [];
    strs.forEach(t => [['dc', t.ids[0]], ['dcn', t.ids[t.ids.length - 1]]].forEach(([col, id], j) => {
      const l = lane[col], q = R.layout[t.f][id], u = q.u + q.w / 2, v = q.v + q.h * (j ? .68 : .32), own = t.f === fw, X0 = ext[col]; let p, br;
      if (side) { br = [...down(t.f, u, v), onL(l, v, LO, t.f), onL(l, v, HI, t.f)]; p = [...br, ...(own ? [] : [onL(l, G.s, HI, t.f), onL(l, G.s)]), ...drop(l)]; if (own) (X0.v ??= []).push(v); else (X0.o ??= []).push(v); }
      else { br = [...down(t.f, u, v), ...(own ? [] : [r(t.f, u, G.s, HI), r(fw, u, G.s, HI)]), onL(l, u, LO), onL(l, u)]; p = [...br, ...drop(l)]; (X0.v ??= []).push(u); }
      runs.push({p: br, c: col}); const L = pathLen(bend(p)) + o.more[j]; sum += L; if (L > (best.L ?? 0)) best = Object.assign([...p], {L});
    }));
    if (R.n <= 160) strs.forEach(t => runs.push({p: t.ids.map(i => { const q = R.layout[t.f][i]; return G.roof(t.f, q.u + q.w / 2, q.v + q.h / 2, .04); }), c: 'link'}));
    for (const col of ['dc', 'dcn']) { const l = lane[col], {v = [], o} = ext[col], lo = Math.min(l.b, ...v), hi = o ? G.s : Math.max(l.b, ...v); if (hi - lo > 1e-6) runs.push({p: [onL(l, lo), onL(l, hi)], c: col, lane: 1}); if (o) runs.push({p: [onL(l, G.s), onL(l, G.s, HI, 1 - fw), onL(l, Math.min(...o), HI, 1 - fw)], c: col, lane: 1}); }
    for (const col of ['dc', 'dcn']) runs.push({p: drop(lane[col]), c: col, drop: 1});
    out.dc = {runs, best, sum, n: strs.length, J: [db.u + X.pvp + sft, ze]};
  }
  // Tiếp địa: từ tủ DB đi cặp cáp DC lên mái, nối vào từng thanh rail; thiết bị gom về một dây xuống cọc.
  { const runs = [], l = lane.pe, on = f => rl.filter(q => q.f === f);
    if (rl.length && G.tl) {
      // Mỗi dãy khung một nhánh: từ trục trên sàn tới đầu dãy, lên khung và nối các rail của dãy đó.
      runs.push({p: drop(l).reverse(), c: 'pe', drop: 1, bond: 1}); const ue = side ? lp(l) : l.b, va = side ? l.b : lp(l), V = [va];
      for (const k of G.racks()) { const L = rl.filter(q => (q.a[0] + q.b[0]) / 2 > k.u0 && (q.a[0] + q.b[0]) / 2 < k.u1 && (q.a[1] + q.b[1]) / 2 > k.v0 && (q.a[1] + q.b[1]) / 2 < k.v1); if (!L.length) continue;
        const P = L.map(q => q.h ? [Math.max(q.a[0] + .03, Math.min(q.b[0] - .03, ue)), q.a[1]] : [q.a[0], q.a[1] + .05]).sort((a, b) => a[1] - b[1] || Math.abs(a[0] - ue) - Math.abs(b[0] - ue)), p0 = P[0], up = G.onRack(k); V.push(p0[1]); runs.push({p: [r(fw, ue, p0[1], HI), r(fw, ...p0, HI), ...P.map(p => up(...p, kr))], c: 'pe', bond: 1});
        for (const q of L) runs.push({p: [up(...q.a, kr), up(...q.b, kr)], c: 'pe', rail: 1}); }
      const lo = Math.min(...V), hi = Math.max(...V); if (hi - lo > 1e-6) runs.push({p: [r(fw, ue, lo, HI), r(fw, ue, hi, HI)], c: 'pe', bond: 1});
    } else if (rl.length) {
      runs.push({p: drop(l).reverse(), c: 'pe', drop: 1, bond: 1});
      // Trục đứng nối các rail: tủ DB ở tường hông thì chạy sát đầu các rail, ở tường trước hoặc sau thì chạy thẳng từ đầu dãy tấm lên.
      const u0 = side ? lp(l) : l.b, va = side ? l.b : lp(l), vR = rl.flatMap(q => [q.a[1], va]), cut = (o.cuts ?? []).filter(c => u0 > c.u - .15 && u0 < c.u + c.w + .15 && Math.max(...vR) > c.v && Math.min(...vR) < c.v + c.d), x0 = Math.min(...cut.map(c => c.u)) - .15, x1 = Math.max(...cut.map(c => c.u + c.w)) + .15, ue = !cut.length ? u0 : x0 > .1 && (u0 - x0 < x1 - u0 || x1 > G.L - .1) ? x0 : x1 < G.L - .1 ? x1 : u0;
      if (ue !== u0) runs.push({p: [r(fw, u0, va, HI), r(fw, ue, va, HI)], c: 'pe', bond: 1});
      for (const f of two ? [fw, 1 - fw] : [fw]) { const L = on(f); if (!L.length) continue; const vv = L.map(q => q.a[1]), lo = Math.min(...vv), hiv = Math.max(...vv);
        if (f === fw) { const a = Math.min(lo, va), b = Math.max(hiv, va); if (b - a > 1e-6) runs.push({p: [r(f, ue, a, HI), r(f, ue, b, HI)], c: 'pe', bond: 1}); } else runs.push({p: [r(fw, ue, va, HI), r(fw, ue, G.s, HI), r(f, ue, G.s, HI), r(f, ue, lo, HI)], c: 'pe', bond: 1});
        if (L.some(q => !q.h)) for (const v of new Set(L.filter(q => !q.h).map(q => q.a[1]))) { const c = L.filter(q => !q.h && q.a[1] === v).map(q => q.a[0]); runs.push({p: [r(f, Math.min(ue, ...c), v, HI), r(f, Math.max(ue, ...c), v, HI)], c: 'pe', bond: 1}); }
        for (const q of L) { const e = .028, A = q.h ? [q.a[0], q.a[1] + e] : [q.a[0] + e, q.a[1]], B = q.h ? [q.b[0], q.b[1] + e] : [q.b[0] + e, q.b[1]], line = {p: [r(f, ...A, kr), r(f, ...B, kr)], c: 'pe', rail: 1};
          if (q.h) { const n = Math.max(q.a[0], Math.min(q.b[0], ue)), k = r(f, ue, A[1], kr); line.p = n === q.a[0] ? [k, ...line.p] : n === q.b[0] ? [k, line.p[1], line.p[0]] : line.p; } runs.push(line); } }
    }
    out.pe = {runs, up: [db.u + l.x + sft, ze]}; }
  return {...out, roof: {side, f: fw, W, out: out1, rob, rop, S: S(db) + sft, S1: S(db), du: sft, dz: zr, dz0: over + .22, Z: [over + .16, Math.max(over + .16, G.H - .3)]}};
}
// Dây trên mái bằng gặp Zone chồng lên trên thì vòng quanh chân khối đó. Mái bằng nên tọa độ trên mặt mái chính là tọa độ mặt bằng.
// Hai khối sát nhau thì vòng quanh cả cụm trước, rồi mới xét từng khối.
const cutsOf = L => { const U = L.map(c => ({...c})); for (let i = 0; i < U.length; i++) for (let j = i + 1; j < U.length; j++) { const a = U[i], b = U[j]; if (a.u < b.u + b.w + .3 && b.u < a.u + a.w + .3 && a.v < b.v + b.d + .3 && b.v < a.v + a.d + .3) { const u = Math.min(a.u, b.u), v = Math.min(a.v, b.v); U[i] = {u, v, w: Math.max(a.u + a.w, b.u + b.w) - u, d: Math.max(a.v + a.d, b.v + b.d) - v}; U.splice(j, 1); i = -1; break; } } return L.length > 1 ? [...U, ...L] : U; };
const bendOf = cuts => p => { for (const c of cuts) { const e = .12, x0 = c.u - e, x1 = c.u + c.w + e, y0 = c.v - e, y1 = c.v + c.d + e, inn = q => q[0] > x0 && q[0] < x1 && q[1] > y0 && q[1] < y1, P = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  // Điểm nằm sát hoặc lấn chân khối thì đẩy ra mép ngoài gần nhất rồi mới vòng.
  p = p.map(q => { if (!inn(q)) return q; const d = [q[0] - x0, x1 - q[0], q[1] - y0, y1 - q[1]], i = d.indexOf(Math.min(...d)); return d[i] > .45 ? q : [i === 0 ? x0 : i === 1 ? x1 : q[0], i === 2 ? y0 : i === 3 ? y1 : q[1], q[2]]; });
  const out = [p[0]]; for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], d = [b[0] - a[0], b[1] - a[1]]; let t0 = 0, t1 = 1; for (const [k, lo, hi] of [[0, x0, x1], [1, y0, y1]]) if (Math.abs(d[k]) < 1e-9) { if (a[k] <= lo || a[k] >= hi) t1 = -1; } else { const m = (lo - a[k]) / d[k], n = (hi - a[k]) / d[k]; t0 = Math.max(t0, Math.min(m, n)); t1 = Math.min(t1, Math.max(m, n)); }
    if (t1 - t0 > 1e-6 && !inn(a) && !inn(b)) { const at = t => a.map((x, k) => x + (b[k] - x) * t), A = at(t0), B = at(t1), z = Math.max(a[2], b[2]), w = 2 * (x1 - x0 + y1 - y0), S = q => Math.abs(q[1] - y0) < 1e-6 ? q[0] - x0 : Math.abs(q[0] - x1) < 1e-6 ? x1 - x0 + q[1] - y0 : Math.abs(q[1] - y1) < 1e-6 ? x1 - x0 + y1 - y0 + x1 - q[0] : w - (q[1] - y0), s = S(A), f = ((S(B) - s) % w + w) % w, cs = [0, x1 - x0, x1 - x0 + y1 - y0, 2 * (x1 - x0) + y1 - y0].map((v, k) => [((v - s) % w + w) % w, P[k]]), L = f <= w / 2 ? cs.filter(q => q[0] < f).sort((m, n) => m[0] - n[0]) : cs.filter(q => q[0] > f).sort((m, n) => n[0] - m[0]); out.push(A, ...L.map(q => [...q[1], z]), B); }
    out.push(b); } p = out; } return p; };
// Nhiều nhà: mỗi nhà gom dây trên mái của mình rồi xuống tường ngoài, chạy chung một tuyến sát dưới mái về tủ DB và xuống tủ ở cùng một chỗ.
// Chỗ xuống tường của mỗi nhà được thử ở mọi tường ngoài, lấy chỗ có tổng chiều dài dây ngắn nhất.
// Nhà chồng trên mái bằng thì xuống sàn mái đó trước, vượt lan can rồi mới xuống tường.
// way['dcu@Z2'], way['dcz@Z2']: người dùng đã dời chỗ xuống tường dọc theo vòng nhà, và cao độ đoạn ngang của riêng nhà đó.
// V.dcg = {Z2: 1}: nhà đó đi riêng một đường xuống. Không khai thì đi chung: dây ra khỏi mái nhà mình rồi gom vào một tuyến sát dưới mái, cao độ way.dct, xuống cùng một chỗ.
// Có hộp gen thì tuyến chung chui vào trên trần nhà có tủ, xuống trong hộp gen. Nhà đi riêng thì xuống ngoài tường.
// way.dcu, way.dcz: chỗ xuống chung về tủ DB. Chỗ xuống đặt được ở mọi tường ngoài. Nằm trên tường nhà khác thì dây ra khỏi mái nhà mình ở chỗ gần nhất,
// men sát dưới mái sang đó (far) rồi mới xuống. Nhà một khối cũng dùng hàm này khi chỗ xuống rời khỏi mặt tường có tủ DB.
const TRUNK = .45;
function zoneWires(R, G, D, db, way, o) {
  const O = .06, BL = blocksOf(R, G), WL = G.walls ?? G.len.map((len, w) => ({b: BL[0], w, a: 0, len, n: G.N[w], p: G.wall(w, 0, 0)})), S0 = G.start[db.w] + db.u, own = WL[db.w].b, zLo = Math.min(G.H - TRUNK, o.over + .1), zz = Math.max(zLo, G.H - TRUNK), LN3 = ['dc', 'dcn', 'pe'], arc = S => { const d = (((S - S0) % G.P) + G.P) % G.P; return Math.min(d, G.P - d); }; let m = 0;
  const px = {dc: o.X.pvp, dcn: o.X.pvn, pe: o.X.pvp + .03 * o.sg}, topDB = db.z + db.w3[1], HB = Math.abs(o.h) + .12;
  const bends = BL.map(b => G.B ? bendOf(cutsOf(R.F[b.i * ZF].cut)) : p => p), O2 = b => ({...o, bend: bends[b.i], cuts: G.B ? R.F[b.i * ZF].cut : []}), B = BL.filter(b => b.R.layout.some(l => l.length)), out = new Map();
  const wayOf = z => ({rob: way['rob@' + z], rop: way['rop@' + z]}), local = q => ({...q, w: WL[q.w].w, u: q.u + WL[q.w].a});
  const wrap = (b, r, tail = {}, home = false, more = {}, knee) => { const z = b.z.id, bd = bends[b.i], put = p => bd(p).map(b.put), jn = (P, t) => { const a = P[P.length - 1], c = t[0]; return Math.hypot(a[0] - c[0], a[1] - c[1]) > .03 && Math.abs(a[2] - c[2]) > .03 ? [...P, [a[0], a[1], c[2]], ...t] : [...P, ...t]; }, mk = (q, k) => ({...q, ...(knee && q.drop ? {i0: put(q.p).length} : {}), p: q.drop && tail[k] ? q.bond ? jn(put(q.p).slice().reverse(), tail[k]).reverse() : jn(put(q.p), tail[k]) : put(q.p), z}), out = {id: z, home, ...(knee ? {knee, blk: b} : {}), roof: {...r.roof, id: z, home, n: r.dc?.n ?? 0, len: r.dc ? r.dc.sum / (2 * r.dc.n) : 0, ...more}};
    if (r.dc) out.dc = {...r.dc, runs: r.dc.runs.map(q => mk(q, q.c)), best: Object.assign([...put(r.dc.best), ...(tail.dc ?? [])], {L: r.dc.best.L})}; if (r.pe) out.pe = {...r.pe, runs: r.pe.runs.map(q => mk(q, 'pe'))}; return out; };
  // Khối chồng trên sân thượng mà xây sát mép thì đoạn mép đó không cho dây đi xuống được.
  const free = (s, lo, hi) => { let L = [[lo, hi]]; for (const q of BL) if (q.host === s.b) { const B = zBox(q.z), t = [-s.n[1], s.n[0]], P = [[B.x, B.y], [B.x + B.w, B.y + B.d]].map(p => [(p[0] - s.p[0]) * t[0] + (p[1] - s.p[1]) * t[1], (p[0] - s.p[0]) * s.n[0] + (p[1] - s.p[1]) * s.n[1]]); if (Math.max(P[0][1], P[1][1]) < -.35) continue; const a = Math.min(P[0][0], P[1][0]) - .3, c = Math.max(P[0][0], P[1][0]) + .3; L = L.flatMap(([x, y]) => c <= x || a >= y ? [[x, y]] : [[x, a], [c, y]].filter(q => q[1] - q[0] > .5)); } return L; };
  // Các chỗ xuống tường có thể dùng của một khối: S là vị trí trên vòng nhà, [lo, hi] là khoảng được đi trên đoạn tường i.
  const spans = b => { const h = b.host ?? b, L = WL.flatMap((s, i) => { if (s.b !== h) return []; let lo = 0, hi = s.len, e = .6, k = .35; if (b.host) { const t = [-s.n[1], s.n[0]], q = zBox(b.z), P = [[q.x, q.y], [q.x + q.w, q.y + q.d]].map(p => (p[0] - s.p[0]) * t[0] + (p[1] - s.p[1]) * t[1]); lo = Math.max(0, Math.min(...P)); hi = Math.min(s.len, Math.max(...P)); e = .4; if (hi - lo < .8) return []; } else if (s.len < .4) return []; return free(s, lo, hi).map(([lo, hi]) => { const m = (lo + hi) / 2, S = (x, e) => G.start[i] + (x === lo ? Math.min(m, lo + e) : Math.max(m, hi - e)); return {i, lo: S(lo, e), hi: S(hi, e), a: S(lo, k), b: S(hi, k)}; }); }); const c = G.start[0] + G.len[0] / 2; return L.length ? L : [{i: 0, lo: c, hi: c, a: c, b: c}]; };
  const gapS = (a, b) => { const d = (((a - b) % G.P) + G.P) % G.P; return d > G.P / 2 ? d - G.P : d; };
  // Mọi tường còn lại: tới được bằng đoạn men dưới mái. Vị trí nào rơi vào góc nhà thì nhận chỗ gần nhất đủ rộng cho ba dây.
  const all = (b, L) => [...L, ...WL.flatMap((s, i) => { if (s.len < .4) return []; const k = Math.min(L.some(q => q.i === i) ? .35 : .22, s.len / 2); return [{i, a: G.start[i] + k, b: G.start[i] + s.len - k, far: true}]; })];
  const spot = (to, L) => L.map(q => { const x = gapS(to, q.a), w = q.b - q.a, e = gapS(to, q.b); return {i: q.i, far: q.far, ...(x >= 0 && x <= w ? {S: q.a + x, d: 0} : Math.abs(x) < Math.abs(e) ? {S: q.a, d: Math.abs(x)} : {S: q.b, d: Math.abs(e)})}; }).sort((a, b) => a.d - b.d)[0], seg = L => L.map(q => [q.a, q.b]);
  // Đỉnh cao nhất của các thiết bị nằm trên đoạn tường từ Sa tới Sb: đoạn ngang phải đi phía trên. Ba dây rẽ cùng chiều thì xếp lớp theo chiều đi để không cắt nhau.
  const overS = (Sa, Sb) => { const d = gapS(Sb, Sa), a = Math.min(0, d) - HB, w = Math.abs(d) + 2 * HB; return Math.max(topDB, ...D.map(q => { const x = gapS(G.start[q.w] + q.u, Sa + a + w / 2); return Math.abs(x) < (w + q.w3[0]) / 2 ? q.z + q.w3[1] : 0; })); };
  const rank = (d, k) => LN3.filter(q => d > 0 ? px[q] > px[k] : px[q] < px[k]).length * .035;
  // Chỗ xuống chung về tủ DB. Còn nằm trên tường có tủ thì dây nhà có tủ tính như nhà một khối.
  // over2: chỗ xuống đã qua bên kia nóc thì dây xuống từ mái bên đó.
  const Lh = spans(own), Qh = [{i: db.w, a: Math.min(S0, G.start[db.w] + HB), b: Math.max(S0, G.start[db.w] + G.len[db.w] - HB), home: true}, ...all(own, Lh).filter(q => q.i !== db.w)], at0 = way.dcu ? spot(S0 + way.dcu, Qh) : {i: db.w, S: S0}, open = free(WL[db.w], 0, G.len[db.w]).some(([a, b]) => at0.S >= G.start[db.w] + a && at0.S <= G.start[db.w] + b), half = S => S - G.start[db.w] + WL[db.w].a > own.G.len[WL[db.w].w] / 2, over2 = own.R.faces === 2 && !own.G.flat && WL[db.w].w % 2 && half(at0.S) !== half(S0), onDB = at0.i === db.w && (open || !Lh.length) && !over2; let ds = gapS(at0.S, S0);
  const over = overS(S0 + ds, S0), zr = Math.max(over + .16, Math.min(zz - .12, way.dcz ?? over + .22)), zk = Object.fromEntries(LN3.map(k => [k, zr + .07 - rank(-ds, k)])), zh = Math.max(zz + .1, G.H - .35);
  // q: chỗ xuống tường. Nhà có tủ (hm): xuống tới cao độ chung zr. Nhà khác: đi ngang ở cao độ riêng tới chỗ xuống chung.
  const lay = (b, q, off, z0, hm) => {
    const e = q.far ? spot(q.S, spans(b)) : q, i = e.i, h = b.host ?? b, z = hm ? zr + .07 : q.far ? Math.min(z0 ?? zz, zh - .16) : z0 ?? zz, zt = q.far ? zh : z, pt = b.host || b.rot ? zIn(b.z, ...G.wall(i, e.S - G.start[i], 0).slice(0, 2)) : G.wall(i, e.S - G.start[i], 0), lw = b.rot ? (G.side(i) - (b.z.r || 0) + 4) % 4 : i, u = [pt[0], pt[1], b.G.L - pt[0], b.G.W - pt[1]][lw], s = WL[i];
    // Tủ giả: cùng bề ngang tủ DB, đặt đúng chỗ dây xuống, để ba dây giữ thứ tự và khoảng cách như ở tủ thật.
    const pd = {id: 'db', w: lw, u: Math.max(.35, Math.min(b.G.len[lw] - .35, u)), z: (b.host ? .1 : zt + .12) - db.w3[1], w3: db.w3}, tail = {}, x1 = S0 + ds, dz = gapS(x1, q.S), de = gapS(q.S, e.S), knee = {};
    LN3.forEach(k => { const p = px[k], Se = e.S + p, Sx = q.S + p, zi = z - rank(dz, k), hi = zh - rank(de, k), zd = Math.min(zi, zk[k]), end = Math.abs(ds) > .02 ? [G.at(x1 + p, zd, off), ...around(G, x1 + p, S0 + p, zd, off)] : [];
      const run = [...(q.far ? [G.at(Se, hi, off), ...around(G, Se, Sx, hi, off)] : []), ...(hm ? [G.at(Sx, zk[k], off)] : [G.at(Sx, zi, off), ...around(G, Sx, x1 + p, zi, off), G.at(x1 + p, zi, off)]), ...end, G.at(S0 + p, topDB, O)]; let pre = []; if (!hm) knee[k] = {S: Sx, z: zi, off, p: G.at(Sx, zi, off)};
      if (b.host) { const j = LN3.indexOf(k), a = b.put(b.G.wall(lw, pd.u + p, .1, O)), n = s.n, c = G.at(Se, 0, 0), gap = (c[0] - a[0]) * n[0] + (c[1] - a[1]) * n[1]; if (gap > .3) { const lip = h.H + (h.G.leg >= 1.2 ? .9 : .25) + .03, d = .1 + j * .03, zf = h.H + .03; pre = [[a[0], a[1], zf], [c[0] - n[0] * d, c[1] - n[1] * d, zf], [c[0] - n[0] * d, c[1] - n[1] * d, lip], [c[0] + n[0] * O, c[1] + n[1] * O, lip]]; } }
      tail[k] = [...pre, ...run].filter((p, i, l) => !i || dist(p, l[i - 1]) > 1e-4); });
    const end = k => pathLen([b.put(b.G.wall(lw, pd.u + px[k], pd.z + db.w3[1], O)), ...tail[k]]), r = roofWires(b.R, b.G, [], pd, wayOf(b.z.id), {...O2(b), more: [o.more[0] + end('dc'), o.more[1] + end('dcn')]}); return {r, tail, z, knee};
  };
  const main = {home: true, S: S0 + ds, S1: S0, du: ds, dz: zr, dz0: over + .22, Q: seg(Qh), P: G.P, Z: [over + .16, Math.max(over + .16, zz - .12)], onDB};
  for (const b of B) if (b === own) { const w0 = wayOf(b.z.id), w1 = {rob: w0.rob ?? way.rob, rop: w0.rop ?? way.rop}; if (onDB) { const s = WL[db.w], r = roofWires(b.R, b.G, D.filter(q => WL[q.w].b === b).map(local), local(db), {...way, ...w1, dcu: ds}, O2(b)), q = wrap(b, r, {}, true); if (r.roof.du && ds) { ds = main.du = r.roof.du; main.S = S0 + ds; } main.dz = r.roof.dz; main.dz0 = r.roof.dz0; Object.assign(q.roof, main); if (q.dc) q.dc.J = [r.dc.J[0] - s.a, r.dc.J[1]]; if (q.pe) q.pe.up = [r.pe.up[0] - s.a, r.pe.up[1]]; out.set(b, q); }
    else { way = {...way, ['rob@' + b.z.id]: w1.rob, ['rop@' + b.z.id]: w1.rop}; const t = lay(b, at0.i === db.w && !open ? {...at0, far: true} : at0, O, null, true); out.set(b, wrap(b, t.r, t.tail, true, main)); } }
  B.filter(b => b !== own).map(b => ({b, L: spans(b)})).sort((x, y) => Math.min(...x.L.flatMap(q => [arc(q.lo), arc(q.hi)])) - Math.min(...y.L.flatMap(q => [arc(q.lo), arc(q.hi)]))).forEach(({b, L}) => {
    const off = O + .05 * m++, id = b.z.id, top = G.H - .12, ch = !G.dcg?.[id], zLo1 = ch ? Math.max(zLo, G.H - 1.1) : zLo, own0 = ch ? way.dct : way['dcz@' + id] ?? Math.min(zz, zr + .07), hz = own0 == null ? undefined : Math.max(zLo1, Math.min(top, own0)), key = 'dcu@' + id; let best = null;
    // Trên mỗi đoạn tường thử chỗ gần tủ nhất, hai đầu và giữa. Hơn kém nhau không đáng kể thì lấy chỗ gần tủ DB.
    for (const q of L) { const near = gapS(S0, q.lo) >= 0 && gapS(q.hi, S0) >= 0 ? S0 : arc(q.lo) < arc(q.hi) ? q.lo : q.hi; for (const S of new Set([near, q.lo, (q.lo + q.hi) / 2, q.hi])) { const t = lay(b, {i: q.i, S}, off, hz), c = (t.r.dc?.sum ?? 0) / Math.max(1, 2 * (t.r.dc?.n ?? 1)) + arc(S) * .02; if (!best || c < best.c - .05) best = {c, S, i: q.i, t}; } }
    const S1 = best.S, Q = ch ? L : all(b, L), c = way[key] ? spot(S1 + way[key], Q) : best, lo = hz == null ? 0 : overS(c.S, S0 + ds) + .1, z0 = hz == null ? undefined : Math.min(top, Math.max(hz, lo)); if (c !== best || z0 !== hz) best = {...best, ...c, t: lay(b, c, off, z0)};
    out.set(b, wrap(b, best.t.r, best.t.tail, false, {S: best.S, S1, du: gapS(best.S, S1), ch, dz: best.t.z, dz0: ch ? zz : Math.max(zLo, Math.min(zz, zr + .07)), Q: seg(Q), P: G.P, Z: [Math.max(zLo1, lo), top]}, ch && best.t.knee));
  });
  return Object.assign(B.map(b => out.get(b)), {main});
}
// Nhà một khối: chỗ xuống còn trên tường có tủ DB thì tính thẳng, vòng sang tường khác thì đi như nhà có tủ của công trình nhiều nhà.
function allWires(R, G, D, db, way, o) {
  if (G.B) return zoneWires(R, G, D, db, way, o); const HB = Math.abs(o.h) + .12, S0 = G.start[db.w] + db.u, k = .35, Q = G.len.map((n, w) => w === db.w ? [Math.min(S0, G.start[w] + HB), Math.max(S0, G.start[w] + n - HB)] : [G.start[w] + k, G.start[w] + n - k]);
  if (way.dcu) { const L = zoneWires(R, G, D, db, way, o); if (!L.main.onDB) return Object.assign(L.map(({id, ...q}) => ({...q, id: null, roof: {...q.roof, id: undefined}})), {main: L.main}); way = {...way, dcu: L.main.du}; }
  const r = roofWires(R, G, D, db, way, o); return Object.assign([{...r, id: null}], {main: {...r.roof, home: true, Q, P: G.P}});
}
// Dây từ mái về tủ DB: tủ trên vách thì nối thêm đoạn trong vách, có hộp gen thì đi trong hộp gen.
function homeWires(R, G, D, db, way, o) { const L = onV(G, db.w) ? vachWires(R, G, D, db, way, o, allWires) : allWires(R, G, D, db, way, o), k = G.truc?.k; if (k === 'gen') return trucWires(R, G, D, db, {truc: G.truc}, L, o, way);
  if (k === 'ong' && L.main && L.some(q => q.home || !G.B)) { const r = L.find(q => q.home) ?? L[0], z1 = r.dc?.J?.[1] ?? r.pe?.up?.[1]; if (z1) L.truc = {ong: 1, S: L.main.S, z0: L.main.dz, z1: z1 - .05}; } return L; }
// Mỗi tuyến: pts là đường chính để ghi nhãn, runs là mọi sợi được vẽ [{p: các điểm, c: màu}].
// way: những gì người dùng đã dời. z: cao độ máng AC, dcu: chỗ dây DC xuống mái lệch ngang so với tủ DB, dcz: cao độ đoạn ngang, pe: chỗ xuống cọc tiếp địa, turn: máng đi vòng phía bên kia, inn: dây trong cụm võng xuống thêm, bz: dây pin lên xuống, svz và svh: dây nguồn điện lực đoạn thấp và móc treo, rob và rop: riêng phần dây DC và PE trên mái, dọc theo làn và ngang ra mép, px và py: trụ điện lệch khỏi chỗ tự động.
function routes(R, G, D, way = {}) {
  const by = id => D.find(q => q.id === id), S = q => G.start[q.w] + q.u, top = q => q.z + q.w3[1], out = [], db = by('db'), main = by('main'), prio = by('prio'), meter = by('meter'), inv = D.filter(q => q.kind === 'inv'), bess = D.filter(q => q.kind === 'bess'), O = .06;
  const add = (id, tag, name, code, spec, runs, o = {}) => { const pts = o.pts ?? runs[0].p; out.push({id, tag, name, code, spec, runs, pts, len: o.len ?? pathLen(pts), ...o}); };
  const sg = inv[0].w === db.w && inv[0].u < db.u ? -1 : 1, h = db.w3[0] / 2 * sg, arc = q => { if (G.V) return q.w === db.w ? Math.abs(q.u - db.u) : 50 + Math.abs(wrapS(outS(G, q) - outS(G, db), G.P)); const d = (((S(q) - S(db)) % G.P) + G.P) % G.P; return Math.min(d, G.P - d); }, near = prio && arc(prio) < arc(main), low0 = Math.max(top(main), prio ? top(prio) : 0), down = db.z - .45 > low0 + .4,
    X = {pvp: h * .86, pvn: h * .72, gi: h * .52, bi: h * .36, ...(down ? {ct: h * .12, bo: -h * .35, go: -h * .8} : {...(near ? {go: -h * .05, bo: -h * .55} : {bo: -h * .05, go: -h * .55}), ct: -h - .05 * sg})};   // vị trí cổng trên tủ DB
  const ih = q => q.w3[0] / 2 * sg, Y = {pvp: -.82, pvn: -.66, g: -.38, b: -.16, ct: .06, bp: .4, bn: .56, pe: .84};                                      // vị trí cổng dưới đáy inverter
  const inn = Math.max(-.03, Math.min(way.inn ?? 0, Math.max(0, Math.min(db.z, ...inv.map(q => q.z)) - .26)));
  const U = (q, y, x, d, z0 = db.z) => { const z = Math.max(.02, Math.min(q.z, z0) - d - inn), a = S(q) + y * ih(q); return [G.at(a, q.z, O), ...around(G, a, S(db) + x, z, O)]; };
  const toDB = (q, y, x, d) => [...U(q, y, x, d), G.at(S(db) + x, db.z, O)];
  // Tủ tổng thấp hơn tủ DB thì dây ra ở đáy tủ rồi đi xuống, ngang tầm thì ra ở đỉnh tủ. Xếp thứ tự để GRID và Backup không cắt nhau.
  const cap = z => Math.min(G.H - .04, z), b0 = down ? low0 + .2 : Math.max(top(db), low0) + .14, base = way.z == null ? b0 : Math.max(down ? low0 + .1 : b0 - .06, Math.min(down ? db.z - .34 : G.H - .3, way.z)), Z = down ? {c: base, b: base + .11, g: base + .22} : near ? {c: base, b: base + .11, g: base + .22} : {c: base, g: base + .11, b: base + .22}, y0 = down ? db.z : top(db);
  const field = (x, to, tx, z) => [G.at(S(db) + x, y0, O), ...around(G, S(db) + x, S(to) + tx, cap(z), O, way.turn), G.at(S(to) + tx, top(to), O)], mh = main.w3[0] / 2;
  add('grid', 'grid', 'Cáp AC GRID', `Cable-AC-Cu-${R.run}C`, `${R.grid.runs > 1 ? R.grid.runs + ' tuyến × ' : ''}${R.run} × ${R.grid.s} mm²`, [{p: field(X.go, main, -mh * .3, Z.g), c: 'grid'}], {tray: true});
  if (prio) add('back', 'back', 'Cáp AC Backup', `Cable-AC-Cu-${R.run}C`, `${R.back.runs > 1 ? R.back.runs + ' tuyến × ' : ''}${R.run} × ${R.back.s} mm²`, [{p: field(X.bo, prio, 0, Z.b), c: 'back'}], {tray: true});
  { const q = inv[0], u = U(q, Y.ct, X.ct, .22), e = S(main) + mh * .5; add('ct', 'ct', 'Cáp CT', 'CB-SIG-CT-7C25', 'kẹp ở dây nguồn phía lưới, tín hiệu về inverter', [{p: [...u, ...around(G, S(db) + X.ct, e, cap(Z.c), O, way.turn), G.at(e, top(main), O)], c: 'ct'}]); }
  // Dây ngắn trong cụm inverter: ra đáy inverter, vào đáy tủ DB. Không cộng vào khối lượng tuyến.
  let bz = 0; const inner = (id, tag, name, runs) => add(id, tag, name, '', 'dây trong cụm', runs, {inner: true, way: {inn, bz}});
  inner('acg', 'grid', 'Dây AC GRID từ inverter tới tủ DB', inv.map(q => ({p: toDB(q, Y.g, X.gi, .13), c: 'grid'})));
  if (prio) inner('acb', 'back', 'Dây AC Backup từ inverter tới tủ DB', inv.map(q => ({p: toDB(q, Y.b, X.bi, .17), c: 'back'})));
  if (R.n) inner('dci', 'dc', 'Dây DC từ tủ DB tới inverter', inv.flatMap(q => [{p: toDB(q, Y.pvp, X.pvp, .05), c: 'dc'}, {p: toDB(q, Y.pvn, X.pvn, .085), c: 'dcn'}]));
  if (bess.length) {
    const b0 = bess[0], up0 = top(b0) + .1 < inv[0].z; bz = Math.max(up0 ? Math.min(0, top(b0) + .09 - inv[0].z + .26) : .32 - inv[0].z, Math.min(.18, way.bz ?? 0));
    const lay = (q, y, bx, d) => { const a = S(inv[0]) + y * ih(inv[0]), b = S(q) + bx, t = top(q), up = t + .1 < inv[0].z, z = up ? Math.max(t + .05, inv[0].z - .26 - d + bz) : Math.max(.02, Math.min(inv[0].z, G.H) - .26 - d + bz); return t + .1 < inv[0].z ? [G.at(a, inv[0].z, O), ...around(G, a, b, z, O), G.at(b, t, O)] : [G.at(a, inv[0].z, O), ...around(G, a, S(q) - q.w3[0] / 2 - .06 - d, z, O), ...around(G, S(q) - q.w3[0] / 2 - .06 - d, S(q) - q.w3[0] / 2, q.z + q.w3[1] * .6 + d, O)]; };
    inner('bat', 'bess', 'Dây lực pin lưu trữ, cực dương và âm', bess.flatMap(q => [{p: lay(q, Y.bp, .05, 0), c: 'dc'}, {p: lay(q, Y.bn, .09, .03), c: 'dcn'}])); inner('bms', 'ct', 'Dây truyền thông BMS', [{p: lay(bess[0], Y.ct + .14, -.04, -.03), c: 'ct'}]);
  }
  // Lên mái. Nhà một khối thì một lần. Nhà kết hợp thì từng Zone tự gom dây của mình rồi đi về cùng một tủ DB.
  const more = [Y.pvp, Y.pvn].map((y, j) => db.w3[1] + pathLen(toDB(inv[0], y, j ? X.pvn : X.pvp, .05))), RW = homeWires(R, G, D, db, way, {sg, h, X, more, over: Math.max(top(db), down ? 0 : Math.max(Z.g, Z.b) - .1)}), dcs = RW.filter(q => q.dc), pes = RW.filter(q => q.pe), home = RW.find(q => q.home) ?? RW[0], roofs = G.B ? {roofs: Object.fromEntries(RW.map(q => [q.id, q.roof]))} : {};
  if (dcs.length) { const n = dcs.reduce((t, q) => t + q.dc.n, 0), sum = dcs.reduce((t, q) => t + q.dc.sum, 0), best = dcs.map(q => q.dc.best).sort((a, b) => b.L - a.L)[0];
    add('dc', 'dc', 'Cáp DC', `Cable-DC-Red${R.dcw.s}mm2, Cable-DC-Black${R.dcw.s}mm2`, `${n} chuỗi × 2 dây × ${R.dcw.s} mm²`, dcs.flatMap(q => q.dc.runs), {pts: best, len: sum / (2 * n), wires: 2 * n, J: (home?.dc ?? dcs[0].dc).J, roof: home?.roof, drop: RW.main, truc: RW.truc, ...roofs}); }
  // Tiếp địa: từ tủ DB đi cặp cáp DC lên mái, nối vào từng thanh rail; thiết bị gom về một dây xuống cọc.
  { const runs = pes.flatMap(q => q.pe.runs), W = db.w;
    const C = [db, ...inv, ...bess], own = C.filter(q => q.w === W), vq = G.V, vs = vq && (vq.k === 'hoc' ? vq.u0 + vq.len + .25 : vq.u - vq.f * .35), s = vq ? G.start[vq.w] + Math.max(.06, Math.min(G.len[vq.w] - .06, way.pe ?? vs)) : G.start[W] + Math.max(.06, Math.min(G.len[W] - .06, way.pe ?? Math.max(...own.map(q => q.u + q.w3[0] / 2)) + .16)), tap = q => q.kind === 'bess' ? top(q) + .04 : Math.max(.02, q.z - .3);
    runs.push({p: [G.at(s, Math.max(...C.map(tap)), O), G.at(s, -.1, O)], c: 'pe'});
    for (const q of C) { const x = S(q) + (q === db ? h * .95 : q.kind === 'inv' ? Y.pe * ih(q) : q.w3[0] * .42 * sg), z = tap(q); runs.push({p: [G.at(x, q.kind === 'bess' ? top(q) : q.z, O), ...around(G, x, s, z, O)], c: 'pe'}); }
    add('pe', 'pe', 'Dây tiếp địa', '', 'đi cặp cáp DC lên khung rail, thiết bị về cọc tiếp địa', runs, {up: (home?.pe ?? pes[0]?.pe)?.up, rod: s - G.start[vq ? vq.w : W], roof: home?.roof, drop: RW.main, ...roofs}); }
  // Phía điện lực: trụ điện, dây tới tường có công tơ, thả thẳng xuống công tơ rồi vào tủ tổng.
  if (meter) { const bot = Math.min(main.z, meter.z), z0 = Math.max(.1, bot - .16), z = Math.max(.08, Math.min(Math.max(z0, bot - .06), z0 + (way.svz ?? 0))), a = S(main), b = S(meter), u0 = Math.min(G.H - .25, Math.max(3.1, top(meter) + .4)), up = way.svh ? Math.max(Math.min(u0, top(meter) + .25), Math.min(G.H - .12, u0 + way.svh)) : u0, p0 = poleAt(G, meter), [px, py] = poleAt(G, meter, [way.px ?? 0, way.py ?? 0]), A = [px, py, 5.96], B = G.at(b, up, .13), n = 10;
    const air = Array.from({length: n + 1}, (_, i) => { const t = i / n; return A.map((q, k) => q + (B[k] - q) * t - (k === 2 ? 4 * .22 * t * (1 - t) : 0)); });
    add('svc', 'luoi', 'Dây nguồn điện lực', '', 'từ lưới qua công tơ tới tủ tổng', [{p: [G.at(a, main.z, O), ...around(G, a, b, z, O), G.at(b, meter.z, O)], c: 'luoi'}, {p: [...air, G.at(b, top(meter) + .1, .13), G.at(b, top(meter), .09)], c: 'luoi'}], {pole: [px, py], hook: [b, up], way: {svz: z - z0, svh: up - u0, px: px - p0[0], py: py - p0[1]}}); }
  return out;
}
// Chiều dài đo trên mô hình, làm tròn lên nửa mét. Cáp DC lấy trung bình mọi dây, tính từ đầu chuỗi tới inverter.
// Chiều dài dây luôn đo trên mô hình. Chỉ khi người dùng tự gõ chiều dài thì theo số đã gõ.
const useV = (V, D) => V?.use ?? !['dPV', 'dGrid', 'dBack', 'dCT'].some(k => D?.[k] != null);
function measure(R, V) {
  const G = geom(R), T = routes(R, G, devices(R, V, G), V.way), up5 = x => Math.max(.5, Math.ceil(x * 2 - 1e-6) / 2), L = id => T.find(t => t.id === id)?.len;
  // Dây liên kết khung: đoạn từ tủ DB lên mái và trục nối các hàng rail, không gồm dây thiết bị.
  const pe = T.find(t => t.id === 'pe'), dPE = pe ? pe.runs.filter(r => r.bond).reduce((t, r) => t + pathLen(r.p), 0) : 0;
  const o = {dPE, dPV: up5(L('dc') ?? 0), dGrid: up5(L('grid')), dCT: up5(L('ct'))};
  return {...o, dBack: L('back') ? up5(L('back')) : o.dGrid};
}
// Dời một tuyến: du dọc tường, dz lên xuống, tính từ giá trị lúc bắt đầu kéo (w0). low: nắm phần dây sát đất.
const WAYS = {grid: 'Kéo lên xuống để đổi cao độ máng. GRID, Backup và CT đi cùng nhau.', dc: 'Kéo đoạn trên tường đi đâu cũng được: ngang, lên xuống, vòng qua góc, sang tường nhà khác. Kéo đoạn trên mái thì chỉ đoạn trên mái chạy. Dây PE đi cặp theo.', pe: 'Kéo đoạn trên mái hoặc trên tường để dời đoạn đó cùng cáp DC. Kéo phần sát đất để dời chỗ đóng cọc.', rail: 'Kéo dọc theo dốc để đổi khoảng cách hai rail.'};
WAYS.back = WAYS.ct = WAYS.grid;
WAYS.acg = WAYS.acb = WAYS.dci = 'Kéo lên xuống để đổi độ võng của dây trong cụm inverter. Hai đầu dây luôn dính vào inverter và tủ DB, muốn dời ngang thì dời thiết bị.';
WAYS.bat = WAYS.bms = 'Kéo lên xuống để đổi cao độ dây pin. Hai đầu dây luôn dính vào pin và inverter.';
WAYS.svc = 'Kéo đoạn trên để đổi cao độ móc treo, kéo đoạn dưới công tơ để đổi cao độ dây vào tủ tổng.';
WAYS.tru = 'Kéo trên mặt đất để dời trụ, dây nguồn đi theo. Dời công tơ thì trụ đi cùng.';
const wayKeys = id => ({dc: ['dcu', 'dcz', 'rob', 'rop', 'dct'], pe: ['pe', 'dcu', 'dcz', 'rob', 'rop', 'dct'], acg: ['inn'], acb: ['inn'], dci: ['inn'], bat: ['bz'], bms: ['bz'], svc: ['svz', 'svh'], tru: ['px', 'py']})[id] ?? ['z', 'turn'];
function wayStart(R, V, D, T) { const w = V.way ?? {}, G = geom(R), db = D[0], t = T.find(q => q.id === 'grid'), hz = t && t.pts.length > 2 ? t.pts[1][2] : db.z, pe = T.find(q => q.id === 'pe'); return {z: w.z ?? hz - (hz > db.z + db.w3[1] ? .11 : .22), pe: pe?.rod ?? 0, dir: 1, inn: 0, bz: 0, svz: 0, svh: 0, px: 0, py: 0, ...T.find(q => q.id === 'bat' || q.id === 'acg')?.way, ...(T.find(q => q.id === 'bat') ? {bz: T.find(q => q.id === 'bat').way.bz} : {}), ...T.find(q => q.id === 'svc')?.way}; }
// Dời chỗ dây xuống tường và cao độ đoạn ngang. z: nhà nào, bỏ trống là chỗ xuống chung về tủ DB. du đi dọc vòng nhà nên qua được góc tường và sang nhà bên cạnh.
// step: bấm mũi tên từng nấc, gặp góc nhà thì bước hẳn qua góc. Gần cao độ chung hoặc cao độ của nhà khác thì tự nhập vào cho gọn.
function wayHouse(t, z, du, dz, step) {
  const f0 = z && t.roofs?.[z], f = f0 && !f0.home ? f0 : t.drop, k = f === f0 ? '@' + z : '', o = {}, r = x => +x.toFixed(3); if (!f) return o;
  const gap = (a, b) => { const d = (((a - b) % f.P) + f.P) % f.P; return d > f.P / 2 ? d - f.P : d; };
  if (du) { let S = f.S + du; if (step && !f.Q.some(([a, b]) => gap(S, a) >= -1e-6 && gap(b, S) >= -1e-6)) { const g = Math.sign(du), e = f.Q.flat().map(q => gap(q, S) * g).filter(q => q > 0); if (e.length) S += g * Math.min(...e); } const x = gap(S, f.S1); o['dcu' + k] = Math.abs(x) < (step ? .05 : .08) ? 0 : r(x); }
  if (dz) { const x = Math.max(f.Z[0], Math.min(f.Z[1], f.dz + dz)), kz = f.ch ? 'dct' : 'dcz' + k, near = [f.dz0, ...(k && !f.ch ? Object.values(t.roofs).filter(q => q.id !== z && !q.home).map(q => q.dz) : [])].find(q => Math.abs(q - x) < .08 && Math.abs(q - f.dz) > .01); o[kz] = r(near ?? x); } return o;
}
const HOUSEK = ['dcu', 'dcz', 'rob', 'rop'];
// Dời riêng phần dây trên mái: da dọc theo làn, dp ngang ra phía mép mái.
const wayRoof = (s, da, dp) => { const r = x => Math.abs(x) < .08 ? 0 : +x.toFixed(3); return {rob: r(s.rob + da), rop: r(s.rop + dp)}; };
function wayMove(id, s, du, dz, low) { const r = x => +x.toFixed(3), k = wayKeys(id)[0]; if (id === 'tru') return {px: r(s.px + du), py: r(s.py + dz)}; if (id === 'svc') return low ? {svz: r(s.svz + dz)} : {svh: r(s.svh + dz)}; if (k === 'inn') return {inn: r(s.inn - dz)}; if (k === 'bz') return {bz: r(s.bz + dz)}; return id === 'pe' ? {pe: r(s.pe + du)} : {z: r(s.z + dz)}; }
// Một nấc bấm mũi tên hoặc nút dời cho tuyến đang chọn.
const wayStep = (T, id, z, s, du, dz) => { const t = T.find(q => q.id === id); return id === 'dc' || id === 'pe' && z ? wayHouse(t, z, du, dz, true) : wayMove(id, s, du, dz); };
const panelSig = R => [R.n, R.len, R.s.toFixed(3), R.panel.name, R.f.dir, R.roofT, R.faces, R.edge, R.leg, ...(R.strs?.length ? ['tu-khai'] : [R.sizes])].slice(R.strs?.length ? 1 : 0).join('|');
// Tên của từng tấm để nhớ chỗ đã kéo. Chuỗi tự khai báo mang tên riêng, nên thêm bớt chuỗi khác thì chỗ cũ vẫn giữ.
const pvKey = (q, f, i) => q.k ?? f + '-' + i;
// skip: các tấm đang đi cùng nhau, không tính là vướng.
function panelOK(R, f, i, u, v, skip = new Set([i])) { const p = R.layout[f][i], e = 1.5e-3, q = fa(R, f); return u >= R.edge - e && v >= R.edge - e && u + p.w <= q.len - R.edge + e && v + p.h <= q.s - R.edge + e && !overObs({u, v, w: p.w, h: p.h}, obsOf(R), f, .05) && !R.layout[f].some((q, j) => !skip.has(j) && u < q.u + q.w - e && q.u < u + p.w - e && v < q.v + q.h - e && q.v < v + p.h - e); }
const groupOK = (R, f, ids, du, dv) => { const S = new Set(ids); return ids.every(i => panelOK(R, f, i, R.layout[f][i].u + du, R.layout[f][i].v + dv, S)); };
// Hút về cạnh tấm bên hoặc mép mái, giữ khe 20 mm. Trả về độ dời của cả nhóm.
function groupSnap(R, f, ids, du, dv) {
  const Q = fa(R, f), L = R.layout[f], mine = new Set(ids), G = ids.map(i => L[i]), u0 = Math.min(...G.map(q => q.u)), u1 = Math.max(...G.map(q => q.u + q.w)), v0 = Math.min(...G.map(q => q.v)), v1 = Math.max(...G.map(q => q.v + q.h)), w = u1 - u0, h = v1 - v0, us = [R.edge, Q.len - R.edge - w], vs = [R.edge, Q.s - R.edge - h];
  L.forEach((q, j) => { if (mine.has(j)) return; us.push(q.u, q.u + q.w - w, q.u + q.w + GAP, q.u - w - GAP); vs.push(q.v, q.v + q.h + Q.f.rg, q.v - h - Q.f.rg); if (Q.f.ct) { us.push(q.u + q.w + Q.f.cg, q.u - w - Q.f.cg); vs.push(q.v + q.h + GAP, q.v - h - GAP); } });
  const near = (x, l) => l.reduce((b, y) => Math.abs(y - x) < Math.abs(b - x) ? y : b, Infinity), a = near(u0 + du, us), b = near(v0 + dv, vs); return [Math.abs(a - u0 - du) < .18 ? a - u0 : du, Math.abs(b - v0 - dv) < .18 ? b - v0 : dv];
}
// Phần đang chọn nằm trên mặt mái khác của cùng một mái: kéo dọc nóc thì đi theo.
const mates = (R, f, on) => R.layout.flatMap((l, g) => { if (g === f || Math.floor(g / 4) !== Math.floor(f / 4)) return []; const ids = l.flatMap((q, i) => on.has(q.id) ? [i] : []); return ids.length ? [[g, ids]] : []; });
// Kéo một nhóm tấm đi (du, dv): hút vào hàng trước, vướng thì đi tự do, tới mép thì dừng ở mép và trượt theo mép.
// more: các mặt mái đi theo, chỉ chạy dọc nóc. Trả về danh sách tấm đã đổi chỗ, hoặc null nếu không đặt được.
function dragPV(R, f, ids, du, dv, more = []) {
  const all = [[f, ids], ...more], lim = (g, l, k, z, max) => { const q = l.map(i => R.layout[g][i]); return [R.edge - Math.min(...q.map(p => p[k])), max - R.edge - Math.max(...q.map(p => p[k] + p[z]))]; }, in2 = (x, [a, b]) => a > b ? x : Math.max(a, Math.min(b, x));
  const go = (a, b) => all.every(([g, l], n) => groupOK(R, g, l, a, n ? 0 : b)) ? all.flatMap(([g, l], n) => l.map(i => R.layout[g][i] = {...R.layout[g][i], u: +(R.layout[g][i].u + a).toFixed(3), v: +(R.layout[g][i].v + (n ? 0 : b)).toFixed(3)})) : null;
  const Q = fa(R, f), a = all.reduce((x, [g, l]) => in2(x, lim(g, l, 'u', 'w', fa(R, g).len)), du), b = in2(dv, lim(f, ids, 'v', 'h', Q.s)), [sa, sb] = groupSnap(R, f, ids, a, b);
  for (const [x, y] of [groupSnap(R, f, ids, du, dv), [du, dv], [sa, sb], [a, b], [sa, 0], [0, sb]]) { const L = (x || y || !du && !dv || a !== du || b !== dv) && go(x, y); if (L) return L; } return null;
}
// Áp vị trí đã kéo của các bản lưu cũ, trước khi có danh sách đối tượng. Đặt hết rồi mới kiểm chồng nhau, vì hai chuỗi có thể đổi chỗ cho nhau.
// Chuỗi mới khai báo mà bị chuỗi đã kéo chiếm chỗ thì tự tìm chỗ trống gần nhất.
function movePanels(R, V) {
  if (V.psig !== panelSig(R) || !V.panels) { if (!R.strs?.length || !R.obs?.length) return R; V = {...V, panels: {}}; } const old = R.layout.map(l => l.map(q => ({...q}))), moved = new Set(); R.layout = old.map(l => l.map(q => ({...q})));
  R.layout.forEach((l, f) => l.forEach((q, i) => { const at = V.panels[pvKey(q, f, i)]; if (at) { [q.u, q.v] = at; moved.add(q); } })); if (!moved.size && !R.obs?.length) return R;
  const bad = () => R.layout.some((l, f) => l.some((q, i) => !panelOK(R, f, i, q.u, q.v)));
  if (R.strs?.length && bad()) for (const {f, ids} of stringsOf(R)) { const l = R.layout[f]; if (ids.some(i => moved.has(l[i])) || groupOK(R, f, ids, 0, 0)) continue; let b = null;
    const u0 = Math.min(...ids.map(i => l[i].u)), v0 = Math.min(...ids.map(i => l[i].v)); for (let v = R.edge; v < R.s; v += .1) for (let u = R.edge; u < R.len; u += .1) { const du = u - u0, dv = v - v0, d = Math.hypot(du, dv); if ((!b || d < b[2]) && groupOK(R, f, ids, du, dv)) b = [du, dv, d]; }
    if (b) for (const i of ids) { l[i].u += b[0]; l[i].v += b[1]; } }
  if (moved.size && bad()) R.layout = old; return R;
}
if (typeof module !== 'undefined') module.exports = {dist, obsShape, FRA, FRW, lenOf, frameKg, BLOCK, LEG, rackSize, CABINETS, cabList, roofWires, zoneWires, WALLS, CATALOG, geom, frameOf, stringsOf, poleAt, devices, routes, measure, around, clampDev, hits, panelOK, groupOK, groupSnap, mates, dragPV, movePanels, panelSig, pvKey, pathLen, wayStart, wayMove, wayRoof, wayHouse, wayStep, HOUSEK, wayKeys, WAYS};

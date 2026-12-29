// Nhà kết hợp: nhà ghép từ nhiều Zone. Mỗi Zone là một khối chữ nhật có đúng một mái: tôn, ngói, bằng hoặc khung thép.
// Zone nằm trên mặt đất phải kề nhau, hoặc chồng lên mái bằng của Zone khác. Zone 0 là cả căn nhà, không cần khai.
// Chỉ có số, không vẽ. zs = [{id, name, roofT, len dọc nóc, w sâu, faces, floors, floorH, pitch, leg, tilt, ra, rb, max, x, y góc trái trước, r số lần xoay 90 độ, on Zone đỡ bên dưới}]
'use strict';
const HUONG0 = 'D';      // chưa khai hướng thì coi mặt trước nhìn hướng Đông
const ZF = 4, ZSUN = {N: 180, DN: 135, D: 90, DB: 45, B: 0, TB: 315, T: 270, TN: 225}, z2 = x => +(+x).toFixed(2);     // ZF: mỗi Zone giữ sẵn 4 số mặt mái
const zFaces = z => flatRoof(z.roofT) ? 1 : z.faces === 1 ? 1 : 2, zPitch = z => z.roofT === 'bt' ? 0 : z.pitch ?? ROOFS[z.roofT].pitch, zTilt = z => z.roofT === 'bt' ? tiltOf(z.tilt) : zPitch(z), zSlope = z => z.w / zFaces(z) / Math.cos(zPitch(z) * Math.PI / 180);
const zBox = z => ({x: z.x ?? 0, y: z.y ?? 0, w: z.r % 2 ? z.w : z.len, d: z.r % 2 ? z.len : z.w});
// Đổi điểm trong khối (a dọc nóc, b vào trong) ra tọa độ nhà, và ngược lại. r = 1 là xoay ngược chiều kim đồng hồ khi nhìn từ trên.
const zOut = (z, a, b) => { const X = z.x ?? 0, Y = z.y ?? 0; return [[X + a, Y + b], [X + z.w - b, Y + a], [X + z.len - a, Y + z.w - b], [X + b, Y + z.len - a]][z.r || 0]; };
const zIn = (z, x, y) => { const a = x - (z.x ?? 0), b = y - (z.y ?? 0); return [[a, b], [b, z.w - a], [z.len - a, z.w - b], [z.len - b, a]][z.r || 0]; };
const zTurn = (z, v) => [[v[0], v[1]], [-v[1], v[0]], [-v[0], -v[1]], [v[1], -v[0]]][z.r || 0];
const zArea = zs => z2(zs.reduce((t, z) => t + z.len * z.w / Math.cos(zPitch(z) * Math.PI / 180), 0));

// Màu mái của Zone: người dùng chọn, chưa chọn thì theo loại mái.
const ROOFCOL = {ton: 'xam', ngoi: 'do', bt: 'kem', khung: 'kem'}, zCol = z => z.col ?? ROOFCOL[z.roofT], zText = z => `${ROOFS[z.roofT].name}, ${String(z.len).replace('.', ',')} × ${String(z.w).replace('.', ',')} m`;

// ---------- Xếp chỗ các Zone ----------
const cross1 = (a0, a1, b0, b1) => Math.min(a1, b1) - Math.max(a0, b0), lap2 = (a, b, e = .005) => cross1(a.x, a.x + a.w, b.x, b.x + b.w) > e && cross1(a.y, a.y + a.d, b.y, b.y + b.d) > e;
// Hai khối kề nhau khi chung một đoạn cạnh ít nhất nửa mét.
const joined = (a, b) => { const x = cross1(a.x, a.x + a.w, b.x, b.x + b.w), y = cross1(a.y, a.y + a.d, b.y, b.y + b.d), m = Math.min(.5, a.w, a.d, b.w, b.d) - 1e-6; return Math.abs(x) < .005 && y >= m || Math.abs(y) < .005 && x >= m; };
// Chỗ hợp lệ gần nhất cho khối q giữa các khối đã đứng yên L. Ưu tiên chỗ thẳng cạnh với khối bên.
function zNear(q, L, inside, need) {
  const xs = [[q.x, 0]], ys = [[q.y, 0]]; for (const p of inside ? [inside, ...L] : L) { for (const v of inside === p ? [p.x, p.x + p.w - q.w] : [p.x, p.x + p.w - q.w, p.x + p.w, p.x - q.w]) xs.push([v, 1]); for (const v of inside === p ? [p.y, p.y + p.d - q.d] : [p.y, p.y + p.d - q.d, p.y + p.d, p.y - q.d]) ys.push([v, 1]); }
  if (!inside) for (const p of L) { xs.push([Math.max(p.x + .5 - q.w, Math.min(p.x + p.w - .5, q.x)), 0]); ys.push([Math.max(p.y + .5 - q.d, Math.min(p.y + p.d - .5, q.y)), 0]); }
  let best = null; for (const [x, a] of xs) for (const [y, b] of ys) { const t = {...q, x, y}; if (L.some(p => lap2(t, p)) || (inside ? x < inside.x - 1e-6 || y < inside.y - 1e-6 || x + q.w > inside.x + inside.w + 1e-6 || y + q.d > inside.y + inside.d + 1e-6 : L.length && !(need ?? [L]).every(g => g.some(p => joined(t, p))))) continue; const c = Math.hypot(x - q.x, y - q.y) - (a && Math.abs(x - q.x) < .6 ? .45 : 0) - (b && Math.abs(y - q.y) < .6 ? .45 : 0); if (!best || c < best.c - 1e-9) best = {c, x, y}; }
  return best;
}
const canHold = (zs, id) => zs.find(z => z.id === id && z.roofT === 'bt' && !z.on);
// Sắp lại sau mỗi lần sửa: Zone chưa có chỗ thì đặt kề bên phải Zone trước, Zone đang kéo (id) thì xét sau cùng nên Zone khác đứng yên.
// Trả về danh sách mới và độ dời gốc tọa độ, để nhà không nhảy chỗ trên bản đồ.
// Thứ tự lan từ Zone đầu ra các Zone chạm nhau, và các cụm rời nhau.
const zTouch = L => { const left = [...L], out = []; while (left.length) { const g = [left.shift()]; for (const a of g) for (let i = 0; i < left.length; i++) { const p = zBox(a), q = zBox(left[i]); if (joined(p, q) || lap2(p, q)) g.push(...left.splice(i--, 1)); } out.push(g); } return out; };
function zArrange(zs0, id, ord) {
  const zs = zs0.map(z => ({...z, r: ((z.r || 0) % 4 + 4) % 4, len: Math.max(2, z2(z.len)), w: Math.max(2, z2(z.w)), faces: zFaces(z)}));
  for (const z of zs) if (z.on && !(z.on !== z.id && canHold(zs, z.on))) { delete z.on; delete z.x; }
  if (zs.every(z => z.on)) delete zs[0].on;
  const rel = new Map(zs.flatMap(z => { const h = z.on && z.x != null && zs.find(q => q.id === z.on); return h && h.x != null ? [[z, [z.x - h.x, z.y - h.y]]] : []; }));
  const G = zs.filter(z => !z.on), fixed = [], me = G.find(z => z.id === id), has = G.filter(z => z.x != null && z !== me), sets = zTouch(has), at0 = ord ? has.sort((a, b) => ord.indexOf(a.id) - ord.indexOf(b.id)) : sets.flat();
  // Zone đang kéo là chỗ nối các Zone khác: giữ nó làm chỗ nối, trừ khi kéo hẳn ra xa.
  const mid = me?.x != null && sets.length > 1 ? zNear(zBox(me), has.map(zBox), null, sets.map(g => g.map(zBox))) : null, stay = mid && Math.hypot(mid.x - me.x, mid.y - me.y) < 2; if (stay) { me.x = mid.x; me.y = mid.y; fixed.push(...has, me); }
  const order = [...at0, ...G.filter(z => z.x == null && z !== me), ...(me ? [me] : [])].filter(z => !fixed.includes(z));
  for (const z of order) {
    if (z.x == null) { const p = fixed[fixed.length - 1]; if (p) { const b = zBox(p); z.x = b.x + b.w; z.y = b.y; } else z.x = z.y = 0; }
    const b = zBox(z), at = fixed.length ? zNear(b, fixed.map(zBox)) ?? {x: Math.max(...fixed.map(p => zBox(p).x + zBox(p).w)), y: 0} : b; z.x = at.x; z.y = at.y; fixed.push(z);
  }
  for (const [z, [a, b]] of rel) { const h = zs.find(q => q.id === z.on); z.x = h.x + a; z.y = h.y + b; }      // khối chồng đi theo khối đỡ
  for (const h of G) { const on = zs.filter(z => z.on === h.id), H = zBox(h), done = []; for (const z of [...on.filter(z => z.id !== id), ...on.filter(z => z.id === id)]) {
    const m = z.r % 2 ? [H.d, H.w] : [H.w, H.d]; z.len = Math.min(z.len, z2(m[0])); z.w = Math.min(z.w, z2(m[1])); const s = zBox(z); if (z.x == null) { z.x = H.x + (H.w - s.w) / 2; z.y = H.y + H.d - s.d; }
    const at = zNear(zBox(z), done.map(zBox), H); if (!at) { delete z.on; z.x = H.x + H.w; z.y = H.y; const g = zNear(zBox(z), zs.filter(q => q !== z && !q.on).map(zBox)); z.x = g.x; z.y = g.y; continue; } z.x = at.x; z.y = at.y; done.push(z); } }
  const B = zs.filter(z => !z.on).map(zBox), dx = Math.min(...B.map(b => b.x)), dy = Math.min(...B.map(b => b.y)); for (const z of zs) { z.x = +(z.x - dx).toFixed(3); z.y = +(z.y - dy).toFixed(3); }
  return {zs, dx, dy};
}

// Dời, xoay hoặc đổi số liệu một Zone. Khối chồng bên trên đi theo. o.r đổi mà không cho chỗ thì xoay quanh tâm khối.
function zPut(zs, id, o) {
  const z0 = zs.find(z => z.id === id), z = {...z0, ...o}; for (const k in o) if (o[k] == null) delete z[k]; z.r = ((z.r || 0) % 4 + 4) % 4; const a = zBox(z0), turn = z.r - (z0.r || 0);
  if (turn && o.x == null) { const b = zBox(z); z.x = a.x + (a.w - b.w) / 2; z.y = a.y + (a.d - b.d) / 2; }
  // Nới hoặc thu một Zone thì các Zone đứng bên phải, phía sau nó dịch theo.
  const nb = zBox(z), grow = o.x == null && !turn && !z.on, far = q => { const b = zBox(q); return {...q, x: q.x + (b.x >= a.x + a.w - .01 ? nb.w - a.w : 0), y: q.y + (b.y >= a.y + a.d - .01 ? nb.d - a.d : 0)}; };
  return zArrange(zs.map(q => { if (q.id === id) return z; if (grow && !q.on && q.x != null) return far(q); if (q.on !== id || z.on || q.x == null) return q; const b = zBox(q), m = zOut(z, ...zIn(z0, b.x + b.w / 2, b.y + b.d / 2)), n = {...q, r: (((q.r || 0) + turn) % 4 + 4) % 4}, c = zBox(n); return {...n, x: m[0] - c.w / 2, y: m[1] - c.d / 2}; }), ...(o.x == null ? [undefined, zTouch(zs.filter(z => !z.on)).flat().map(z => z.id)] : [id]));
}

// ---------- Mặt mái ----------
// Danh sách mặt mái của cả nhà. Số mặt = thứ tự Zone × 4 + mặt trong Zone, nên thêm bớt mặt không làm lẫn sang Zone khác.
// sun: độ hứng nắng tương đối theo hướng và độ dốc ở vĩ độ Việt Nam, chỉ dùng để xếp thứ tự mặt nào lắp trước.
function zRoofs(o) {
  const F = [], az0 = ZSUN[o.huong ?? HUONG0] ?? 90;
  o.zs.forEach((z, b) => { const n = zFaces(z), s = zSlope(z), pt = zTilt(z), t = pt * Math.PI / 180, f = {...fitFace(z.len, s, o.panel, z.roofT, o.dir, o.edge, frOf(z)), rail: o.rail}, cut = o.zs.filter(q => q.on === z.id).map(q => { const B = zBox(q), [p, r] = [zIn(z, B.x, B.y), zIn(z, B.x + B.w, B.y + B.d)]; return {f: b * ZF, u: Math.min(p[0], r[0]), v: Math.min(p[1], r[1]), w: Math.abs(p[0] - r[0]), d: Math.abs(p[1] - r[1]), h: 3, n: q.name, cut: q.id}; });
    for (let i = 0; i < ZF; i++) { const az = ((az0 - 90 * ((i ? 2 : 0) + (z.r || 0))) % 360 + 360) % 360; F.push({...(z.fr && {fr: z.fr}), k: b * ZF + i, b, i, id: z.id, zone: z.name, len: z.len, s, f, roofT: z.roofT, edge: o.edge, dead: i >= n, two: n === 2, cut, az, pt, sun: Math.cos(t) - .3 * Math.sin(t) * Math.cos(az * Math.PI / 180), max: z.max || Infinity}); } });
  return F;
}
// Chia n tấm: mặt nào hứng nắng tốt hơn lắp trước, hai mặt như nhau của một Zone thì chia đều, không để lại nhóm dưới 4 tấm.
function zShare(F, caps, n, per) {
  const out = caps.map(() => 0), room = {}, G = []; for (const q of F) { room[q.b] = q.max; if (!q.dead && caps[q.k]) { const g = G.find(g => g[0].b === q.b && Math.abs(g[0].sun - q.sun) < .02); g ? g.push(q) : G.push([q]); } }
  G.sort((a, b) => b[0].sun - a[0].sun || a[0].b - b[0].b); let left = n;
  const cap = g => Math.min(room[g[0].b], g.reduce((t, q) => t + caps[q.k] - out[q.k], 0));
  for (const pass of [0, 1]) G.forEach((g, i) => { let k = Math.min(left, cap(g)); if (k <= 0 || !pass && k < 4 && n >= 4) return; const rest = left - k, more = G.slice(i + 1).some(h => cap(h) >= 4);
    if (rest > 0 && rest < 4 && more && k > 8) k -= 4 - rest; if (rest > 0 && more && k > 4 && k % 2) k--; const cs = g.map(q => caps[q.k] - out[q.k]), half = g.length === 2 && (k >= 8 || k > cs[0]) ? 2 : 1, on = share(cs, k, half); g.forEach((q, j) => { out[q.k] += on[j]; left -= on[j]; room[q.b] -= on[j]; }); });
  return out;
}

// ---------- Hình khối cả nhà ----------
// Mỗi Zone có hình học riêng (B[i].G, tính như nhà một mái), rồi đặt vào chỗ của nó. Tường ngoài của các Zone mặt đất nối thành một vòng,
// thiết bị và máng cáp bám theo vòng này nên đi qua chỗ nối hai Zone như trên một bức tường liền.
function zGeom(R) {
  const zs = R.zs, B = zs.map((z, i) => { const L = {...R, F: undefined, zs: undefined, roofT: z.roofT, len: z.len, s: R.F[i * ZF].s, faces: zFaces(z), f: R.F[i * ZF].f, fr: z.fr, floors: Math.max(1, Math.min(8, z.floors || 1)), floorH: z.floorH ?? R.floorH, pitch: zPitch(z), leg: z.roofT === 'khung' ? legOf('khung', z.leg ?? R.leg) : R.leg, layout: (R.layout ?? []).slice(i * ZF, i * ZF + zFaces(z)), obs: (R.obs ?? []).filter(o => Math.floor((o.f || 0) / ZF) === i).map(o => ({...o, f: (o.f || 0) % ZF})), id: z.id}; return {i, z, R: L, G: geom(L), z0: 0}; });
  for (const b of B) { const h = b.z.on && B.find(q => q.z.id === b.z.on); if (h) { b.host = h; b.z0 = h.G.H; } b.H = b.z0 + b.G.H; b.put = p => [...zOut(b.z, p[0], p[1]), p[2] + b.z0]; b.rot = w => (w + (b.z.r || 0)) % 4; }
  const ground = B.filter(b => !b.host), boxes = ground.map(b => zBox(b.z)), N4 = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  // Cạnh ngoài: bỏ đoạn tường bị Zone khác áp sát.
  const seg = []; ground.forEach((b, i) => { for (let w = 0; w < 4; w++) { const g = b.G, n = g.len[w], base = u => zOut(b.z, ...[[u, 0], [g.L, u], [g.L - u, g.W], [0, g.W - u]][w]), d = zTurn(b.z, N4[w]), P = base(0), Q = base(n), t = [(Q[0] - P[0]) / n, (Q[1] - P[1]) / n]; let free = [[0, n]];
    boxes.forEach((q, j) => { if (j === i) return; const ax = d[0] ? 0 : 1, lo = ax ? q.y : q.x, hi = ax ? q.y + q.d : q.x + q.w, at = P[ax] + d[ax] * .02; if (at <= lo || at >= hi) return; const o = 1 - ax, a = ((o ? q.y : q.x) - P[o]) * t[o], c = ((o ? q.y + q.d : q.x + q.w) - P[o]) * t[o], u0 = Math.min(a, c), u1 = Math.max(a, c); free = free.flatMap(([x, y]) => u1 <= x + .005 || u0 >= y - .005 ? [[x, y]] : [[x, u0], [u1, y]].filter(([m, k]) => k - m > .005)); });
    for (const [a, c] of free) seg.push({b, w, a, len: c - a, n: d, p: base(a), q: base(c)}); } });
  const key = p => p.map(x => Math.round(x * 100)).join(), loops = [], bag = new Set(seg);
  while (bag.size) { const s0 = [...bag][0], L = [s0]; bag.delete(s0); for (let s = s0; key(s.q) !== key(s0.p);) { const k = key(s.q), c = [...bag].filter(t => Math.abs(t.p[0] - s.q[0]) < .02 && Math.abs(t.p[1] - s.q[1]) < .02).sort((a, c) => (s.n[0] * a.n[1] - s.n[1] * a.n[0]) - (s.n[0] * c.n[1] - s.n[1] * c.n[0]))[0]; if (!c) break; bag.delete(c); L.push(c); s = c; } loops.push(L); }
  const P1 = l => l.reduce((t, s) => t + s.len, 0); let W = loops.sort((a, c) => P1(c) - P1(a))[0]; const i0 = W.findIndex(s => s.b === ground[0] && s.w === 0 && s.a < .01); if (i0 > 0) W = [...W.slice(i0), ...W.slice(0, i0)];
  const n = W.length, len = W.map(s => s.len), start = []; len.reduce((t, x, i) => (start[i] = t, t + x), 0); const P = P1(W), N = W.map(s => s.n), Lx = Math.max(...boxes.map(b => b.x + b.w)), Wy = Math.max(...boxes.map(b => b.y + b.d)), H = Math.min(...ground.map(b => b.G.H));
  const wall = (w, u, z, off = 0) => { const s = W[w], t = [-s.n[1], s.n[0]]; return [s.p[0] + t[0] * u + s.n[0] * off, s.p[1] + t[1] * u + s.n[1] * off, z]; }, same = (i, j) => N[i][0] === N[j][0] && N[i][1] === N[j][1];
  const at = (S, z, off = 0) => { S = ((S % P) + P) % P; let w = n - 1; while (w && S < start[w] - 1e-9) w--; const u = S - start[w], q = (w + n - 1) % n; if (u < 1e-6 && !same(w, q)) { const [x, y] = wall(w, 0, 0); return [x + (N[w][0] + N[q][0]) * off, y + (N[w][1] + N[q][1]) * off, z]; } return wall(w, u, z, off); };
  // Góc lồi: từ tường i rẽ sang tường i + 1 quanh góc nhà.
  const convex = i => { const a = N[i], b = N[(i + 1) % n]; return a[0] * b[1] - a[1] * b[0] > .5; }, side = i => N4.findIndex(v => v[0] === N[i][0] && v[1] === N[i][1]);
  const roof = (f, u, v, h) => { const b = B[Math.floor(f / ZF)]; return b.put(b.G.roof(f % ZF, u, v, h)); };
  const pl = (f, u, v, L) => { const b = B[Math.floor(f / ZF)], q = b.G.pl(f % ZF, u, v, L); return (a, c, h) => b.put(q(a, c, h)); };
  return {pl, re: () => B.forEach(b => b.G.re()), L: Lx, W: Wy, H, fh: Math.min(...ground.map(b => b.G.fh)), top: Math.max(...B.map(b => b.z0 + b.G.top)), len, start, P, N, roof, wall, at, B, walls: W, convex, side, flat: false, ph: 0, leg: 0,
    name: i => `${W[i].b.z.name}, ${WALLS[side(i)].toLowerCase()}`, seat: i => side(i), boxes};
}
// Vị trí thiết bị lưu theo Zone và tường của Zone, nên dời Zone thì thiết bị đi theo. Đổi qua lại với số thứ tự đoạn tường ngoài.
const wallOf = (G, p) => { if (p.v) return G.V ? {...p, w: G.V.pw} : null; if (!G.B) return p; const L = G.walls.map((s, i) => ({s, i})), z = p.b ?? G.B[0].z.id, on = L.filter(q => q.s.b.z.id === z && q.s.w === p.w), hit = on.find(q => p.u >= q.s.a - .01 && p.u <= q.s.a + q.s.len + .01) ?? on.sort((a, b) => b.s.len - a.s.len)[0]; return hit ? {...p, w: hit.i, u: p.u - hit.s.a} : null; };
const saveWall = (G, q) => { const o = {w: q.w, u: +q.u.toFixed(3), z: +q.z.toFixed(3)}; if (G.V && q.w === G.V.pw) return {v: 1, u: o.u, z: o.z}; if (!G.B) return o; const s = G.walls[q.w]; return {...o, b: s.b.z.id, w: s.w, u: +(q.u + s.a).toFixed(3)}; };
// Đoạn tường ngoài gần điểm (x, y) nhất. Danh sách khối để vẽ: nhà một mái cũng coi là một khối đứng tại chỗ.
const nearW = (G, x, y) => { if (!G.B) { const d = [-y, x - G.L, y - G.W, -x]; return d.indexOf(Math.max(...d)); } let b = 0, m = 1e9; G.walls.forEach((s, i) => { const t = [-s.n[1], s.n[0]], a = (x - s.p[0]) * t[0] + (y - s.p[1]) * t[1], o = (x - s.p[0]) * s.n[0] + (y - s.p[1]) * s.n[1], d = Math.hypot(Math.max(0, -a, a - s.len), o) + (o < -.01 ? .05 : 0); if (d < m - 1e-6) { m = d; b = i; } }); return b; };
const blocksOf = (R, G) => G.B ?? [{i: 0, R, G, z0: 0, put: p => p, z: {id: '', name: 'Nhà', roofT: R.roofT}}];
// Mặt mái f có thật không. Khối chứa mặt mái f. Điểm trên sàn hoặc mái ngay dưới vật cản. Đổi điểm trong nhà về tọa độ riêng của khối.
const faceOK = (R, f) => R.F ? !!R.F[f] && !R.F[f].dead : f < (flatRoof(R.roofT) ? 1 : R.faces), blockOf3 = (G, f) => G.B?.[Math.floor(f / ZF)], blkIn = (b, p) => b.host || b.rot ? [...zIn(b.z, p[0], p[1]), p[2] - b.z0] : p;
const deckAt = (G, f, u, v) => { const b = blockOf3(G, f), g = b?.G ?? G, p = g.flat ? [u, v * Math.cos(g.ph), g.H] : g.roof(b ? f % ZF : f, u, v, 0); return b ? b.put(p) : p; };
// Khối đứng ngay dưới điểm (x, y), khối chồng bên trên được ưu tiên.
const blockAt = (G, x, y, e = .025) => G.B?.filter(b => { const q = zBox(b.z); return x > q.x - e && x < q.x + q.w + e && y > q.y - e && y < q.y + q.d + e; }).sort((a, b) => b.z0 - a.z0)[0];
const onV = (G, w) => !!G.V && w === G.V.pw, wallName = (G, w) => onV(G, w) ? G.V.k === 'hoc' ? 'hốc âm trong tường' : 'vách thiết bị' : G.name ? G.name(w) : WALLS[w], wallSide = (G, w) => onV(G, w) ? G.V.side : G.side ? G.side(w) : w;
if (typeof module !== 'undefined') module.exports = {ZF, onV, zTilt, zCol, zText, ROOFCOL, zFaces, zPitch, zSlope, zBox, zOut, zIn, zArea, zArrange, zPut, zRoofs, zShare, zGeom, wallOf, saveWall, nearW, faceOK, deckAt, blockAt, blkIn, blocksOf, wallName, wallSide};

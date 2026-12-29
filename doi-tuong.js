// Quản lý đối tượng: tấm pin, chuỗi (String), nhóm (trong mã vẫn gọi là zone, mã Z01) và quan hệ với inverter. Chỉ có số, không vẽ, nên kiểm được bằng node.
// Khi hệ thống tự bố trí thì không lưu gì. Khi người dùng sửa, danh sách đối tượng được giữ trong S.O và là nguồn duy nhất
// cho bản đồ, mặt bằng, 3D, bản vẽ và khối lượng.
//   S.O = {v, seq, zones: [{id, name, max}], strs: [{id, z}], pv: [[số, mặt mái, u, v, xoay, chuỗi, zone]], eq: {thiết bị: zone}, sig}
//   W   = cùng nội dung nhưng tấm pin là đối tượng {id, f, u, v, r, s, z}. s là null khi tấm chưa vào chuỗi (tấm lẻ).
'use strict';
const OV = 1, noOf = id => +String(id ?? '').replace(/\D/g, '') || 0, r3 = x => +x.toFixed(3);
const pack = (W, sig) => ({v: OV, seq: W.seq, zones: W.zones, strs: W.strs, eq: W.eq ?? {}, sig, pv: W.pvs.map(p => [noOf(p.id), p.f, r3(p.u), r3(p.v), p.r ? 1 : 0, noOf(p.s), noOf(p.z)])});
const unpack = O => ({hand: 1, seq: {...O.seq}, zones: O.zones.map(z => ({...z, name: z.name.replace(/^Zone (?=\d+$)/, 'Nhóm ')})), strs: O.strs.map(s => ({...s})), eq: {...O.eq}, sig: O.sig, pvs: O.pv.map(([n, f, u, v, r, s, z]) => ({id: PVid(n), f, u, v, r, s: s ? STid(s) : null, z: ZNid(z || 1)}))});
// Điều kiện của mái và tấm pin mà mọi phép sửa đều phải theo.
function ctxOf(R) { return {F: R.F, len: R.len, s: R.s, edge: R.edge, obs: R.obs, faces: R.faces, f: R.f, roofT: R.roofT, per: R.perStr, w: R.panel.w}; }
const fsig = f => f.ct ? [r3(f.h), +f.ct.toFixed(5), f.ra, f.rb, ...(f.st ? [f.st] : [])] : [];          // khung nghiêng: bề sâu tấm trên mặt bằng, cos độ dốc, cỡ mỗi dãy
const sigOf = C => [r3(C.len), r3(C.s), C.edge, C.faces, r3(C.f.w), r3(C.f.h), C.f.rg, JSON.stringify((C.obs ?? []).map(o => [o.f || 0, o.u, o.v, o.w, o.d])), ...(C.F ? [JSON.stringify(C.F.map(q => q.dead ? 0 : [r3(q.len), r3(q.s), q.f.rg, q.cut.map(o => [r3(o.u), r3(o.v), r3(o.w), r3(o.d)]), ...fsig(q.f)]))] : C.f.ct ? [JSON.stringify(fsig(C.f))] : [])].join('|');
const sizeOf = (C, p) => { const f = fa(C, p.f).f; return p.r ? f.ct ? {w: f.h / f.ct, h: f.w * f.ct} : {w: f.h, h: f.w} : {w: f.w, h: f.h}; }, boxOf = (C, p) => ({u: p.u, v: p.v, ...sizeOf(C, p)});
// Đọc danh sách đối tượng từ một phương án hệ thống đã tự bố trí.
function freeze(R) {
  const strs = [], seen = new Map(), pvs = []; let n = 0;
  R.layout.forEach((l, f) => { for (const i of zigzag(l)) { const q = l[i], id = q.sid ?? (q.s >= 0 ? STid(q.s + 1) : null); if (id && !seen.has(id)) { seen.set(id, 1); strs.push({id, z: q.z ?? 'Z01'}); } pvs.push({id: q.id ?? PVid(n + 1), f, u: q.u, v: q.v, r: q.r ? 1 : 0, s: id, z: q.z ?? 'Z01'}); n++; } });
  return {seq: {pv: Math.max(0, ...pvs.map(p => noOf(p.id))), str: Math.max(0, ...strs.map(s => noOf(s.id))), zone: 1}, zones: [{id: 'Z01', name: 'Nhóm 01'}], strs, eq: {}, pvs};
}
// Mặt bằng cho phần tính và phần vẽ: từng mặt mái một danh sách tấm, q.s là thứ tự chuỗi, -1 là tấm lẻ.
function layoutOf(C, W) {
  const live = W.strs.filter(s => W.pvs.some(p => p.s === s.id)), at = new Map(live.map((s, i) => [s.id, i])), layout = Array.from({length: C.faces}, () => []);
  for (const p of W.pvs) layout[Math.min(p.f, C.faces - 1)].push({u: p.u, v: p.v, ...sizeOf(C, p), r: p.r, s: p.s ? at.get(p.s) ?? -1 : -1, id: p.id, sid: p.s, z: p.z}); return {layout, n: W.pvs.length, m: live.length};
}
// Tấm nào nằm ngoài mái, đè vật cản hoặc đè nhau.
function badPv(C, W) {
  const bad = new Set(), e = 2e-3, step = Math.max(C.f.w, C.f.h / (C.f.ct ?? 1)) + .01, grid = new Map(), OB = obsOf(C), B = W.pvs.map(p => ({p, ...boxOf(C, p)}));
  for (const q of B) { const Q = fa(C, q.p.f); if (q.p.f >= C.faces || Q.dead || q.u < C.edge - e || q.v < C.edge - e || q.u + q.w > Q.len - C.edge + e || q.v + q.h > Q.s - C.edge + e || overObs(q, OB, q.p.f, .05)) bad.add(q.p.id); const k = [q.p.f, Math.floor(q.u / step), Math.floor(q.v / step)]; q.k = k; const s = k.join(); (grid.get(s) ?? grid.set(s, []).get(s)).push(q); }
  for (const q of B) for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) for (const t of grid.get([q.k[0], q.k[1] + a, q.k[2] + b].join()) ?? []) if (t !== q && noOf(t.p.id) < noOf(q.p.id) && q.u < t.u + t.w - e && t.u < q.u + q.w - e && q.v < t.v + t.h - e && t.v < q.v + q.h - e) bad.add(q.p.id);
  return bad;
}
const othersOn = (C, W, f, skip) => W.pvs.filter(p => p.f === f && !skip.has(p.id)).map(p => boxOf(C, p));
const fits = (C, list, busy) => { const e = 1.5e-3, OB = obsOf(C); return list.every(q => q.u >= C.edge - e && q.v >= C.edge - e && q.u + q.w <= fa(C, q.f).len - C.edge + e && q.v + q.h <= fa(C, q.f).s - C.edge + e && !overObs(q, OB, q.f, .05) && !busy[q.f].some(t => q.u < t.u + t.w - e && t.u < q.u + q.w - e && q.v < t.v + t.h - e && t.v < q.v + q.h - e)); };
// Chỗ trống gần nhất cho một cụm tấm đi cùng nhau. Ưu tiên chỗ thẳng hàng với tấm đã có, rồi mới dò từng 10 cm.
function nudge(C, W, list, skip, far = Infinity) {
  if (!list.length) return null; const busy = Array.from({length: C.faces}, (_, f) => othersOn(C, W, f, skip)), f = list[0].f, u0 = Math.min(...list.map(q => q.u)), v0 = Math.min(...list.map(q => q.v)), w = Math.max(...list.map(q => q.u + q.w)) - u0, h = Math.max(...list.map(q => q.v + q.h)) - v0;
  const Q = fa(C, f); if (Q.dead) return null;
  if (w > Q.len - 2 * C.edge + 2e-3 || h > Q.s - 2 * C.edge + 2e-3) return null; const near = (l, x) => [...new Set(l.map(q => +q.toFixed(3)))].sort((a, b) => Math.abs(a - x) - Math.abs(b - x)).slice(0, 60), us = [u0, C.edge, Q.len - C.edge - w], vs = [v0, C.edge, Q.s - C.edge - h];
  for (const t of busy[f]) { us.push(t.u, t.u + t.w - w, t.u + t.w + GAP, t.u - w - GAP); vs.push(t.v, t.v + t.h - h, t.v + t.h + Q.f.rg, t.v - h - Q.f.rg); }
  const tryAll = (U, V) => { const L = []; for (const u of U) for (const v of V) { const d = Math.hypot(u - u0, v - v0); if (d <= far) L.push([d, u - u0, v - v0]); } L.sort((a, b) => a[0] - b[0]); for (const [, a, b] of L) if (fits(C, list.map(q => ({...q, u: q.u + a, v: q.v + b})), busy)) return [a, b]; return null; };
  const seq = (a, b, k) => Array.from({length: Math.max(1, Math.floor((b - a) / k) + 1)}, (_, i) => a + i * k), k = Math.max(.1, Math.sqrt(Q.len * Q.s * list.length / 1500) / 10); return tryAll(near(us, u0), near(vs, v0)) ?? tryAll(seq(C.edge, Q.len - C.edge - w, k), seq(C.edge, Q.s - C.edge - h, k));
}
const listOf = (C, W, ids) => { const S = new Set(ids); return W.pvs.filter(p => S.has(p.id)).map(p => ({p, f: p.f, ...boxOf(C, p)})); };
const tidy = W => { const S = new Set(W.pvs.map(p => p.s)); W.strs = W.strs.filter(s => S.has(s.id)); return W; };      // chuỗi hết tấm thì bỏ
const nextId = (W, k) => ({pv: PVid, str: STid, zone: ZNid})[k](W.seq[k] = (W.seq[k] || 0) + 1), limOf = (C, W, z) => Math.max(1, Math.min(C.per, W.zones.find(q => q.id === z)?.max || C.per));

// ---------- PV Auto ----------
// Tự xếp n tấm cho một Zone. Tấm của Zone khác và vật cản đều được né. Chỉ trả về phương án để xem trước, chưa sửa gì.
// want: số tấm, Infinity là tối đa. face: 'all', số mặt mái, hoặc danh sách các mặt mái được phép lắp.
function planPV(C, W, zid, want, face = 'all') {
  const skip = new Set(W.pvs.filter(p => p.z === zid).map(p => p.id)), F = liveF(C).filter(f => face === 'all' || (Array.isArray(face) ? face.includes(f) : f === +face)), walk = f => fa(C, f).len > 41 || fa(C, f).s > 41, busy = F.map(f => othersOn(C, W, f, skip)), cells = F.map((f, i) => cellsOn(C, f, busy[i], walk(f))), caps = cells.map((c, i) => c?.length ?? fa(C, F[i]).f.max);
  // Nhà kết hợp: mỗi Zone có thể có giới hạn số tấm, tấm của nhóm khác đang nằm trên Zone cũng tính vào.
  const Z = C.F?.map(q => ({...q, max: q.max - W.pvs.filter(p => !skip.has(p.id) && fa(C, p.f).b === q.b).length})), all = Z?.map(q => caps[F.indexOf(q.k)] ?? 0), cap = Z ? [...new Set(Z.map(q => q.b))].reduce((t, b) => { const l = Z.filter(q => q.b === b); return t + Math.max(0, Math.min(l[0].max, l.reduce((a, q) => a + all[q.k], 0))); }, 0) : caps.reduce((a, b) => a + b, 0), n = Math.min(Math.max(0, Math.round(want === Infinity ? cap : want)), cap);
  const used = F.length > 1 && (n >= 8 || n > caps[0]) ? 2 : 1, on = Z ? (t => F.map(f => t[f]))(zShare(Z, all, n)) : share(caps, n, used), N = limOf(C, W, zid), out = []; let from = 0;
  F.forEach((f, i) => { if (!on[i]) return; const Q = fa(C, f), l = (cells[i] && (busy[i].length || walk(f)) ? pickCells(cells[i], on[i], Q.len, Q.f) : putOn(C, f, on[i])).map(({u, v, w, h}) => ({f, u, v, w, h})), m = splitStr(l.length, N).m; tagStrs(l, m, from); from += m; for (const j of zigzag(l)) out.push(l[j]); });
  return {zid, cells: out, n: out.length, m: from, cap, kwp: out.length * C.w / 1000, short: want !== Infinity && out.length < want};
}
// Chia tấm theo mái: mỗi mặt bao nhiêu tấm, mấy chuỗi. Chỉ mặt nào đổi số tấm thì xếp lại, mặt khác đứng yên.
const faceMax = (C, f) => { const q = fa(C, f); return Math.min(capOn(C, f), q.max ?? Infinity); };
function faceRows(C, W) {
  const N = limOf(C, W, W.zones[0].id); return liveF(C).map(f => { const L = W.pvs.filter(p => p.f === f), by = {}; for (const p of L) by[p.s ?? ''] = (by[p.s ?? ''] ?? 0) + 1; const len = Object.keys(by).filter(Boolean).map(s => by[s]), n = L.length, m = len.length, lo = Math.ceil(n / N), ms = []; for (let i = Math.max(1, lo); n && i <= Math.max(lo, Math.min(lo + 3, Math.floor(n / 4))); i++) ms.push(i);
    return {f, n, m, len, max: faceMax(C, f), ms, even: !by[''] && ms.includes(m) && Math.max(...len) - Math.min(...len) < 2}; }).filter(q => q.max || q.n);
}
// on: {mặt: số tấm}, ms: {mặt: số chuỗi}, bỏ trống thì tự chia chuỗi cho đều.
function setFaces(C, W, on, ms = {}) {
  const zid = W.zones[0].id, N = limOf(C, W, zid), rows = faceRows(C, W), room = {}; for (const q of rows) { const Q = fa(C, q.f), k = on[q.f] ?? q.n; room[Q.b ?? 0] = (room[Q.b ?? 0] ?? 0) + k; if (k > q.max && k > q.n) return `${roofName(C, q.f)} chỉ đủ chỗ cho ${q.max} tấm.`; if (C.F && room[Q.b] > Q.max && k > q.n) return `${Q.zone} đang giới hạn ${Q.max} tấm.`; } if (!rows.some(q => on[q.f] ?? q.n)) return 'Phải còn ít nhất một tấm pin.';
  for (const q of rows) {
    const f = q.f, n = on[f] ?? q.n, old = W.pvs.filter(p => p.f === f); if (n === q.n && !(f in ms)) continue; const ids = W.strs.filter(s => old.some(p => p.s === s.id)).map(s => s.id), at = old.length ? W.pvs.indexOf(old[0]) : W.pvs.length; let L = old;
    if (n !== q.n) { const c = n ? putOn(C, f, n) : []; if (c.length < n) return `${roofName(C, f)} chỉ đủ chỗ cho ${c.length} tấm.`; L = zigzag(c).map((j, i) => ({id: old[i]?.id ?? nextId(W, 'pv'), f, u: c[j].u, v: c[j].v, r: 0, s: null, z: zid})); W.pvs = [...W.pvs.slice(0, at).filter(p => p.f !== f), ...L, ...W.pvs.slice(at).filter(p => p.f !== f)]; }
    const l = L.map(p => boxOf(C, p)), m = !n ? 0 : ms[f] || splitStr(n, N).m; tagStrs(l, m, 0); const sid = Array.from({length: m}, (_, i) => { if (ids[i]) return ids[i]; const s = nextId(W, 'str'); W.strs.push({id: s, z: zid}); return s; }); L.forEach((p, i) => { p.s = sid[l[i].s]; });
  }
  tidy(W);
}
// Các mặt mái của một nhà. b là số thứ tự nhà, bỏ trống là cả công trình.
const ofHouse = (C, b) => q => b == null || !C.F || fa(C, q.f ?? q).b === b;
// Lắp đầy các mặt mái của một nhà, không vượt giới hạn đã đặt cho nhà đó.
function fillFaces(C, W, b) {
  const R = faceRows(C, W).filter(ofHouse(C, b)), on = {}, left = {}; for (const q of R) { const k = fa(C, q.f).b ?? 0; left[k] ??= fa(C, q.f).max ?? Infinity; on[q.f] = Math.min(Math.max(q.max, 0), left[k]); left[k] -= on[q.f]; }
  return R.every(q => on[q.f] <= q.n) ? 'Mái này đã lắp đủ chỗ.' : setFaces(C, W, Object.fromEntries(R.filter(q => on[q.f] > q.n).map(q => [q.f, on[q.f]])));
}
// Mặt đang có pin đã đầy mà vẫn ít tấm hơn mặt khác: muốn các mái bằng nhau thì phải bớt mặt kia.
function tightFace(C, W, R = faceRows(C, W)) { const U = R.filter(q => q.n).sort((a, b) => a.n - b.n); return U.length > 1 && U[0].n >= U[0].max && U[U.length - 1].n - U[0].n > 1 ? U[0] : null; }
// Chia đều tổng số tấm cho các mặt đang có pin. Mới có một mặt thì chia thêm sang mặt rộng nhất còn lại. Mặt nào hết chỗ thì phần dư sang mặt khác.
// only: các mặt được phép lắp khi chia giữa nhiều nhà; nhà nào chưa có tấm thì lấy mặt rộng nhất của nhà đó.
function evenFaces(C, W, b, only) {
  const R = faceRows(C, W).filter(ofHouse(C, b)).filter(q => !only || only.includes(q.f)), n = R.reduce((t, q) => t + q.n, 0), room = {}; let U = R.filter(q => q.n); if (only && C.F) for (const h of new Set(R.map(q => fa(C, q.f).b))) { const H = R.filter(q => fa(C, q.f).b === h && q.max > 0); if (H.length && !H.some(q => q.n)) U.push(H.sort((a, b) => b.max - a.max)[0]); } if (U.length < 2) { const x = R.filter(q => !q.n && q.max).sort((a, b) => b.max - a.max)[0]; if (x) U = [...U, x]; } U.sort((a, b) => a.f - b.f); if (U.length < 2) return 'Chỉ có một mặt mái lắp được pin.';
  const on = Object.fromEntries(R.map(q => [q.f, 0])); for (const q of U) room[fa(C, q.f).b ?? 0] = fa(C, q.f).max ?? Infinity; for (let k = 0; k < n; k++) { const q = U.filter(q => on[q.f] < Math.max(q.max, 0) && room[fa(C, q.f).b ?? 0] > 0).sort((a, b) => on[a.f] - on[b.f])[0]; if (!q) return 'Các mặt mái này không đủ chỗ để chia đều.'; on[q.f]++; room[fa(C, q.f).b ?? 0]--; }
  if (R.every(q => q.n === on[q.f] && (q.even || !q.n))) { const t = tightFace(C, W, R); return t ? `${roofName(C, t.f)} chỉ đủ chỗ cho ${t.n} tấm, nên không chia đều hơn được.` : 'Các mái đang chia đều rồi.'; } return setFaces(C, W, on, Object.fromEntries(R.filter(q => on[q.f] && !q.even).map(q => [q.f, 0])));
}
// Đưa phương án vào danh sách. Tấm và chuỗi cũ của Zone được dùng lại tên theo thứ tự, thiếu mới đặt tên mới.
function applyPV(C, W, P) {
  const old = W.pvs.filter(p => p.z === P.zid).map(p => p.id), os = W.strs.filter(s => s.z === P.zid).map(s => s.id), ids = Array.from({length: P.m}, (_, i) => os[i] ?? nextId(W, 'str')), at = W.strs.findIndex(s => s.z === P.zid), rest = W.strs.filter(s => s.z !== P.zid), k = at < 0 ? rest.length : W.strs.slice(0, at).filter(s => s.z !== P.zid).length;
  W.strs = [...rest.slice(0, k), ...ids.map(id => ({id, z: P.zid})), ...rest.slice(k)]; W.pvs = [...W.pvs.filter(p => p.z !== P.zid), ...P.cells.map((q, i) => ({id: old[i] ?? nextId(W, 'pv'), f: q.f, u: q.u, v: q.v, r: 0, s: ids[q.s], z: P.zid}))]; return tidy(W);
}
// Đổi số tấm mà vẫn giữ những gì đã chỉnh: thêm thì tìm chỗ trống gần nhất, bớt thì bỏ tấm lẻ trước rồi tới cuối chuỗi sau cùng.
function resizePV(C, W, n) {
  const have = W.pvs.length; if (n < have) { const L = [...W.pvs.filter(p => !p.s), ...W.strs.slice().reverse().flatMap(s => W.pvs.filter(p => p.s === s.id).reverse())].slice(0, have - n), D = new Set(L.map(p => p.id)); W.pvs = W.pvs.filter(p => !D.has(p.id)); tidy(W); return; }
  const z = W.zones[W.zones.length - 1].id, add = [], room = C.F && Object.fromEntries(C.F.map(q => [q.b, q.max - W.pvs.filter(p => fa(C, p.f).b === q.b).length])); for (const f of liveF(C)) { const Q = fa(C, f), oth = othersOn(C, W, f, new Set()), c = oth.length ? [oth.reduce((t, q) => t + q.u + q.w / 2, 0) / oth.length, oth.reduce((t, q) => t + q.v + q.h / 2, 0) / oth.length] : [Q.len / 2, Q.s / 2], cells = cellsOn(C, f, oth) ?? (oth.length ? [] : putOn(C, f, Math.min(n - have, Q.f.max))); for (const q of cells) add.push([Math.hypot(q.u + q.w / 2 - c[0], q.v + q.h / 2 - c[1]) + (oth.length ? 0 : 1e3), {f, u: q.u, v: q.v}]); }
  if (add.length < n - have) return addAuto(C, W, z, n - have) ? undefined : tight(C, W) ? resizePV(C, W, n) : noRoom(add.length); const ids = []; add.sort((a, b) => a[0] - b[0]); for (const [, q] of (room ? add.filter(([, q]) => room[fa(C, q.f).b]-- > 0) : add).slice(0, n - have)) { const id = nextId(W, 'pv'); W.pvs.push({id, ...q, r: 0, s: null, z}); ids.push(id); } joinLoose(C, W, z); tidy(W);
}
// Mái, loại tấm hoặc hướng đặt đã đổi thì xếp lại cho khớp: còn vừa thì giữ nguyên, vướng ít thì dời tấm vướng, vướng nhiều thì xếp tự động lại từng Zone.
function settle(C, W) {
  const sig = sigOf(C); if (!W.sig || W.sig === sig) return W; if (liveF(C).some(f => fa(C, f).f.ct) || W.sig.split('|').length > 8 && oldFit(C, W.sig, 0).any) return settleRack(C, W, sig); const old = W.sig.split('|'), w0 = +old[4], h0 = +old[5], g0 = +old[6]; W = structuredClone(W); W.sig = sig; const turned = (w0 > h0) !== (C.f.w > C.f.h);
  if (Math.abs(w0 - C.f.w) + Math.abs(h0 - C.f.h) + (C.F ? 0 : Math.abs(g0 - C.f.rg)) > 1e-3) for (let f = 0; f < Math.max(2, C.faces); f++) { const L = W.pvs.filter(p => p.f === f); if (!L.length) continue; const c = p => p.r ? [p.u + h0 / 2, p.v + w0 / 2] : [p.u + w0 / 2, p.v + h0 / 2], X = L.map(c), a = X.reduce((t, x) => t + x[0], 0) / X.length, b = X.reduce((t, x) => t + x[1], 0) / X.length, ku = (C.f.w + GAP) / (w0 + GAP), kv = C.F ? (C.f.h + fa(C, f).f.rg) / (h0 + fa(C, f).f.rg) : (C.f.h + C.f.rg) / (h0 + g0); L.forEach((p, i) => { const q = sizeOf(C, p); p.u = a + (X[i][0] - a) * ku - q.w / 2; p.v = b + (X[i][1] - b) * kv - q.h / 2; }); }
  const bad = badPv(C, W); if (!bad.size) return W;
  if (turned || bad.size > W.pvs.length * .3) { const V = {...W, pvs: []}; for (const z of W.zones) { const mine = W.pvs.filter(p => p.z === z.id), P = planPV(C, {...V, zones: W.zones}, z.id, mine.length); if (P.n < mine.length) return fixBad(C, W, bad); const T = {...W, seq: W.seq, pvs: mine, strs: W.strs.filter(s => s.z === z.id)}; applyPV(C, T, P); V.pvs = [...V.pvs, ...T.pvs]; V.strs = [...V.strs.filter(s => s.z !== z.id), ...T.strs]; } W.pvs = V.pvs; W.strs = V.strs; return tidy(W); }
  return fixBad(C, W, bad);
}
// Kích thước tấm trên mặt mái f lúc danh sách được lưu, đọc lại từ chữ ký: h là bề sâu trên mặt bằng, ct, ra, rb của khung nghiêng.
function oldFit(C, sig, f) {
  const o = sig.split('|'), rest = o.slice(8), J = rest.length ? JSON.parse(rest.join('|')) : null, multi = Array.isArray(J?.[0]) || J?.[0] === 0, L = multi ? J : null, one = L ? L[0].slice(4) : J ?? [], me = L ? L[f] ? L[f].slice(4) : [] : one, hr = +o[5] / (one[1] ?? 1);
  return {w: +o[4], h: me[0] ?? hr, rg: L ? L[f]?.[2] ?? GAP : +o[6], ct: me[1], ra: me[2], rb: me[3], any: L ? L.some(q => q && q.length > 4) : one.length > 0};
}
// Mái bằng có khung nghiêng: đổi độ dốc thì từng dãy giữ nguyên hình và chỗ đứng, chỉ co giãn theo bề sâu mới. Đổi cỡ dãy thì xếp lại mặt mái đó.
function settleRack(C, W, sig) {
  const s0 = W.sig; W = structuredClone(W); W.sig = sig;
  for (const f of liveF(C)) {
    const O = oldFit(C, s0, f), F = fa(C, f).f, L = W.pvs.filter(p => p.f === f), k0 = O.ct ?? 1, turned = (O.w > O.h / k0) !== (F.w > F.h / (F.ct ?? 1)); if (!L.length) continue;
    const redo = () => { let ok = true; for (const z of W.zones) { const mine = L.filter(p => p.z === z.id); if (!mine.length) continue; const S = new Set(mine), V = {...W, pvs: W.pvs.filter(p => !S.has(p))}, P = planPV(C, V, z.id, mine.length, f); if (P.n < mine.length) { ok = false; continue; } const ss = new Set(mine.map(p => p.s)), T = {...W, pvs: mine, strs: W.strs.filter(s => ss.has(s.id))}; applyPV(C, T, P); W.pvs = [...V.pvs, ...T.pvs]; W.strs = [...W.strs.filter(s => !ss.has(s.id)), ...T.strs]; } return ok; };
    if (turned || F.ct && O.ct && (O.ra !== F.ra || O.rb !== F.rb)) { redo(); continue; }
    if (Math.abs(O.w - F.w) + Math.abs(O.h - F.h) + Math.abs(O.rg - F.rg) < 1e-3) continue;
    const size0 = p => p.r ? {w: O.h / k0, h: O.w * k0} : {w: O.w, h: O.h}, B = L.map(p => ({u: p.u, v: p.v, ...size0(p)})), R = racksOf(B), v0 = Math.min(...R.map(k => k.v0)), v1 = Math.max(...R.map(k => k.v1)), kh = (F.h + GAP) / (O.h + GAP), kw = (F.w + GAP) / (O.w + GAP), mid = (v0 + v1) / 2, kv = (F.h + F.rg) / (O.h + O.rg);
    for (const k of R) { const cv = (k.v0 + k.v1) / 2, cu = (k.u0 + k.u1) / 2, to = mid + (cv - mid) * kv; for (const i of k.ids) { const b = B[i], q = sizeOf(C, L[i]); L[i].u = cu + (b.u + b.w / 2 - cu) * kw - q.w / 2; L[i].v = to + (b.v + b.h / 2 - cv) * kh - q.h / 2; } }
    // Dãy nào vướng thì dời nguyên dãy.
    let bad = badPv(C, W); for (const k of R) { const ids = k.ids.map(i => L[i].id); if (!ids.some(i => bad.has(i))) continue; const d = nudge(C, W, listOf(C, W, ids), new Set([...ids, ...bad])); if (d) for (const i of k.ids) { L[i].u += d[0]; L[i].v += d[1]; } bad = badPv(C, W); }
    if (L.some(p => bad.has(p.id))) redo();
  }
  const bad = badPv(C, W); return bad.size ? fixBad(C, tidy(W), bad) : tidy(W);
}
function fixBad(C, W, bad = badPv(C, W)) {
  for (const id of bad) { const p = W.pvs.find(q => q.id === id), sk = new Set(bad), f0 = Math.min(p.f, C.faces - 1); for (const f of [f0, ...liveF(C).filter(x => x !== f0)]) { const q = {f, ...boxOf(C, p)}, d = nudge(C, W, [q], sk); if (d) { p.f = f; p.u += d[0]; p.v += d[1]; bad.delete(id); break; } } }
  return W;
}

// ---------- Sửa đối tượng ----------
// Mỗi phép sửa trực tiếp trên W. Trả về chuỗi chữ là lý do không làm được, trả về gì khác là đã xong.
function turnPv(C, W, ids) {                 // xoay cả cụm 90 độ quanh tâm cụm
  const L = listOf(C, W, ids), S = new Set(ids); if (new Set(L.map(q => q.f)).size > 1) return 'Chỉ xoay được các tấm trên cùng một mặt mái.'; const a = (Math.min(...L.map(q => q.u)) + Math.max(...L.map(q => q.u + q.w))) / 2, b = (Math.min(...L.map(q => q.v)) + Math.max(...L.map(q => q.v + q.h))) / 2;
  const ct = fa(C, L[0].f).f.ct ?? 1, T = L.map(q => { const x = q.u + q.w / 2 - a, y = (q.v + q.h / 2 - b) / ct, w = q.h / ct, h = q.w * ct; return {p: q.p, f: q.f, w, h, u: a - y - w / 2, v: b + x * ct - h / 2}; }), d = nudge(C, W, T, S); if (!d) return 'Xoay ra thì không còn đủ chỗ trên mặt mái này.'; for (const q of T) Object.assign(q.p, {u: q.u + d[0], v: q.v + d[1], r: q.p.r ? 0 : 1});
}
// Chuyển tấm sang mặt mái khác, cùng nhà hay nhà khác. at = [u, v] là chỗ muốn đặt tâm cụm, bỏ trống thì ưu tiên sát cụm đã có.
// Giữ nguyên hình cụm nếu mái đủ chỗ, không thì rải vào các ô trống gần nhất. Chuỗi đi trọn thì giữ nguyên, phần lẻ ghép vào chuỗi còn thiếu ở mái mới.
function movePv(C, W, ids, f, at) {
  const S = new Set(ids), L = listOf(C, W, ids).filter(q => at || q.f !== f), Q = fa(C, f); if (!L.length) return 'Các tấm này đang ở mái đó rồi.'; if (Q.dead) return 'Không có mặt mái đó.';
  const here = W.pvs.filter(p => p.f === f && !S.has(p.id)), room = (Q.max ?? Infinity) - W.pvs.filter(p => (fa(C, p.f).b ?? 0) === (Q.b ?? 0) && !S.has(p.id)).length; if (C.F && L.length > room) return `${Q.zone} đang giới hạn ${Q.max} tấm.`;
  const part = new Set(W.pvs.filter(p => !S.has(p.id) && p.s).map(p => p.s)), same = new Set(L.map(q => q.f)).size === 1, mid = l => [(Math.min(...l.map(q => q.u)) + Math.max(...l.map(q => q.u + q.w))) / 2, (Math.min(...l.map(q => q.v)) + Math.max(...l.map(q => q.v + q.h))) / 2], T = L.map(q => ({...q, f, ...sizeOf(C, {...q.p, f})}));
  let P = null; if (same) { const c = mid(T), H = here.map(p => boxOf(C, p)), to = at ?? (H.length ? [Math.max(...H.map(q => q.u + q.w)) + GAP + (Math.max(...T.map(q => q.u + q.w)) - Math.min(...T.map(q => q.u))) / 2, mid(H)[1]] : [Q.len / 2, Q.s / 2]), M = T.map(q => ({...q, u: q.u + to[0] - c[0], v: q.v + to[1] - c[1]})), d = nudge(C, W, M, S); if (d) P = M.map(q => ({u: q.u + d[0], v: q.v + d[1]})); }
  if (!P) { const oth = othersOn(C, W, f, S), c = at ?? (oth.length ? mid(oth) : [Q.len / 2, Q.s / 2]), cells = (cellsOn(C, f, oth) ?? (oth.length ? [] : putOn(C, f, Math.min(L.length, Q.f.max)))).map(q => [Math.hypot(q.u + q.w / 2 - c[0], q.v + q.h / 2 - c[1]), q]).sort((a, b) => a[0] - b[0]).slice(0, L.length); const l = cells.length < L.length ? here.some(p => p.r) || faceMax(C, f) < here.length + L.length ? [] : putOn(C, f, here.length + L.length) : cells.map(q => q[1]);
    if (l.length < L.length || cells.length < L.length && l.length < here.length + L.length) return cells.length ? `${roofName(C, f)} chỉ còn chỗ trống cho ${cells.length} tấm.` : `${roofName(C, f)} đã hết chỗ trống.`;
    P = zigzag(l).map(i => ({u: l[i].u, v: l[i].v, r: 0})); if (cells.length < L.length) here.forEach(p => Object.assign(p, P.shift())); }      // mái đủ sức chứa mà cụm cũ nằm giữa: dồn lại cho vừa
  L.forEach((q, i) => Object.assign(q.p, {f, ...P[i]})); const lone = []; for (const q of L) if (!q.p.s || part.has(q.p.s)) { q.p.s = null; lone.push(q.p.id); }
  for (const z of new Set(L.filter(q => !q.p.s).map(q => q.p.z))) joinLoose(C, W, z, new Set(lone)); tidy(W);
}
// Phần tách ra khỏi chuỗi cũ: quá nửa giới hạn thì lập chuỗi mới, ít hơn thì thành tấm lẻ.
function regroup(C, W, ids, cut) { const by = {}; for (const p of W.pvs) if (ids.includes(p.id) && p.s && cut.has(p.s)) (by[p.s] ??= []).push(p); for (const k in by) { const g = by[k], s = g.length * 2 > limOf(C, W, g[0].z) ? nextId(W, 'str') : null; if (s) W.strs.push({id: s, z: g[0].z}); for (const p of g) p.s = s; } }
const noRoom = n => `${n ? `Mái chỉ còn chỗ trống cho ${n} tấm.` : 'Mái không còn chỗ trống.'} Dùng Bố trí tự động ở bước Mái để xếp lại cho gọn.`;
// Mặt bằng còn nguyên do hệ thống xếp thì được xếp lại cả Zone để thêm k tấm. Đã chỉnh tay thì không tự dời tấm của người dùng.
function addAuto(C, W, z, k) { if (W.hand) return null; const old = new Set(W.pvs.map(p => p.id)), P = planPV(C, W, z, W.pvs.filter(p => p.z === z).length + k); if (P.short) return null; applyPV(C, W, P); return W.pvs.filter(p => !old.has(p.id)).map(p => p.id); }
// Hết chỗ vì cụm tấm đang nằm giữa mái: dồn nguyên cụm về góc diềm, vị trí các tấm với nhau giữ nguyên, rồi thử lại.
function tight(C, W) {
  if (W.tight) return false; W.tight = 1; let go = false; for (let f = 0; f < C.faces; f++) { const L = W.pvs.filter(p => p.f === f); if (!L.length) continue; const a = Math.min(...L.map(p => p.u)) - C.edge, b = Math.min(...L.map(p => p.v)) - C.edge; if (a + b < .05) continue; for (const p of L) { p.u -= a; p.v -= b; } if (badPv(C, W).size) for (const p of L) { p.u += a; p.v += b; } else go = true; } return go;
}
function copyPv(C, W, ids) {
  const L = listOf(C, W, ids), f = L[0]?.f; if (!L.length) return ''; if (L.some(q => q.f !== f)) return 'Chỉ sao chép được các tấm trên cùng một mặt mái.'; const w = Math.max(...L.map(q => q.u + q.w)) - Math.min(...L.map(q => q.u)), T = L.map(q => ({...q, u: q.u + w + (fa(C, f).f.cg ?? GAP)})); let d = nudge(C, W, T, new Set()), g = f;
  for (const k of liveF(C)) if (!d && k !== f) { g = k; d = nudge(C, W, T.map(q => ({...q, f: g})), new Set()); }   // Không còn chỗ cho cả cụm nguyên hình thì xếp rải vào các ô trống gần nhất.
  let P = d ? T.map(q => ({f: g, u: q.u + d[0], v: q.v + d[1], r: q.p.r})) : null; if (!d) { const free = []; for (const k of liveF(C)) for (const q of cellsOn(C, k, othersOn(C, W, k, new Set())) ?? putOn(C, k, Math.min(L.length, fa(C, k).f.max))) free.push([Math.hypot(q.u - T[0].u, q.v - T[0].v) + (k === f ? 0 : 1e3), {f: k, u: q.u, v: q.v, r: 0}]); if (free.length < T.length) return addAuto(C, W, L[0].p.z, T.length) ?? (tight(C, W) ? copyPv(C, W, ids) : noRoom(free.length)); P = free.sort((a, b) => a[0] - b[0]).slice(0, T.length).map(x => x[1]); }
  const one = new Set(P.map(q => q.f)).size === 1; const by = {}, out = []; for (const p of W.pvs) if (p.s) by[p.s] = (by[p.s] ?? 0) + 1; const part = {}, to = {}; for (const q of L) if (q.p.s) part[q.p.s] = (part[q.p.s] ?? 0) + 1;
  for (const s in part) if (one && part[s] * 2 > by[s]) { to[s] = nextId(W, 'str'); W.strs.push({id: to[s], z: W.strs.find(x => x.id === s).z}); }
  for (const [i, q] of T.entries()) { const id = nextId(W, 'pv'); W.pvs.push({id, ...P[i], s: q.p.s ? to[q.p.s] ?? null : null, z: q.p.z}); out.push(id); } return out;
}
function delPv(C, W, ids) { const S = new Set(ids); W.pvs = W.pvs.filter(p => !S.has(p.id)); tidy(W); }
// Đưa tấm vào chuỗi: sid là tên chuỗi, 'new' là chuỗi mới, null là tách ra thành tấm lẻ.
function setStr(C, W, ids, sid) {
  const S = new Set(ids), L = W.pvs.filter(p => S.has(p.id)); if (!L.length) return ''; if (!sid) { for (const p of L) p.s = null; tidy(W); return; }
  const t = sid === 'new' ? null : W.strs.find(s => s.id === sid), have = t ? W.pvs.filter(p => p.s === sid && !S.has(p.id)) : [], z = t?.z ?? L[0].z, N = limOf(C, W, z), all = [...have, ...L]; if (L.some(p => p.z !== z)) return t ? 'Tấm và chuỗi phải cùng nhóm. Chuyển nhóm trước.' : 'Các tấm đang ở nhiều nhóm. Chọn tấm trong cùng một nhóm.'; if (new Set(all.map(p => p.f)).size > 1) return 'Hai mặt mái hướng nắng khác nhau, không nối chung một chuỗi.'; if (all.length > N) return `Mỗi chuỗi tối đa ${N} tấm, chọn vậy là ${all.length} tấm.`;
  const id = t?.id ?? nextId(W, 'str'); if (!t) W.strs.push({id, z}); for (const p of L) p.s = id; tidy(W);
}
// Ghép tấm lẻ: chuỗi liền kề còn thiếu thì điền vào trước, còn lại chia thành chuỗi mới.
function joinLoose(C, W, zid, only) {
  const N = limOf(C, W, zid), cnt = {}; for (const p of W.pvs) if (p.s) cnt[p.s] = (cnt[p.s] ?? 0) + 1; const touch = (a, b, g) => a.u < b.u + b.w + .03 && b.u < a.u + a.w + .03 && a.v < b.v + b.h + g && b.v < a.v + a.h + g;
  for (let go = true; go;) { go = false; for (const p of W.pvs) { if (p.s || p.z !== zid || only && !only.has(p.id)) continue; const b = boxOf(C, p), near = {}; for (const q of W.pvs) if (q.s && q.z === zid && q.f === p.f && cnt[q.s] < N && touch(b, boxOf(C, q), Math.max(.03, fa(C, p.f).f.rg + .01))) near[q.s] = (near[q.s] ?? 0) + 1; const s = Object.keys(near).sort((x, y) => near[y] - near[x] || cnt[x] - cnt[y])[0]; if (s) { p.s = s; cnt[s]++; go = true; } } }
  for (let f = 0; f < C.faces; f++) { const L = W.pvs.filter(p => !p.s && p.z === zid && p.f === f && (!only || only.has(p.id))), l = L.map(p => boxOf(C, p)); if (!L.length) continue; const m = splitStr(L.length, N).m; tagStrs(l, m, 0); const id = Array.from({length: m}, () => { const s = nextId(W, 'str'); W.strs.push({id: s, z: zid}); return s; }); L.forEach((p, i) => { p.s = id[l[i].s]; }); }
}
// Chia lại chuỗi của một Zone: chỉ đổi tấm nào thuộc chuỗi nào, không dời tấm.
function splitZone(C, W, zid) { const old = W.strs.filter(s => s.z === zid).map(s => s.id), N = limOf(C, W, zid), keep = W.strs.filter(s => s.z !== zid), add = []; for (let f = 0; f < C.faces; f++) { const L = W.pvs.filter(p => p.z === zid && p.f === f), l = L.map(p => boxOf(C, p)); if (!L.length) continue; const m = splitStr(L.length, N).m; tagStrs(l, m, 0); const id = Array.from({length: m}, () => { const s = old.shift() ?? nextId(W, 'str'); add.push({id: s, z: zid}); return s; }); L.forEach((p, i) => { p.s = id[l[i].s]; }); } W.strs = [...keep, ...add].sort((a, b) => noOf(a.id) - noOf(b.id)); }
// Đổi một chuỗi thành khối r hàng × c cột, giữ góc trên bên trái.
function shapeStr(C, W, sid, r, c) {
  const s = W.strs.find(q => q.id === sid), old = W.pvs.filter(p => p.s === sid); if (!s || !old.length) return ''; if (r * c > limOf(C, W, s.z)) return `Mỗi chuỗi tối đa ${limOf(C, W, s.z)} tấm.`; const {r: q, f} = old[0], d = sizeOf(C, old[0]), u0 = Math.min(...old.map(p => p.u)), v1 = Math.max(...old.map(p => p.v + sizeOf(C, p).h)), L = blockOf(C, f, u0, v1, d, r, c), m = nudge(C, W, L, new Set(old.map(p => p.id))); if (!m) return packStr(C, W, sid, r, c) ? undefined : `Mặt mái này không còn chỗ cho khối ${r} hàng × ${c} cột.`;
  const at = W.pvs.indexOf(old[0]), O = new Set(old), add = L.map((k, i) => ({id: old[i]?.id ?? nextId(W, 'pv'), f, u: k.u + m[0], v: k.v + m[1], r: q, s: sid, z: s.z})); W.pvs = [...W.pvs.slice(0, at), ...add, ...W.pvs.slice(at).filter(p => !O.has(p))];
}
// Xếp lại mọi chuỗi trên mái thành các khối gọn, dùng khi khối mới không chen vừa. Chỉ làm khi mọi chuỗi đều là khối chữ nhật.
function packStr(C, W, sid, r, c) {
  const I = strInfo(C, W); if (W.pvs.some(p => !p.s || p.r) || I.some(s => s.id !== sid && !s.rect)) return false; const o = packAll(C, I.map(s => ({id: s.id, r: s.id === sid ? r : s.r, c: s.id === sid ? c : s.c, f: s.f}))); if (o.miss.length) return false; const out = [];
  I.forEach((s, i) => { let n = 0; o.layout.forEach((l, f) => { for (const q of l) if (q.s === i) { if (overObs(q, obsOf(C), f, .05)) out.bad = 1; out.push({id: s.ids[n++] ?? nextId(W, 'pv'), f, u: q.u, v: q.v, r: 0, s: s.id, z: s.z}); } }); }); if (out.bad) return false; W.pvs = out; return true;
}
const packAll = (C, L) => { if (!C.F) return placeStrs(C.len, C.s, C.f, L, C.edge, C.faces); const layout = C.F.map(() => []), miss = []; for (const k of liveF(C)) { const Q = fa(C, k), ix = L.map((_, i) => i).filter(i => L[i].f === k), o = placeStrs(Q.len, Q.s, Q.f, ix.map(i => ({...L[i], f: 0})), C.edge, 1); layout[k] = o.layout[0].map(q => ({...q, s: ix[q.s]})); miss.push(...o.miss); } return {layout, miss}; };
const blockOf = (C, f, u0, v1, d, r, c) => Array.from({length: r * c}, (_, i) => ({f, ...d, u: u0 + colU({...fa(C, f).f, w: d.w}, i % c), v: v1 - (Math.floor(i / c) + 1) * d.h - rowG(fa(C, f).f, Math.floor(i / c))}));
// b: số thứ tự nhà, bỏ trống là mái nào còn chỗ cũng được.
function addStr(C, W, zid, b) {
  const FS = liveF(C).filter(ofHouse(C, b)), last = W.strs.filter(s => s.z === zid && (b == null || W.pvs.some(p => p.s === s.id && FS.includes(p.f)))).pop(), n = Math.min(limOf(C, W, zid), last ? W.pvs.filter(p => p.s === last.id).length : 8), f0 = last ? W.pvs.find(p => p.s === last.id).f : FS[0], d = {w: C.f.w, h: C.f.h}; let best = null;
  for (let k = n; k >= Math.min(2, n) && !best; k--) for (const f of [...new Set([f0, ...FS])].filter(f => f < C.faces)) { const Q = fa(C, f); for (const r of [1, 2, 3, 4].filter(r => k % r === 0)) { const L = blockOf(C, f, C.edge, Q.s - C.edge, d, r, k / r), on = W.pvs.filter(p => p.f === f), T = on.length ? L.map(q => ({...q, u: q.u - C.edge + Math.min(...on.map(p => p.u)), v: q.v - (Q.s - C.edge) + Math.min(...on.map(p => p.v)) - Q.f.rg})) : L, m = nudge(C, W, T, new Set()); if (m) { best = T.map(q => ({...q, u: q.u + m[0], v: q.v + m[1]})); break; } } if (best) break; }
  if (!best && b != null) return 'Nhà này không còn chỗ trống cho chuỗi mới.'; if (!best) return addAuto(C, W, zid, n) ?? (tight(C, W) ? addStr(C, W, zid) : noRoom(0)); const s = nextId(W, 'str'), out = []; W.strs.push({id: s, z: zid}); for (const q of best) { const id = nextId(W, 'pv'); W.pvs.push({id, f: q.f, u: q.u, v: q.v, r: 0, s, z: zid}); out.push(id); } return out;
}
// Chọn cụm a hàng × b tấm trên một mặt mái, tính từ tấm ở góc trên bên trái của phần đang chọn. Gần mép thì lùi lại cho đủ.
const lineOf = l => { const y = q => q.v + q.h / 2, R = []; for (const q of l.slice().sort((a, b) => y(b) - y(a))) { const r = R[R.length - 1]; r && y(r[0]) - y(q) < .1 ? r.push(q) : R.push([q]); } for (const r of R) r.sort((a, b) => a.u - b.u); return R; };
function blockPick(l, ids, a, b) {
  const S = new Set(ids), sel = lineOf(l.filter(q => S.has(q.id))), R = lineOf(l), p0 = sel[0]?.[0]; if (!p0) return []; const row = R.find(r => r.includes(p0)); b = Math.max(1, Math.min(b, row.length)); const j = Math.min(row.indexOf(p0), row.length - b), x0 = row[j].u, x1 = row[j + b - 1].u + row[j + b - 1].w, on = q => q.u + q.w / 2 > x0 && q.u + q.w / 2 < x1, ok = R.filter(r => r.some(on)); a = Math.max(1, Math.min(a, ok.length)); const i = Math.min(ok.indexOf(row), ok.length - a); return ok.slice(i, i + a).flatMap(r => r.filter(on)).map(q => q.id);
}
// ---------- Zone ----------
function newZone(C, W, ids = []) { const id = nextId(W, 'zone'); W.zones.push({id, name: 'Nhóm ' + String(noOf(id)).padStart(2, '0')}); if (ids.length) toZone(C, W, ids, id); return id; }
// Chuỗi được chọn trọn thì đi cả chuỗi. Chọn một phần thì phần đó tách ra.
function toZone(C, W, ids, zid) { const S = new Set(ids), L = W.pvs.filter(p => S.has(p.id)), part = new Set(W.pvs.filter(p => !S.has(p.id) && p.s).map(p => p.s)); for (const s of W.strs) if (!part.has(s.id) && L.some(p => p.s === s.id)) s.z = zid; for (const p of L) p.z = zid; regroup(C, W, ids, part); tidy(W); }
function delZone(W, zid) { if (W.zones.length < 2) return 'Phải còn ít nhất một nhóm.'; const to = W.zones.find(z => z.id !== zid).id; W.zones = W.zones.filter(z => z.id !== zid); for (const l of [W.pvs, W.strs]) for (const q of l) if (q.z === zid) q.z = to; for (const k in W.eq) if (W.eq[k] === zid) W.eq[k] = to; }

// ---------- Quan hệ chuỗi, inverter ----------
// Thiết bị thuộc Zone nào: theo người dùng chọn. Chưa chọn thì inverter tự chia cho các Zone theo số tấm.
function zoneOfDev(W, D) {
  const out = {}, inv = D.filter(d => d.kind === 'inv'), Z = W.zones.map(z => ({id: z.id, n: W.pvs.filter(p => p.z === z.id).length, k: 0})).filter((z, i) => z.n || !i); for (const d of D) out[d.id] = W.zones.some(z => z.id === W.eq?.[d.id]) ? W.eq[d.id] : null;
  for (const d of inv) { if (out[d.id]) { const z = Z.find(q => q.id === out[d.id]); if (z) z.k++; } } for (const d of inv) if (!out[d.id]) { const z = Z.slice().sort((a, b) => a.k / Math.max(a.n, .1) - b.k / Math.max(b.n, .1) || b.n - a.n)[0]; z.k++; out[d.id] = z.id; }
  for (const d of D) out[d.id] ??= d.kind === 'bess' && out['inv' + noOf(d.id)] || W.zones[0].id; return out;
}
// Chia đều chuỗi cho inverter trong cùng Zone, chuỗi gần nhau về chung máy. Chỉ là quan hệ quản lý, chưa phải sơ đồ cắm MPPT.
function linkInv(W, D) {
  const at = zoneOfDev(W, D), out = {}; for (const z of W.zones) { const I = D.filter(d => d.kind === 'inv' && at[d.id] === z.id).map(d => d.id), S = W.strs.filter(s => s.z === z.id).map(s => { const l = W.pvs.filter(p => p.s === s.id); return {id: s.id, f: l[0]?.f ?? 0, u: l.reduce((t, p) => t + p.u, 0) / (l.length || 1)}; }).sort((a, b) => a.f - b.f || a.u - b.u || noOf(a.id) - noOf(b.id)); S.forEach((s, i) => { out[s.id] = I.length ? I[Math.min(I.length - 1, Math.floor(i * I.length / S.length))] : null; }); }
  return {str: out, dev: at};
}
function strInfo(C, W, link) { return W.strs.map(s => { const l = W.pvs.filter(p => p.s === s.id), a = new Set(l.map(p => Math.round(p.v * 20))).size, b = new Set(l.map(p => Math.round(p.u * 20))).size; return {...s, n: l.length, f: l[0]?.f ?? 0, ids: l.map(p => p.id), rect: a * b === l.length && new Set(l.map(p => p.r)).size === 1, r: a, c: b, inv: link?.str[s.id] ?? null}; }); }

// ---------- Danh mục đối tượng và nguồn của khối lượng ----------
const PVCODE = {ja: 'JA', longi: 'Longi', jinko: 'Jinko', aiko: 'Aiko', canadian: 'Cana', tcl: 'TCL'}, PVKNOWN = {Longi: [620, 625, 635], JA: [620, 625, 630, 635], Jinko: [620, 625, 630, 635], Cana: [620, 625, 630], Aiko: [620, 635, 645], TCL: [620, 625, 630]};
const pvCode = p => { const k = Object.keys(PVCODE).find(k => p.brand.toLowerCase().includes(k)), c = k && `PV-${PVCODE[k]}-${p.w}`; return c && PVKNOWN[PVCODE[k]].includes(p.w) ? c : ''; };
const ITEMCODE = {rail: 'RL-AL-4200', mid: 'CL-PV-MID-30', end: 'CL-PV-END-30', dcp: 'Cable-DC-Red', dcn: 'Cable-DC-Black', mc4: 'DC-MC4-PAIR', ct: 'CB-SIG-CT-7C25', l20: 'PE-RAIL-END', leaf: 'PE-LUG-FRAME30', clip: 'CB-CLIP-UV', pvc: 'CON-PVC-D25'};
// Bốn nguồn: VE đếm hoặc đo trên mô hình, SUY tính từ đối tượng đã vẽ, UOC theo mức tạm, TAY do người dùng nhập, GOI trọn gói.
const SRC = {VE: 'Đo, đếm trên mô hình', SUY: 'Tính theo đối tượng', UOC: 'Ước tính', TAY: 'Nhập tay', GOI: 'Trọn gói'};
const TRACE = {thang: ['VE', 'th'], walk: ['VE', 'walk'], pv: ['VE', 'pv'], inv: ['VE', 'inv'], bess: ['VE', 'bess'], steel: ['SUY', 'pv'], rail: ['VE', 'rail'], foot_ton: ['SUY', 'rail'], foot_bt: ['SUY', 'rail'], patU: ['SUY', 'rail'], hook: ['SUY', 'pv'], mid: ['SUY', 'rail'], end: ['SUY', 'rail'], hdpe: ['LEN', 'grid'], hdpeb: ['LEN', 'back'], tray50: ['SUY', 'inv'], lid: ['SUY', 'inv'], flex25: ['SUY', 'inv'], con25: ['SUY', 'inv'], flex40: ['SUY', 'inv'], con38: ['SUY', 'inv'], pvc: ['LEN', 'dc'], pvcj: ['LEN', 'dc'], dcp: ['LEN', 'dc'], dcn: ['LEN', 'dc'], mc4: ['SUY', 'str'], batw: ['SUY', 'bess'], grid: ['LEN', 'grid'], gpe: ['LEN', 'grid'], back: ['LEN', 'back'], bpe: ['LEN', 'back'], acm: ['SUY', 'inv'], acmpe: ['SUY', 'inv'], ct: ['LEN', 'ct'], db: ['VE', 'db'], prio: ['VE', 'prio'], cv6: ['LEN', 'pe'], l20: ['SUY', 'rail'], leaf: ['SUY', 'pv'], clip: ['SUY', 'pv'], work: ['SUY', 'pv']};
const LENKEY = {grid: 'dGrid', back: 'dBack', dc: 'dPV', ct: 'dCT', pe: ''};
// S: {V, D, M} của công trình. Trả về mọi đối tượng, mỗi đối tượng thuộc đúng một Zone, và từng dòng khối lượng kèm nguồn.
function objectsOf(R, W, {V = {}, D = {}} = {}) {
  const G = geom(R), dev = devices(R, V, G), T = routes(R, G, dev, V.way), L = linkInv(W, dev), C = ctxOf(R), out = [], add = o => { out.push({attrs: {}, rel: {}, ...o}); return o; }, m2 = x => +x.toFixed(2), z0 = W.zones[0].id, code = pvCode(R.panel), byZone = z => W.pvs.filter(p => p.z === z);
  for (const z of W.zones) add({id: z.id, k: 'zone', name: z.name, zone: z.id, qty: m2(byZone(z.id).length * R.panel.w / 1000), unit: 'kWp', attrs: {max: z.max ?? null}, how: 'Cộng từ tấm pin trong nhóm'});
  for (const s of strInfo(C, W, L)) add({id: s.id, k: 'str', name: 'Chuỗi ' + s.id, zone: s.z, qty: s.n, unit: 'tấm', at: roofName(C, s.f), attrs: {voc: m2(s.n * R.panel.voc * 1.06)}, rel: {inv: s.inv, pv: s.ids}, how: 'Đếm tấm trong chuỗi'});
  for (const p of W.pvs) add({id: p.id, k: 'pv', name: R.panel.name, code, zone: p.z, qty: 1, unit: 'tấm', at: `${C.faces > 1 ? roofName(C, p.f) + ', ' : ''}cách trái ${VNn2(p.u)} m, cách diềm ${VNn2(p.v)} m`, attrs: {w: R.panel.a, l: R.panel.b, wp: R.panel.w, f: p.f, u: r3(p.u), v: r3(p.v), r: p.r}, rel: {str: p.s, inv: p.s ? L.str[p.s] : null}, how: 'Đếm', boq: ['pv']});
  const rl = railsOf(R); for (let i = 0; i < rl.length; i += 2) { const q = rl[i], n = railLen(R, q), on = R.layout[q.f].find(p => q.h ? p.v < q.a[1] && p.v + p.h > q.a[1] && p.u < q.b[0] && p.u + p.w > q.a[0] : p.u < q.a[0] && p.u + p.w > q.a[0] && p.v < q.b[1] && p.v + p.h > q.a[1]); add({id: idN('RAIL', i / 2 + 1, 2), k: 'rail', name: 'Cặp rail nhôm', code: ITEMCODE.rail, zone: on?.z ?? z0, qty: m2(2 * n), unit: 'm', at: `${C.faces > 1 ? roofName(C, q.f) + ', ' : ''}2 thanh, mỗi thanh ${VNn2(n)} m`, attrs: {i}, how: 'Đo chiều dài', boq: ['rail']}); }
  for (const d of dev) add({id: d.id, k: d.kind === 'cab' ? d.id : d.kind, name: d.name, code: d.known ? d.code : '', zone: L.dev[d.id], qty: 1, unit: d.kind === 'cab' ? 'tủ' : 'bộ', at: `${wallName(G, d.w)}, đáy cao ${VNn2(d.z)} m`, attrs: {w3: d.w3, wall: d.w, u: r3(d.u), z: r3(d.z)}, rel: d.kind === 'inv' ? {str: Object.keys(L.str).filter(s => L.str[s] === d.id)} : {}, how: 'Đếm', boq: d.kind === 'inv' ? ['inv'] : d.kind === 'bess' ? ['bess'] : d.id === 'meter' || d.id === 'main' ? [] : [d.id]});
  for (const t of T) if (!t.inner && t.id !== 'svc') { const len = t.id === 'pe' ? t.runs.filter(r => r.bond).reduce((a, r) => a + pathLen(r.p), 0) : t.len; add({id: t.id, k: 'route', name: t.name, code: t.code, zone: L.dev.db, qty: m2(len * (t.wires || 1)), unit: 'm', at: t.wires ? `${t.wires} dây, trung bình ${VNn2(t.len)} m` : t.spec, rel: {from: 'db', to: {grid: 'main', back: 'prio', ct: 'main', dc: 'PV', pe: 'rail'}[t.id]}, how: 'Đo theo tuyến', boq: Object.keys(TRACE).filter(k => TRACE[k][0] === 'LEN' && TRACE[k][1] === t.id)}); }
  (R.obs ?? []).forEach((o, i) => add({id: o.id ?? 'VC' + (i + 1), ...(isWalk(o) ? {k: 'walk', qty: m2(wkLen(o)), unit: 'm', how: 'Đo chiều dài', boq: ['walk']} : {k: 'ob', qty: m2(o.w * o.d), unit: 'm²', how: 'Không vào khối lượng'}), i, name: o.n, zone: z0, at: `${VNn2(o.w)} × ${VNn2(o.d)} m, cao ${VNn2(o.h)} m`, attrs: {...o}}));
  for (const q of thangOf(R, G)) add({id: q.id ?? 'TH' + (q.i + 1), k: 'th', i: q.i, name: LADDER, zone: z0, qty: m2(q.len), unit: 'm', at: `${wallName(G, q.w)}, ${THK[q.k].toLowerCase()}, ${q.nb} tay thang`, attrs: {...R.th[q.i]}, how: 'Đo chiều dài', boq: ['thang']});
  const boq = R.items.map(i => { const [s, k] = TRACE[i.id] ?? (/^steel_/.test(i.id) ? TRACE.steel : null) ?? [i.unit === 'gói' || i.unit === 'hệ' ? 'GOI' : 'UOC'], src = s === 'LEN' ? useV(V, D) ? 'VE' : D[LENKEY[k]] != null ? 'TAY' : 'UOC' : s, of = k ? out.filter(o => k === 'inv' ? o.k === 'inv' : o.k === k || o.id === k) : []; return {id: i.id, g: i.g, name: i.name, unit: i.unit, qty: i.qty, code: i.id === 'pv' ? code : i.id === 'dcp' || i.id === 'dcn' ? `${ITEMCODE[i.id]}${R.dcw.s}mm2` : ITEMCODE[i.id] ?? (['grid', 'back', 'inv', 'bess', 'db', 'prio'].includes(i.id) ? of[0]?.code ?? '' : ''), note: i.note, src, of: of.map(o => o.id)}; });
  return {list: out, boq, link: L, D: dev, T};
}
const VNn2 = x => (+x).toLocaleString('vi-VN', {maximumFractionDigits: 2});
if (typeof module !== 'undefined') module.exports = {faceRows, setFaces, evenFaces, tightFace, blockPick, lineOf, pack, unpack, ctxOf, sigOf, freeze, layoutOf, badPv, nudge, planPV, applyPV, resizePV, settle, fixBad, turnPv, movePv, fillFaces, ofHouse, copyPv, delPv, setStr, joinLoose, splitZone, shapeStr, addStr, newZone, toZone, delZone, zoneOfDev, linkInv, strInfo, objectsOf, boxOf, limOf, SRC};

// Mặt trời và bóng che. Chỉ có số, không vẽ. Giờ Việt Nam (UTC+7), góc tính bằng độ, hướng tính từ bắc theo chiều kim đồng hồ.
'use strict';
const NG0 = {v: 1}, NG_ALT = 10, NG_STEP = 10;      // Xét bóng khi mặt trời cao hơn 10°, cứ 10 phút một lần
const NG_MAU = [['#ffd54a', 'Dưới 1 giờ'], ['#ff8a1f', '1 đến 3 giờ'], ['#d42a2a', 'Trên 3 giờ']], ngMau = p => p < 60 ? 0 : p <= 180 ? 1 : 2;
// Vị trí mặt trời ngày d (không ghi thì ngày 21) của tháng m, lúc t giờ. Công thức NOAA rút gọn, lệch dưới nửa độ.
function sunAt(lat, lng, m, t, d = 21) {
  const P = Math.PI / 180, N = Math.floor(275 * m / 9) - 2 * Math.floor((m + 9) / 12) + d - 30, g = 2 * Math.PI / 365 * (N - 1 + (t - 12) / 24);
  const eq = 229.18 * (.000075 + .001868 * Math.cos(g) - .032077 * Math.sin(g) - .014615 * Math.cos(2 * g) - .040849 * Math.sin(2 * g)), de = .006918 - .399912 * Math.cos(g) + .070257 * Math.sin(g) - .006758 * Math.cos(2 * g) + .000907 * Math.sin(2 * g) - .002697 * Math.cos(3 * g) + .00148 * Math.sin(3 * g);
  const ha = ((t * 60 + eq + 4 * lng - 420) / 4 - 180) * P, a = lat * P, up = Math.sin(a) * Math.sin(de) + Math.cos(a) * Math.cos(de) * Math.cos(ha), e = -Math.cos(de) * Math.sin(ha), n = Math.cos(a) * Math.sin(de) - Math.sin(a) * Math.cos(de) * Math.cos(ha);
  return {alt: Math.asin(Math.max(-1, Math.min(1, up))) / P, az: (Math.atan2(e, n) / P + 360) % 360};
}
// Giờ mọc và lặn theo mép trên mặt trời như lịch vẫn ghi, làm tròn phút.
function sunDay(lat, lng, m, d) { const f = (a, b) => { for (let i = 0; i < 30; i++) { const c = (a + b) / 2; sunAt(lat, lng, m, c, d).alt > -.833 === sunAt(lat, lng, m, b, d).alt > -.833 ? b = c : a = c; } return Math.round((a + b) * 30) / 60; }; return {rise: f(3, 12), set: f(12, 21)}; }
// Hướng tới mặt trời theo trục nhà: x dọc nóc, y vào trong, z lên. az0 là hướng mặt trước nhà.
const sunDir = ({az, alt}, az0) => { const P = Math.PI / 180, r = (az - az0 + 180) * P, c = Math.cos(alt * P); return [Math.sin(r) * c, Math.cos(r) * c, Math.sin(alt * P)]; };
// Vòng cung mặt trời đi trong ngày, từ lúc mọc tới lúc lặn: [giờ, hướng].
function sunArc(lat, lng, m, d, az0) { const {rise, set} = sunDay(lat, lng, m, d), n = Math.round((set - rise) * 12); return Array.from({length: n + 1}, (_, i) => { const t = rise + (set - rise) * i / n; return [t, sunDir(sunAt(lat, lng, m, t, d), az0)]; }); }
const gio = t => { const p = Math.round(t * 60); return `${Math.floor(p / 60)}:${String(p % 60).padStart(2, '0')}`; };
const ngWin = l => l.map(([a, b]) => `${gio(a)}–${gio(b)}`).join(' và ');
// ---------- Cây hộp bao, để dò tia nắng nhanh ----------
// tri: 9 số mỗi tam giác. tag: mã vật của từng tam giác.
function bvhOf(tri, tag) {
  const n = tag.length, ix = Uint32Array.from({length: n}, (_, i) => i), c = new Float32Array(3 * n), box = [], a = [], b = []; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) c[3 * i + k] = (tri[9 * i + k] + tri[9 * i + 3 + k] + tri[9 * i + 6 + k]) / 3;
  const make = (s, e) => { const id = a.length, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], cl = [1e9, 1e9, 1e9], ch = [-1e9, -1e9, -1e9]; for (let j = s; j < e; j++) for (let k = 0; k < 3; k++) { const i = ix[j]; for (let v = 0; v < 9; v += 3) { const x = tri[9 * i + v + k]; if (x < lo[k]) lo[k] = x; if (x > hi[k]) hi[k] = x; } const x = c[3 * i + k]; if (x < cl[k]) cl[k] = x; if (x > ch[k]) ch[k] = x; }
    box.push(...lo, ...hi); a.push(0); b.push(0); if (e - s <= 4) { a[id] = s; b[id] = -(e - s); return id; } const w = [0, 1, 2].map(k => ch[k] - cl[k]), k = w.indexOf(Math.max(...w)); ix.subarray(s, e).sort((p, q) => c[3 * p + k] - c[3 * q + k]); const m = (s + e) >> 1; a[id] = make(s, m); b[id] = make(m, e); return id; };
  if (n) make(0, n); return {tri, tag, ix, box: Float64Array.from(box), a, b, n};
}
// Mã vật gần nhất mà tia từ o theo hướng d chạm phải, không chạm gì thì -1. skip(mã) là vật bỏ qua.
function bvhHit(B, o, d, skip) {
  if (!B.n) return -1; const {tri, tag, ix, box, a, b} = B, st = [0], v = d.map(x => 1 / (Math.abs(x) < 1e-9 ? 1e-9 : x)); let best = 1e9, got = -1;
  while (st.length) { const id = st.pop(), q = 6 * id; let t0 = 0, t1 = best; for (let k = 0; k < 3; k++) { const x = (box[q + k] - 1e-5 - o[k]) * v[k], y = (box[q + 3 + k] + 1e-5 - o[k]) * v[k]; t0 = Math.max(t0, Math.min(x, y)); t1 = Math.min(t1, Math.max(x, y)); } if (t0 > t1) continue; if (b[id] >= 0) { st.push(a[id], b[id]); continue; }
    for (let j = a[id]; j < a[id] - b[id]; j++) { const i = 9 * ix[j], g = tag[ix[j]]; if (skip?.(g)) continue; const ax = tri[i + 3] - tri[i], ay = tri[i + 4] - tri[i + 1], az = tri[i + 5] - tri[i + 2], bx = tri[i + 6] - tri[i], by = tri[i + 7] - tri[i + 1], bz = tri[i + 8] - tri[i + 2], px = d[1] * bz - d[2] * by, py = d[2] * bx - d[0] * bz, pz = d[0] * by - d[1] * bx, det = ax * px + ay * py + az * pz; if (Math.abs(det) < 1e-10) continue;
      const tx = o[0] - tri[i], ty = o[1] - tri[i + 1], tz = o[2] - tri[i + 2], u = (tx * px + ty * py + tz * pz) / det; if (u < 0 || u > 1) continue; const qx = ty * az - tz * ay, qy = tz * ax - tx * az, qz = tx * ay - ty * ax, w = (d[0] * qx + d[1] * qy + d[2] * qz) / det; if (w < 0 || u + w > 1) continue; const t = (bx * qx + by * qy + bz * qz) / det; if (t > 1e-3 && t < best) { best = t; got = g; } } }
  B.t = best; return got;      // B.t: tia vừa xét đi được bao xa thì chạm
}
// Các mốc giờ để xét bóng trong một ngày.
function ngSteps(lat, lng, m, az0, d) { const L = []; for (let p = 300; p <= 1140; p += NG_STEP) { const s = sunAt(lat, lng, m, p / 60, d); if (s.alt >= NG_ALT) L.push({t: p / 60, d: sunDir(s, az0)}); } return L; }
// Một tấm pin: các điểm dò P, pháp tuyến n. Trả về từng mốc có mấy điểm bị che, che bởi vật nào, và phần nắng trực tiếp bị mất.
// Mặt mái quay khuất mặt trời thì không tính là bóng che, ghi riêng ở back.
function ngItem(B, P, n, L, skip) {
  const hit = new Uint8Array(L.length), back = new Uint8Array(L.length), by = new Map(); let sun = 0, lost = 0;
  L.forEach((s, i) => { const k = s.d[0] * n[0] + s.d[1] * n[1] + s.d[2] * n[2]; if (k <= .02) { back[i] = 1; return; } let c = 0; for (const p of P) { const g = bvhHit(B, p, s.d, skip); if (g >= 0) { c++; by.set(g, (by.get(g) ?? 0) + 1); } } hit[i] = c; sun += k; lost += k * c / P.length; });
  return {hit, back, by, sun, lost, phut: hit.reduce((t, x) => t + (x ? NG_STEP : 0), 0)};
}
// Gộp các mốc bị che thành khung giờ.
function ngSpans(items, L, key = 'hit') { const out = []; let s = null; const h = NG_STEP / 120; L.forEach((q, i) => { const on = items.some(x => x[key][i]); if (on && s == null) s = q.t - h; if (!on && s != null) { out.push([s, L[i - 1].t + h]); s = null; } }); if (s != null) out.push([s, L[L.length - 1].t + h]); return out; }
// ---------- Công suất theo bức xạ ----------
// Ước tính, không phải số đo. Trời trong: trực xạ theo bề dày khí quyển, tán xạ bằng 1/10 trực xạ. Bức xạ lên từng nhóm tấm theo góc nắng, bóng che chỉ chặn phần trực xạ.
// Công suất = kWp × bức xạ / 1000, trừ hao do tấm nóng và 10% bụi, dây, inverter. Vượt tổng công suất AC của inverter thì bị cắt.
// Ngày trung bình: hạ bức xạ cho tới khi mặt phẳng nghiêng 10° về nam, không bị che, ra đúng sản lượng tháng của tỉnh (pv, kWh mỗi kWp). Trộn ba kiểu trời 0,5, 1 và 1,5 như lúc tính hoàn vốn.
const PW_HAO = .9, PW_NHIET = .003, PW_STEP = 5;
const pwRa = g => g <= 0 ? 0 : g / 1000 * (1 - PW_NHIET * (5 + .03 * g)) * PW_HAO;      // không khí 30°C, tấm nóng thêm 3°C mỗi 100 W/m²
function sunRa(alt) { if (alt <= 0) return [0, 0]; const z = Math.sin(alt * Math.PI / 180), am = 1 / (z + .50572 * (alt + 6.07995) ** -1.6364), b = 1361 * .7 ** (am ** .678); return [b, b * .1]; }
function pwLen(n, d, [b, k], che = 0) { return b * Math.max(0, n[0] * d[0] + n[1] * d[1] + n[2] * d[2]) * (1 - che) + k * (1 + n[2]) / 2 + .2 * (b * d[2] + k) * (1 - n[2]) / 2; }
// g: các nhóm tấm {n pháp tuyến theo trục nhà, kwp, che(t) phần bị che 0 tới 1}. troi: 'dep' hoặc 'tb'.
function pwDay({lat, lng, m, d = 21, az0, g, ac, pv, days, troi}) {
  const {rise, set} = sunDay(lat, lng, m, d), N = Math.max(2, Math.round((set - rise) * 60 / PW_STEP)), h = (set - rise) / N, T = Array.from({length: N + 1}, (_, i) => rise + h * i), kwp = g.reduce((t, q) => t + q.kwp, 0), sum = l => l.reduce((t, x, i) => t + (i ? (x + l[i - 1]) / 2 * h : 0), 0), ref = sunDir({az: 180, alt: 80}, az0);
  const S = T.map(t => { const s = sunAt(lat, lng, m, t, d), r = sunRa(s.alt), v = sunDir(s, az0); return {ref: r[0] ? pwLen(ref, v, r) : 0, g: g.map(q => r[0] ? pwLen(q.n, v, r, q.che?.(t) ?? 0) : 0)}; });
  let F = [1]; if (troi === 'tb') { const mix = k => { const c = Math.min(Math.max(1, k), 1.5 * k); return [2 * k - c, k, c]; }, want = pv / days; let k = .65; for (let i = 0; i < 6; i++) { const f = mix(k), e = sum(S.map(q => f.reduce((t, x) => t + pwRa(q.ref * x), 0) / 3)); k *= want / e; } F = mix(k); }
  const avg = f => F.reduce((t, x) => t + f(x), 0) / F.length, dc = S.map(q => avg(x => q.g.reduce((t, w, i) => t + g[i].kwp * pwRa(w * x), 0))), p = S.map(q => avg(x => Math.min(ac || 1e9, q.g.reduce((t, w, i) => t + g[i].kwp * pwRa(w * x), 0)))), ra = S.map(q => avg(x => q.g.reduce((t, w, i) => t + w * x * g[i].kwp, 0) / (kwp || 1)));
  const e = [0]; for (let i = 1; i <= N; i++) e.push(e[i - 1] + (p[i] + p[i - 1]) / 2 * h); const top = p.reduce((b, x, i) => x > p[b] + 1e-9 ? i : b, 0), E0 = sum(dc);
  return {T, rise, set, h, p, dc, ra, e, E: e[N], cut: Math.max(0, E0 - e[N]), top: {p: p[top], t: T[top]}, one: g.map((q, j) => S.map(s => avg(x => q.kwp * pwRa(s.g[j] * x)))), kwp, ac};
}
const pwAt = (Q, k, t) => { const L = Q[k], x = Math.max(0, Math.min(L.length - 1, (t - Q.rise) / Q.h)), i = Math.min(L.length - 2, Math.floor(x)); return L[i] + (L[i + 1] - L[i]) * (x - i); };
if (typeof module !== 'undefined') module.exports = {pwDay, pwAt, pwRa, sunRa, bvhHit, bvhOf, gio, ngItem, ngSpans, ngSteps, ngWin, sunArc, sunAt, sunDay, sunDir};

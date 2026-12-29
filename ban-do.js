// Bản đồ: tọa độ từ link Google Maps, ảnh vệ tinh người dùng dán vào, chỉnh đúng tỷ lệ rồi đặt mái, vật cản, nhà bên cạnh lên đó.
// Mọi vị trí ghi bằng mét, gốc là giữa ảnh, x sang đông, y xuống nam (bắc ở trên). Kích thước mái luôn lấy từ thiết kế, nên bản đồ, mặt bằng và 3D là một.
'use strict';
const TINH = {'Tuyên Quang': [21.82, 105.21], 'Cao Bằng': [22.67, 106.26], 'Lai Châu': [22.39, 103.47], 'Lào Cai': [22.34, 104.15], 'Thái Nguyên': [21.59, 105.84], 'Điện Biên': [21.39, 103.02], 'Lạng Sơn': [21.85, 106.76], 'Sơn La': [21.33, 103.91], 'Phú Thọ': [21.32, 105.4], 'Bắc Ninh': [21.19, 106.07], 'Quảng Ninh': [20.95, 107.08], 'Hà Nội': [21.03, 105.85], 'Hải Phòng': [20.86, 106.68], 'Hưng Yên': [20.65, 106.06], 'Ninh Bình': [20.25, 105.97], 'Thanh Hóa': [19.81, 105.78], 'Nghệ An': [18.67, 105.69], 'Hà Tĩnh': [18.34, 105.91], 'Quảng Trị': [16.82, 107.1], 'Huế': [16.46, 107.59], 'Đà Nẵng': [16.05, 108.21], 'Quảng Ngãi': [15.12, 108.8], 'Gia Lai': [13.98, 108], 'Đắk Lắk': [12.67, 108.04], 'Khánh Hòa': [12.24, 109.19], 'Lâm Đồng': [11.94, 108.44], 'Đồng Nai': [10.95, 106.84], 'Tây Ninh': [11.31, 106.1], 'TP. Hồ Chí Minh': [10.78, 106.7], 'Đồng Tháp': [10.46, 105.63], 'An Giang': [10.37, 105.43], 'Vĩnh Long': [10.25, 105.97], 'Cần Thơ': [10.03, 105.78], 'Cà Mau': [9.18, 105.15]};
const nearProv = (a, b) => Object.keys(TINH).reduce((m, k) => { const d = Math.hypot(TINH[k][0] - a, (TINH[k][1] - b) * Math.cos(a * Math.PI / 180)); return d < m[1] ? [k, d] : m; }, ['', 9])[0];
// Đọc tọa độ trong link hoặc dòng chữ "10.77, 106.66". Ưu tiên điểm ghim, sau đó tới giữa màn hình.
function readLoc(s) {
  s = String(s ?? '').trim(); if (!s) return null; try { s = decodeURIComponent(s); } catch {}
  const n = '(-?\\d{1,3}\\.\\d{2,})', m = s.match(new RegExp(`!3d${n}!4d${n}`)) ?? s.match(new RegExp(`[?&](?:q|query|ll|center|destination)=(?:loc:)?${n},\\s*\\+?${n}`)) ?? s.match(new RegExp(`/(?:search|place|dir)/(?:[^@]*/)?${n},\\s*\\+?${n}`)) ?? s.match(new RegExp(`@${n},${n}`)) ?? s.match(new RegExp(`^\\(?${n}\\s*[,; ]\\s*${n}\\)?$`));
  if (m && Math.abs(m[1]) <= 90 && Math.abs(m[2]) <= 180) return {lat: +m[1], lng: +m[2]};
  return {err: /goo\.gl|g\.co/.test(s) ? 'Link rút gọn không có tọa độ. Mở link đó trên trình duyệt, đợi bản đồ hiện ra rồi chép link dài ở thanh địa chỉ.' : 'Chưa đọc được tọa độ. Dán link Google Maps dài, hoặc gõ dạng 10.7769, 106.7009.'};
}
const mapURL = (M, name) => M?.lat != null ? `https://www.google.com/maps/@${M.lat},${M.lng},60m/data=!3m1!1e3` : `https://www.google.com/maps?q=${encodeURIComponent(name || 'Việt Nam')}&t=k&z=${name ? 20 : 6}&hl=vi`;
const pinURL = M => `https://www.google.com/maps?q=${M.lat},${M.lng}`;

// ---------- Ảnh: để trong IndexedDB vì nặng, khóa là mã công trình ----------
const anh = {mem: {}, db: null};
const anhDB = () => anh.db ??= new Promise((ok, no) => { const q = indexedDB.open('domi-anh', 1); q.onupgradeneeded = () => q.result.createObjectStore('anh'); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
const anhDo = (mode, f) => anhDB().then(d => new Promise((ok, no) => { const t = d.transaction('anh', mode), r = f(t.objectStore('anh')); t.oncomplete = () => ok(r.result); t.onerror = () => no(t.error); }));
const imgOf = url => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = url; });
async function anhGet(id) { if (!id) return null; if (id in anh.mem) return anh.mem[id]; anh.mem[id] = null; try { const url = await anhDo('readonly', s => s.get(id)); if (url) anh.mem[id] = await imgOf(url); } catch (e) { console.warn(e); } return anh.mem[id]; }
async function anhPut(id, file) {
  const src = URL.createObjectURL(file); try { const im = await imgOf(src), k = Math.min(1, 1800 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
    const url = c.toDataURL('image/jpeg', .86); anh.mem[id] = await imgOf(url); try { await anhDo('readwrite', s => s.put(url, id)); } catch (e) { console.warn(e); } return anh.mem[id]; } finally { URL.revokeObjectURL(src); }
}
const anhDel = id => { delete anh.mem[id]; return anhDo('readwrite', s => s.delete(id)).catch(() => {}); };
const anhCopy = async (a, b) => { const im = await anhGet(a); if (im) { anh.mem[b] = im; await anhDo('readwrite', s => s.put(im.src, b)).catch(() => {}); } };

// ---------- Quan hệ giữa nhà và bản đồ ----------
// û chạy dọc diềm mái trước, sang phải khi đứng trước nhà nhìn vào. n̂ hướng từ diềm trước vào trong.
const AZ = a => ((Math.atan2(-Math.sin(a), -Math.cos(a)) * 180 / Math.PI) % 360 + 360) % 360;      // hướng mặt trước, độ tính từ bắc
const huongOf = az => Object.keys(HUONG).reduce((b, k) => { const d = Math.abs((az - HUONG[k][1] + 540) % 360 - 180); return d < b[1] ? [k, d] : b; }, ['N', 999])[0];
const angOf = h => (HUONG[h ?? HUONG0][1] - 180) * Math.PI / 180;
function houseOn(M, R) {
  const G = geom(R), a = M?.a ?? angOf(R.huong), c = Math.cos(a), s = Math.sin(a), O = M?.O ?? [-(G.L * c + G.W * s) / 2, -(G.L * s - G.W * c) / 2];
  return {G, a, O, c, s, to: (x, y) => [O[0] + x * c + y * s, O[1] + x * s - y * c], of: (px, py) => { const X = px - O[0], Y = py - O[1]; return [X * c + Y * s, X * s - Y * c]; }};
}
// Những gì mô hình 3D cần: ảnh nền trải đúng chỗ, nhà bên cạnh.
function siteOf(M, im, R) {
  if (!M || !M.O && !M.nb?.length) return null; const H = houseOn(M, R), k = M.mpp, q = im && k && M.O ? [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([x, y]) => H.of(x * im.naturalWidth * k / 2, y * im.naturalHeight * k / 2)) : null;
  return {img: q ? im : null, quad: q, nb: (M.nb ?? []).map(b => { const [x, y] = H.of(b.x, b.y); return {x, y, w: b.w, d: b.d, a: H.a - b.a, h: b.fl * 3.4}; })};
}
// Nhà đứng yên, bản đồ dời (dx, dy) mét theo trục nhà, hoặc nhà và bản đồ xoay so với nhau quanh tâm nhà.
const slideMap = (M, R, dx, dy) => { const H = houseOn(M, R), p = H.to(dx, dy); return {a: H.a, O: [2 * H.O[0] - p[0], 2 * H.O[1] - p[1]]}; };
function turnMap(M, R, a) { const H = houseOn(M, R), m = H.to(H.G.L / 2, H.G.W / 2), c = Math.cos(a), q = Math.sin(a); return {a, O: [m[0] - (H.G.L * c + H.G.W * q) / 2, m[1] - (H.G.L * q - H.G.W * c) / 2]}; }
// Cắt vùng quanh nhà ra ảnh cho trang bản vẽ.
let sitePic = {};
function siteImg(M, im, R, ratio) {
  const H = houseOn(M, R), {G} = H, mid = H.to(G.L / 2, G.W / 2), W = Math.max(26, Math.hypot(G.L, G.W) * 2.3), w = W * Math.max(1, ratio), h = w / ratio, key = [im.src.length, M.mpp, mid, w, h].join();
  if (sitePic.key === key) return sitePic; const c = document.createElement('canvas'); c.width = 1500; c.height = Math.round(1500 / ratio); const g = c.getContext('2d'), k = 1500 / w, iw = im.naturalWidth * M.mpp * k, ih = im.naturalHeight * M.mpp * k; g.fillStyle = '#e8e4da'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high'; g.drawImage(im, c.width / 2 - mid[0] * k - iw / 2, c.height / 2 - mid[1] * k - ih / 2, iw, ih);
  return sitePic = {key, url: c.toDataURL('image/jpeg', .86), w, h, mid, H};
}
// Hình vẽ nhà, tấm pin, vật cản. P đổi mét ra điểm ảnh. Dùng chung cho màn hình và bản vẽ PDF.
// pv: {on: tập tên tấm đang chọn, ghost: phương án xem trước} khi vẽ trên màn hình; bản vẽ PDF không truyền.
function siteShapes(R, H, P, M, sel, no = [], pv = null) {
  const {G} = H, at = (x, y) => P(...H.to(x, y)), poly = (l, o) => `<polygon points="${l.map(p => p.map(v => v.toFixed(1)).join()).join(' ')}" ${o}/>`, fp = (f, u, v) => at(...G.roof(f, u, v, 0).slice(0, 2)); let g = '';
  for (const [i, b] of (no.includes('nb') ? [] : M?.nb ?? []).entries()) { const c = Math.cos(b.a), s = Math.sin(b.a), q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => P(b.x + x * b.w / 2 * c + y * b.d / 2 * s, b.y + x * b.w / 2 * s - y * b.d / 2 * c)); g += poly(q, `fill="#ffffff" fill-opacity=".35" stroke="${sel === 'nb' + i ? '#ff9d00' : '#5b6977'}" stroke-width="${sel === 'nb' + i ? 4 : 1.6}" data-pick="nb${i}"`); const m = P(b.x, b.y); g += T(m[0].toFixed(1), (m[1] + 4).toFixed(1), `Nhà bên, ${b.fl} tầng`, 12, `${MID} ${B6} ${INK} stroke="#fff" stroke-width="4" paint-order="stroke"`); }
  if (!no.includes('nha')) for (const b of [...blocksOf(R, G)].sort((a, c) => a.z0 - c.z0)) { const {L, W, flat} = b.G, q = (x, y) => at(...b.put([x, y, 0])), on = pv && (G.B ? pv.zone === b.z.id : pv.zone === '1'); g += poly([q(0, 0), q(L, 0), q(L, W), q(0, W)], `fill="#ffbc51" fill-opacity="${on ? .34 : .16}" stroke="${on ? '#e05f00' : '#ff8a00'}" stroke-width="${on ? 4 : 2.4}" data-pick="${G.B ? 'zn' + b.z.id : 'nha'}"`); if (!flat && b.R.faces === 2) { const [a, c] = [q(0, W / 2), q(L, W / 2)]; g += LN(...a.map(v => v.toFixed(1)), ...c.map(v => v.toFixed(1)), '#ff8a00', 1.6, 'stroke-dasharray="6 4" pointer-events="none"'); } }
  const quad = (f, q) => [fp(f, q.u, q.v), fp(f, q.u + q.w, q.v), fp(f, q.u + q.w, q.v + q.h), fp(f, q.u, q.v + q.h)];
  if (!no.includes('pv')) (R.layout ?? []).forEach((l, f) => l.forEach(q => { const on = pv?.on.has(q.id), bad = pv && R.bad?.has(q.id); g += poly(quad(f, q), pv ? `fill="${bad ? '#c22f2f' : q.s < 0 ? '#7b8794' : q.s % 2 ? '#1d3f73' : '#2f5c9c'}" fill-opacity="${on ? 1 : .86}" stroke="${on ? '#ffb000' : '#dbe5f2'}" stroke-width="${on ? 2.4 : .9}" data-pick="${q.id}"` : 'fill="#1d3f73" fill-opacity=".86" stroke="#dbe5f2" stroke-width=".9" pointer-events="none"'); }));
  if (pv && !no.includes('pv')) for (const {f, s, ids} of R.n ? stringsOf(R) : []) { const l = R.layout[f], q = l[ids[Math.floor(ids.length / 2)]], a = quad(f, q), w = Math.hypot(a[1][0] - a[0][0], a[1][1] - a[0][1]); if (w < 16) continue; const m = fp(f, q.u + q.w / 2, q.v + q.h / 2); g += T(m[0].toFixed(1), (m[1] + 4).toFixed(1), q.sid ?? s + 1, 11.5, `${MID} ${B7} fill="#fff" pointer-events="none"`); }
  if (pv?.ghost) for (const q of pv.ghost) g += poly(quad(q.f, q), 'fill="#1d9a4a" fill-opacity=".55" stroke="#fff" stroke-width="1.2" pointer-events="none"');
  const lab = []; let labT = '';      // nhãn vật cản sát nhau thì xếp lệch hàng, khỏi đè chữ
  if (!no.includes('nha')) (R.obs ?? []).forEach((o, i) => { const f = o.f || 0; if (!faceOK(R, f)) return; g += poly([fp(f, o.u, o.v), fp(f, o.u + o.w, o.v), fp(f, o.u + o.w, o.v + o.d), fp(f, o.u, o.v + o.d)], `fill="${isWalk(o) ? SAFEC : '#e8e0cf'}" fill-opacity=".92" stroke="${sel === 'ob' + i ? '#ff9d00' : '#7a4b12'}" stroke-width="${sel === 'ob' + i ? 4 : 1.4}" data-pick="ob${i}"`); const m = fp(f, o.u + o.w / 2, o.v + o.d / 2), lw = String(o.n).length * 6.2; for (let t = 0, y = m[1]; t < 8; t++) { m[1] = y + (t % 2 ? 1 : -1) * Math.ceil(t / 2) * 15; if (!lab.some(q => Math.abs(q[0] - m[0]) < (q[2] + lw) / 2 && Math.abs(q[1] - m[1]) < 14)) break; } lab.push([...m, lw]); labT += T(m[0].toFixed(1), (m[1] + 4).toFixed(1), o.n, 11.5, `${MID} ${B6} ${INK} stroke="#fff" stroke-width="4" paint-order="stroke" pointer-events="none"`); }); g += labT;
  if (!no.includes('nha')) for (const q of thangOf(R, G)) { const h = TH.w / 2, c = [[-h, 0], [h, 0], [h, TH.cach + .06], [-h, TH.cach + .06]].map(([s, o]) => G.wall(q.w, q.u + s, 0, q.k === 'san' ? -o : o)), on = sel === 'th' + q.i, [e0, e1] = [at(...c[0]), at(...c[1])], K = Math.max(1, 9 / (Math.hypot(e1[0] - e0[0], e1[1] - e0[1]) || 9)), m = [0, 1].map(j => c.reduce((t, p) => t + p[j], 0) / 4); g += poly(c.map(p => p.map((x, j) => j < 2 ? m[j] + (x - m[j]) * K : x)), `fill="${SAFEC}" stroke="${on ? '#ff9d00' : '#102541'}" stroke-width="${on ? 4 : 1.6}" data-pick="th${q.i}" style="cursor:move"`); }
  if (G.B && !no.includes('nha')) for (const b of G.B) { const q = zBox(b.z), k = [[q.x, q.y], [q.x + q.w, q.y], [q.x + q.w, q.y + q.d], [q.x, q.y + q.d]].map(p => at(...p)).sort((a, d) => a[1] - d[1] + (a[0] - d[0]) * .3), w = b.z.name.length * 7 + 12, c = b.host ? [k[3][0] - w - 8, k[3][1] - 27] : k[0]; g += `<g><rect ${pv ? `data-pick="zn${b.z.id}"` : ''} x="${(c[0] + 4).toFixed(1)}" y="${(c[1] + 4).toFixed(1)}" width="${w}" height="19" rx="4" fill="#102541" fill-opacity=".88"/>` + T((c[0] + 4 + w / 2).toFixed(1), (c[1] + 18).toFixed(1), b.z.name, 12, `${MID} ${B6} fill="#fff" pointer-events="none"`) + '</g>'; }
  return g;
}
if (typeof PG !== "undefined") PG.vt = (R, info) => {
  const X = 36, Y = 92, W = 830, HH = 690, q = info.site(W / HH), k = W / q.w, P = (x, y) => [X + W / 2 + (x - q.mid[0]) * k, Y + HH / 2 + (y - q.mid[1]) * k], M = info.map, step = [1, 2, 5, 10, 20, 50, 100].find(s => s * k > 70) ?? 100, az = AZ(q.H.a), G = q.H.G;
  const kv = [['Tọa độ', M.lat != null ? `${M.lat.toFixed(5)}, ${M.lng.toFixed(5)}` : 'Chưa nhập'], ['Mặt trước nhìn hướng', `${HUONG[huongOf(az)][0]}, ${VN(az)}°`], [G.B ? 'Bề ngang cả nhà' : 'Chiều dài mái', `${VN(G.L, 2)} m`], ['Chiều sâu nhìn từ trên', `${VN(G.W, 2)} m`], ...(G.B ? G.B.map(b => [b.z.name, zText(b.z)]) : [['Dài theo dốc mỗi mặt', `${VN(R.s, 2)} m`]]), ['Tấm pin', `${R.n} tấm, ${VN(R.kwp, 2)} kWp`], ...(R.obs?.length ? [['Vật cản trên mái', `${R.obs.length} chỗ`]] : [])];
  return `<image href="${q.url}" x="${X}" y="${Y}" width="${W}" height="${HH}"/>` + siteShapes(R, q.H, P, M).replace(/ data-pick="\w+"/g, '').replace(/ pointer-events="none"/g, '') + box(X, Y, W, HH, 'fill="none" stroke="#142741"')
    + box(X + 14, Y + HH - 46, step * k + 24, 34, 'rx="4" fill="#fff"') + LN(X + 26, Y + HH - 20, X + 26 + step * k, Y + HH - 20, '#142741', 4) + T(X + 26 + step * k / 2, Y + HH - 27, `${step} m`, 12.5, `${MID} ${B6} ${INK}`)
    + `<circle cx="${X + W - 36}" cy="${Y + 40}" r="24" fill="#fff"/><polygon points="${X + W - 36},${Y + 20} ${X + W - 28},${Y + 48} ${X + W - 36},${Y + 42} ${X + W - 44},${Y + 48}" fill="#142741"/>` + T(X + W - 36, Y + 61, 'B', 11, `${MID} ${B7} ${INK}`)
    + kv.map(([a, b], i) => T(890, 124 + i * 34, a, 13.5, MUTE) + T(1154, 124 + i * 34, b, 13.5, `${B6} ${END} ${INK}`) + LN(890, 134 + i * 34, 1154, 134 + i * 34, '#d5dce4', 1)).join('')
    + wrapT(890, 134 + kv.length * 34 + 22, `Tỷ lệ theo ${M.cal ? `đoạn đã đo dài ${VN(M.cal, 1)} m trên ảnh` : M.fit ? 'ảnh đã kéo khớp với mái, chưa kiểm bằng số đo thật' : 'ảnh, chưa kiểm bằng số đo thật'}. Ảnh vệ tinh có thể lệch và cũ, kích thước mái chốt lại khi khảo sát. Ảnh: Google Maps.`, 12.5, 262, MUTE)[0];
};

// ---------- Đo kích thước, dùng chung cho bản đồ và 3D ----------
// Số đo mặc định bằng mm, viết liền không dấu ngăn cách.
const DIM = {u: 'mm'}, dimText = d => DIM.u === 'mm' ? `${Math.round(d * 1000)} mm` : `${VN(d, 2)} m`;
// a, b: điểm trên màn hình. d: chiều dài thật. now: đoạn đang kéo.
function dimLine(a, b, d, now) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L * 6, ny = (b[0] - a[0]) / L * 6, f = x => x.toFixed(1), tick = p => LN(f(p[0] - nx), f(p[1] - ny), f(p[0] + nx), f(p[1] + ny), '#c4116a', 2.2), up = ny > 0 ? -1 : 1, x = (a[0] + b[0]) / 2 + nx * 2.4 * up, y = (a[1] + b[1]) / 2 + ny * 2.4 * up;
  return `<g pointer-events="none">` + LN(f(a[0]), f(a[1]), f(b[0]), f(b[1]), '#fff', 4.6) + LN(f(a[0]), f(a[1]), f(b[0]), f(b[1]), '#c4116a', 2, now ? 'stroke-dasharray="6 4"' : '') + tick(a) + tick(b) + T(f(x), f(y + 4.5), dimText(d), 14, `${MID} ${B7} fill="#a30d57" stroke="#fff" stroke-width="4.5" paint-order="stroke"`) + '</g>';
}
const dimDot = p => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="5.5" fill="#fff" stroke="#c4116a" stroke-width="2.4" pointer-events="none"/>`;

// ---------- Màn hình bản đồ ----------
// mai: mái đang có hiện sẵn, kéo mép, góc hoặc cả khối. ve: chấm lại mái bằng 3 điểm, mái cũ mờ ở dưới.
const MODES = [['mai', 'Vẽ Mái'], ['nha', 'Nhà bên']];
// on: {edit(o) đổi kích thước mái, map(o) đổi bản đồ, obs(list), pick(sel)}
function BanDo(stage, on) {
  const svg = stage.querySelector('svg'), base = stage.querySelector('iframe'), tipE = stage.querySelector('.bd-tip'); let R, M, im, adr = null, dims = [], v = null, mode = '', pts = [], cur = null, drag = null, sel = null, live = false, key = '', no = [], slide = false, hold = false, pick = {on: new Set(), ghost: null, sel: null}, mz = null;      // mz: Zone đang vẽ mái
  const LIVE = 156543.03392 / 2 ** 20, size = () => [stage.clientWidth || 600, stage.clientHeight || 420];
  const P = (x, y) => { const [w, h] = size(); return [w / 2 + (x - v.x) * v.k, h / 2 + (y - v.y) * v.k]; }, Q = e => { const b = svg.getBoundingClientRect(), [w, h] = size(); return [v.x + (e.clientX - b.left - w / 2) / v.k, v.y + (e.clientY - b.top - h / 2) / v.k]; };
  // Chừa chỗ cho các thanh nút ở trên và dưới khung, để nhà nằm đúng giữa phần nhìn thấy.
  const inset = () => size()[0] < 560 ? [100, 118] : [82, 56];
  function fit() { const [w, h] = size(), [it, ib] = inset(); const H = houseOn(M, R), {G} = H, c = H.to(G.L / 2, G.W / 2); if (live) return void (v = {x: adr ? c[0] : 0, y: adr ? c[1] : 0, k: 2 / (LIVE * Math.cos((adr ?? M).lat * Math.PI / 180))}); if (im && !M?.O) { v = {x: 0, y: 0, k: Math.min(w / (im.naturalWidth * M.mpp), h / (im.naturalHeight * M.mpp))}; return; } const k = Math.min(w, h - it - ib) / Math.max(10, Math.hypot(G.L, G.W) * 1.3); v = {x: c[0], y: c[1] - (it - ib) / 2 / k, k}; }
  // Có tọa độ: bản đồ luôn đứng giữa khung, dời tức là đổi tọa độ. Chỉ có địa chỉ: chưa biết tọa độ nên trượt cả khung Google Maps.
  const pinned = () => live && !adr, moveLoc = ([x, y], H = houseOn(M, R), O = [H.O[0] + x, H.O[1] + y]) => { dims = dims.map(d => d.map(p => [p[0] + x, p[1] + y])); on.map({lat: +(M.lat + y / 111320).toFixed(6), lng: +(M.lng - x / (111320 * Math.cos(M.lat * Math.PI / 180))).toFixed(6), a: H.a, O, nb: (M.nb ?? []).map(b => ({...b, x: b.x + x, y: b.y + y}))}); };
  function home() { if (pinned()) { const H = houseOn(M, R), c = H.to(H.G.L / 2, H.G.W / 2); return Math.hypot(...c) > .2 ? moveLoc([-c[0], -c[1]], H) : undefined; } fit(); draw(); }
  // Đo: bắt dính vào góc mái, đường nóc, góc tấm pin, vật cản, nhà bên nếu con trỏ ở gần.
  function snap(p) {
    const H = houseOn(M, R), {G} = H, C = [], fp = (f, u, w) => H.to(...G.roof(f, u, w, 0).slice(0, 2)); if (!no.includes('nha')) { for (const b of blocksOf(R, G)) for (const x of [0, b.G.L]) for (const y of !b.G.flat && b.R.faces === 2 ? [0, b.G.W / 2, b.G.W] : [0, b.G.W]) C.push(H.to(...b.put([x, y, 0]))); for (const o of R.obs ?? []) if (faceOK(R, o.f || 0)) for (const [a, b] of [[0, 0], [o.w, 0], [o.w, o.d], [0, o.d]]) C.push(fp(o.f || 0, o.u + a, o.v + b)); }
    if (!no.includes('pv')) (R.layout ?? []).forEach((l, f) => { for (const q of l) for (const [a, b] of [[0, 0], [q.w, 0], [q.w, q.h], [0, q.h]]) C.push(fp(f, q.u + a, q.v + b)); });
    if (!no.includes('nb')) for (const b of M?.nb ?? []) { const c = Math.cos(b.a), s = Math.sin(b.a); for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) C.push([b.x + x * b.w / 2 * c + y * b.d / 2 * s, b.y + x * b.w / 2 * s - y * b.d / 2 * c]); }
    let r = 11 / v.k, z = p; for (const c of C) { const d = Math.hypot(c[0] - p[0], c[1] - p[1]); if (d < r) { r = d; z = c; } } return z;
  }
  let tipT; const say = (t, ms) => { clearTimeout(tipT); tipE.textContent = t; tipE.hidden = !t; if (t && ms) tipT = setTimeout(() => { tipE.hidden = true; }, ms); };
  const HELP = {do: ['Bấm một đầu thanh tỷ lệ trên ảnh, hoặc đầu cạnh nhà đã đo.', 'Bấm đầu kia.'], ve: ['Bấm góc mái thứ nhất, ở diềm mái phía trước nhà.', 'Bấm góc còn lại của diềm mái đó.', '']};
  const mb = () => R?.zs ? geom(R).B.find(b => b.z.id === mz) : null;
  const help = () => { if (mode === 'mai') return say(R.zs ? 'Bấm nhà cần sửa. Kéo mép, góc để đổi kích thước, kéo trong mái để dời.' : 'Kéo mép, góc để đổi kích thước. Kéo trong mái để dời.', 3500); if (mode === 've') { const b = mb(), Q = b?.R ?? R, n = b ? `${b.z.name}: ` : '', t = pts.length === 2 ? !flatRoof(Q.roofT) && Q.faces === 2 ? 'Bấm một điểm trên đường nóc mái.' : 'Bấm một điểm ở mép mái phía sau.' : HELP.ve[pts.length]; return say(n && t ? n + t[0].toLowerCase() + t.slice(1) : t); } say(HELP[mode]?.[pts.length] ?? (mode === 'nha' ? 'Kéo một ô chữ nhật lên nhà bên cạnh.' : '')); };
  // Ảnh nền khi đang bấm Dời bản đồ: khung viền, tay nắm ở 4 góc và 4 cạnh. Mép ảnh nằm ngoài màn hình thì tay nắm lùi vào trong cho dễ bắt.
  const sizable = () => slide && !mode && !live && !M?.lock && im && M?.mpp && !no.includes('nen'), fitted = () => M?.cal || M?.fit;
  const picAt = () => { const a = P(-im.naturalWidth * M.mpp / 2, -im.naturalHeight * M.mpp / 2); return [...a, a[0] + im.naturalWidth * M.mpp * v.k, a[1] + im.naturalHeight * M.mpp * v.k]; };
  function picBox() { const [w, h] = size(), [it, ib] = inset(), q = picAt(), mx = Math.max(30, w * .1), kit = stage.querySelector('.bd-row'), lo = [mx, Math.max(it, kit ? kit.offsetTop + kit.offsetHeight : 0) + 26], hi = [w - mx, h - ib - (w < 560 ? 40 : 68)]; const b = [Math.max(q[0], lo[0]), Math.max(q[1], lo[1]), Math.min(q[2], hi[0]), Math.min(q[3], hi[1])]; return b[2] - b[0] > 80 && b[3] - b[1] > 80 ? b : null; }
  function picGrips() {
    const b = drag?.box ?? picBox(), q = picAt(), f = x => x.toFixed(1); let g = `<rect x="${f(q[0])}" y="${f(q[1])}" width="${f(q[2] - q[0])}" height="${f(q[3] - q[1])}" fill="none" stroke="#fff" stroke-width="4" pointer-events="none"/><rect x="${f(q[0])}" y="${f(q[1])}" width="${f(q[2] - q[0])}" height="${f(q[3] - q[1])}" fill="none" stroke="#102541" stroke-width="2" pointer-events="none"/>`; if (!b) return g;
    g += `<rect x="${f(b[0])}" y="${f(b[1])}" width="${f(b[2] - b[0])}" height="${f(b[3] - b[1])}" fill="none" stroke="#fff" stroke-width="1.6" stroke-dasharray="7 6" pointer-events="none"/>`;
    for (const [i, j] of GR) { const x = f(b[0] + (b[2] - b[0]) * (i + 1) / 2), y = f(b[1] + (b[3] - b[1]) * (j + 1) / 2); g += `<circle cx="${x}" cy="${y}" r="20" fill="#fff" fill-opacity="0" data-h="I${i},${j}" style="cursor:${i && j ? i === j ? 'nwse' : 'nesw' : i ? 'ew' : 'ns'}-resize"/>` + (i && j ? `<circle cx="${x}" cy="${y}" r="8"` : `<rect x="${x - 7}" y="${y - 7}" width="14" height="14" rx="3"`) + ` fill="#ffbc51" stroke="#102541" stroke-width="2.5" pointer-events="none"/>`; }
    return g + T(f((b[0] + b[2]) / 2), f(b[3] + 26), `Bản đồ ${VN(im.naturalWidth * M.mpp, 1)} × ${VN(im.naturalHeight * M.mpp, 1)} m`, 13.5, `${MID} ${B7} ${INK} stroke="#fff" stroke-width="4.5" paint-order="stroke" pointer-events="none"`);
  }
  // Đổi cỡ ảnh: góc hoặc cạnh đối diện đứng yên, hai chiều luôn cùng tỷ lệ. Nhà mình giữ nguyên cỡ và chỗ trên màn hình, nhà bên vẽ theo ảnh nên đổi theo ảnh.
  function sizePic(d, x, y) {
    const [i, j] = d.k.slice(1).split(',').map(Number), b = d.b0, [w, h] = size(), A = [i > 0 ? b[0] : i < 0 ? b[2] : (b[0] + b[2]) / 2, j > 0 ? b[1] : j < 0 ? b[3] : (b[1] + b[3]) / 2], C = [i > 0 ? b[2] : i < 0 ? b[0] : A[0], j > 0 ? b[3] : j < 0 ? b[1] : A[1]], u = [C[0] - A[0], C[1] - A[1]], W0 = im.naturalWidth * d.M0.mpp;
    const f = Math.min(3000 / W0, Math.max(5 / W0, .08, ((x - A[0]) * u[0] + (y - A[1]) * u[1]) / (u[0] ** 2 + u[1] ** 2))), a = [d.v0.x + (A[0] - w / 2) / d.v0.k, d.v0.y + (A[1] - h / 2) / d.v0.k], c = a.map(q => q * (1 - f)), s = (q, m) => A[m] + (q - A[m]) * f;
    d.box = [s(b[0], 0), s(b[1], 1), s(b[2], 0), s(b[3], 1)]; v = {x: d.v0.x - c[0], y: d.v0.y - c[1], k: d.v0.k};
    d.sz = {mpp: d.M0.mpp * f, cal: null, fit: 1, a: d.H.a, O: [d.H.O[0] - c[0], d.H.O[1] - c[1]], ...(d.M0.nb ? {nb: d.M0.nb.map(q => ({...q, x: q.x * f, y: q.y * f, w: q.w * f, d: q.d * f}))} : {})};
  }
  const back0 = d => { if (d?.v0) v = {...d.v0}; };
  function draw(preview) {
    if (!R || !v) return; const [w, h] = size(), H = preview ?? houseOn(M, R), {G} = H; svg.setAttribute('viewBox', `0 0 ${w} ${h}`); let g = ''; if (adr) { v.x = Math.max(-w / 2 / v.k, Math.min(w / 2 / v.k, v.x)); v.y = Math.max(-h / 2 / v.k, Math.min(h / 2 / v.k, v.y)); base.style.translate = `${-v.x * v.k}px ${-v.y * v.k}px`; }
    if (no.includes('nen') && !live) ; else if (im && M?.mpp && !live) { const a = P(-im.naturalWidth * M.mpp / 2, -im.naturalHeight * M.mpp / 2); g += `<image href="${im.src}" x="${a[0].toFixed(1)}" y="${a[1].toFixed(1)}" width="${(im.naturalWidth * M.mpp * v.k).toFixed(1)}" height="${(im.naturalHeight * M.mpp * v.k).toFixed(1)}" preserveAspectRatio="none"/>`; }
    else if (!live) { const s = [1, 2, 5, 10, 20, 50].find(s => s * v.k > 26) ?? 100, a = P(Math.floor((v.x - w / 2 / v.k) / s) * s, Math.floor((v.y - h / 2 / v.k) / s) * s); for (let x = a[0]; x < w; x += s * v.k) g += `<path d="M${x.toFixed(1)} 0V${h}" stroke="#d5dce4" stroke-width="1"/>`; for (let y = a[1]; y < h; y += s * v.k) g += `<path d="M0 ${y.toFixed(1)}H${w}" stroke="#d5dce4" stroke-width="1"/>`; }
    if (mode === 'do' || mode === 've') g += `<g opacity=".45" pointer-events="none">${siteShapes(R, H, P, M, null, no, {...pick, on: new Set(), zone: mz})}</g>`;
    else { g += siteShapes(preview ? {...R, layout: preview.keep ? R.layout : []} : R, H, P, M, sel, no, mode === 'mai' && R.zs ? {...pick, zone: mz} : pick);
      if (mode === 'mai') g += grips(H, G);
      // Nhà bên đang chọn: nút xanh ở đầu nhà để xoay.
      if ((!mode || mode === 'nha') && !M?.lock && !no.includes('nb') && sel?.startsWith('nb')) { const i = +sel.slice(2), b = M?.nb?.[i]; if (b) { const t = P(b.x + b.d / 2 * Math.sin(b.a), b.y - b.d / 2 * Math.cos(b.a)), o = [t[0] + 30 * Math.sin(b.a), t[1] - 30 * Math.cos(b.a)], f = p => p.map(x => x.toFixed(1)); g += LN(...f(t), ...f(o), '#ff8a00', 2) + `<circle cx="${f(o)[0]}" cy="${f(o)[1]}" r="11" fill="#1d6b3c" stroke="#fff" stroke-width="2.5" data-h="R${i}"/>` + T(f(o)[0], (o[1] + 4.5).toFixed(1), '↻', 13, `${MID} ${B7} fill="#fff" pointer-events="none"`); } }
      if (!mode && !M?.lock && !no.includes('nha')) { const at = (x, y) => P(...H.to(x, y)), hd = (p, k, c) => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="9" fill="${c}" stroke="#fff" stroke-width="2.5" data-h="${k}"/>`, top = at(G.L / 2, 0), m = at(G.L / 2, G.W / 2), d = Math.hypot(top[0] - m[0], top[1] - m[1]) || 1, ro = [top[0] + (top[0] - m[0]) / d * 34, top[1] + (top[1] - m[1]) / d * 34]; g += LN(...top.map(x => x.toFixed(1)), ...ro.map(x => x.toFixed(1)), '#ff8a00', 2) + (slide || G.B ? '' : hd(at(G.L, G.W / 2), 'L', '#ff8a00') + hd(at(G.L / 2, G.W), 'W', '#ff8a00')) + hd(ro, 'A', '#1d6b3c');
        const lab = (p, t) => T(p[0].toFixed(1), p[1].toFixed(1), t, 13, `${MID} ${B7} ${INK} stroke="#fff" stroke-width="4" paint-order="stroke" pointer-events="none"`), e = at(G.L / 2, -1.1 * 14 / v.k), r = at(G.L + 26 / v.k, G.W / 2); if (G.L * v.k > 60 && (!pick.zone || !G.B)) g += lab([e[0], e[1] + 4], `${VN(G.L, 1)} m`) + lab([r[0], r[1] + 18], `${VN(G.W, 1)} m`); }
      // Zone đang chọn: hai nút kéo đổi dài, rộng. Đang dời thì hiện khối mờ ở đúng chỗ sẽ dính vào.
      if (G.B && !mode && !no.includes('nha')) { const z = drag?.gz ?? G.B.find(b => b.z.id === pick.zone)?.z; if (z) { const q = (x, y) => P(...H.to(...zOut(z, x, y))), t = (p, s) => T(p[0].toFixed(1), (p[1] + 4).toFixed(1), s, 13, `${MID} ${B7} fill="#8a3a00" stroke="#fff" stroke-width="4" paint-order="stroke" pointer-events="none"`); if (drag?.gz) g += `<polygon points="${[q(0, 0), q(z.len, 0), q(z.len, z.w), q(0, z.w)].map(p => p.map(v => v.toFixed(1)).join()).join(' ')}" fill="#ff8a00" fill-opacity=".35" stroke="#e05f00" stroke-width="3" pointer-events="none"/>`; else if (!slide) for (const [p, k] of [[q(z.len, z.w / 2), 'L'], [q(z.len / 2, z.w), 'W']]) g += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="9" fill="#e05f00" stroke="#fff" stroke-width="2.5" data-h="${k}"/>`; if (Math.min(z.len, z.w) * v.k > 46) g += t(q(z.len / 2, -14 / v.k), `${VN(z.len, 1)} m`) + t(q(-24 / v.k, z.w / 2), `${VN(z.w, 1)} m`); } } }
    if (sizable()) g += picGrips();
    if (mode !== 've') for (const [a, b] of dims) g += dimLine(P(...a), P(...b), Math.hypot(b[0] - a[0], b[1] - a[1])); if (mode === 'kc') { if (pts.length && cur) g += dimLine(P(...pts[0]), P(...cur), Math.hypot(cur[0] - pts[0][0], cur[1] - pts[0][1]), 1); if (cur ?? pts[0]) g += dimDot(P(...(cur ?? pts[0]))); }
    const L = mode === 'kc' ? [] : [...pts, ...(cur && pts.length ? [cur] : [])].map(p => P(...p)); if (L.length) { if (mode === 'nha') { const q = rect(pts[0], cur ?? pts[0]); g += `<polygon points="${q.map(p => P(...p).map(x => x.toFixed(1)).join()).join(' ')}" fill="#ffbc51" fill-opacity=".4" stroke="#7a4b12" stroke-width="2"/>`; } else { g += L.slice(1).map((p, i) => LN(...L[i].map(x => x.toFixed(1)), ...p.map(x => x.toFixed(1)), '#d01818', 2.4)).join('') + L.map(p => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="5" fill="#d01818" stroke="#fff" stroke-width="2"/>`).join(''); } }
    const st = [1, 2, 5, 10, 20, 50, 100].find(s => s * v.k > 60) ?? 100, y = h - inset()[1] - 8, ok = live || !im || fitted() && mode !== 'do'; g += `<g pointer-events="none">` + (ok ? `<rect x="10" y="${y - 22}" width="${(st * v.k + 20).toFixed(1)}" height="30" rx="4" fill="#fff" fill-opacity=".9"/>` + LN(20, y, 20 + st * v.k, y, '#142741', 3) + T(20 + st * v.k / 2, y - 6, `${st} m`, 12, `${MID} ${B6} ${INK}`) : '') + '</g>';
    svg.innerHTML = g;
  }
  const rect = (a, b) => { const H = houseOn(M, R), p = H.of(...a), q = H.of(...b); return [[p[0], p[1]], [q[0], p[1]], [q[0], q[1]], [p[0], q[1]]].map(x => H.to(...x)); };
  const setMode = m => { const z = pick.zone; mode = mode === m ? m === 've' ? 'mai' : '' : m; if (R.zs && (mode === 'mai' || mode === 've')) mz = z ?? (R.zs.some(z => z.id === mz) ? mz : R.zs[0].id); pts = []; cur = null; sel = null; on.pick(null); help(); draw(); svg.style.cursor = mode && mode !== 'mai' ? 'crosshair' : ''; on.mode(mode); if (mode === 'mai' && R.zs) on.zone(mz); };
  // Khối mái đang sửa: Zone đang chọn, hoặc cả nhà khi chỉ có một mái. Tay nắm ở 4 cạnh và 4 góc, a: trái phải, b: trước sau.
  const blk = G => R.zs ? drag?.gz ?? R.zs.find(z => z.id === mz) ?? R.zs[0] : {x: 0, y: 0, len: G.L, w: G.W, r: 0}, GR = [-1, 0, 1].flatMap(a => [-1, 0, 1].map(b => [a, b])).filter(([a, b]) => a || b);
  function grips(H, G) {
    const z = blk(G), f = p => p.map(v => v.toFixed(1)), q = (a, b) => P(...H.to(...zOut(z, a, b))), lab = (p, s) => T(...f([p[0], p[1] + 4.5]), s, 13.5, `${MID} ${B7} fill="#8a3a00" stroke="#fff" stroke-width="4.5" paint-order="stroke" pointer-events="none"`); let g = '';
    if (drag?.gz) g += `<polygon points="${[q(0, 0), q(z.len, 0), q(z.len, z.w), q(0, z.w)].map(p => f(p).join()).join(' ')}" fill="#ff8a00" fill-opacity=".3" stroke="#e05f00" stroke-width="3" pointer-events="none"/>`;
    g += lab(q(z.len / 2, -30 / v.k), `${VN(z.len, 2)} m`) + lab(q(-40 / v.k, z.w / 2), `${VN(z.w, 2)} m`);
    for (const [a, b] of GR) { const p = f(q(z.len * (a + 1) / 2, z.w * (b + 1) / 2)); g += `<circle cx="${p[0]}" cy="${p[1]}" r="17" fill="#fff" fill-opacity="0" data-h="G${a},${b}"/>` + (a && b ? `<circle cx="${p[0]}" cy="${p[1]}" r="7.5"` : `<rect x="${p[0] - 6.5}" y="${p[1] - 6.5}" width="13" height="13" rx="3"`) + ` fill="#fff" stroke="#e05f00" stroke-width="3" pointer-events="none"/>`; }
    const t = P(...H.to(G.L / 2, 0)), m = P(...H.to(G.L / 2, G.W / 2)), d = Math.hypot(t[0] - m[0], t[1] - m[1]) || 1, k = 62, o = f([t[0] + (t[0] - m[0]) / d * k, t[1] + (t[1] - m[1]) / d * k]); return g + `<circle cx="${o[0]}" cy="${o[1]}" r="10" fill="#1d6b3c" stroke="#fff" stroke-width="2.5" data-h="A"/>` + T(o[0], +o[1] + 4.5, '↻', 13, `${MID} ${B7} fill="#fff" pointer-events="none"`);
  }
  // Kéo tay nắm: cạnh đối diện đứng yên. Mép tự bắt dính vào mép Zone bên cạnh và không lấn sang Zone đó.
  function resize(z, a, b, h) {
    const O = (R.zs ?? []).filter(q => q.id !== z.id && q.on !== z.id && q.id !== z.on), B0 = zBox(z), near = (v, l) => l.reduce((m, x) => Math.abs(x - v) < Math.abs(m - v) && Math.abs(x - v) < 9 / vk() ? x : m, 1e9), sx = near(h[0], O.flatMap(q => { const b = zBox(q); return [b.x, b.x + b.w]; })), sy = near(h[1], O.flatMap(q => { const b = zBox(q); return [b.y, b.y + b.d]; })), m = zIn(z, sx < 1e8 ? sx : h[0], sy < 1e8 ? sy : h[1]);
    const a0 = a < 0 ? Math.min(m[0], z.len - 2) : 0, a1 = a > 0 ? Math.max(m[0], 2) : z.len, b0 = b < 0 ? Math.min(m[1], z.w - 2) : 0, b1 = b > 0 ? Math.max(m[1], 2) : z.w, p = zOut(z, a0, b0), q = zOut(z, a1, b1), N = {x: Math.min(p[0], q[0]), y: Math.min(p[1], q[1]), w: Math.abs(p[0] - q[0]), d: Math.abs(p[1] - q[1])}, out = n => z.r % 2 ? {len: z2(n.d), w: z2(n.w)} : {len: z2(n.w), w: z2(n.d)};
    if (Math.abs(N.x - B0.x) < 1e-6 && Math.abs(N.y - B0.y) < 1e-6) return out(N);          // nới ra phía sau, bên phải thì các Zone bên đó dịch theo
    if (!z.on) for (const o of O.filter(q => !q.on)) { const b = zBox(o); if (!lap2(N, b)) continue; if (b.x + b.w <= B0.x + .02) { N.w += N.x - b.x - b.w; N.x = b.x + b.w; } else if (b.x >= B0.x + B0.w - .02) N.w = b.x - N.x; else if (b.y + b.d <= B0.y + .02) { N.d += N.y - b.y - b.d; N.y = b.y + b.d; } else N.d = b.y - N.y; }
    return {x: N.x, y: N.y, ...out(N)};
  }
  // Mặt mái ngay dưới điểm (x, y) của nhà, nhìn từ trên: {f, u, v}.
  const roofAt = (H, [x, y]) => { const {G} = H, b = G.B ? blockAt(G, x, y) : null; if (G.B ? !b : x < 0 || y < 0 || x > G.L || y > G.W) return null; const g = b?.G ?? G, q = b ? zIn(b.z, x, y) : [x, y], two = !g.flat && (b ? b.R : R).faces === 2, i = two && q[1] > g.W / 2 ? 1 : 0, f = (b?.i ?? 0) * (b ? ZF : 1) + i; return {f, u: q[0], v: fa(R, f).f.ct ? q[1] : (i ? g.W - q[1] : q[1]) / Math.cos(g.ph)}; };
  const vk = () => v.k, home0 = H => ({x: 0, y: 0, len: H.G.L, w: H.G.W, r: 0});
  // Kích thước mới của nhà: L dọc nóc, W sâu nhìn từ trên.
  const roofDims = (L, W) => { const G = geom(R), n = G.flat ? 1 : R.faces; L = Math.max(2, L); W = Math.max(2, W); return {len: +L.toFixed(2), roof: +(L * W / Math.cos(G.ph)).toFixed(2), n}; };
  function done3() { const [a, b, c] = pts; let d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d), A = a; if (l < 1) return setMode('ve'); let u = d.map(x => x / l), dep = (c[0] - a[0]) * u[1] - (c[1] - a[1]) * u[0]; if (dep < 0) { A = b; u = u.map(x => -x); dep = -dep; } if (dep < .5) return setMode('ve');
    const b0 = mb(); if (b0) { const id = mz, two = !b0.G.flat && b0.R.faces === 2; pts = []; cur = null; on.draw(id, {len: +l.toFixed(2), w: +(two ? dep * 2 : dep).toFixed(2)}, A, u); mode = 'mai'; on.zone(id); help(); draw(); return on.mode(mode); }
    const G = geom(R), W = !G.flat && R.faces === 2 ? dep * 2 : dep; setMode('ve'); on.edit({...roofDims(l, W), O: A, a: Math.atan2(u[1], u[0])}); }
  function click(p) { if (mode === 'kc') { p = snap(p); if (pts.length) { if (Math.hypot(p[0] - pts[0][0], p[1] - pts[0][1]) > .002) { dims.push([pts[0], p]); pts = []; } } else pts = [p]; cur = null; draw(); return on.dims?.(); } if (mode === 've' && R.zs) p = snap(p); pts.push(p); if (mode === 'do' && pts.length === 2) { const d = Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]); if (d * v.k < 12) { pts.pop(); return; } say(''); draw(); return on.measure(d); } if (mode === 've' && pts.length === 3) return done3(); help(); draw(); }
  // Giữ nhà trong khung: dời hay thu phóng kiểu gì cũng còn thấy một phần nhà, ảnh nền hoặc nhà bên.
  function keepIn() {
    if (live || !R) return; const [w, h] = size(), {G, to} = houseOn(M, R), C = [[0, 0], [G.L, 0], [G.L, G.W], [0, G.W]].map(p => to(...p)); if (im) { const a = im.naturalWidth * M.mpp / 2, b = im.naturalHeight * M.mpp / 2; C.push([-a, -b], [a, b]); } for (const b of M?.nb ?? []) C.push([b.x, b.y]);
    const f = (c, l, s, m) => Math.max(Math.min(...l) - s / 2 / v.k + m / v.k, Math.min(Math.max(...l) + s / 2 / v.k - m / v.k, c)); v.x = f(v.x, C.map(p => p[0]), w, Math.min(90, w * .3)); v.y = f(v.y, C.map(p => p[1]), h, Math.min(150, h * .35));
  }
  // Hai ngón trên màn hình cảm ứng: dời và thu phóng khung nhìn, không đụng tới nhà. Ngón thứ nhất lỡ kéo gì thì trả lại như cũ.
  const fingers = new Map(); let two = null;
  const mid = () => { const [a, b] = [...fingers.values()], q = svg.getBoundingClientRect(); return {x: (a[0] + b[0]) / 2 - q.left, y: (a[1] + b[1]) / 2 - q.top, d: Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1]))}; };
  function twoOn() {
    const d = drag; drag = null; back0(d); svg.style.transform = base.style.translate = ''; if (d?.k === 'rect') { pts = []; cur = null; } if (d?.k === 'pv') { say(''); pick = {...pick, ghost: null}; } if (d?.go) on.back(); draw();
    const m = mid(), [w, h] = size(); two = {...m, k: v.k, w: [v.x + (m.x - w / 2) / v.k, v.y + (m.y - h / 2) / v.k]};
  }
  function twoMove() { if (live || fingers.size < 2 || two.off) return; const m = mid(), [w, h] = size(); v.k = clampK(two.k * m.d / two.d); v.x = two.w[0] - (m.x - w / 2) / v.k; v.y = two.w[1] - (m.y - h / 2) / v.k; keepIn(); draw(); }
  const touching = () => svg.parentElement.classList.toggle('tay', fingers.size > 0); // đang chạm bản đồ thì la bàn nhường chỗ cho ngón thứ hai
  const lift = e => { const had = fingers.delete(e.pointerId); touching(); if (!had || !two) return false; two.off = true; if (!fingers.size) two = null; return true; };
  svg.addEventListener('pointerdown', e => {
    if (!R || e.button) return; if (e.pointerType === 'touch') { if (e.isPrimary) { fingers.clear(); two = null; } fingers.set(e.pointerId, [e.clientX, e.clientY]); touching(); if (two || fingers.size > 1) { svg.setPointerCapture(e.pointerId); if (!two) twoOn(); return; } } svg.setPointerCapture(e.pointerId); const p = Q(e), h = e.target.dataset?.h, k = e.target.dataset?.pick;
    if (mode === 'nha' && !h && !k?.startsWith('nb')) { pts = [p]; cur = p; drag = {k: 'rect'}; return; }
    if (mode === 'mai') { const c = [e.clientX, e.clientY], H = houseOn(M, R), pid = pvAt(k); let id = k?.startsWith('zn') ? k.slice(2) : pid && R.zs ? R.zs[Math.floor(R.layout.findIndex(l => l.some(q => q.id === pid)) / ZF)].id : null; if (h) { drag = {k: h, c, H}; return; }
      if (id) { if (id !== mz) { mz = id; on.zone(id); draw(); on.mode(mode); } drag = {k: 'zone', zone: id, p, c, H}; return; } if (!/^(ob|th)/.test(k ?? '')) { drag = {k: pid || k === 'nha' ? 'move' : 'pan', p, c, H}; return; } }
    else if (mode && mode !== 'nha') { drag = {k: 'pan', p, c: [e.clientX, e.clientY], click: 1}; return; }
    if (e.shiftKey && !h) { const b = svg.getBoundingClientRect(); drag = {k: 'box', c: [e.clientX, e.clientY], a: [e.clientX - b.left, e.clientY - b.top], id: pvAt(k)}; return; }
    if (h?.[0] === 'I') { const b0 = picBox(); say(''); drag = b0 && {k: h, b0, v0: {...v}, M0: M, H: houseOn(M, R), c: [e.clientX, e.clientY]}; return; }
    if (h) { drag = {k: h, H: houseOn(M, R)}; return; }
    if (slide && !M?.lock) { drag = {k: 'slide', p, c: [e.clientX, e.clientY], v0: {...v}, H: houseOn(M, R)}; return; }
    // Tấm pin: bấm để chọn. Tấm đã chọn thì kéo để dời. Kéo trên tấm chưa chọn thì vẫn dời nhà như cũ.
    const pid = pvAt(k); if (pid) { const add = e.ctrlKey || e.metaKey; if (pick.on.has(pid) && !add) { const f = R.layout.findIndex(l => l.some(q => q.id === pid)); drag = {k: 'pv', id: pid, f, c: [e.clientX, e.clientY], p, H: houseOn(M, R)}; return; } const f = R.layout.findIndex(l => l.some(q => q.id === pid)), own = pick.zone && R.zs?.[Math.floor(f / ZF)]?.id === pick.zone; drag = {k: own ? 'zone' : M?.lock || slide ? 'pan' : 'move', ...(own ? {zone: pick.zone} : {}), tap: pid, add, p, c: [e.clientX, e.clientY], H: houseOn(M, R)}; return; }
    // Zone: bấm để chọn. Đã chọn thì kéo để dời riêng Zone đó, chưa chọn thì kéo là dời cả nhà.
    if (k?.startsWith('zn')) { const id = k.slice(2), own = pick.zone === id; drag = {k: own ? 'zone' : M?.lock ? 'pan' : 'move', zone: id, p, c: [e.clientX, e.clientY], H: houseOn(M, R)}; return; }
    if (k === 'nha' && !mode) { drag = {k: M?.lock ? 'pan' : 'move', zone: '1', p, c: [e.clientX, e.clientY], H: houseOn(M, R)}; return; }
    if (!k || k === 'nha') { drag = {k: k === 'nha' && !M?.lock ? 'move' : 'pan', tap: null, tapped: 1, p, c: [e.clientX, e.clientY], H: houseOn(M, R)}; if (sel) { sel = null; on.pick(null); draw(); } return; }
    if (k !== sel && (k ?? null) !== sel) { sel = k && k !== 'nha' ? k : null; on.pick(sel); draw(); }
    drag = k && !(M?.lock && !k.startsWith('ob') && !k.startsWith('th')) ? {k: k === 'nha' ? 'move' : k, p, H: houseOn(M, R)} : {k: 'pan', p, c: [e.clientX, e.clientY]};
  });
  svg.addEventListener('pointermove', e => {
    if (!R || !v) return; if (fingers.has(e.pointerId)) fingers.set(e.pointerId, [e.clientX, e.clientY]); if (two) return twoMove(); const p = Q(e); if (!drag) { if (mode === 'kc') { cur = snap(p); draw(); } else if (mode && pts.length) { cur = p; draw(); } return; } const {k, H} = drag; drag.on ||= !drag.c || Math.hypot(e.clientX - drag.c[0], e.clientY - drag.c[1]) > 5; if (!drag.on) return;
    if (k === 'rect') { cur = p; return draw(); }
    if (k[0] === 'I') { const q = svg.getBoundingClientRect(), old = M; sizePic(drag, e.clientX - q.left, e.clientY - q.top); M = {...M, ...drag.sz}; draw({...houseOn(M, R), keep: 1}); M = old; return; }
    if (k === 'box') { const b = svg.getBoundingClientRect(); drag.b = [e.clientX - b.left, e.clientY - b.top]; draw(); svg.insertAdjacentHTML('beforeend', `<rect x="${Math.min(drag.a[0], drag.b[0])}" y="${Math.min(drag.a[1], drag.b[1])}" width="${Math.abs(drag.a[0] - drag.b[0])}" height="${Math.abs(drag.a[1] - drag.b[1])}" fill="#ffb000" fill-opacity=".15" stroke="#ffb000" stroke-width="1.5"/>`); return; }
    if (k === 'pv') { if (!drag.go) { drag.go = 1; on.mark(); } const a = H.of(...drag.p), b = H.of(...p), q = R.layout[drag.f].find(q => q.id === drag.id); drag.o ??= [q.u, q.v]; const ids = R.layout[drag.f].flatMap((q, i) => pick.on.has(q.id) ? [i] : []), L = dragPV(R, drag.f, ids, drag.o[0] + faceBy(R, H.G, drag.f, b[0] - a[0], b[1] - a[1])[0] - q.u, drag.o[1] + faceBy(R, H.G, drag.f, b[0] - a[0], b[1] - a[1])[1] - q.v, mates(R, drag.f, pick.on)); const to = ids.length === pick.on.size && roofAt(H, b); drag.to = to && to.f !== drag.f ? to : null; if (drag.to) { pick = {...pick, ghost: on.shift?.(to.f, [to.u, to.v])}; say(pick.ghost ? '' : 'Mái này không đủ chỗ'); return draw(); } if (pick.ghost) pick = {...pick, ghost: null}; if (L) on.put(L); say(L ? '' : 'Vướng vật khác hoặc ra ngoài mép'); return draw(); }
    if (k === 'pan') { if (pinned()) { drag.d = [p[0] - drag.p[0], p[1] - drag.p[1]]; svg.style.transform = base.style.translate = `${e.clientX - drag.c[0]}px ${e.clientY - drag.c[1]}px`; svg.style.transform = `translate(${e.clientX - drag.c[0]}px,${e.clientY - drag.c[1]}px)`; return; } v.x -= p[0] - drag.p[0]; v.y -= p[1] - drag.p[1]; keepIn(); return draw(); }
    if (k === 'slide') { const d = [(e.clientX - drag.c[0]) / v.k, (e.clientY - drag.c[1]) / v.k]; if (pinned()) { drag.d = d; base.style.translate = `${e.clientX - drag.c[0]}px ${e.clientY - drag.c[1]}px`; return; } drag.M = {...M, a: H.a, O: [H.O[0] - d[0], H.O[1] - d[1]]}; v.x = drag.v0.x - d[0]; v.y = drag.v0.y - d[1]; return draw({...houseOn(drag.M, R), keep: 1}); }
    if (k === 'move') { drag.M = {...M, a: H.a, O: [H.O[0] + p[0] - drag.p[0], H.O[1] + p[1] - drag.p[1]]}; return draw({...houseOn(drag.M, R), keep: 1}); }
    if (k === 'A') { const m = H.to(H.G.L / 2, H.G.W / 2); let a = Math.atan2(p[1] - m[1], p[0] - m[0]) - Math.PI / 2; const s = Math.PI / 180; a = Math.round(a / s) * s; drag.M = {...M, ...turnMap(M, R, a)}; return draw({...houseOn(drag.M, R), keep: 1}); }
    // Xoay nhà bên quanh tâm của nó, tự khớp khi gần song song hoặc vuông góc với nhà mình.
    if (k[0] === 'R') { const i = +k.slice(1), b = M.nb[i], D = 180 / Math.PI; let a = Math.round((Math.atan2(p[1] - b.y, p[0] - b.x) + Math.PI / 2 - H.a) * D); const n = Math.round(a / 90) * 90; if (Math.abs(a - n) <= 4) a = n; drag.nb = M.nb.map((x, j) => j === i ? {...x, a: H.a + a / D} : x); const old = M; M = {...M, nb: drag.nb}; draw(); M = old; return; }
    if (k[0] === 'G') { const [a, b] = k.slice(1).split(',').map(Number), q = H.of(...p); if (!R.zs) { const n = resize(home0(H), a, b, q), O = H.to(n.x ?? 0, n.y ?? 0); drag.e = {...roofDims(n.len, n.w), O, a: H.a}; const G = {...H.G, L: Math.max(2, n.len), W: Math.max(2, n.w)}; return draw({...houseOn({...M, O, a: H.a}, R), G}); }
      const z = R.zs.find(z => z.id === mz); drag.zone = mz; drag.zs = zPut(R.zs, mz, resize(z, a, b, q)); const n = drag.zs.zs.find(z => z.id === mz); drag.gz = {...n, x: n.x + drag.zs.dx, y: n.y + drag.zs.dy}; return draw(); }
    if (k === 'zone' || H?.G.B && (k === 'L' || k === 'W')) { const id = drag.zone ?? pick.zone, z = R.zs.find(z => z.id === id), q = H.of(...p); let o; if (k === 'zone') { const a = H.of(...drag.p); o = {x: z.x + q[0] - a[0], y: z.y + q[1] - a[1]}; } else { const m = zIn(z, ...q); o = k === 'L' ? {len: +Math.max(2, m[0]).toFixed(2)} : {w: +Math.max(2, m[1]).toFixed(2)}; }
      drag.zone = id; drag.zs = zPut(R.zs, id, o); const n = drag.zs.zs.find(z => z.id === id); drag.gz = {...n, x: n.x + drag.zs.dx, y: n.y + drag.zs.dy}; return draw(); }
    if (k === 'L' || k === 'W') { const q = H.of(...p), L = k === 'L' ? Math.max(2, q[0]) : H.G.L, W = k === 'W' ? Math.max(2, q[1]) : H.G.W; drag.e = {...roofDims(L, W), O: H.O, a: H.a}; const G = {...H.G, L, W}; return draw({...H, G}); }
    if (k.startsWith('nb')) { const i = +k.slice(2), b = M.nb[i]; drag.nb = M.nb.map((x, j) => j === i ? {...b, x: b.x + p[0] - drag.p[0], y: b.y + p[1] - drag.p[1]} : x); const old = M; M = {...M, nb: drag.nb}; draw(); M = old; return; }
    if (k.startsWith('th')) { const i = +k.slice(2), r = H.of(...p), g = H.G, w = nearW(g, r[0], r[1]), s = g.wall(w, 0, 0), n = g.N[w], L = drag.L0 ??= R.th; drag.th = L.map((t, j) => j === i ? thPull(R, g, t, {w, u: (r[0] - s[0]) * -n[1] + (r[1] - s[1]) * n[0]}) : t); const old = R; R = {...R, th: drag.th}; draw(); R = old; return; }
    if (k.startsWith('ob')) { const i = +k.slice(2), q = H.of(...drag.p), r = H.of(...p); drag.ob = moveObs(R, i, r[0] - q[0], r[1] - q[1]); const old = R; R = {...R, obs: drag.ob, layout: []}; draw(); R = old; }
  });
  const up = e => {
    if (lift(e) || !drag) return; const d = drag; drag = null; const p = Q(e);
    if (d.k === 'box') { const at = q => P(...houseOn(M, R).to(...geom(R).roof(q.f, q.u + q.w / 2, q.v + q.h / 2, 0).slice(0, 2))); if (d.b) on.many(R.layout.flatMap((l, f) => l.filter(q => { const [x, y] = at({...q, f}); return x > Math.min(d.a[0], d.b[0]) && x < Math.max(d.a[0], d.b[0]) && y > Math.min(d.a[1], d.b[1]) && y < Math.max(d.a[1], d.b[1]); }).map(q => q.id)), false); else on.tap(d.id, true); return draw(); }
    if (d.k === 'pv') { say(''); if (d.to) { pick = {...pick, ghost: null}; return on.drop?.(d.to.f, [d.to.u, d.to.v]); } return d.go ? on.done() : on.tap(d.id, e.ctrlKey || e.metaKey); } if (!d.on && 'tap' in d) return on.tap(d.tap, d.add); if (d.zs) { on.zones(d.zs, d.zone); return draw(); } if (d.zone && !d.on) { if (sel) sel = null; return on.zone(d.zone); }
    if (d.k === 'pan') { if (d.click && !d.on) return click(p); if (pinned() && d.d) { svg.style.transform = base.style.translate = ''; moveLoc(d.d); } return; }
    if (d.k === 'rect') { const H = houseOn(M, R), a = H.of(...pts[0]), b = H.of(...p), r = {x: Math.min(a[0], b[0]), y: Math.min(a[1], b[1]), w: Math.abs(a[0] - b[0]), d: Math.abs(a[1] - b[1])}, m = mode; setMode(''); if (r.w < .3 || r.d < .3) return; { const c = H.to(r.x + r.w / 2, r.y + r.d / 2); return on.map({nb: [...(M?.nb ?? []), {x: c[0], y: c[1], w: +r.w.toFixed(2), d: +r.d.toFixed(2), a: H.a, fl: Math.max(1, R.floors)}]}, 'nb'); } }
    if (d.k === 'slide' && pinned()) { base.style.translate = ''; return d.d ? moveLoc(d.d, d.H, d.H.O) : undefined; }
    if (d.k[0] === 'I') { if (!d.sz) return draw(); hold = true; return on.map(d.sz); }
    if (d.M) return on.map({a: d.M.a, O: d.M.O}); if (d.e) return on.edit(d.e); if (d.nb) return on.map({nb: d.nb}); if (d.th) return on.th(d.th); if (d.ob) return on.obs(d.ob, d.k); draw();
  };
  svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', e => { if (lift(e)) return; back0(drag); drag = null; svg.style.transform = base.style.translate = ''; draw(); });
  const pvAt = k => /^PV\d/.test(k ?? '') ? k : null;
  const looks = () => { base.style.visibility = no.includes('nen') ? 'hidden' : ''; svg.classList.toggle('lk', !!M?.lock); svg.classList.toggle('sl', slide && !M?.lock); };
  const clampK = k => { const [w, h] = size(), G = geom(R); return Math.max(Math.min(Math.min(w, h) / Math.max(12, Math.hypot(G.L, G.W) * 1.7) / 4, im ? Math.min(w / (im.naturalWidth * M.mpp), h / (im.naturalHeight * M.mpp)) * .8 : 1e9), Math.min(400, k)); };
  const zoom = (f, p) => { if (!v || live) return; p ??= [v.x, v.y]; const k = clampK(v.k * f); v.x = p[0] + (v.x - p[0]) * v.k / k; v.y = p[1] + (v.y - p[1]) * v.k / k; v.k = k; keepIn(); draw(); };
  // Lăn chuột: mỗi nấc thu phóng một bậc. Bàn di chuột: vuốt hai ngón là dời khung nhìn, chụm hai ngón là thu phóng theo đúng độ mở ngón.
  // Trình duyệt không nói rõ là chuột hay bàn di: chuột nhảy đúng từng nấc 120 và không có phần ngang. Đã nhận là bàn di thì giữ tới khi ngừng vuốt.
  let pad = false, padT = -1e9;
  svg.addEventListener('wheel', e => {
    if (live || !R || !v) return; e.preventDefault(); const u = e.deltaMode === 1 ? 30 : e.deltaMode === 2 ? 300 : 1, dy = e.deltaY * u, dx = e.deltaX * u, n = e.wheelDeltaY ?? -dy * 1.2, t = performance.now(), notch = !dx && dy && (e.deltaMode || n && n % 120 === 0);
    if (t - padT > 250) pad = false; if (!notch && !e.ctrlKey) pad = true; padT = t;
    if (e.ctrlKey || e.metaKey) return zoom(Math.exp(-Math.max(-60, Math.min(60, dy)) * .01), Q(e)); if (!pad) return zoom(1.15 ** Math.max(-3, Math.min(3, n / 120)), Q(e));
    v.x += dx / v.k; v.y += dy / v.k; keepIn(); draw();
  }, {passive: false});
  new ResizeObserver(() => { if (R && stage.clientWidth) { if (live) fit(); draw(); } }).observe(stage);
  return {
    show(r, m, image, isLive, hid = [], sl = false) { no = hid; slide = sl; adr = isLive?.q ? isLive : null; const k = [m?.lat, m?.lng, image?.src?.length, adr?.q ?? isLive, m?.mpp].join(), first = !v || k !== key && !drag && !hold; if (hold) { hold = false; key = k; } R = r; M = m; im = image; live = !!isLive; base.hidden = !live; if (live) { base.classList.toggle('adr', !!adr); if (!adr) base.style.translate = ''; const u = `https://maps.google.com/maps?q=${adr ? encodeURIComponent(adr.q) : `${M.lat},${M.lng}`}&t=k&z=20&hl=vi&output=embed`; if (base.dataset.u !== u) { base.dataset.u = u; base.src = u; } } if (first) { key = k; fit(); } else if (!live && !im && !drag) { const [w, h] = size(), {G} = houseOn(M, R), H = houseOn(M, R), c = P(...H.to(G.L / 2, G.W / 2)); if (c[0] < 0 || c[1] < 0 || c[0] > w || c[1] > h || Math.max(G.L, G.W) * v.k > Math.max(w, h) * 1.1) fit(); } looks(); draw(); },
    under(e) { const k = stage.ownerDocument.elementFromPoint(e.clientX, e.clientY)?.dataset?.pick ?? ''; if (pvAt(k)) return {pv: k}; if (k.startsWith('zn')) return {zone: k.slice(2)}; if (k.startsWith('ob')) return {ob: +k.slice(2)}; if (k.startsWith('th')) return {th: +k.slice(2)}; if (k.startsWith('nb')) return {nb: +k.slice(2)}; return null; }, cancel() { back0(drag); drag = null; draw(); }, tip: say, redraw: () => { if (v) draw(); }, isCanvas: e => svg.contains(e.target),
    mode: setMode, drawZone(id) { mz = id; pts = []; cur = null; if (mode === 'mai') on.zone(id); help(); draw(); on.mode(mode); }, get mz() { return mz; }, zoom, setSel(o) { pick = o; if (mode === 'mai' && o.zone && R?.zs) mz = o.zone; draw(); }, fit() { fit(); draw(); }, home, pick(k) { sel = k; draw(); }, get state() { return {mode, sel, v, P, live}; }, dims: {list: () => dims.map(([a, b]) => ({d: Math.hypot(b[0] - a[0], b[1] - a[1])})), del(i) { i == null ? dims = [] : dims.splice(i, 1); if (i == null) pts = []; if (R && v) draw(); }}, clear() { pts = []; cur = null; mode = ''; help(); draw(); on.mode(''); svg.style.cursor = ''; },
  };
}
// Thư viện vật đặt trên mái: [tên, cao, cỡ {w dọc nóc, d theo dốc, kg khi đầy nước, g nhóm}]. Cỡ bồn và máy nước nóng là cỡ phổ biến ước theo dung tích, sửa được sau khi đặt.
const OBS_N = [['Bồn nước', 1.6], ['Giếng trời', .3], ['Tum thang', 2.7], ['Cục nóng', .8], ['Vật cản khác', 1], [WALK, .12, {w: 4, d: WALKW, g: 'Thang và lối đi'}],
  ...[[120, 1.2, 190], [150, 1.4, 230], [200, 1.75, 300]].map(([l, w, kg]) => [`Máy nước nóng ${l} lít`, 1.3, {w, d: 1.98, kg, g: 'Máy nước nóng mặt trời'}]),
  ...[[1000, .96, 1.45, 1040], [1500, 1.14, 1.55, 1555], [2000, 1.14, 2.05, 2070]].map(([l, r, h, kg]) => [`Bồn inox đứng ${l} lít`, h, {w: r, d: r, kg, g: 'Bồn inox đứng'}]),
  ...[[1000, .96, 1.5, 1045], [1500, 1.14, 1.55, 1560], [2000, 1.14, 1.95, 2075]].map(([l, r, w, kg]) => [`Bồn inox ngang ${l} lít`, r, {w, d: r, kg, g: 'Bồn inox ngang'}])];
const obsLib = n => OBS_N.find(x => x[0] === n), obsGroups = () => { const g = new Map(); for (const x of OBS_N) { const k = x[2]?.g ?? 'Vật khác'; g.has(k) ? g.get(k).push(x) : g.set(k, [x]); } return [...g].sort((a, b) => (a[0] === 'Vật khác') - (b[0] === 'Vật khác')); };
const obsOpts = (v, th) => (th ? `<optgroup label="Lên mái"><option ${v === LADDER ? 'selected' : ''}>${LADDER}</option></optgroup>` : '') + obsGroups().map(([g, L]) => `<optgroup label="${g}">${L.map(([n]) => `<option ${n === v ? 'selected' : ''}>${n}</option>`).join('')}</optgroup>`).join('');
// Đổi loại: loại có cỡ sẵn thì lấy cỡ đó, giữ tâm cũ và không để lọt ra ngoài mái.
function obsAs(o, n, F) { const x = obsLib(n) ?? [n, o.h], r = v => +v.toFixed(2), w = r(Math.min(x[2]?.w ?? o.w, F.len)), d = r(Math.min(x[2]?.d ?? o.d, F.s)), cl = (v, m) => r(Math.max(0, Math.min(m, v))); return {...o, n, h: x[1], w, d, u: cl(o.u + (o.w - w) / 2, F.len - w), v: cl(o.v + (o.d - d) / 2, F.s - d)}; }
// Chỗ trống cho vật mới: gần nóc, từ giữa mái ra hai bên, không đè vật đã có.
function obsFree(F, L, w, d) { const r = v => +v.toFixed(2), us = Array.from({length: 41}, (_, i) => (F.len - w) / 2 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (F.len - w) / 40).filter(u => u >= -1e-6 && u <= F.len - w + 1e-6); for (let v = F.s - d - .3; v >= .1; v -= .3) for (const u of us) if (!L.some(o => u < o.u + o.w + .2 && o.u < u + w + .2 && v < o.v + o.d + .2 && o.v < v + d + .2)) return {u: r(u), v: r(v)}; return {u: r(Math.max(0, (F.len - w) / 2)), v: r(Math.max(0, F.s - d - .3))}; }
// Đoạn dời (dx, dy) trong nhà đổi ra đoạn dời trên mặt mái f: dọc nóc và theo dốc.
function faceBy(R, G, f, dx, dy) { if (!G.B) return [dx, (f ? -dy : dy) / Math.cos(G.ph)]; const b = G.B[Math.floor(f / ZF)], o = zIn(b.z, 0, 0), q = zIn(b.z, dx, dy); return [q[0] - o[0], (f % ZF ? -1 : 1) * (q[1] - o[1]) / Math.cos(b.G.ph)]; }
function moveObs(R, i, dx, dy) { const o = R.obs[i], f = o.f || 0, Q = fa(R, f), d = faceBy(R, geom(R), f, dx, dy), x = q => +q.toFixed(2); return R.obs.map((q, j) => j === i ? {...o, u: x(Math.max(0, Math.min(Q.len - o.w, o.u + d[0]))), v: x(Math.max(0, Math.min(Q.s - o.d, o.v + d[1])))} : q); }
// Xoay cả nhà lẫn nhà bên quanh tâm nhà mình. Dùng khi chưa có ảnh vệ tinh: các nhà giữ nguyên chỗ so với nhau, chỉ đổi hướng bắc.
function spinMap(M, R, a) {
  const H = houseOn(M, R), m = H.to(H.G.L / 2, H.G.W / 2), d = a - H.a, c = Math.cos(d), s = Math.sin(d), T = turnMap(M, R, a);
  return {...T, ...(M?.nb?.length ? {nb: M.nb.map(b => { const x = b.x - m[0], y = b.y - m[1]; return {...b, x: m[0] + x * c - y * s, y: m[1] + x * s + y * c, a: b.a + d}; })} : {})};
}
if (typeof module !== 'undefined') module.exports = {spinMap, readLoc, nearProv, houseOn, AZ, huongOf, moveObs, faceBy, slideMap, turnMap};

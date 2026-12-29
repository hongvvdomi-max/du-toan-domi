// Đổi thiết kế thành dữ liệu mô hình cho SketchUp: cùng thiết bị, cùng mã, cùng khối lượng với báo giá.
// File này chạy được cả trong trang lẫn bằng node (skill/domi-sketchup dùng lại nguyên mã).
'use strict';
const SKTAG = [['nha', 'Domi Nhà và mái', '#b9bfc4'], ['net', 'Domi Nét nhà', '#5b5348'], ['pv', 'Domi Tấm pin', '#1d3f73'], ['rail', 'Domi Rail, khung đỡ', '#8f9aa3'], ['inv', 'Domi Inverter', '#005bac'], ['tu', 'Domi Tủ điện', '#ff6b00'], ['bess', 'Domi Pin lưu trữ', '#6b7785'], ['mang', 'Domi Máng cáp', '#a6b1b9'], ['dc', 'Domi Cáp DC', '#f08c00'], ['grid', 'Domi Cáp AC GRID', '#c62e32'], ['back', 'Domi Cáp AC Backup', '#149251'], ['ct', 'Domi Cáp CT, BMS', '#7a4fa3'], ['pe', 'Domi Tiếp địa', '#a8a800'], ['luoi', 'Domi Công tơ, điện lưới', '#4a5560'], ['nen', 'Domi Bản đồ, nhà bên', '#7d8f6b']];
const SKCOL = {dc: '#d98200', dcn: '#22282e', grid: '#c62e32', back: '#149251', ct: '#7a4fa3', pe: '#a8a800', link: '#d98200', luoi: '#22282e', db: '#ff6b00', main: '#4a5560', prio: '#149251', meter: '#d6dade', inv: '#005bac', bess: '#e7e9ea'};
// Dòng khối lượng nào đếm lại được từ mô hình thì ghi nguồn đo. Số còn lại giữ như bản thiết kế.
const SKFROM = id => ({pv: 'pv', mid: 'pv', end: 'pv', leaf: 'pv', clip: 'pv', work: 'pv', inv: 'inv', bess: 'bess', rail: 'rail', mc4: null, dcp: 'dc', dcn: 'dc', pvc: 'dc', grid: 'grid', gpe: 'grid', back: 'back', bpe: 'back', ct: 'ct', db: 'db', prio: 'prio', tray50: 'mang', lid: 'mang'})[id] ?? (/^foot_/.test(id) ? 'rail' : /^(steel|box|khung)/.test(id) ? 'thep' : null);
const m4 = p => p.map(x => +(+x).toFixed(4));

function skCam(pts, dir, par, asp = 1.5, fov = 35) {
  const n = Math.hypot(...dir), d = dir.map(x => x / n), lo = [0, 1, 2].map(i => Math.min(...pts.map(p => p[i]))), hi = [0, 1, 2].map(i => Math.max(...pts.map(p => p[i]))), c = lo.map((x, i) => (x + hi[i]) / 2);
  let r = [-d[1], d[0], 0], l = Math.hypot(...r); r = l < 1e-6 ? [1, 0, 0] : r.map(x => x / l); const u = [d[1] * r[2] - d[2] * r[1], d[2] * r[0] - d[0] * r[2], d[0] * r[1] - d[1] * r[0]], dot = (a, b) => a.reduce((t, x, i) => t + x * b[i], 0), tv = Math.tan(fov * Math.PI / 360), th = tv * asp; let k = 0, hgt = 0;
  for (const x of [lo[0], hi[0]]) for (const y of [lo[1], hi[1]]) for (const z of [lo[2], hi[2]]) { const p = [x - c[0], y - c[1], z - c[2]], a = Math.abs(dot(p, r)), b = Math.abs(dot(p, u)), e = dot(p, d); k = Math.max(k, a / th + e, b / tv + e); hgt = Math.max(hgt, 2 * b, 2 * a / asp); }
  const D = par ? Math.max(30, k * 1.2) : k * 1.1; return {mat: m4(c.map((x, i) => x + d[i] * D)), nhin: m4(c), len: Math.abs(d[2]) > .999 ? [0, 1, 0] : [0, 0, 1], ...(par ? {song_song: true, cao: +(hgt * 1.12).toFixed(2)} : {})};
}

// Chân vật cản trên mái. Mái bằng và sân thượng có khung thép: vật cản đứng trên sàn.
const skOb = (R, G, f, u, v) => { const b = G.B?.[Math.floor(f / ZF)]; return b?.G.flat ? b.put([u, v * Math.cos(b.G.ph), b.G.H]) : G.roof(f, u, v, 0); };
// R: thiết kế, V: vị trí đã dời, o: {ten, ma, mau, hide, khoa}
function skModel(R, V = {}, o = {}) {
  const G = geom(R), D = devices(R, V, G), T = routes(R, G, D, V.way), out = [], put = q => out.push(q), tag = SKTAG.map(t => [...t]), mm = x => Math.round(x * 1000), VN2 = x => String(+(+x).toFixed(2)).replace('.', ',');
  // Nhà. Nhà kết hợp thì mỗi Zone là một khối riêng.
  const {L, W} = G, BL = blocksOf(R, G), lines = [], h = f => lift(fa(R, f));
  for (const b of BL) { const {L, W, H, rise, flat, fh} = b.G, r = b.R, two = !flat && r.faces === 2, back = two || flat ? H : H + rise, side = x => (flat ? [[0, 0], [W, 0], [W, H], [0, H]] : two ? [[0, 0], [W, 0], [W, H], [W / 2, H + rise], [0, H]] : [[0, 0], [W, 0], [W, H + rise], [0, H]]).map(([y, z]) => [x, y, z]), nm = G.B ? `${b.z.name}, ` : '';
    const walls = [[[0, 0, 0], [L, 0, 0], [L, 0, H], [0, 0, H]], side(L), [[L, W, 0], [0, W, 0], [0, W, back], [L, W, back]], side(0)].map(w => w.map(b.put)), ro = Array.from({length: flat ? 1 : r.faces}, (_, f) => (flat ? [[0, 0, H], [L, 0, H], [L, W, H], [0, W, H]] : [[0, 0], [L, 0], [L, b.G.s], [0, b.G.s]].map(([u, v]) => b.G.roof(f, u, v, .01))).map(b.put));
    put({loai: 'mat', tag: 'nha', ten: nm ? nm + 'tường' : 'Tường nhà', mat: walls.map(w => w.map(m4)), mau: '#e9dfca'}); put({loai: 'mat', tag: 'nha', ten: `${nm}${nm ? 'mái' : 'Mái'} ${ROOFS[r.roofT].name.toLowerCase()}`, mat: ro.map(w => w.map(m4)), mau: G.B && flat ? '#d8d4c8' : o.mau ?? '#a94f3d'});
    if (r.floors > 1) put({loai: 'mat', tag: 'nha', ten: nm ? nm + 'sàn các tầng' : 'Sàn các tầng', mat: Array.from({length: r.floors - 1}, (_, i) => [[.05, .05], [L - .05, .05], [L - .05, W - .05], [.05, W - .05]].map(p => b.put([...p, (i + 1) * fh]).map(x => +x.toFixed(3)))), mau: '#d9d0bf'});
    lines.push(...[...walls, ...ro].map(w => [...w, w[0]].map(m4))); }
  put({loai: 'net', tag: 'net', ten: 'Nét nhà', duong: lines});
  (R.obs ?? []).forEach(q => { const f = q.f || 0; if (f >= (G.flat ? 1 : R.faces) || fa(R, f).dead) return; const P = [[q.u, q.v], [q.u + q.w, q.v], [q.u + q.w, q.v + q.d], [q.u, q.v + q.d]].map(([u, v]) => G.flat ? [u, v * Math.cos(G.ph), G.H] : skOb(R, G, f, u, v)), z = Math.max(...P.map(p => p[2])) + q.h, t = P.map(p => [p[0], p[1], z]); put({loai: 'mat', tag: 'nha', ten: q.n, mat: [t, ...P.map((p, i) => [p, P[(i + 1) % 4], t[(i + 1) % 4], t[i]])].map(w => w.map(m4)), mau: '#cfd3d2'}); });
  // Tấm pin: mỗi tấm một component, cùng model thì chung định nghĩa.
  const pn = `Domi PV ${R.panel.brand} ${R.panel.model ?? R.panel.name}`; let no = 0;
  R.layout.forEach((l, f) => l.forEach(q => { const on = G.pl(f, q.u + q.w / 2, q.v + q.h / 2), ct = fa(R, f).f.ct ?? 1, O = on(q.u, q.v, h(f)), x = on(q.u + 1, q.v, h(f)).map((v, i) => v - O[i]), y = on(q.u, q.v + 1, h(f)).map((v, i) => (v - O[i]) * ct), up = x[0] * y[1] - x[1] * y[0] > 0, P = up ? O : O.map((v, i) => v + x[i] * q.w), tall = q.h >= q.w;
    // Component luôn dựng cạnh ngắn theo x, cạnh dài theo y. Tấm nằm ngang thì xoay 90 độ.
    const X = up ? x : x.map(v => -v), A = tall ? {tai: P, x: X, y} : {tai: P.map((v, i) => v + X[i] * q.w), x: y, y: X.map(v => -v)};
    put({loai: 'tam', tag: 'pv', component: pn, ten: `${q.id ?? 'PV' + ++no}, ${q.sid ? 'chuỗi ' + q.sid : 'tấm lẻ'}`, id: q.id, chuoi: q.sid ?? '', zone: q.z, ma: R.panel.model, quy_cach: `${R.panel.w} Wp, ${mm(R.panel.a)} × ${mm(R.panel.b)} mm`, cao_rong: [Math.min(q.w, q.h / ct), Math.max(q.w, q.h / ct), .03].map(v => +v.toFixed(3)), tai: m4(A.tai), x: m4(A.x), y: m4(A.y), mau: '#14305c', do: 'pv', luong: 1, dvt: 'tấm'}); }));
  const bar = (tg, c, ten, a, b, w, hh, mau, q) => put({loai: 'thanh', tag: tg, component: c, ten, tu: m4(a), den: m4(b), tiet_dien: [w, hh], mau, ...q}), len3 = (a, b) => +Math.hypot(...a.map((x, i) => x - b[i])).toFixed(3), footOf = t => t === 'khung' ? .02 : t === 'bt' ? -.34 : -.1;
  for (const {f, a, b} of railsOf(R)) { const hf = h(f), foot = footOf(mtOf(fa(R, f))), A = G.roof(f, ...a, hf - .025), B = G.roof(f, ...b, hf - .025), n = Math.max(1, Math.ceil((len3(A, B) - .4) / 1.5)), l = len3(A, B); bar('rail', 'Domi Rail nhôm', 'Rail nhôm', A, B, .04, .04, '#aeb8c0', {do: 'rail', luong: l, dvt: 'm'});
    for (let i = 0; i <= n; i++) { const t = (.2 + (l - .4) * i / n) / l, u = a[0] + (b[0] - a[0]) * t, v = a[1] + (b[1] - a[1]) * t; bar('rail', 'Domi Chân đỡ rail', 'Chân đỡ rail', G.roof(f, u, v, foot), G.roof(f, u, v, hf - .045), .05, .05, '#7f8a93', {do: 'chan', luong: 1, dvt: 'cái', len: [1, 0, 0]}); } }
  const TH = {keo: ['Kèo', .05, .1], cot: ['Cột', .08, .08], xago: ['Xà gồ', .05, .05], giang: ['Giằng', .045, .045], chong: ['Chống', .04, .04]};
  for (const b of frameOf(R, G).bars) { const [n, w, hh] = TH[b.k]; bar('rail', `Domi Thép hộp ${mm(w)}x${mm(hh)}`, n, b.a, b.b, w, hh, b.k === 'keo' || b.k === 'cot' ? '#5a646d' : '#99a5ae', {do: 'thep', luong: len3(b.a, b.b), dvt: 'm', ...(b.k === 'cot' ? {len: [1, 0, 0]} : {})}); }
  // Thiết bị
  for (const q of D) { const m = q.kind === 'cab' ? SKCOL[q.id] : SKCOL[q.kind], no = !q.code || !q.known; put({loai: 'hop', tag: q.tag, component: `Domi ${q.kind === 'cab' ? {db: 'Tủ DB Solar', main: 'Tủ Tổng', prio: 'Tủ Ưu Tiên'}[q.id] + ' ' + q.code : q.kind === 'inv' ? `${q.code}${R.inv?.name ? ' ' + R.inv.name : ''}` : q.kind === 'bess' ? `BESS ${R.bess?.name ?? ''}`.trim() : 'Công tơ'}`, ten: q.name, id: q.id, ...(no ? {} : {ma: q.code}), quy_cach: `${q.w3.map(mm).join(' × ')} mm, rộng × cao × sâu${q.real ? '' : ', hình minh họa'}`, cao_rong: q.w3.map(v => +v.toFixed(3)), tai: m4(G.wall(q.w, q.u, q.z, .02)), xoay: wallSide(G, q.w) * 90, mau: q.kind === 'inv' ? '#f4f6f7' : m, mau_canh: m, do: q.kind === 'cab' ? q.id : q.kind, luong: 1, dvt: q.kind === 'cab' ? 'tủ' : 'bộ'}); }
  // Cáp, máng
  for (const t of T) { const runs = R.n > 160 ? t.runs.filter(r => r.c !== 'link') : t.runs; put({loai: 'ong', tag: t.tag, ten: t.name, id: t.id, ...(t.code ? {ma: t.code} : {}), quy_cach: t.spec, tuyen: runs.map(r => ({p: r.p.map(m4), r: t.tray ? .016 : r.c === 'link' ? .006 : .01, mau: SKCOL[r.c]})), ...(t.inner || t.tag === 'luoi' ? {} : {do: t.id, luong: +(t.len * (t.wires ?? 1)).toFixed(2), dvt: 'm'})});
    if (t.tray) for (const {p: P} of t.runs) for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], l = len3(a, b); if (l < .06) continue; const m = a.map((x, j) => (x + b[j]) / 2), w = nearW(G, m[0], m[1]), n = [...G.N[w], 0], off = p => p.map((x, j) => x - n[j] * .03); bar('mang', 'Domi Máng cáp 50x50', 'Máng cáp', off(a), off(b), .06, .025, '#a6b1b9', {len: n, do: 'mang', luong: l, dvt: 'm'}); }
    if (t.pole) { const [x, y] = t.pole; bar('luoi', 'Domi Trụ điện', 'Trụ điện lực', [x, y, 0], [x, y, 6.2], .22, .22, '#b9bdb9', {len: [1, 0, 0]}); } }
  // Khối lượng theo báo giá. Chỉ có đơn giá bán.
  const has = new Set(out.map(q => q.do).filter(Boolean)), kl = R.items.map(i => { const s = SKFROM(i.id); return {id: i.id, ten: i.name, dvt: i.unit, kl: i.qty, gia: i.price, ...(s && has.has(s) ? {theo: s} : {}), ...(Number.isInteger(i.qty) ? {} : {le: true})}; });
  // Góc nhìn cho LayOut
  const box3 = [[0, 0, 0], [L, W, G.top]], pole = T.find(t => t.pole)?.pole, all = [...box3, ...(pole ? [[...pole, 0]] : [])], near = f => D.filter(f).flatMap(q => [[-1, 0], [1, 1]].map(([a, b]) => G.wall(q.w, q.u + a * (q.w3[0] / 2 + .4), q.z + b * q.w3[1] - .4 + b * .9, b * q.w3[2]))), w = D[0].w, face = q => { const n = G.N[q.w]; return [n[0] - n[1] * .38, n[1] + n[0] * .38, .28]; }, ds = [[.55, -1], [1, -.75], [.7, 1], [-1, -.6]][wallSide(G, w)], hd = o.hide ?? {}, an = (id, ...x) => [...new Set([...(hd[id] ?? []).filter(k => tag.some(t => t[0] === k)), ...x])], map = R.map3, quad = map?.quad, mp = quad ? [...quad.map(p => [...p, 0]), [0, 0, G.top]] : box3, main = D.find(q => q.id === 'main');
  const goc = [...(quad ? [{ten: 'Domi 0 Bản đồ', ...skCam(mp, [0, 0, 1], 1), an: ['net', 'mang', 'luoi', 'dc', 'grid', 'back', 'ct', 'pe']}] : []), {ten: 'Domi 1 Tổng thể', ...skCam(all, [...ds, .62]), an: an('all', 'net')}, {ten: 'Domi 2 Mặt bằng mái', ...skCam(box3, [0, 0, 1], 1), an: an('plan', 'net', 'luoi')}, {ten: 'Domi 3 Mặt đứng trước', ...skCam(box3, [0, -1, 0], 1), an: ['net', 'nen']}, {ten: 'Domi 4 Mặt đứng phải', ...skCam(box3, [1, 0, 0], 1), an: ['net', 'nen']}, {ten: 'Domi 5 Đường dây', ...skCam(all, [...ds, .42]), an: an('xray', 'nha', 'nen')}, {ten: 'Domi 6 Cụm inverter', ...skCam(near(q => q.id === 'db' || q.kind === 'inv' || q.kind === 'bess'), face(D[0])), an: an('inv', 'net')}, {ten: 'Domi 7 Tủ Tổng', ...skCam(near(q => ['main', 'prio', 'meter'].includes(q.id) && q.w === main.w), face(main)), an: an('main', 'net')}];
  for (const b of map?.nb ?? []) { const c = Math.cos(b.a), s = Math.sin(b.a), P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [b.x + i * b.w / 2 * c - j * b.d / 2 * s, b.y + i * b.w / 2 * s + j * b.d / 2 * c]), z = b.h; put({loai: 'mat', tag: 'nen', ten: 'Nhà bên', mat: [P.map(p => [...p, z]), ...P.map((p, i) => [[...p, 0], [...P[(i + 1) % 4], 0], [...P[(i + 1) % 4], z], [...p, z]])].map(w => w.map(m4)), mau: '#d8d9d6'}); }
  return {domi: 1, don_vi: 'm', cong_trinh: {ten: o.ten || 'Hệ điện mặt trời mái nhà', kwp: +R.kwp.toFixed(2), tam_pin: `${R.n} × ${R.panel.brand} ${R.panel.w} Wp`, inverter: `${R.units} × ${R.inv.name}`, luu_tru: R.batt ? `${VN2(R.batt)} kWh` : '', mai: G.B ? G.B.map(b => `${b.z.name}: ${ROOFS[b.R.roofT].name.toLowerCase()} ${VN2(b.G.L)} × ${VN2(b.G.W)} m, ${b.R.floors} tầng${b.G.tl ? `, khung nghiêng ${VN2(b.G.tl)}°` : ''}`).join('; ') : `${VN2(R.len)} × ${VN2(R.s)} m mỗi mặt, ${R.faces} mặt, ${G.tl ? 'khung nghiêng ' + VN2(G.tl) : 'dốc ' + Math.round(G.ph * 180 / Math.PI)}°`}, tag, doi_tuong: out, khoi_luong: kl, goc_nhin: goc, ...(quad ? {ban_do: {file: 'ban-do.jpg', goc: quad.map(m4), khoa: !!o.khoa}} : {})};
}
// Ghép dữ liệu với phần dựng hình thành một file .rb chạy được ngay.
const skRuby = (M, builder) => `${builder.trimEnd()}\n\n# ----- Dữ liệu công trình -----\nDOMI_DU_LIEU = <<'HET_DU_LIEU'\n{\n${Object.entries(M).map(([k, v]) => `${JSON.stringify(k)}: ${Array.isArray(v) ? '[\n' + v.map(q => JSON.stringify(q)).join(',\n') + '\n]' : JSON.stringify(v)}`).join(',\n')}\n}\nHET_DU_LIEU\nDomi.dung(JSON.parse(DOMI_DU_LIEU), (File.exist?(__FILE__.to_s) ? File.dirname(File.expand_path(__FILE__)) : nil))\n`;

// ---------- File zip không nén ----------
const CRC = Array.from({length: 256}, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ n >>> 1 : n >>> 1; return n >>> 0; });
function zipOf(files) {                  // [[tên, chuỗi hoặc Uint8Array]]
  const enc = new TextEncoder(), body = [], dir = []; let at = 0, dl = 0; const num = (a, ...v) => { const d = new DataView(new ArrayBuffer(a.reduce((x, y) => x + y, 0))); let i = 0; a.forEach((n, j) => { n === 2 ? d.setUint16(i, v[j], true) : d.setUint32(i, v[j], true); i += n; }); return new Uint8Array(d.buffer); }, t = new Date(), dt = [t.getHours() << 11 | t.getMinutes() << 5 | t.getSeconds() >> 1, t.getFullYear() - 1980 << 9 | t.getMonth() + 1 << 5 | t.getDate()];
  for (const [n, x] of files) { const N = enc.encode(n), b = typeof x === 'string' ? enc.encode(x) : x; let c = ~0; for (const v of b) c = CRC[(c ^ v) & 255] ^ c >>> 8; c = ~c >>> 0;
    const H = [20, 0x800, 0, ...dt, c, b.length, b.length, N.length, 0], h = num([4, 2, 2, 2, 2, 2, 4, 4, 4, 2, 2], 0x04034b50, ...H); body.push(h, N, b); const q = num([4, 2, 2, 2, 2, 2, 2, 4, 4, 4, 2, 2, 2, 2, 2, 4, 4], 0x02014b50, 20, ...H, 0, 0, 0, 0, at); dir.push(q, N); at += h.length + N.length + b.length; dl += q.length + N.length; }
  return new Blob([...body, ...dir, num([4, 2, 2, 2, 2, 4, 4, 2], 0x06054b50, 0, 0, files.length, files.length, dl, at, 0)], {type: 'application/zip'});
}
const SKHELP = `CÁCH DỰNG MÔ HÌNH TRONG SKETCHUP
1. Giải nén cả thư mục ra ổ đĩa, để file .rb và ban-do.jpg nằm cạnh nhau.
2. Mở SketchUp, mở một file mới, vào Extensions, Developer, Ruby Console. Bản cũ: Window, Ruby Console.
3. Gõ lệnh sau rồi Enter, thay đường dẫn cho đúng (dùng dấu / thay cho \\):
   load 'D:/Domi/ten-file.rb'
4. Mô hình có sẵn tag, component mang mã Domi và các scene "Domi 0" đến "Domi 7" để đưa vào LayOut.
5. Xuất khối lượng: Extensions, Domi Solar, Xuất khối lượng ra Excel (CSV).

Sửa thiết kế trên trang rồi xuất lại, chạy lại file mới thì mô hình cũ được thay, các scene bạn đã chỉnh vẫn giữ.
Kéo tay thiết bị trong SketchUp thì dây không tự chạy theo. Muốn dây chạy theo thì dời trên trang rồi xuất lại.
model.json là dữ liệu mô hình, đưa cho AI cùng skill domi-sketchup để sửa hoặc dựng tiếp.
`;
if (typeof module !== 'undefined') module.exports = {skModel, skRuby, skCam, SKTAG, SKFROM};

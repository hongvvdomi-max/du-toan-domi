'use strict';
{
const $ = i => document.getElementById(i), KEY = 'domi-du-toan-v2', PKEY = 'domi-gia-v2', NKEY = 'domi-gia-net';
const BASE = {tab: 'du-toan', step: 'mai', look: '3d', type: 'home', mode: 'bill', bill: 4e6, kwh: 1134, prov: 'TP. Hồ Chí Minh', day: 45, roofT: 'ton', roof: 80, batt: 0, keep: 0, phase: 'auto', cover: null, n: null,
  src: 'est', years: 20, D: {}, prices: {}, page: 0, yaw: -32, color: null, owner: '', phone: '', pname: '', note: '', status: 'Mới tính', job: null, sheet: null, V: {}, scenes: []};
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, keepIt = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
let S = structuredClone(BASE), P = {N: {}, G: {}, H: {}, ...load(PKEY, {})};       // P: giá và định mức sửa trên máy này, dùng cho mọi khách
// ---------- Sổ giá: giá net × hệ số ----------
let NET = load(NKEY, null) ?? window.GIA_NET ?? null, book;
const B = () => { if (book) return book; const b = NET ?? {}, G = {...b.G}; for (const k in P.G) G[k] = {...G[k], ...P.G[k], own: 1, ...(P.G[k].k != null ? {from: 'Nhập tay'} : {})}; return book = {H0: b.H0 ?? b.H ?? {}, H: {...b.H, ...P.H}, G}; };
const keepP = () => { book = null; keepIt(PKEY, P); };
const setG = (id, o) => { const g = {...P.G[id], ...o}; for (const k in g) if (g[k] == null) delete g[k]; if (g.k == null) delete g.div; if (Object.keys(g).length) P.G[id] = g; else delete P.G[id]; keepP(); };
const N = () => ({...NORM, ...P.N});
const num = s => { const v = parseFloat(String(s).trim().replace(/\s/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.')); return Number.isFinite(v) && v >= 0 ? v : 0; };
const tr = x => VN(x / 1e6, Math.abs(x) < 1e8 ? 1 : 0), money = x => Math.abs(x) >= 1e9 ? VN(x / 1e9, 2) + ' tỷ' : tr(x) + ' triệu', yr = x => x == null ? 'Trên 20' : VN(x, 1), neg = s => s.replace('-', '−');
const set = (e, v) => { if (e && document.activeElement !== e) e.value = v; };
const STEPS = [['mai', '1. Mái'], ['may', '2. Thiết bị'], ['day', '3. Đi dây'], ['gia', '4. Báo giá']];
const SEG = {
  type: () => [['home', 'Nhà ở'], ['biz', 'Kinh doanh'], ['prod', 'Sản xuất']],
  phase: () => [['1', '1 pha'], ['3', '3 pha']],
  src: () => [['est', 'Dự toán'], ['real', 'Thiết kế thật']],
  years: () => [[10, '10 năm'], [15, '15 năm'], [20, '20 năm']],
  growth: () => [[0, 'Không'], [3, '3%'], [5, '5%']],
  step: () => STEPS, look: () => [['3d', 'Mô hình 3D'], ['ve', 'Bản vẽ']],
};
const segVal = k => k === 'growth' ? N().growth : k === 'phase' ? phaseOf(S.type, S.phase) : S[k];
function segs() { for (const el of document.querySelectorAll('[data-seg]')) { const k = el.dataset.seg;
  const h = SEG[k]().map(([v, t]) => `<button type="button" data-v="${v}" aria-pressed="${String(v) === String(segVal(k))}">${t}</button>`).join('');
  if (el.innerHTML !== h) { const i = [...el.children].indexOf(document.activeElement); el.innerHTML = h; if (i >= 0) el.children[i].focus(); } } }

const flatT = t => t === 'bt' || t === 'khung';
// Chưa có chiều dài mái thì lấy cạnh đặt được nhiều tấm nhất trong các tỷ lệ mái thường gặp.
const defLen = (a, p, roofT, dir) => { let b = [-1, 3]; for (let k = 1; k <= 2.6; k += .05) { const l = Math.round(Math.sqrt(a * k) * 10) / 10, m = fitFace(l, a / l, p, roofT, dir, .3).max; if (m > b[0]) b = [m, l]; } return b[1]; };
// Một khai báo cho cả ba tab. Mái cũng dùng chung, nên số tấm lắp được ở tab Dự toán và tab Thiết kế luôn bằng nhau.
const est = () => { const D = S.D, panel = PANELS[D.panel] ?? PANELS.ja640, faces = flatT(S.roofT) ? 1 : +(D.faces ?? (S.type === 'biz' ? 1 : 2)), area = Math.max(S.roof, 1), dir = D.dir === 'ngang' ? 'ngang' : 'doc';
  return {type: S.type, kwh: S.kwh, day: S.day, pv: PVOUT[S.prov], batt: S.batt, cover: S.cover ?? (S.batt ? 75 : 50), phase: S.phase, roofT: S.roofT, panel, faces, area, dir, len: D.len || defLen(area / faces, panel, S.roofT, dir), edge: Math.min(D.edge ?? EDGE, 5), leg: D.leg ?? LEG, huong: D.huong, invf: D.invf, bessm: D.bessm, nb: D.nb, kw: D.kw ? +D.kw : 0, units: D.units, strs: D.strs?.length ? D.strs : undefined, N: N(), B: B()}; };
const free = () => ({...est(), kw: 0, units: 0, strs: undefined});      // để so các cỡ hệ khác nhau
// Hệ đổi cỡ thì công suất inverter đã chọn tay có thể không còn hợp, khi đó trả về tự chọn.
const fitKw = () => { if (!S.D.kw) return; const E = estimate(est(), S.n), k = E.ac ? E.kwp / E.ac : 1; if (!E.ownKw || k < .6 || k > 1.6) { delete S.D.kw; delete S.D.units; } };
function sync() { const v = N().vat; if (S.mode === 'bill') S.kwh = kwhOf(S.type, S.bill, S.day, v); else S.bill = billOf(S.type, S.kwh, S.day, v); }
function real(E) {
  const D = S.D, X = est(), dGrid = D.dGrid ?? STD, o = {...X, n: E.panels, phase: E.phase, dPV: D.dPV ?? STD, dGrid, dBack: D.dBack ?? dGrid, dCT: D.dCT ?? dGrid, pe: D.pe !== '0', floors: Math.max(1, Math.min(8, D.floors ?? {home: 2, biz: 3, prod: 1}[S.type])), prices: S.prices};
  const V = S.V, mk = () => movePanels(design(o), V); let R = mk();
  if (V.use && R.n) { Object.assign(o, measure(R, V)); R = mk(); }        // chiều dài lấy từ mô hình 3D
  const e = {...X, phase: E.phase, batt: R.batt, bess: R.bess}, r = year(e, R.kwp);
  return {...R, ...r, bill: r.bill, ...cash(e, r, R.total), cost: R.total, e};
}
const gain = x => x.saving + x.income, inverterOf = R => `${R.units > 1 ? R.units + ' × ' : ''}${R.inv.name}`, battOf = R => R.batt ? `${R.bn > 1 ? R.bn + ' × ' : ''}${R.bess.name}, ${VN(R.batt, 1)} kWh` : 'Không pin';

// ---------- Tab 1 ----------
// Ba phương án đặt cạnh nhau. Cỡ hệ tính theo phần trăm điện dùng cả năm.
const plans = () => { const o = free(), mk = x => estimate({...o, ...x}), b = mk({cover: 75, batt: 0}), a = battAdvice(o, b.kwp), size = S.batt || a.size || 5.22; return [['tk', 'Tiết kiệm', 'Vừa đủ điện ban ngày', 50, 0, mk({cover: 50, batt: 0})], ['cb', 'Cân bằng', 'Bù thêm giờ tối', 75, 0, b], ['pin', 'Có pin', a.size ? 'Có điện khi mất lưới' : 'Có điện khi mất lưới, chưa cần để tiết kiệm', 75, size, mk({cover: 75, batt: size})]]; };
let ways3 = [];
function battNote(E) {
  const o = est(), a = battAdvice(o, E.kwp), k = x => VN(x, 1) + ' kWh', why = `Mỗi ngày dư khoảng ${k(a.spare)} lúc có nắng, ban đêm dùng khoảng ${k(a.night)}.`, fix = (v, t) => ` <button type="button" class="link" data-batt="${v}">${t}</button>`;
  if (!E.panels) return ''; const z = E.batt ? estimate({...o, batt: 0}, S.n) : E, L = [];
  if (!E.batt) { if (!a.size) return `<p class="note ok">Chưa cần pin. ${why}</p>`; const y = estimate({...o, batt: a.size}, S.n); return `<p class="note">${why} Pin hợp với nhà này là khoảng ${k(a.size)}.${fix(a.size, `Lắp pin ${k(a.size)}`)}</p><p class="hint">Vốn thêm ${money(y.cost - z.cost)}, mỗi năm lợi thêm ${money(gain(y) - gain(z))}, hoàn vốn từ ${yr(z.payback)} thành ${yr(y.payback)} năm.</p>`; }
  if (E.batt > a.need * 1.25 + .5) L.push(['bad', `Pin ${k(E.batt)} lớn hơn mức cần ${k(a.need)}. ${why} ${a.short === 'spare' ? 'Điện dư không đủ nạp đầy pin.' : 'Ban đêm dùng không hết điện trong pin.'}${a.size && a.size < E.batt ? fix(a.size, `Đổi về ${k(a.size)}`) : !a.size ? fix(0, 'Bỏ pin') : ''}`]);
  else if (E.batt < a.need * .6) L.push(['', `${why} Còn chứa thêm được, mức vừa đủ là khoảng ${k(a.need)}.${a.size > E.batt ? fix(a.size, `Lắp ${k(a.size)}`) : ''}`]); else L.push(['ok', `Pin vừa với nhà này. ${why}`]);
  const d = (E.payback ?? 25) - (z.payback ?? 25); L.push([d > 1 ? 'bad' : 'hint', `So với không pin: vốn thêm ${money(E.cost - z.cost)}, mỗi năm lợi thêm ${money(gain(E) - gain(z))}, hoàn vốn ${d > .05 ? `chậm hơn ${VN(d, 1)} năm` : d < -.05 ? `nhanh hơn ${VN(-d, 1)} năm` : 'gần như bằng nhau'}.`]);
  return L.map(([c, t]) => `<p class="${c === 'hint' ? 'hint' : 'note ' + c}">${t}</p>`).join('');
}
// Mái thiếu chỗ thì nói thiếu bao nhiêu và đưa nút sửa ngay.
function roofNote(E) {
  if (!E.panels) return ''; const o = est(), L = o.area / o.faces / o.len, at = x => fitFace(o.len, L, o.panel, o.roofT, x.dir ?? o.dir, x.edge ?? o.edge).max * o.faces, b = [];
  if (S.D.strs?.length) { const m = shown?.R.miss.length; return m ? '<p class="note bad">Có chuỗi pin tự khai báo không còn chỗ trên mái. Xem bước Mái ở tab Thiết kế.</p>' : ''; }
  if (E.panels <= E.cap) return `<p class="note ok">Đủ mái. Hệ này ${E.panels} tấm, mái đặt được ${VN(E.cap)} tấm sau khi chừa mép ${VN(o.edge, 2)} m.</p>`;
  if (E.cap >= 2) b.push(`<button type="button" class="ghost sm" data-fix="n" data-to="${Math.floor(E.cap / 2) * 2}">Giảm còn ${Math.floor(E.cap / 2) * 2} tấm</button>`);
  if (o.edge > .3 && at({edge: .3}) > E.cap) b.push(`<button type="button" class="ghost sm" data-fix="edge">Chừa mép 0,3 m, được ${at({edge: .3})} tấm</button>`);
  const alt = o.dir === 'doc' ? 'ngang' : 'doc'; if (at({dir: alt}) > E.cap) b.push(`<button type="button" class="ghost sm" data-fix="dir" data-to="${alt}">Đặt tấm ${alt === 'doc' ? 'dọc' : 'ngang'}, được ${at({dir: alt})} tấm</button>`);
  return `<p class="note bad">Thiếu mái. Hệ này cần ${E.panels} tấm, mái ${VN(S.roof)} m² chừa mép ${VN(o.edge, 2)} m chỉ đặt được ${VN(E.cap)} tấm.</p><div class="acts sm">${b.join('')}</div>`;
}
const BATTS = [5.22, 7.68, 10.55, 16, 21.1, 32, 48, 64, 96, 160, 240, 480];
function tab1(E) {
  set($('bill'), VN(S.bill / 1e6, 2)); set($('kwh'), VN(S.kwh)); set($('roof'), VN(S.roof, 1)); for (const k of ['owner', 'phone', 'pname']) set($(k), S[k]);
  $('day').value = S.day; $('day-out').textContent = S.day + '%'; $('prov').value = S.prov; $('roofT').value = S.roofT;
  const L = [...new Set([...BATTS, ...(S.batt ? [S.batt] : [])])].sort((a, b) => a - b).filter(v => v <= Math.max(40, S.batt, E.kwp * 5)), h = `<option value="0">Không lắp pin</option>` + L.map(v => `<option value="${v}">${VN(v, 1)} kWh</option>`).join(''); if ($('batt').dataset.h !== h) { $('batt').innerHTML = h; $('batt').dataset.h = h; } $('batt').value = S.batt;
  $('bill-hint').textContent = `Nhập một ô, ô kia tự tính. Lấy trung bình 3 tháng, đã gồm VAT ${N().vat}%. Giá bình quân ${VN(S.kwh ? S.bill / S.kwh : 0)} đ/kWh.`;
  $('roof-note').innerHTML = roofNote(E); $('batt-note').innerHTML = battNote(E); ways3 = S.kwh ? plans() : [];
  $('ways').innerHTML = ways3.map(([k, t, s, c, b, x]) => `<button type="button" class="way" data-way="${k}" aria-pressed="${S.n == null && est().cover === c && !!S.batt === !!b}"><b>${t}</b><small>${s}</small><strong>${VN(x.kwp, 2)} kWp</strong><span>${x.panels} tấm${b ? `, pin ${VN(x.batt, 1)} kWh` : ''}</span><span>Vốn <em>${money(x.cost)}</em></span><span>Hoàn vốn <em>${yr(x.payback)} năm</em></span></button>`).join('');
  $('r1').innerHTML = !E.panels ? '<h2>Hệ đề xuất</h2><p>Nhập tiền điện hoặc số kWh để xem kết quả.</p>' : `<h2>${VN(E.kwp, 2)} kWp, ${E.phase} pha</h2><div class="big3">
    <div class="hi"><span>Vốn trọn gói</span><b>${money(E.cost)}</b></div><div><span>Tiết kiệm mỗi năm</span><b>${money(gain(E))}</b></div><div><span>Hoàn vốn</span><b>${yr(E.payback)} năm</b></div></div>
    <dl class="conf"><dt>Tấm pin</dt><dd>${VN(E.panels)} tấm ${est().panel.name}</dd><dt>Inverter</dt><dd>${inverterOf(E)}</dd><dt>Pin lưu trữ</dt><dd>${battOf(E)}</dd><dt>Sản lượng</dt><dd>${VN(E.gen)} kWh/năm, tự dùng ${VN(E.used / E.gen * 100)}%</dd></dl>
    <div class="step"><span>Đổi số tấm</span><button type="button" data-n="-2" aria-label="Bớt hai tấm">−</button><b>${VN(E.panels)}</b><button type="button" data-n="2" aria-label="Thêm hai tấm">+</button>${S.n != null ? `<button type="button" class="txt" data-n="0">Về ${VN(E.suggested)} tấm</button>` : ''}</div>
    <div class="leg"><span><i style="background:#7f9cc0"></i>Tiền điện hiện tại</span><span><i style="background:#ffbc51"></i>Sau khi lắp, còn khoảng ${tr(E.months.reduce((t, m) => t + m.after, 0) / 12)} triệu/tháng</span></div><div id="c1"></div>
    <div class="acts"><button type="button" class="cta" data-go="hieu-qua">Xem hiệu quả</button><button type="button" class="ghost" data-go="thiet-ke">Thiết kế 3D</button></div>`;
  if (E.panels) monthly($('c1'), E);
}
function monthly(el, E) {
  const W = el.clientWidth || 460, H = 150, top = E.bill, bw = Math.min(14, (W / 12 - 6) / 2);
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="Tiền điện từng tháng trước và sau khi lắp">` + E.months.map((m, i) => { const x = W * (i + .5) / 12, b = v => Math.max(1, v / top * 118);
    return `<rect x="${x - bw - 1}" y="${124 - b(m.before)}" width="${bw}" height="${b(m.before)}" rx="3" fill="#7f9cc0"/><rect x="${x + 1}" y="${124 - b(m.after)}" width="${bw}" height="${b(m.after)}" rx="3" fill="#ffbc51"/><text x="${x}" y="143" text-anchor="middle" font-size="13" fill="#c4d1e0">${W < 380 ? i + 1 : 'T' + (i + 1)}</text><rect x="${W * i / 12}" width="${W / 12}" height="${H}" fill="transparent" data-tip="Tháng ${i + 1}\nTrước: ${tr(m.before)} triệu\nSau: ${tr(m.after)} triệu\nLàm ra: ${VN(m.gen)} kWh"/>`; }).join('') + '</svg>';
}
// ---------- Tab 2 ----------
function tab2(E, R) {
  const real = S.src === 'real' && R.n > 0, X = real ? R : E, o = real ? R.e : {...est(), phase: E.phase, batt: E.batt, bess: E.bess}, Y = S.years, rows = X.rows.slice(0, Y);
  if (!X.kwp) { $('h2-title').textContent = 'Chưa có hệ để tính'; $('h2-sub').textContent = 'Nhập tiền điện ở tab Dự toán trước.'; $('r2').innerHTML = ''; return; }
  const end = rows[rows.length - 1].after;
  $('h2-title').textContent = X.payback == null ? `Bỏ ${money(X.cost)}, 20 năm vẫn chưa lấy lại vốn` : `Bỏ ${money(X.cost)}, sau ${yr(X.payback)} năm lấy lại vốn, ${Y} năm ${end >= 0 ? 'lãi' : 'còn thiếu'} ${money(Math.abs(end))}`;
  $('h2-sub').textContent = `Hệ ${VN(X.kwp, 2)} kWp${o.batt ? `, pin ${VN(o.batt, 1)} kWh` : ''} tại ${S.prov}.`;
  const o2 = free(), seen = new Set(), sizes = [40, 50, 60, 75, 90, 100, 120].map(c => ({c, ...estimate({...o2, cover: c})})).filter(s => s.n && !seen.has(s.n) && seen.add(s.n)), ad = battAdvice(o2, E.kwp).size, ways = [0, ad, S.batt].filter((v, i, l) => (i === 0 || v) && l.indexOf(v) === i).map(b => [b, estimate({...est(), batt: b}, S.n)]);
  const maxW = Math.max(...ways.map(w => w[1].payback ?? 20)), maxP = Math.max(...sizes.map(s => s.payback ?? 20)), parts = [['Dùng ngay khi có nắng', X.direct], ...(o.batt ? [['Qua pin, dùng buổi tối', X.fromBatt]] : []), ...(+N().sell ? [['Bán lên lưới', X.sold]] : []), ['Chưa dùng tới', X.spare - X.sold]];
  $('r2').innerHTML = `<div class="kpi"><div><b>${money(gain(X))}</b><span>Lợi trong năm đầu</span></div><div><b>${VN(X.gen)} kWh</b><span>Điện làm ra mỗi năm</span></div><div><b>${VN(X.used / X.gen * 100)}%</b><span>Điện làm ra được dùng tại nhà</span></div><div><b>${X.irr == null ? 'Chưa có' : VN(X.irr * 100, 1) + '%'}</b><span>Tỷ suất sinh lời 20 năm (IRR)</span></div></div>
  <div class="part"><h2>Tiền cộng dồn qua từng năm</h2><div id="c2"></div></div>
  <div class="part">${why(E, R)}</div>
  <div class="cols part"><div><h2>Điện làm ra đi đâu</h2><div class="bars">${parts.map(([t, v]) => `<div><span>${t}</span><i style="width:${Math.max(.5, v / X.gen * 100)}%"></i><em class="r">${VN(v / X.gen * 100)}%</em></div>`).join('')}</div><p class="hint" style="margin-top:12px">Cả năm làm ra ${VN(X.gen)} kWh, nhà dùng ${VN(o.kwh * 12)} kWh.</p></div>
  <div><h2>Lắp nhỏ hay lớn thì hoàn vốn nhanh</h2><div class="bars">${sizes.map(s => `<button type="button" data-cover="${s.c}" class="${s.n === E.n ? 'sel' : ''}"><span>${VN(s.kwp, 1)} kWp, ${money(s.cost)}</span><i style="width:${(s.payback ?? 20) / maxP * 100}%"></i><em class="r">${yr(s.payback)} năm</em></button>`).join('')}</div><p class="hint" style="margin-top:12px">Bấm vào một dòng để chọn cỡ hệ đó.</p></div></div>
  ${ways.length > 1 ? `<div class="part"><h2>Có pin lưu trữ hay không</h2><div class="bars wide1">${ways.map(([b, x]) => `<button type="button" data-batt="${b}" class="${b === S.batt ? 'sel' : ''}"><span>${b ? `Pin ${VN(x.batt, 1)} kWh${b === ad ? ', mức đề xuất' : ''}` : 'Không pin'}, ${money(x.cost)}</span><i style="width:${(x.payback ?? 20) / maxW * 100}%"></i><em class="r">${yr(x.payback)} năm</em></button>`).join('')}</div><p class="hint" style="margin-top:12px">Có pin thì vẫn có điện khi mất lưới.</p></div>` : ''}
  <details class="part" id="flow20" ${flowOpen ? 'open' : ''}><summary>Dòng tiền từng năm, triệu đồng</summary><div class="scroll"><table><thead><tr><th>Năm</th><th class="r">Sản lượng, kWh</th><th class="r">Giảm tiền điện</th>${+N().sell ? '<th class="r">Bán điện dư</th>' : ''}<th class="r">Bảo trì${o.batt ? ', thay pin' : ''}</th><th class="r">Dòng tiền</th><th class="r">Cộng dồn</th></tr></thead><tbody><tr><td>0</td>${+N().sell ? '<td></td>' : ''}<td></td><td></td><td></td><td class="r">−${tr(X.cost)}</td><td class="r">−${tr(X.cost)}</td></tr>${rows.map(r => `<tr${X.payback != null && Math.ceil(X.payback) === r.y ? ' class="mark"' : ''}><td>${r.y}</td><td class="r">${VN(r.gen)}</td><td class="r">${tr(r.save)}</td>${+N().sell ? `<td class="r">${tr(r.income)}</td>` : ''}<td class="r">−${tr(r.up + r.swap)}</td><td class="r">${neg(tr(r.net))}</td><td class="r">${neg(tr(r.after))}</td></tr>`).join('')}</tbody></table></div>
  <p class="hint" style="margin-top:12px">Bảo trì ${VN(N().upkeep, 1)}% vốn mỗi năm. Tấm pin giảm ${VN(N().degrade, 1)}% mỗi năm. ${N().sell ? `Điện dư bán ${VN(N().sellPrice)} đ/kWh, tối đa ${VN(N().sellCap)}% sản lượng.` : 'Không tính bán điện dư.'}${o.batt && N().battYear ? ` Thay pin lưu trữ một lần ở năm ${N().battYear}.` : ''}</p></details>`;
  flowChart($('c2'), [-X.cost, ...rows.map(r => r.after)], X.payback); $('flow20').ontoggle = e => { flowOpen = e.target.open; };
}
let flowOpen = false;
// Hai cách tính của cùng một hệ, đặt cạnh nhau từng dòng để thấy khác ở đâu.
function why(E, R) {
  if (!R.n) return '<p class="note bad">Tab Thiết kế chưa đặt được tấm nào lên mái, nên chưa có số thiết kế thật để so.</p>';
  const by = Object.fromEntries(E.quote.map(q => [q.id, q])), diff = R.quote.map(q => [q, q.sum - (by[q.id]?.sum ?? 0)]).filter(x => Math.abs(x[1]) >= 2e5).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 5), sg = x => Math.abs(x) < 5e4 ? '0' : (x > 0 ? '+' : '−') + tr(Math.abs(x));
  const same = (a, b) => a === b ? '' : ' class="df"', L = [['Số tấm', E.n + ' tấm', R.n + ' tấm'], ['Inverter', inverterOf(E), inverterOf(R)], ['Pin lưu trữ', battOf(E), battOf(R)], ['Cáp GRID', STD + ' m', VN(R.dGrid, 1) + ' m'], ['Vốn', money(E.cost), money(R.cost)], ['Hoàn vốn', yr(E.payback) + ' năm', yr(R.payback) + ' năm']];
  return `<h2>Dự toán nhanh và thiết kế thật</h2><div class="scroll"><table class="vs"><thead><tr><th></th><th>Dự toán</th><th>Thiết kế thật</th></tr></thead><tbody>${L.map(([t, a, b]) => `<tr><td>${t}</td><td>${esc(a)}</td><td${same(a, b)}>${esc(b)}</td></tr>`).join('')}</tbody></table></div><p class="hint" style="margin-top:10px">${diff.length ? `Khác nhau, triệu đồng: ${diff.map(([q, x]) => `${esc(q.name[0].toLowerCase() + q.name.slice(1))} ${sg(x)}`).join('; ')}.` : 'Hai cách tính gần như bằng nhau.'}</p>`;
}
function flowChart(el, v, pay) {
  const W = el.clientWidth || 900, H = 300, L = 56, B = 26, hi = Math.max(0, ...v), lo = Math.min(0, ...v), y = x => 12 + (hi - x) / (hi - lo) * (H - B - 12), step = (W - L) / v.length, bw = Math.min(24, step - 3);
  const raw = (hi - lo) / 5, p = 10 ** Math.floor(Math.log10(raw)), u = [1, 2, 5, 10].find(k => k * p >= raw) * p, ticks = []; for (let t = Math.ceil(lo / u) * u; t <= hi; t += u) ticks.push(Math.round(t) || 0);
  const bar = (x, a) => { const y0 = y(0), y1 = y(a), r = Math.min(4, Math.abs(y1 - y0)), s = Math.sign(y1 - y0); return `M${x} ${y0}V${y1 - s * r}Q${x} ${y1} ${x + r} ${y1}H${x + bw - r}Q${x + bw} ${y1} ${x + bw} ${y1 - s * r}V${y0}Z`; };
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="Tiền cộng dồn theo năm">` + ticks.map(t => `<line x1="${L}" x2="${W}" y1="${y(t)}" y2="${y(t)}" stroke="var(--line)" ${Math.abs(t) < 1 ? 'stroke-width="2"' : ''}/><text x="${L - 8}" y="${y(t) + 4}" text-anchor="end" font-size="13" fill="var(--mute)">${hi - lo > 5e9 ? VN(t / 1e9, 1) + ' tỷ' : VN(t / 1e6)}</text>`).join('')
    + v.map((a, i) => { const x = L + step * (i + .5) - bw / 2; return `<path d="${bar(x, a)}" fill="var(--${a < 0 ? 'neg' : 'pos'})"/>${W > 620 || i % 5 === 0 ? `<text x="${x + bw / 2}" y="${H - 6}" text-anchor="middle" font-size="13" fill="var(--mute)">${i}</text>` : ''}<rect x="${L + step * i}" width="${step}" height="${H}" fill="transparent" data-tip="Năm ${i}\nCộng dồn: ${money(a)}"/>`; }).join('')
    + (pay != null && pay < v.length - 1 ? (x => `<line x1="${x}" x2="${x}" y1="12" y2="${H - B}" stroke="var(--ink)" stroke-dasharray="4 4"/><text x="${x + 8}" y="26" font-size="15" font-weight="700" fill="var(--ink)" stroke="var(--bg)" stroke-width="5" paint-order="stroke">Hoàn vốn ${yr(pay)} năm</text>`)(L + step * (pay + .5)) : '') + '</svg>';
}
// ---------- Tab 3 ----------
const byBrand = L => { const g = {}; for (const [v, t, b] of L) (g[b] ??= []).push([v, t]); return Object.entries(g); };
const famOK = (f, R) => f.ph === R.phase && (f.hy || !R.batt), famKw = R => INVS[R.inv.fam].kw;
const F3 = {
  mai: [['area', 'Diện tích mái trống', 'm²'], ['len', 'Chiều dài mái, dọc nóc', 'm'], ['roofT', 'Loại mái', () => Object.entries(ROOFS).map(([k, r]) => [k, r.name])], ['faces', 'Số mặt mái lắp pin', () => [[1, '1 mặt'], [2, '2 mặt']]], ['leg', 'Chân khung phía thấp', () => [[2.4, 'Cao 2,4 m, đi lại bên dưới'], [.3, 'Thấp 0,3 m, sát sàn']]], ['dir', 'Hướng đặt tấm', () => [['doc', 'Dọc theo độ dốc mái'], ['ngang', 'Nằm ngang']]], ['edge', 'Chừa mép mái', 'm'], ['floors', 'Số tầng', 'tầng'], ['huong', 'Mặt mái trước nhìn hướng', () => Object.entries(HUONG).map(([k, v]) => [k, v[0]])], ['color', 'Màu mái', () => Object.entries(LOOK.roof).map(([k, v]) => [k, v[0]])]],
  may: [['panel', 'Tấm pin', () => byBrand(Object.entries(PANELS).map(([k, p]) => [k, `${p.name}, ${p.model}`, p.brand]))], ['n', 'Số tấm', 'tấm'], ['phase', 'Số pha', () => [[1, '1 pha'], [3, '3 pha']]],
    ['invf', 'Dòng inverter', R => [['', `Tự chọn (${INVS[autoFam(R.batt > 0, R.phase)].name})`], ...byBrand(Object.entries(INVS).filter(([, f]) => famOK(f, R)).map(([k, f]) => [k, `${f.name}, ${f.hy ? 'hybrid' : 'bám tải'} ${f.kw[0]} đến ${f.kw[f.kw.length - 1]} kW`, f.brand]))]], ['kw', 'Công suất inverter', R => [['', `Tự chọn (${R.auto.units > 1 ? R.auto.units + ' × ' : ''}${VN(R.auto.kw)} kW)`], ...famKw(R).map(k => [k, `${k} kW, ${INVS[R.inv.fam].m(k)}`])]], ['units', 'Số inverter', 'bộ'],
    ['bessm', 'Pin lưu trữ', () => [['0', 'Không lắp pin'], ['', 'Tự chọn theo dung lượng'], ...byBrand(Object.entries(BESS).map(([k, b]) => [k, `${b.name}, ${VN(b.kwh, 2)} kWh`, b.brand]))]], ['nb', 'Số bộ pin', 'bộ'], ['batt', 'Dung lượng cần', 'kWh']],
  day: [['dPV', 'Đầu chuỗi pin tới cụm inverter', 'm'], ['dGrid', 'Cụm inverter tới tủ tổng', 'm'], ['dBack', 'Cụm inverter tới tủ ưu tiên', 'm'], ['dCT', 'Cáp CT', 'm'], ['pe', 'Số sợi cáp AC', R => R.phase === 3 ? [[1, '4 sợi và 1 dây PE riêng'], [0, '4 sợi, không kèm PE']] : [[1, '2 sợi và 1 dây PE riêng'], [0, '3 sợi, đã gồm PE']]]],
};
const FULL = ['panel', 'invf', 'kw', 'bessm', 'pe', 'roofT'], SHARED = {area: 'roof', roofT: 'roofT', n: 'n', phase: 'phase', batt: 'batt', color: 'color'};
const colOf = R => S.color ?? {ton: 'xam', ngoi: 'do', bt: 'kem', khung: 'kem'}[R.roofT];
// Những điều cần để ý ở phần thiết bị đã chọn.
function gearNotes(R) {
  const o = [], k = R.ratio;
  if (R.ownKw && k < .6) o.push(['bad', `Inverter ${VN(R.ac)} kW quá lớn so với ${VN(R.kwp, 2)} kWp tấm pin, vốn tăng mà điện không tăng. Nên để Tự chọn.`]); if (k > 1.6) o.push(['bad', `Inverter ${VN(R.ac)} kW nhỏ so với ${VN(R.kwp, 2)} kWp tấm pin, buổi trưa sẽ bị cắt bớt điện.`]);
  if (R.strings > R.maxStr) o.push(['bad', `${inverterOf(R)} chỉ cắm được ${R.maxStr} chuỗi, hệ này có ${R.strings} chuỗi.`]);
  if (R.bess && !!R.bess.hv !== !!R.inv.hv) o.push(['bad', `${R.bess.name} là pin điện áp ${R.bess.hv ? 'cao' : 'thấp'}, không ghép được với ${R.inv.name}.`]); else if (R.bess && R.bess.brand !== R.inv.brand) o.push(['', `Nhờ nhà cung cấp xác nhận ${R.bess.name} ghép được với ${R.inv.name}.`]);
  if (R.panel.est) o.push(['', `Điện áp của ${R.panel.name} là số tạm, cần đối chiếu catalogue.`]);
  const eq = R.items.filter(i => ['panel', 'inv', 'bess'].includes(i.g) && /tương đương/i.test(i.from)).map(i => `${i.name} (${i.from.toLowerCase()})`); if (eq.length) o.push(['', `Đang lấy giá quy đổi: ${eq.join('; ')}.`]);
  return o.map(([c, t]) => `<p class="note ${c}">${t}</p>`).join('');
}
const fields = L => `<div class="row2 keep">${L.map(([k, l, u]) => `<label for="d-${k}" id="l-${k}"${FULL.includes(k) ? ' class="full"' : ''}>${l}${typeof u === 'function' ? `<select id="d-${k}" data-d="${k}"></select>` : `<span class="inp"><input id="d-${k}" data-d="${k}" autocomplete="off" inputmode="decimal"><i>${u}</i></span>`}</label>`).join('')}</div>`, next = (k, t) => `<div class="acts"><button type="button" class="cta" data-step="${k}">${t}</button></div>`;
$('f3').innerHTML = `<div data-st="mai"><h2>Mái</h2>${fields(F3.mai)}<div id="fit-note" role="status"></div><div id="str-box"></div>${next('may', 'Tiếp: Thiết bị')}</div>
  <div data-st="may"><h2>Thiết bị</h2>${fields(F3.may)}<div id="gear-note" role="status"></div><p class="hint">Dùng chung với tab Dự toán, sửa ở đâu thì cả hai cùng đổi.</p>${next('day', 'Tiếp: Đi dây')}</div>
  <div data-st="day"><h2>Đi dây</h2><p class="hint" style="margin-bottom:12px">Cụm inverter gồm inverter, tủ DB Solar và pin lưu trữ. Tủ tổng thường ở tầng trệt, gần điện lưới.</p><label class="chk one"><input type="checkbox" id="v3-use">Lấy chiều dài dây trên mô hình 3D</label>${fields(F3.day)}<div id="wire"></div>${next('gia', 'Tiếp: Báo giá')}</div><div data-st="gia" id="quote"></div>`;
function tab3(E, R) {
  const D = S.D, val = {area: VN(S.roof, 1), len: VN(R.len, 1), roofT: R.roofT, faces: R.faces, leg: R.leg, dir: R.dir, edge: VN(R.edge, 2), floors: R.floors, huong: R.huong ?? 'N', color: colOf(R), panel: R.panel.key, n: VN(E.panels), phase: R.phase, invf: R.inv.auto ? '' : R.inv.fam, kw: R.ownKw ? R.kw : '', units: VN(R.units), batt: VN(S.batt, 1), nb: VN(R.bn || 1), bessm: !S.batt ? '0' : BESS[D.bessm] ? D.bessm : '', dPV: VN(R.dPV, 1), dGrid: VN(R.dGrid, 1), dBack: VN(R.dBack, 1), dCT: VN(R.dCT, 1), pe: D.pe ?? 1};
  const opt = l => l.map(([v, t]) => Array.isArray(t) ? `<optgroup label="${v}">${opt(t)}</optgroup>` : `<option value="${v}">${t}</option>`).join('');
  for (const k in F3) for (const [f, , u] of F3[k]) { const e = $('d-' + f); if (typeof u === 'function') { const h = opt(u(R)); if (e.dataset.h !== h) { e.innerHTML = h; e.dataset.h = h; } e.value = val[f]; } else set(e, val[f]); }
  for (const e of $('f3').children) e.hidden = e.dataset.st !== S.step; const gia = S.step === 'gia'; $('tk').classList.toggle('solo', gia); $('r3').hidden = gia;
  $('l-dBack').hidden = !R.batt; $('l-nb').hidden = !R.batt || !BESS[D.bessm]; $('l-batt').hidden = !R.batt || !!BESS[D.bessm]; $('d-units').disabled = !R.ownKw; $('l-faces').hidden = flatT(R.roofT); $('l-leg').hidden = R.roofT !== 'khung'; $('v3-use').checked = !!S.V.use;
  $('fit-note').innerHTML = S.D.strs?.length ? '' : roofNote(E); $('str-box').innerHTML = strBox(R);
  $('gear-note').innerHTML = R.n ? gearNotes(R) : ''; $('no-roof').hidden = !!R.n;
  if (!R.n) { $('v3').hidden = $('paper').hidden = true; $('wire').innerHTML = ''; $('quote').innerHTML = $('no-roof').outerHTML.replace('hidden', '').replace(' id="no-roof"', ''); full(false); return; }
  $('wire').innerHTML = `<h3>Khối lượng cáp</h3><ul class="wl">${R.cables.map(c => `<li><span>${c[0]}<small>${c[1]}</small></span><b>${VN(c[2])} m</b></li>`).join('')}</ul><p class="hint">Chuỗi dài nhất ${R.strLen} tấm, điện áp hở mạch lúc lạnh khoảng ${VN(R.vocCold)} V${R.vmax ? `, inverter chịu tối đa ${VN(R.vmax)} V` : ''}. Dòng AC ${VN(R.grid.I, 1)} A, CB ${R.grid.cb} A, sụt áp tuyến GRID ${VN(R.grid.drop, 2)}%. Đối chiếu catalogue trước khi thi công.</p>`;
  if (gia) { full(false); quote(E, R); return; }
  const three = S.look === '3d' && !v3bad; $('v3').hidden = !three; $('paper').hidden = three; if (three) show3(R); else { full(false); if (!v3 && !v3bad) show3(R); paper(R); }
}
function quote(E, R) {
  const own = R.quote.filter(q => q.own).length, diff = R.total - E.cost;
  $('quote').innerHTML = `<h2>Báo giá</h2><p class="hint" style="margin-bottom:12px">Giá lấy từ bảng <button type="button" class="link" data-norm-open="1">Đơn giá</button>. Sửa ở đây thì chỉ áp dụng cho khách này.${own ? ` Đang có ${own} giá riêng.` : ''}${Math.abs(diff) > 5e5 ? ` Tổng ${diff > 0 ? 'cao' : 'thấp'} hơn tab Dự toán ${money(Math.abs(diff))}, vì ở đây tính theo mái và dây thật.` : ''}</p>
  <div class="quote"><div class="qh"><img src="logo.webp" alt="DOMI Solar" width="120" height="60"><div><b>Domi Investment &amp; Distribution Co., Ltd.</b><br>Hotline 0917 636 338, www.domisolar.com<br>domisolarvn@gmail.com</div></div>
  <h3 class="qt">BẢNG CHÀO GIÁ HỆ THỐNG ĐIỆN MẶT TRỜI MÁI NHÀ</h3><p class="sub">${R.n} tấm ${R.panel.name}, ${VN(R.kwp, 2)} kWp, inverter ${esc(inverterOf(R))}${R.batt ? `, lưu trữ ${VN(R.batt, 1)} kWh` : ''}</p>${S.owner ? `<p style="margin-bottom:12px">Kính gửi: <b>${esc(S.owner)}</b></p>` : ''}
  <table class="qtab"><thead><tr><th>STT</th><th>Thiết bị, hạng mục</th><th>Hãng</th><th>Đơn vị</th><th class="r">Khối lượng</th><th class="r">Đơn giá, đ</th><th class="r">Thành tiền, đ</th></tr></thead><tbody>${R.quote.map((q, i) => `<tr><td class="c1">${i + 1}</td><td class="c2"><b>${esc(q.name)}</b><small>${esc(q.note)}</small></td><td class="c3">${esc(q.brand)}</td><td class="c4">${esc(q.unit)}</td><td class="r c5">${VN(q.qty, 2)}</td><td class="r c6"><input id="p-${q.id}" data-price="${q.id}" inputmode="numeric" aria-label="Đơn giá ${esc(q.name)}" value="${VN(q.price)}">${q.own ? `<span class="own">Giá riêng <button type="button" class="link" data-common="${q.id}" aria-label="Về giá chung: ${esc(q.name)}">Bỏ</button></span>` : ''}</td><td class="r c7" id="s-${q.id}">${VN(q.sum)}</td></tr>`).join('')}<tr class="sum"><td class="c1"></td><td class="c2">TỔNG GIÁ TRỊ TẠM TÍNH</td><td class="c3"></td><td class="c4"></td><td class="c5"></td><td class="c6"></td><td class="r c7" id="s-total">${VN(R.total)}</td></tr></tbody></table>
  <p style="margin-top:14px;font-size:14.5px">Khối lượng cáp và ống là tạm tính, chốt sau khảo sát. Thuế GTGT xác nhận theo từng hạng mục.</p><div class="sign"><span>CHỦ ĐẦU TƯ</span><span>DOMI SOLAR</span></div></div>`;
}
// ---------- Khung 3D và bản vẽ ----------
let v3 = null, v3bad = false, v3wait = false, v3now, dirty = '';
const info = () => ({owner: S.owner, name: S.pname, phone: S.phone, prov: S.prov, V: S.V});
const up3 = R => { v3now = R; const k = JSON.stringify([S.V, colOf(R), R.kwp, R.len, R.s, R.faces, R.roofT, R.leg, R.edge, R.floors, R.type, R.dir, R.n, R.panel.key, R.kw, R.units, R.inv.name, R.batt, R.bess?.key, R.bn, R.phase, R.dPV, R.dGrid, R.pe, R.strs, R.sizes]); if (k !== dirty) { dirty = k; v3.update(R, S.V, LOOK.roof[colOf(R)][1]); } };
function paper(R) {
  const L = pagesOf(R), i = S.page = Math.max(0, Math.min(L.length - 1, S.page)), [key, title] = L[i], need = shotsOf(key, R).length > 0;
  $('pager').innerHTML = `<button type="button" class="ghost" data-pg="-1" aria-label="Trang trước" ${i ? '' : 'disabled'}>‹</button><label for="pg" class="sr">Trang bản vẽ</label><select id="pg">${L.map(([, t], j) => `<option value="${j}" ${j === i ? 'selected' : ''}>${j + 1}. ${t}</option>`).join('')}</select><button type="button" class="ghost" data-pg="1" aria-label="Trang sau" ${i < L.length - 1 ? '' : 'disabled'}>›</button>`;
  if (need && !v3 && !v3bad) { $('sheet').innerHTML = '<p class="hint" style="padding:40px">Đang dựng hình...</p>'; return; }
  if (need && v3) up3(R); $('sheet').innerHTML = sheet(R, key, {...info(), col: colOf(R), yaw: S.yaw, no: i + 1, total: L.length, pics: need && v3 ? takeShots(v3, key, R, 1.6) : {}});
}
function show3(R) {
  if (v3bad) return; if (v3) return up3(R); if (v3wait) return; v3wait = true;
  load3().then(() => { v3 = View3D($('v3-stage'), {change: v3info, select: v3info, live: v3live, moved: () => { $('v3-live').hidden = true; render(); undoHint(); }}); $('v3-load').remove(); }).catch(e => { console.warn(e); v3bad = true; }).finally(() => render());
}
const v3bar = () => { const c = v3?.state.current; $('v3-scenes').innerHTML = SCENES.map(([k, t]) => `<button type="button" data-scene="${k}" aria-pressed="${c === k}">${t}</button>`).join('') + S.scenes.map((s, i) => `<span><button type="button" data-own="${i}" aria-pressed="${c === s.id}">${esc(s.name)}</button><button type="button" data-del="${i}" aria-label="Xóa ${esc(s.name)}">×</button></span>`).join('') + (S.scenes.length < 12 ? '<button type="button" data-v3="save">Lưu góc</button>' : ''); };
let undoT; const undoHint = () => { if (!matchMedia('(pointer:coarse)').matches) return; const e = $('v3-undo'); e.hidden = !v3?.state.canUndo; clearTimeout(undoT); undoT = setTimeout(() => { e.hidden = true; }, 6000); };
const kit = () => { for (const b of document.querySelectorAll('[data-grp]')) b.setAttribute('aria-pressed', !!v3?.state.byStr === (b.dataset.grp === '1')); };
const v3live = (T, ok) => { const e = $('v3-live'), L = k => T.filter(t => t.tag === k && !t.inner), row = [['Cáp GRID', L('grid')], ['Cáp Backup', L('back')], ['Cáp DC, trung bình mỗi dây', L('dc')]].filter(r => r[1].length); e.hidden = false; e.textContent = (ok ? '' : 'Vướng vật khác hoặc ra ngoài mép\n') + row.map(([t, l]) => `${t} ${l.map(r => VN(r.len, 1)).join(' và ')} m`).join('\n'); };
function v3info() {
  if (!v3) return; const q = v3.state, R = v3now ?? shown.R, m = k => q.T.filter(t => t.tag === k && !t.inner).reduce((t, r) => t + r.len, 0), n = k => q.D.filter(d => d.tag === k).length, F = frameOf(R, q.G); v3bar(); kit();
  const qty = {nha: '', pv: `${VN(R.n)} tấm`, rail: `${VN(railsOf(R).reduce((t, q) => t + Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]), 0), 1)} m`, inv: `${n('inv')} bộ`, tu: `${n('tu')} tủ`, bess: n('bess') && `${n('bess')} khối`, mang: `${VN(q.T.filter(t => t.tray).reduce((t, r) => t + r.len, 0), 1)} m`, dc: `${VN(q.T.filter(t => t.id === 'dc').reduce((t, r) => t + r.len * r.wires, 0))} m`, grid: `${VN(m('grid'), 1)} m`, back: m('back') && `${VN(m('back'), 1)} m`, ct: `${VN(m('ct'), 1)} m`, pe: '', luoi: '', nt: ''};
  const had = document.activeElement?.id; $('v3-tags').innerHTML = `<label class="chk one"><input type="checkbox" id="v3-xray" ${q.xray ? 'checked' : ''}>Nhà trong suốt</label><label class="chk one"><input type="checkbox" id="v3-l1" ${q.labels ? 'checked' : ''}>Nhãn tên</label><label class="chk one"><input type="checkbox" id="v3-l2" ${q.labels === 2 ? 'checked' : ''}>Nhãn kèm quy cách</label><hr>` + TAGS.filter(([k]) => qty[k] !== 0).map(([k, t, c]) => `<label class="chk"><input type="checkbox" id="t-${k}" data-tag="${k}" ${q.hide.has(k) ? '' : 'checked'}><i style="background:${c}"></i>${t}<b>${qty[k]}</b></label>`).join(''); if (had) $(had)?.focus();
  const mm = a => a.map(x => VN(x * 1000)).join(' × ') + ' mm', none = 'Chưa có trong danh mục', dl = r => `<dl>${r.map(([a, b]) => `<dt>${a}</dt><dd>${esc(b)}</dd>`).join('')}</dl>`; let h;
  const d = q.sel?.dev && q.D.find(x => x.id === q.sel.dev), t = q.sel?.route && q.T.find(x => x.id === q.sel.route), p = q.sel?.pv;
  if (d) h = `<h3>${esc(d.name)}</h3>` + dl([...(d.tag === 'luoi' ? [] : [['Mã Domi', d.known ? d.code : none]]), ['Rộng × cao × sâu', mm(d.w3) + (d.real ? '' : ', hình minh họa')], ['Vị trí', `${WALLS[d.w]}, đáy cao ${VN(d.z, 2)} m`]]);
  else if (t) h = `<h3>${esc(t.name)}</h3>` + dl([['Mã Domi', t.code || none], ['Quy cách', t.spec], [t.wires ? 'Dài trung bình' : 'Dài trên mô hình', VN(t.len, 1) + ' m' + (t.wires ? `, ${t.wires} dây` : '')]]);
  else if (p) h = `<h3>${R.panel.name}</h3>` + dl([['Model', R.panel.model ?? none], ['Kích thước', mm([R.panel.a, R.panel.b, .03])], ['Vị trí', `${R.faces === 2 ? (p[0] ? 'Mái sau, ' : 'Mái trước, ') : ''}tấm số ${p[1] + 1}`], ['Chuỗi', `Chuỗi ${R.layout[p[0]][p[1]].s + 1}, ${R.layout[p[0]].filter(x => x.s === R.layout[p[0]][p[1]].s).length} tấm`]]);
  else h = `<p class="hint">Bấm vào thiết bị, dây hoặc tấm pin để xem kích thước. Muốn dời thì bấm chọn rồi kéo, dây đi theo.${F.n ? ` Khung thép: ${F.n} kèo, ${F.posts} cột mỗi kèo, ${F.xs} hàng xà gồ, khoảng ${VN(F.total)} m thép hộp. Cần kiểm tra chịu lực trước khi thi công.` : ''}</p>`;
  if (d || p) h += `<p class="hint" style="margin-top:8px">Kéo để dời.${matchMedia('(pointer:coarse)').matches ? '' : ' Ctrl + Z để hoàn tác.'}</p>`;
  $('v3-sel').innerHTML = h; if (!q.canUndo) $('v3-undo').hidden = true;
}
function full(on) { $('v3').classList.toggle('full', on); document.body.classList.toggle('lock', on); $('v3-stage').querySelector('[data-v3=full]').textContent = on ? 'Thu lại' : 'Toàn màn hình'; }
function layers(on) { $('v3-tags').hidden = !on; $('v3-lay').setAttribute('aria-expanded', on); }
function tool3(k) {
  if (k === 'full') return full(!$('v3').classList.contains('full')); if (!v3) return;
  if (k === 'in' || k === 'out') v3.zoom(k === 'in' ? 1 / 1.25 : 1.25); if (k === 'fit') v3.fit();
  if (k === 'undo' && v3.undo()) { dirty = ''; render(); undoHint(); }
  if (k === 'save') { const id = 'own' + Date.now(), n = S.scenes.reduce((m, s) => Math.max(m, +s.name.split(' ').pop() || 0), 0) + 1; S.scenes.push({id, name: 'Góc ' + n, ...v3.save()}); v3.restore(S.scenes[S.scenes.length - 1]); render(true); }
}
addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && S.tab === 'thiet-ke' && S.look === '3d' && !e.target.matches?.('input:not([type=checkbox]),select,textarea') && v3?.state.canUndo) { e.preventDefault(); return tool3('undo'); } if (e.key === 'Escape') { if (!$('out-list').hidden) menu(false); else if (!$('v3-tags').hidden) layers(false); else if ($('v3').classList.contains('full')) full(false); } });
// ---------- Chuỗi pin tự khai báo ----------
const newStr = (r, c, f) => ({id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), r, c, f});
// Lấy đúng cách hệ thống đang xếp làm điểm bắt đầu, để người dùng chỉ sửa chỗ cần sửa.
const fromAuto = R => stringsOf(R).map(({f, ids}) => { const l = R.layout[f], n = ids.length, rows = new Set(ids.map(i => Math.round(l[i].v * 5))).size; return n % rows ? newStr(1, n, f) : newStr(rows, n / rows, f); });
function strBox(R) {
  const L = S.D.strs ?? [], own = L.length > 0, at = R.strs ? R : null, bad = [], two = !flatT(R.roofT) && R.faces === 2;
  if (own) {
    if (at?.miss.length) bad.push(['bad', `Chuỗi ${at.miss.map(i => i + 1).join(', ')} không còn chỗ trên mái nên chưa được vẽ. Giảm số tấm, đổi mặt mái hoặc đổi hàng thành cột.`]);
    L.forEach((q, i) => { const n = q.r * q.c; if (n > R.perStr) bad.push(['bad', `Chuỗi ${i + 1} có ${n} tấm, quá dài. ${R.inv?.name ?? 'Inverter'} nhận nhiều nhất ${R.perStr} tấm mỗi chuỗi.`]); else if (n < (R.phase === 3 ? 6 : 4)) bad.push(['bad', `Chuỗi ${i + 1} chỉ có ${n} tấm, điện áp có thể chưa đủ để inverter chạy.`]); });
    if (new Set(L.map(q => q.r * q.c)).size > 1) bad.push(['', 'Các chuỗi không bằng nhau thì cắm vào ngõ MPPT riêng, không đấu song song.']);
  }
  const sel = (i, k, v, m) => `<select data-str="${i}" data-sk="${k}" id="st-${i}-${k}" aria-label="${k === 'r' ? 'Số hàng' : 'Số cột'} chuỗi ${i + 1}">${Array.from({length: Math.max(m, v)}, (_, x) => `<option ${x + 1 === v ? 'selected' : ''}>${x + 1}</option>`).join('')}</select>`;
  return `<h3>Chuỗi pin (string)</h3><div class="seg" role="group" aria-label="Cách bố trí chuỗi"><button type="button" data-strs="auto" aria-pressed="${!own}">Tự bố trí</button><button type="button" data-strs="own" aria-pressed="${own}">Tự khai báo</button></div>`
    + (own ? `<ul class="strs"><li class="sh"><span></span><span>Hàng</span><span></span><span>Cột</span>${two ? '<span>Mặt mái</span>' : '<span></span>'}<span></span></li>${L.map((q, i) => `<li><b>Chuỗi ${i + 1}</b>${sel(i, 'r', q.r, 8)}<span>×</span>${sel(i, 'c', q.c, 24)}${two ? `<select data-str="${i}" data-sk="f" id="st-${i}-f" aria-label="Mặt mái chuỗi ${i + 1}"><option value="0" ${q.f ? '' : 'selected'}>Trước</option><option value="1" ${q.f ? 'selected' : ''}>Sau</option></select>` : `<span class="hint">${q.r * q.c} tấm</span>`}<button type="button" class="x" data-strdel="${i}" aria-label="Xóa chuỗi ${i + 1}">×</button></li>`).join('')}</ul><div class="acts sm"><button type="button" class="ghost sm" data-strs="add">Thêm chuỗi</button></div><p class="hint">${L.length} chuỗi, tổng ${L.reduce((t, q) => t + q.r * q.c, 0)} tấm. Trên mô hình 3D, chọn Kéo cả chuỗi rồi kéo cả khối tới chỗ mới.</p>`
      : `<p class="hint">${R.n ? `Hệ thống đang chia ${R.strings} chuỗi, ${R.evenStr ? `mỗi chuỗi ${R.strLen} tấm` : `số tấm ${R.sizes.join(', ')}`}.` : ''}</p>`)
    + (moved(R) ? '<button type="button" class="link" data-strs="reset">Bỏ vị trí đã kéo, xếp lại như ban đầu</button>' : '') + bad.map(([c, t]) => `<p class="note ${c}">${t}</p>`).join('');
}
const moved = R => S.V.panels && R.n && S.V.psig === panelSig(R) && Object.keys(S.V.panels).length > 0;

// ---------- Bảng đơn giá: giá net × hệ số = giá bán ----------
const SEC = [['panel', 'Tấm pin', ['panel'], 'đ/Wp'], ['inv', 'Inverter', ['inv'], 'đ/bộ'], ['bess', 'Pin lưu trữ', ['bess'], 'đ/bộ'], ['frame', 'Khung, rail và phụ kiện', ['frame']], ['tube', 'Ống và máng cáp', ['tube']], ['dc', 'Dây DC', ['dc']], ['ac', 'Dây AC và tín hiệu', ['ac']], ['db', 'Tủ điện và đo đếm', ['db']], ['pe', 'Tiếp địa', ['pe']], ['work', 'Nhân công, vận chuyển, khác', ['work', 'ship', 'stand', 'other']]];
const ADV = [['vat', 'Thuế VAT của tiền điện', '%', 'Dùng để quy đổi giữa tiền điện và số kWh.'], ['upkeep', 'Bảo trì mỗi năm', '% vốn', 'Rửa pin, kiểm tra định kỳ.'], ['degrade', 'Tấm pin yếu đi mỗi năm', '%', 'Phần lớn hãng ghi 0,4 đến 0,5%.'], ['battYear', 'Thay pin lưu trữ ở năm thứ', '', 'Gõ 0 nếu không tính thay pin.']];
let nOpen = '', nFam = '', nDet = new Set(), nMsg = '';
const sys = () => { const R = shown.R.n ? shown.R : shown.E; return {R, items: R.items ?? []}; };
const catalog = id => id === 'panel' ? Object.values(PANELS).map(p => { const c = pvPrice(B(), N(), p); return {gid: 'pv_' + p.key, name: `${p.brand} ${p.model}`, unit: 'đ/Wp', div: 1, net: c.k / p.w, j: c.j, price: c.price / p.w, from: c.from}; })
  : id === 'inv' ? INVS[nFam].kw.map(kw => { const c = ivPrice(B(), nFam, kw); return {gid: `inv_${nFam}_${kw}`, name: `${VN(kw)} kW, ${INVS[nFam].m(kw)}`, unit: 'đ/bộ', div: 1, ...c, net: c.k}; })
  : id === 'bess' ? Object.entries(BESS).map(([k, b]) => { const c = btPrice(B(), N(), k); return {gid: 'bess_' + k, name: `${b.name}, ${VN(b.kwh, 2)} kWh`, unit: 'đ/bộ', div: b.kwh, ...c, net: c.k}; })
  : sys().items.filter(i => SEC.find(s => s[0] === id)[2].includes(i.g)).map(i => ({gid: i.gid, name: i.name, unit: 'đ/' + i.unit, div: i.m, net: i.k, j: i.j, price: i.price, from: i.from}));
const cellN = (c, f, id) => `<input id="${id}" data-net="${esc(c.gid)}" data-f="${f}" data-div="${c.div}" inputmode="decimal" autocomplete="off" aria-label="${f === 'k' ? 'Giá net' : 'Hệ số'} ${esc(c.name)}" value="${VN(f === 'k' ? c.net : c.j, 2)}">`;
function secBody(id) {
  const [, , gs] = SEC.find(s => s[0] === id), L = catalog(id), {items} = sys(), its = items.filter(i => gs.includes(i.g)), det = nDet.has(id);
  const hs = gs.length === 1 ? `<label for="h-${id}" class="hs">Hệ số chung của nhóm<span class="inp"><input id="h-${id}" data-hs="${id}" inputmode="decimal" autocomplete="off" value="${VN(B().H[id] ?? 1, 2)}"></span></label>` : '';
  const fam = id === 'inv' ? `<label for="inv-fam">Dòng máy<select id="inv-fam">${byBrand(Object.entries(INVS).map(([k, f]) => [k, f.name, f.brand])).map(([b, l]) => `<optgroup label="${b}">${l.map(([v, t]) => `<option value="${v}" ${v === nFam ? 'selected' : ''}>${t}</option>`).join('')}</optgroup>`).join('')}</select></label>` : '';
  const table = L.length ? `<div class="scroll"><table class="pt"><thead><tr><th>Nội dung</th><th class="r">Giá net</th><th class="r">Hệ số</th><th class="r">Giá bán</th></tr></thead><tbody>${L.map((c, i) => `<tr><td>${esc(c.name)}<small>${esc([c.unit, c.from].filter(Boolean).join(', '))}</small></td><td class="r">${cellN(c, 'k', `n-${id}-${i}-k`)}</td><td class="r">${cellN(c, 'j', `n-${id}-${i}-j`)}</td><td class="r">${VN(c.price, id === 'panel' ? 0 : 0)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="hint">Hệ đang tính không có vật tư trong nhóm này.</p>';
  const sum = its.reduce((t, i) => t + Math.round(i.qty * i.price), 0), goc = its.reduce((t, i) => t + i.qty * i.k, 0);
  const detail = its.length ? `<div class="scroll det"><table class="pt"><thead><tr><th>STT</th><th>Nội dung</th><th>ĐVT</th><th class="r">Số lượng</th><th class="r">Giá net, đ</th><th class="r">Hệ số</th><th class="r">Đơn giá, đ</th><th class="r">Thành tiền, đ</th></tr></thead><tbody>${its.map((i, x) => { const c = {gid: i.gid, name: i.name, div: i.m, net: i.k, j: i.j}; return `<tr><td>${x + 1}</td><td>${esc(i.name)}<small>${esc([i.note, i.from].filter(Boolean).join('. '))}</small></td><td>${esc(i.unit)}</td><td class="r">${VN(i.qty, 2)}</td><td class="r">${cellN(c, 'k', `x-${id}-${x}-k`)}</td><td class="r">${cellN(c, 'j', `x-${id}-${x}-j`)}</td><td class="r">${VN(i.price)}</td><td class="r">${VN(Math.round(i.qty * i.price))}</td></tr>`; }).join('')}<tr class="mark"><td></td><td>Cộng nhóm</td><td></td><td></td><td class="r">${VN(goc)}</td><td class="r">${VN(goc ? sum / goc : 0, 2)}</td><td></td><td class="r">${VN(sum)}</td></tr></tbody></table></div>` : '';
  return `<div class="fam">${fam}${hs}</div>${det && its.length ? detail : table}${its.length ? `<div class="acts sm"><button type="button" class="ghost sm" data-det="${id}" aria-pressed="${det}">${det ? 'Về bảng giá' : 'Chi tiết đơn giá'}</button></div>` : ''}`;
}
function norm() {
  const {R, items} = sys(), top = $('norm-f').querySelector('.plist')?.scrollTop ?? 0, hot = document.activeElement?.id;
  if (!INVS[nFam]) nFam = R.inv?.fam ?? 'solis_on1';
  const cost = R.total ?? R.cost ?? 0, [lo, hi] = market(S.type, R.phase ?? 1, R.kwp ?? 0, R.batt ?? 0), goc = items.reduce((t, i) => t + i.qty * i.k, 0), has = !!NET || Object.keys(P.G).length > 0;
  $('norm-f').innerHTML = `<div class="nh"><h2>Đơn giá</h2><p class="hint">Nhập giá net, đã gồm VAT. Giá bán bằng giá net nhân hệ số. Dùng chung cho mọi khách trên máy này.</p></div>
  <div class="now">${R.kwp ? `<p>Hệ đang tính ${VN(R.kwp, 2)} kWp</p><b>${money(cost)}</b><p>Giá net ${money(goc)}, chênh ${money(cost - goc)}. Thị trường khoảng ${hi > lo * 1.02 ? `${money(lo)} đến ${money(hi)}` : money(lo)}.</p>` : '<p>Nhập tiền điện ở tab Dự toán để xem giá thử.</p>'}</div>
  <div class="plist">${nMsg ? `<p class="note" role="status">${nMsg}</p>` : ''}${has ? '' : '<p class="note bad">Bản này chưa có bảng giá net, đang chạy bằng giá bán tạm. Bấm Nạp bảng giá để đưa file giá của bạn vào.</p>'}
  ${SEC.map(([id, t, gs]) => { const s = items.filter(i => gs.includes(i.g)).reduce((a, i) => a + Math.round(i.qty * i.price), 0); return `<details class="ps" data-sec="${id}" ${nOpen === id ? 'open' : ''}><summary><span>${t}</span><b>${s ? money(s) : ''}</b></summary><div class="pb">${nOpen === id ? secBody(id) : ''}</div></details>`; }).join('')}
  <details class="ps" data-sec="sell" ${nOpen === 'sell' ? 'open' : ''}><summary><span>Bán điện dư</span><b>${+N().sell ? VN(N().sellPrice) + ' đ/kWh' : 'Không bán'}</b></summary><div class="pb"><label class="chk one"><input type="checkbox" id="n-sell" ${+N().sell ? 'checked' : ''}>Có bán điện dư lên lưới</label><div class="g3"><label for="n-sellPrice">Giá bán<span class="inp"><input id="n-sellPrice" data-adv="sellPrice" inputmode="decimal" value="${VN(N().sellPrice, 1)}"><i>đ/kWh</i></span></label><label for="n-sellCap">Bán tối đa<span class="inp"><input id="n-sellCap" data-adv="sellCap" inputmode="decimal" value="${VN(N().sellCap, 1)}"><i>% sản lượng</i></span></label></div></div></details>
  <details class="ps" data-sec="adv" ${nOpen === 'adv' ? 'open' : ''}><summary><span>Thông số tính hiệu quả</span></summary><div class="pb g3">${ADV.map(([k, l, u, h]) => `<label for="n-${k}">${l}<span class="inp"><input id="n-${k}" data-adv="${k}" inputmode="decimal" value="${VN(N()[k], 2)}"><i>${u}</i></span><span class="hint">${h}</span></label>`).join('')}</div></details>
  <div class="acts"><button type="button" class="ghost sm" id="n-load">Nạp bảng giá</button><button type="button" class="ghost sm" id="n-save">Lưu bảng giá ra file</button>${Object.keys(P.G).length + Object.keys(P.H).length + Object.keys(P.N).length ? '<button type="button" class="ghost sm" id="n-reset">Bỏ các giá đã sửa</button>' : ''}</div><p class="hint" style="padding:10px 0 14px">File bảng giá có giá net và hệ số, chỉ dùng nội bộ.</p></div>
  <div class="acts nf"><button class="cta" value="ok">Xong</button></div>`;
  $('norm-f').querySelector('.plist').scrollTop = top; if (hot && $('norm').open) $(hot)?.focus({preventScroll: true});
  for (const e of $('norm-f').querySelectorAll('details')) e.querySelector('summary').onclick = v => { v.preventDefault(); nOpen = nOpen === e.dataset.sec ? '' : e.dataset.sec; nMsg = ''; norm(); $('norm-f').querySelector(`[data-sec=${e.dataset.sec}] summary`).focus(); };
}
const openNorm = sec => { nFam = ''; nMsg = ''; nOpen = sec ?? ''; norm(); $('norm').showModal(); };
$('open-norm').onclick = () => openNorm();
async function saveNet() { const b = B(), G = {}; for (const k in b.G) { const {own, ...g} = b.G[k]; G[k] = g; } const ok = await saveFile(`Bang-gia-Domi-${today()}.json`, new Blob([JSON.stringify({loai: 'domi-gia', date: today(), H0: b.H0, H: b.H, G, N: P.N})], {type: 'application/json'})); nMsg = ok === true ? 'Đã lưu bảng giá. File này có giá net, đừng gửi khách.' : ok; norm(); }

// ---------- Công trình ----------
const kindN = {home: 'Nhà ở', biz: 'Kinh doanh', prod: 'Sản xuất'}, jid = () => { const d = new Date(), p = x => String(x).padStart(2, '0'); return `DM${String(d.getFullYear()).slice(2)}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`; };
let jMsg = '', jobKeyAt = '';
const jobKey = () => { const {tab, step, look, page, yaw, src, years, scenes, sheet, ...k} = S; return JSON.stringify(k); }, jobDirty = () => (S.owner || S.phone || S.pname || S.job) && jobKey() !== jobKeyAt;
const jobOf = () => { S.job ??= jid(); const R = shown.R.n ? shown.R : shown.E, {scenes, ...s} = S; return {id: S.job, at: Date.now(), owner: S.owner, phone: S.phone, pname: S.pname, prov: S.prov, kind: kindN[S.type], bill: S.bill, kwh: S.kwh, day: S.day, note: S.note, status: S.status, sheet: S.sheet, sum: {kwp: R.kwp, n: R.n, total: R.total ?? R.cost, payback: R.payback}, s: structuredClone(s)}; };
const keepLocal = () => { const j = jobOf(), ok = jobKeep(j); jobKeyAt = jobKey(); return ok ? j : null; };
async function saveJob() {
  if (busy) return; if (!shown.R.n) return say('Mái chưa đặt được tấm nào nên chưa lưu được. Kiểm tra bước Mái.');
  busy = true; $('job-save').disabled = true; const j = keepLocal(), R = shown.R; head(); say(j ? 'Đã lưu trên máy này. Đang mở Google Sheet...' : 'Trình duyệt không cho lưu trên máy này.');
  try { if (!j) return; if (!await google()) return say('Đã lưu công trình trên máy này. Muốn có file Google Sheet thì mở phần mềm bằng link trong Claude.');
    const id = await saveGoogle(j, R); if (S.job === j.id) S.sheet = id; jobKeyAt = jobKey(); keepS(); say(`Đã lưu công trình và <a href="${sheetURL(encodeURIComponent(id))}" target="_blank" rel="noopener">file Google Sheet</a>.`); }
  catch (e) { console.warn(e); say('Đã lưu trên máy này. ' + googleSays(e)); }
  finally { busy = false; $('job-save').disabled = false; if ($('jobs').open) jobs(); }
}
function jobs() {
  const L = jobsAll().sort((a, b) => b.at - a.at), list = localStorage.getItem(LKEY);
  $('jobs-f').innerHTML = `<div class="nh"><h2>Danh sách công trình</h2><p class="hint">Mỗi công trình lưu ở máy này và một file Google Sheet riêng.${list ? ` <a href="${sheetURL(encodeURIComponent(list))}" target="_blank" rel="noopener">Mở file danh sách chung</a>` : ''}</p></div><div class="plist">${jMsg ? `<p class="note" role="status">${jMsg}</p>` : ''}
  ${L.length ? L.map(j => `<article class="job1${j.id === S.job ? ' on' : ''}"><div><b>${esc(j.owner || 'Khách chưa đặt tên')}</b><small>${esc([j.phone, j.pname].filter(Boolean).join(', ') || 'Chưa có số điện thoại, địa chỉ')}</small><small>${VN(j.sum.kwp, 2)} kWp, ${money(j.sum.total)}, hoàn vốn ${yr(j.sum.payback)} năm. Lưu ${new Date(j.at).toLocaleDateString('vi-VN')}</small></div><select data-jst="${esc(j.id)}" id="js-${esc(j.id)}" aria-label="Trạng thái ${esc(j.owner || j.id)}">${JOB_ST.map(t => `<option ${t === j.status ? 'selected' : ''}>${t}</option>`).join('')}</select><div class="acts sm"><button type="button" class="ghost sm" data-jopen="${esc(j.id)}">Mở</button>${j.sheet ? `<a class="ghost sm" href="${sheetURL(encodeURIComponent(j.sheet))}" target="_blank" rel="noopener">Google Sheet</a>` : ''}<button type="button" class="ghost sm" data-jdel="${esc(j.id)}">Xóa</button></div></article>`).join('') : '<p class="hint" style="padding:18px 0">Chưa có công trình nào. Nhập tên khách rồi bấm Lưu công trình ở thanh dưới cùng.</p>'}
  <div class="acts"><button type="button" class="ghost sm" id="j-save">Sao lưu ra file</button><button type="button" class="ghost sm" id="j-load">Nạp từ file sao lưu</button></div></div><div class="acts nf"><button class="cta" value="ok">Đóng</button></div>`;
}
$('open-job').onclick = () => { jMsg = ''; jobs(); $('jobs').showModal(); };
const reset = s => { const keep = {tab: S.tab}; S = {...structuredClone(BASE), ...s, ...keep}; S.V ??= {}; S.D ??= {}; S.scenes ??= []; dirty = ''; jobKeyAt = jobKey(); $('jobs').close(); say(''); render(); scrollTo(0, 0); };
const newJob = () => { const d = jobDirty(); if (d) keepLocal(); S.tab = 'du-toan'; reset({prov: S.prov}); if (d) say('Đã cất khách vừa rồi vào danh sách công trình.'); $('owner').focus(); };
const openJob = id => { const j = jobsAll().find(x => x.id === id); if (!j) return; if (S.job !== id && jobDirty()) keepLocal(); reset({...j.s, job: j.id, sheet: j.sheet ?? null, status: j.status}); };
const head = () => { $('open-job').innerHTML = `<b>${esc(S.owner || 'Chưa có tên khách')}</b><span>Danh sách công trình (${jobsAll().length})</span>`; };

// ---------- Xuất file ----------
let busy = false; const say = t => { const e = $('out-msg'); e.innerHTML = t; e.hidden = !t; }, menu = on => { $('out-list').hidden = !on; $('out-btn').setAttribute('aria-expanded', on); };
async function out(kind) {
  menu(false); if (busy) return; if (!shown.R.n) return say('Mái chưa đặt được tấm nào nên chưa xuất được file.'); busy = true; $('out-btn').disabled = true; say('Đang tạo file...');
  try { await new Promise(r => setTimeout(r, 30)); const {R} = shown, xl = kind === 'xlsx' || kind === 'goc';
    if (!xl && !v3 && !v3bad) { say('Đang dựng hình 3D cho bản vẽ...'); show3(R); for (let i = 0; i < 300 && !v3 && !v3bad; i++) await new Promise(r => setTimeout(r, 50)); }
    let f; if (xl) f = await makeXLSX(R, info(), N(), kind === 'goc'); else { if (v3) up3(R); f = await makePDF(R, info(), colOf(R), S.yaw, v3, kind === 'note'); }
    const ok = await saveFile(f.name, f.blob); say(ok === true ? `Đã lưu <b>${esc(f.name)}</b> vào máy.${kind === 'goc' ? ' Bản nội bộ có giá net, đừng gửi khách.' : kind === 'note' ? ` Mở Domi Note, vào Home, chọn Downloads rồi bấm đúp file này. Muốn đo trên trang Mặt bằng thì đặt tỷ lệ 1:${planScale(R)}.` : ''}` : ok);
  } catch (e) { console.error(e); say('Chưa tạo được file. Tải lại trang rồi bấm lại giúp tôi.'); }
  busy = false; $('out-btn').disabled = false; if (v3 && S.tab === 'thiet-ke') v3info();
}

// ---------- Vẽ lại và sự kiện ----------
let shown; const keepS = () => keepIt(KEY, S);
function render(keep) {
  sync(); const E = estimate(est(), S.n), R = real(E); shown = {E, R};
  for (const s of document.querySelectorAll('main>section')) s.hidden = s.id !== 's-' + S.tab;
  for (const b of document.querySelectorAll('[data-tab]')) { b.setAttribute('aria-selected', b.dataset.tab === S.tab); b.tabIndex = b.dataset.tab === S.tab ? 0 : -1; }
  segs(); head(); if (S.tab === 'du-toan') tab1(E); if (S.tab === 'hieu-qua') tab2(E, R); if (S.tab === 'thiet-ke' && !keep) tab3(E, R);
  const X = S.tab === 'thiet-ke' && R.n || S.tab === 'hieu-qua' && S.src === 'real' && R.n ? R : E; $('mini').hidden = !E.panels; $('mini-n').innerHTML = `<b>${VN(X.kwp, 2)} kWp</b><b class="mt">${money(X.cost)}</b><span>${X.n} tấm, hoàn vốn ${yr(X.payback)} năm</span>`; keepS();
}
const go = t => { S.tab = t; full(false); render(); scrollTo(0, 0); try { history.replaceState(null, '', '#' + t); } catch {} };
const setStrs = L => { if (L?.length) S.D.strs = L; else delete S.D.strs; fitKw(); render(); };
document.addEventListener('click', e => {
  if (!e.target.closest('.pop')) menu(false); if (!$('v3-tags').hidden && !e.target.closest('.v3-tags,.v3-kit')) layers(false);
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset, seg = b.parentElement.dataset.seg, sure = t => { if (b.dataset.sure) return true; b.dataset.sure = 1; b.textContent = t; return false; };
  if (d.tab || d.go) return go(d.tab ?? d.go);
  if (d.step) { S.step = d.step; render(); $('s-thiet-ke').querySelector('[data-seg=step] [aria-pressed=true]').focus({preventScroll: true}); return scrollTo(0, 0); }
  if (seg) { const v = seg === 'years' || seg === 'growth' ? +d.v : d.v; if (seg === 'growth') { P.N.growth = v; keepP(); } else S[seg] = v; if (seg === 'type') S.n = null; if (seg === 'look') { full(false); layers(false); } fitKw(); return render(); }
  if (d.way) { const [, , , c, w] = ways3.find(x => x[0] === d.way); S.cover = c; if (S.batt) S.keep = S.batt; S.batt = w; if (!w) { delete S.D.bessm; delete S.D.nb; } S.n = null; delete S.D.strs; fitKw(); render(); return document.querySelector(`[data-way="${d.way}"]`)?.focus(); }
  if (d.fix) { if (d.fix === 'n') { S.n = +d.to; delete S.D.strs; } if (d.fix === 'edge') S.D.edge = .3; if (d.fix === 'dir') S.D.dir = d.to; fitKw(); return render(); }
  if (d.n) { delete S.D.strs; S.n = +d.n ? Math.max(2, shown.E.panels + +d.n) : null; fitKw(); render(); return document.querySelector(`[data-n="${d.n}"]`)?.focus(); }
  if (d.cover) { S.cover = +d.cover; S.n = null; delete S.D.strs; fitKw(); return render(); }
  if (d.batt) { if (S.batt) S.keep = S.batt; S.batt = +d.batt; delete S.D.bessm; delete S.D.nb; fitKw(); return render(); }
  if (d.strs) { if (d.strs === 'reset') { S.V.panels = {}; dirty = ''; return render(); } const L = S.D.strs ?? [], R = shown.R;
    if (d.strs === 'add' && moved(R)) R.layout.forEach((l, f) => l.forEach((q, i) => { S.V.panels[pvKey(q, f, i)] = [q.u, q.v]; }));      // đã kéo tay thì thêm chuỗi mới không xô các chuỗi cũ
    return setStrs(d.strs === 'auto' ? null : d.strs === 'own' ? L.length ? L : fromAuto(shown.R) : [...L, newStr(1, Math.min(shown.R.perStr || 8, L[L.length - 1]?.c ?? 8), L[L.length - 1]?.f ?? 0)]); }
  if (d.strdel) return setStrs(S.D.strs.filter((_, i) => i !== +d.strdel));
  if (d.grp) { v3?.group(d.grp === '1'); return kit(); }
  if (b.id === 'v3-lay') return layers($('v3-tags').hidden);
  if (d.scene) return v3?.go(d.scene); if (d.own) return v3?.restore(S.scenes[+d.own]); if (d.del) { S.scenes.splice(+d.del, 1); v3bar(); return render(true); } if (d.v3) return tool3(d.v3);
  if (d.pg) { S.page += +d.pg; render(); return document.querySelector(`[data-pg="${d.pg}"]:not(:disabled)`)?.focus(); }
  if (d.out) return out(d.out); if (b.id === 'out-btn') return menu($('out-list').hidden);
  if (b.id === 'job-save') return saveJob(); if (b.id === 'job-new') return newJob();
  if (d.jopen) return openJob(d.jopen); if (d.jdel) { if (!sure('Bấm lần nữa để xóa')) return; jobsPut(jobsAll().filter(j => j.id !== d.jdel)); if (S.job === d.jdel) { S.job = S.sheet = null; } jMsg = 'Đã xóa khỏi máy này. File Google Sheet vẫn còn trong Drive.'; jobs(); return head(); }
  if (b.id === 'j-save') return saveFile(`Cong-trinh-Domi-${today()}.json`, new Blob([JSON.stringify({loai: 'domi-cong-trinh', jobs: jobsAll()})], {type: 'application/json'})).then(ok => { jMsg = ok === true ? 'Đã lưu file sao lưu.' : ok; jobs(); });
  if (b.id === 'j-load' || b.id === 'n-load') return $('file-in').click(); if (b.id === 'n-save') return saveNet();
  if (d.normOpen) return openNorm(); if (d.common) { delete S.prices[d.common]; render(); return $('p-' + d.common)?.focus(); }
  if (d.det) { nDet.has(d.det) ? nDet.delete(d.det) : nDet.add(d.det); norm(); return $('norm-f').querySelector(`[data-det=${d.det}]`)?.focus(); }
  if (b.id === 'n-reset') { if (!sure('Bấm lần nữa để bỏ mọi giá đã sửa')) return; P = {N: {}, G: {}, H: {}}; keepP(); render(); return norm(); }
});
document.querySelector('nav').addEventListener('keydown', e => { const k = {ArrowRight: 1, ArrowLeft: -1}[e.key]; if (!k) return; const t = [...document.querySelectorAll('[data-tab]')], i = (t.findIndex(x => x.dataset.tab === S.tab) + k + 3) % 3; go(t[i].dataset.tab); t[i].focus(); });
document.addEventListener('input', e => {
  const t = e.target, d = t.dataset, none = t.value.trim?.() === '';
  if (t.id === 'bill') { const v = num(t.value); S.mode = 'bill'; S.bill = Math.min(v >= 1000 ? v : v * 1e6, 1e11); S.n = null; sync(); fitKw(); }      // gõ 4 hay 4000000 đều là 4 triệu
  else if (t.id === 'kwh') { S.mode = 'kwh'; S.kwh = Math.min(num(t.value), 5e7); S.n = null; fitKw(); }
  else if (t.id === 'roof') S.roof = num(t.value);
  else if (t.id === 'day') S.day = +t.value;
  else if (t.id === 'batt') { S.batt = +t.value; delete S.D.nb; delete S.D.bessm; fitKw(); }
  else if (t.id === 'prov' || t.id === 'roofT') S[t.id] = t.value;
  else if ('job' in d) { S[t.id] = t.value.slice(0, 120); return render(true); }
  else if (t.id === 'pg') { S.page = +t.value; return render(); }
  else if (d.hs) { if (none) delete P.H[d.hs]; else P.H[d.hs] = num(t.value); keepP(); return render(); }
  else if (d.net) { setG(d.net, none ? {[d.f]: null} : d.f === 'k' ? {k: num(t.value), div: +d.div} : {j: num(t.value)}); return render(); }
  else if (d.adv) { if (none) delete P.N[d.adv]; else P.N[d.adv] = num(t.value); keepP(); return render(); }
  else if (t.id === 'n-sell') { P.N.sell = t.checked ? 1 : 0; keepP(); render(); return norm(); }
  else if (t.id === 'inv-fam') { nFam = t.value; return norm(); }
  else if (d.jst) { const j = jobsAll().find(x => x.id === d.jst); if (j) { j.status = t.value; j.s.status = t.value; jobKeep(j); if (S.job === j.id) S.status = t.value; jMsg = j.sheet ? 'Đã đổi trên máy này. Mở công trình rồi bấm Lưu công trình để cập nhật Google Sheet.' : ''; jobs(); } return; }
  else if (d.str) { const q = S.D.strs[+d.str]; q[d.sk] = +t.value; fitKw(); render(); return $(t.id)?.focus(); }
  else if (d.d) { const k = d.d, sel = t.tagName === 'SELECT', v = sel ? t.value : num(t.value);
    if (S.V.use && ['dPV', 'dGrid', 'dBack', 'dCT'].includes(k)) { const R = shown.R; Object.assign(S.D, {dPV: R.dPV, dGrid: R.dGrid, dBack: R.dBack, dCT: R.dCT}); S.V.use = false; }
    if (k === 'bessm') { delete S.D.nb; if (v === '0') { if (S.batt) S.keep = S.batt; S.batt = 0; delete S.D.bessm; } else { S.batt = S.batt || S.keep || battAdvice(est(), shown.E.kwp).size || 5.22; if (BESS[v]) { S.D.bessm = v; S.D.nb = Math.max(1, Math.round(S.batt / BESS[v].kwh)); S.batt = +(S.D.nb * BESS[v].kwh).toFixed(3); } else delete S.D.bessm; } fitKw(); }
    else if (SHARED[k]) { if (k === 'n') { S.n = none ? null : Math.min(Math.max(1, Math.round(v)), 20000); delete S.D.strs; } else if (k === 'batt') { if (v > 0) S.keep = v; S.batt = none ? 0 : v; } else if (!none) S[SHARED[k]] = k === 'phase' ? String(v) : v; fitKw(); }
    else if (none || v === '') delete S.D[k]; else S.D[k] = v;
    if (k === 'nb') { S.D.nb = Math.max(1, Math.min(40, Math.round(S.D.nb ?? 1))); if (BESS[S.D.bessm]) S.batt = +(S.D.nb * BESS[S.D.bessm].kwh).toFixed(3); } if (k === 'units') S.D.units = Math.max(1, Math.round(S.D.units ?? 1)); if (k === 'invf') { delete S.D.kw; delete S.D.units; } if (k === 'leg') S.D.leg = +v; }
  else if (d.tag) return v3?.tag(d.tag, t.checked); else if (t.id === 'v3-xray') return v3?.xray(t.checked);
  else if (t.id === 'v3-l1' || t.id === 'v3-l2') return v3?.labels(t.id === 'v3-l1' ? t.checked ? 1 : 0 : t.checked ? 2 : 1);
  else if (t.id === 'v3-use') { v3?.mark(); S.V.use = t.checked; }
  else if (d.price) { S.prices[d.price] = num(t.value); if (none) delete S.prices[d.price]; render(true); for (const q of shown.R.quote) $('s-' + q.id).textContent = VN(q.sum); $('s-total').textContent = VN(shown.R.total); return; }
  else return;
  render();
});
document.addEventListener('change', e => { const t = e.target; if (t.matches('[data-net],[data-hs],[data-adv]')) setTimeout(() => $('norm').open && norm()); });
$('file-in').addEventListener('change', async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; let j = null; try { j = JSON.parse(await f.text()); } catch {}
  if (j?.loai === 'domi-gia' && j.G && j.H) { NET = {date: j.date, H0: j.H0, H: j.H, G: j.G}; keepIt(NKEY, NET); P = {N: {...P.N, ...j.N}, G: {}, H: {}}; keepP(); nMsg = `Đã nạp bảng giá, ${Object.keys(j.G).length} dòng.`; render(); }
  else if (j?.loai === 'domi-cong-trinh' && Array.isArray(j.jobs)) { let k = 0; for (const x of j.jobs) if (x?.id && x.s && x.sum) { const o = jobsAll().find(y => y.id === x.id); if (!o || o.at < x.at) { jobKeep(x); k++; } } jMsg = `Đã nạp ${k} công trình.`; head(); }
  else nMsg = jMsg = 'File này không phải file bảng giá hay file sao lưu của phần mềm.';
  if ($('norm').open) norm(); if ($('jobs').open) jobs(); });
document.addEventListener('focusout', e => { if (e.target.matches('.inp input,[data-price]') && !e.target.closest('dialog') && !('job' in e.target.dataset)) setTimeout(() => { if (!document.activeElement?.matches('.inp input,[data-price]')) render(); else if (S.tab === 'du-toan') tab1(shown.E); }); });
document.addEventListener('submit', e => { if (!e.target.closest('dialog')) e.preventDefault(); });
const tip = $('tip'), showTip = e => { const s = e.target.getAttribute?.('data-tip'); tip.hidden = !s; if (!s) return; tip.textContent = s; tip.style.left = Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 8) + 'px'; tip.style.top = Math.max(8, e.clientY - tip.offsetHeight - 12) + 'px'; };
document.addEventListener('pointermove', showTip); document.addEventListener('pointerdown', showTip); addEventListener('scroll', () => tip.hidden = true, {passive: true});
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (h !== S.tab && $('s-' + h)) go(h); });
let lastW = innerWidth; addEventListener('resize', () => { if (innerWidth !== lastW) { lastW = innerWidth; render(); } });

$('prov').innerHTML = Object.keys(PVOUT).sort((a, b) => a.localeCompare(b, 'vi')).map(p => `<option>${p}</option>`).join('');
$('roofT').innerHTML = Object.entries(ROOFS).map(([k, r]) => `<option value="${k}">${r.name}</option>`).join('');
const start = saved => {
  let s = saved?.tab ? saved : load(KEY, null);
  if (s && PVOUT[s.prov] && ROOFS[s.roofT]) S = {...structuredClone(BASE), ...s, V: s.V ?? {}, D: s.D ?? {}, scenes: s.scenes ?? []};
  if (!PANELS[S.D.panel]) delete S.D.panel; if (!STEPS.some(x => x[0] === S.step)) S.step = 'mai';
  const h = location.hash.slice(1); if (['du-toan', 'hieu-qua', 'thiet-ke'].includes(h)) S.tab = h;
  { const j = S.job && jobsAll().find(x => x.id === S.job); sync(); if (j) jobKeyAt = (({tab, step, look, page, yaw, src, years, scenes, sheet, ...k}) => JSON.stringify(k))(j.s); fitKw(); }
  render(); requestAnimationFrame(() => scrollTo(0, 0));
};
const hot = window.claude?.hot; hot?.snapshot?.(() => S);
hot?.ready ? hot.ready(start) : start(hot?.data);
}

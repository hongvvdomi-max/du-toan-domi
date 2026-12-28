// Tính điện hạ áp cho hệ điện mặt trời: dòng, CB, dây, sụt áp, dây PE, ống luồn, dây DC, dây pin lưu trữ.
// Căn cứ: IEC 60364-5-52 (TCVN 7447-5-52) dòng cho phép và hệ số, IEC 60364-5-54 dây PE, IEC 60364-7-712 điện mặt trời, IEC 60364-4-43 bảo vệ quá dòng, TCVN 9207 đi dây.
// Dây đồng. Dòng cho phép ghi ở không khí 30 °C, đất 20 °C, một mạch đi riêng, rồi mới nhân hệ số.
'use strict';
const SZ = [1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120], PESZ = [...SZ, 150, 185, 240, 300, 400, 500, 630];
// Bảng B.52.2 đến B.52.5. Khóa: cách điện, cách đi dây, số dây mang tải (1 pha là 2, 3 pha là 3).
const IZ0 = {
  pvc: {B1: {2: [17.5, 24, 32, 41, 57, 76, 101, 125, 151, 192, 232, 269], 3: [15.5, 21, 28, 36, 50, 68, 89, 110, 134, 171, 207, 239]}, C: {2: [19.5, 27, 36, 46, 63, 85, 112, 138, 168, 213, 258, 299], 3: [17.5, 24, 32, 41, 57, 76, 96, 119, 144, 184, 223, 259]}, D1: {2: [22, 29, 37, 46, 60, 78, 99, 119, 140, 173, 204, 231], 3: [18, 24, 30, 38, 50, 64, 82, 98, 116, 143, 169, 192]}},
  xlpe: {B1: {2: [23, 31, 42, 54, 75, 100, 133, 164, 198, 253, 306, 354], 3: [20, 28, 37, 48, 66, 88, 117, 144, 175, 222, 269, 312]}, C: {2: [24, 33, 45, 58, 80, 107, 138, 171, 209, 269, 328, 382], 3: [22, 30, 40, 52, 71, 96, 119, 147, 179, 229, 278, 322]}, D1: {2: [25, 33, 43, 53, 71, 91, 116, 139, 164, 203, 239, 271], 3: [21, 28, 36, 44, 58, 75, 96, 115, 135, 167, 197, 223]}},
};
const INS = {pvc: ['PVC (dây CV), ruột 70 °C', 'PVC', 115], xlpe: ['XLPE (dây CXV), ruột 90 °C', 'XLPE', 143]};
const METH = {B1: 'Trong ống đi nổi trên tường', C: 'Trên máng hoặc kẹp sát tường', D1: 'Trong ống chôn đất'};
const KT = {pvc: {25: 1.06, 30: 1, 35: .94, 40: .87, 45: .79, 50: .71, 55: .61}, xlpe: {25: 1.04, 30: 1, 35: .96, 40: .91, 45: .87, 50: .82, 55: .76}}, KTS = {pvc: .89, xlpe: .93};   // KTS: đất 30 °C
const KG = [1, 1, .8, .7, .65, .6, .57, .54, .52, .5], TEMPS = [30, 35, 40, 45, 50, 55];
const CBS = [16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250, 320, 400, 500, 630, 800, 1000, 1250, 1600, 2000, 2500];
const RHO = .0225;                       // Ω·mm²/m, dây đồng lúc mang tải, IEC 60364-5-52 phụ lục G
// Điều kiện đi dây. temp: nhiệt độ quanh dây, du: sụt áp cho phép mỗi tuyến AC (%), ik: dòng ngắn mạch đo tại tủ tổng (kA), byp: dòng nối tắt của máy hybrid (A).
const ELEC = {ins: 'pvc', meth: 'B1', temp: 40, du: 1.5, ik: null, byp: null};
// Một tuyến AC. Chọn dây nhỏ nhất thỏa cả hai: Iz ≥ In và sụt áp trong giới hạn.
function acCable(kw, phase, L, minS, el, group = 1, over = 0) {
  const e = {...ELEC, ...el}, U = phase === 3 ? 400 : 230, I0 = kw * 1000 / (phase === 3 ? Math.sqrt(3) * U : U), I = Math.max(I0, over), kt = e.meth === 'D1' ? KTS[e.ins] : KT[e.ins][e.temp] ?? 1, tab = IZ0[e.ins][e.meth][phase === 3 ? 3 : 2], cb = CBS.find(x => x >= 1.25 * I - 1e-9) ?? 2500;
  const o = {I, byp: over > I0, need: 1.25 * I, cb, kt, ins: e.ins, meth: e.meth, temp: e.meth === 'D1' ? 30 : e.temp, L, phase, U, lim: e.du};
  for (let runs = 1; runs <= 8; runs++) for (const [i, s] of SZ.entries()) { if (s < minS) continue;
    const kg = KG[Math.min(9, group * runs)], iz0 = tab[i], iz = runs * iz0 * kt * kg, drop = (phase === 3 ? Math.sqrt(3) : 2) * I / runs * L * RHO / s / U * 100;
    if (iz >= cb && drop <= e.du) return {...o, s, runs, group: group * runs, kg, iz0, iz, drop, ok: true}; }
  const kg = KG[9], iz0 = tab[SZ.length - 1]; return {...o, s: 120, runs: 8, group: 8 * group, kg, iz0, iz: 8 * iz0 * kt * kg, drop: (phase === 3 ? Math.sqrt(3) : 2) * I / 8 * L * RHO / 120 / U * 100, ok: false};
}
// Dây PE theo bảng 54.3: S ≤ 16 thì bằng dây pha, 16 đến 35 thì 16, trên 35 thì một nửa. Tuyến ghép nhiều sợi thì tính theo tổng tiết diện pha. Nhỏ nhất 10 mm².
const peSize = r => { const S = r.s * r.runs, w = S <= 16 ? S : S <= 35 ? 16 : S / 2; return PESZ.find(x => x >= Math.max(10, w) - 1e-9) ?? 630; };
// Ống HDPE: đường kính ngoài, trong (mm). Dây chiếm không quá 40% lòng ống. OD là đường kính ngoài gần đúng của dây một lõi.
const HDPE = [[32, 25], [40, 30], [50, 40], [65, 50], [85, 65], [105, 80], [130, 100], [160, 125]], OD = {pvc: {1.5: 3.2, 2.5: 3.6, 4: 4.4, 6: 5, 10: 6.4, 16: 7.4, 25: 9.2, 35: 10.3, 50: 12, 70: 13.8, 95: 16, 120: 17.6, 150: 19.6, 185: 21.8, 240: 24.6, 300: 27.5, 400: 31, 500: 34.5, 630: 39}, xlpe: {1.5: 5, 2.5: 5.4, 4: 6, 6: 6.6, 10: 7.6, 16: 8.6, 25: 10.4, 35: 11.5, 50: 13, 70: 14.9, 95: 16.8, 120: 18.6, 150: 20.6, 185: 22.8, 240: 25.6}};
function conduit(r, wires, pe) {
  const a = d => Math.PI * d * d / 4, A = wires * a(OD[r.ins][r.s]) + (pe ? a(OD.pvc[pe]) : 0), t = HDPE.find(([o, i]) => o >= 40 && A <= .4 * a(i)) ?? HDPE[HDPE.length - 1]; return {od: t[0], id: t[1], fill: A / a(t[1])};
}
// Dây DC của một chuỗi, H1Z2Z2-K. Dòng cho phép hai dây sát nhau trên bề mặt ở 60 °C theo EN 50618: 4 mm² 44 A, 6 mm² 57 A. Dưới tấm pin tính 70 °C.
const DCW = [[4, 44], [6, 57]];
function dcCable(p, n, L, strs = 1, min = 0) {
  const isc = p.isc ?? p.w / p.voc * 1.26, imp = p.imp ?? isc * .944, vmp = (p.vmp ?? p.voc * .838) * Math.max(1, n), need = 1.25 * isc, kt = .92, pack = Math.min(3, Math.max(1, strs)), kg = KG[pack];
  const run = ([s, i0]) => ({s, iz0: i0, iz: i0 * kt * kg, drop: 2 * L * imp * RHO / s / vmp * 100}); let r = run(DCW[0]); if (r.iz < need || r.drop > 1.5) r = run(DCW[1]); const auto = r.s; if (min > r.s) r = run(DCW[1]);
  return {...r, auto, isc, imp, vmp, need, kt, kg, pack, L, guess: p.isc == null, ok: r.iz >= need && r.drop <= 1.5};
}
// Dây lực pin áp thấp 48 V, mỗi inverter một cặp. Pin áp cao thì theo bộ cáp của hãng.
function batCable(kw, bess) {
  if (!bess || bess.hv) return {hv: true, s: 50}; const I = kw * 1000 / 51.2 / .95, need = 1.25 * I, tab = IZ0.xlpe.C[2];
  for (let runs = 1; runs <= 4; runs++) for (const [i, s] of SZ.entries()) if (s >= 25 && runs * tab[i] * KT.xlpe[40] * KG[runs] >= need) return {I, need, s, runs, iz: runs * tab[i] * KT.xlpe[40] * KG[runs], ok: true};
  return {I, need, s: 120, runs: 4, iz: 0, ok: false};
}
// Bảng kiểm tra cho người đọc: [nhóm, hạng mục, cách tính, kết quả, yêu cầu, đạt (true, false, null là chờ số), căn cứ]
function elecRows(R) {
  const v = (x, d = 1) => VN(x, d), out = [], add = (...a) => out.push(a), e = {...ELEC, ...R.el}, ik = e.ik || 6, k = INS[e.ins][2];
  const run = (nm, r, wires, pe, tube) => { const g = `${nm}, ${R.phase} pha, dài ${v(r.L)} m`;
    add(g, 'Dòng làm việc Ib', r.byp ? 'Dòng nối tắt lớn nhất của máy hybrid' : R.phase === 3 ? `${v(R.ac)} kW ÷ (√3 × 400 V)` : `${v(R.ac)} kW ÷ 230 V`, `${v(r.I)} A`, '', true, 'Đối chiếu dòng AC ghi trên máy');
    add(g, 'CB, In', `1,25 × ${v(r.I)} = ${v(r.need)} A`, `${r.cb} A`, `In ≥ ${v(r.need)} A`, r.cb >= r.need - 1e-9, 'IEC 60364-4-43, dự phòng 25%');
    add(g, 'Dây chọn', `${METH[r.meth]}, ${INS[r.ins][1]}`, `${r.runs > 1 ? r.runs + ' × ' : ''}${wires} × ${v(r.s)} mm²`, '', true, 'Dây đồng');
    add(g, 'Dòng cho phép Iz', `${r.runs > 1 ? r.runs + ' × ' : ''}${v(r.iz0)} × ${v(r.kt, 2)} (${r.temp} °C) × ${v(r.kg, 2)} (${r.group} mạch)`, `${v(r.iz)} A`, `Iz ≥ In = ${r.cb} A`, r.iz >= r.cb, 'IEC 60364-5-52, bảng B.52');
    add(g, 'Sụt áp', `${R.phase === 3 ? '√3' : '2'} × ${v(r.I)} × ${v(r.L)} × 0,0225 ÷ ${r.runs > 1 ? `(${r.runs} × ${v(r.s)})` : v(r.s)} ÷ ${r.U}`, `${v(r.drop, 2)}%`, `≤ ${v(r.lim, 1)}%`, r.drop <= r.lim, 'IEC 60364-5-52, phụ lục G');
    if (pe) add(g, 'Dây PE', r.s * r.runs <= 16 ? 'S pha ≤ 16 mm² thì bằng S' : r.s * r.runs <= 35 ? '16 < S pha ≤ 35 thì 16 mm²' : 'S pha > 35 mm² thì S ÷ 2', `${pe} mm²`, `≥ ${v(r.s * r.runs <= 16 ? r.s * r.runs : r.s * r.runs <= 35 ? 16 : r.s * r.runs / 2)} mm²`, true, 'IEC 60364-5-54, bảng 54.3');
    if (tube) add(g, 'Ống luồn', `Dây chiếm ${v(tube.fill * 100, 0)}% lòng ống`, `HDPE ${tube.od}/${tube.id}`, '≤ 40%', tube.fill <= .4, 'Thông lệ thiết kế');
    const smin = ik * 1000 * Math.sqrt(.02) / k; add(g, 'Chịu ngắn mạch', `${v(ik)} kA × √0,02 s ÷ ${k}${e.ik ? '' : ', Ik tạm lấy 6 kA'}`, `cần ${v(smin)} mm²`, `S ≥ ${v(smin)} mm²`, r.s * r.runs >= smin ? e.ik ? true : null : false, 'IEC 60364-4-43'); };
  run('Tuyến GRID', R.grid, R.run, R.pe ? R.peS : 0, R.tubeG); if (R.back) run('Tuyến Backup', R.back, R.run, R.pe ? R.peB : 0, R.tubeB);
  const d = R.dcw, g = `Cáp DC, chuỗi dài nhất ${R.strLen} tấm, dài ${v(d.L)} m`;
  add(g, 'Dòng thiết kế', `1,25 × Isc ${v(d.isc, 2)} A${d.guess ? ', Isc ước tính' : ''}`, `${v(d.need)} A`, '', d.guess ? null : true, 'IEC 60364-7-712');
  add(g, 'Dòng cho phép', `${d.iz0} × ${v(d.kt, 2)} (70 °C) × ${v(d.kg, 2)} (${d.pack} chuỗi chung ống)`, `${v(d.iz)} A`, `≥ ${v(d.need)} A`, d.iz >= d.need, `EN 50618, cáp ${d.s} mm²`);
  add(g, 'Sụt áp DC', `2 × ${v(d.L)} × ${v(d.imp, 2)} × 0,0225 ÷ ${d.s} ÷ ${v(d.vmp, 0)} V`, `${v(d.drop, 2)}%`, '≤ 1,5%', d.drop <= 1.5, 'Mức khuyên dùng');
  add(g, 'Điện áp lúc lạnh', `${R.strLen} × ${v(R.panel.voc, 2)} × 1,06`, `${v(R.vocCold, 0)} V`, R.vmax ? `≤ ${v(R.vmax, 0)} V` : 'Theo catalogue', R.vmax ? R.vocCold <= R.vmax : null, 'IEC 60364-7-712');
  if (R.batt) { const b = R.batw, h = 'Dây pin lưu trữ'; if (b.hv) add(h, 'Tiết diện', 'Pin áp cao, dùng bộ cáp của hãng', 'Theo hãng', '', null, 'Sách hướng dẫn pin'); else { add(h, 'Dòng làm việc', `${v(R.kw)} kW ÷ 51,2 V ÷ 0,95, mỗi inverter`, `${v(b.I, 0)} A`, '', true, 'Đối chiếu dòng sạc xả của máy'); add(h, 'Dây chọn', `${b.runs > 1 ? b.runs + ' × ' : ''}${b.s} mm² XLPE, 40 °C`, `${v(b.iz, 0)} A`, `≥ 1,25 × ${v(b.I, 0)} = ${v(b.need, 0)} A`, b.ok, 'IEC 60364-5-52, cách C'); } }
  const s = 'Bảo vệ';
  add(s, 'Dòng cắt của CB', e.ik ? 'Ik nhập từ khảo sát' : 'Chưa đo Ik tại tủ tổng', `Icn ≥ ${v(ik)} kA`, 'Icn ≥ Ik', e.ik ? true : null, 'IEC 60364-4-43');
  add(s, 'Chống sét lan truyền AC', 'Trong tủ DB Solar', 'Loại 2, Uc ≥ 275 V', '', true, 'IEC 60364-5-53, mục 534');
  add(s, 'Chống sét lan truyền DC', 'Mỗi cổng MPPT', `Loại 2, Ucpv ≥ ${v(R.vocCold, 0)} V`, 'Ucpv ≥ Voc lúc lạnh', true, 'IEC 60364-7-712');
  add(s, 'Chống dòng rò', 'Nếu lắp RCD phía inverter. Hãng xác nhận không cần thì bỏ loại B', 'RCD loại B', 'Theo hãng', null, 'IEC 60364-7-712');
  add(s, 'Điện trở đất', 'Đo sau khi đóng cọc', '≤ 4 Ω', 'Có biên bản đo', null, 'Mức thường yêu cầu');
  return out;
}
if (typeof module !== 'undefined') module.exports = {acCable, peSize, conduit, dcCable, batCable, elecRows, ELEC, METH, INS, TEMPS, IZ0, KG, KT, HDPE, CBS, SZ, RHO};

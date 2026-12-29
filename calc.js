// Phần tính toán. Không đụng tới giao diện, chạy được cả trong trình duyệt lẫn node.
// Đơn vị tiền: đồng. Giá trong mã này là giá bán tạm. Giá net và hệ số nằm ở file gia-net.js riêng, không đưa lên kho công khai.
'use strict';
if (typeof module !== 'undefined') Object.assign(globalThis, require('./dien.js'));
// PVout EVN 2026, kWh mỗi kWp theo tháng 1 đến 12 (lấy từ bộ tính đang chạy trên domisolar.com).
const PVOUT = {
  "Tuyên Quang": [49, 37, 52, 68, 108, 109, 120, 112, 107, 93, 80, 63],
  "Cao Bằng": [57, 54, 62, 77, 108, 115, 115, 114, 110, 98, 86, 69],
  "Lai Châu": [105, 107, 128, 134, 139, 104, 119, 117, 118, 111, 108, 101],
  "Lào Cai": [89, 92, 104, 111, 120, 113, 114, 108, 101, 92, 91, 88],
  "Thái Nguyên": [51, 36, 51, 65, 101, 102, 119, 105, 104, 91, 78, 60],
  "Điện Biên": [110, 112, 129, 133, 139, 112, 123, 118, 123, 117, 111, 104],
  "Lạng Sơn": [58, 42, 55, 68, 99, 103, 118, 103, 103, 91, 79, 63],
  "Sơn La": [106, 103, 117, 121, 126, 120, 125, 120, 119, 114, 108, 102],
  "Phú Thọ": [46, 39, 54, 69, 103, 109, 109, 108, 100, 88, 76, 55],
  "Bắc Ninh": [47, 35, 49, 63, 98, 100, 108, 102, 95, 89, 75, 55],
  "Quảng Ninh": [55, 43, 57, 69, 98, 102, 109, 105, 100, 95, 81, 63],
  "Hà Nội": [44, 33, 47, 63, 100, 105, 110, 104, 96, 85, 73, 52],
  "Hải Phòng": [47, 33, 47, 61, 97, 101, 106, 102, 92, 87, 74, 55],
  "Hưng Yên": [45, 31, 45, 62, 99, 106, 109, 103, 93, 84, 72, 52],
  "Ninh Bình": [53, 34, 49, 67, 109, 116, 120, 104, 98, 83, 74, 57],
  "Thanh Hóa": [64, 45, 61, 80, 123, 129, 132, 115, 107, 90, 82, 66],
  "Nghệ An": [104, 85, 100, 108, 116, 121, 112, 112, 114, 99, 99, 99],
  "Hà Tĩnh": [80, 62, 84, 118, 121, 133, 123, 120, 101, 77, 69, 64],
  "Quảng Trị": [87, 74, 92, 113, 125, 133, 114, 125, 103, 84, 84, 82],
  "Huế": [93, 83, 99, 116, 131, 135, 119, 135, 106, 89, 88, 84],
  "Đà Nẵng": [97, 86, 113, 131, 144, 139, 125, 139, 120, 95, 95, 86],
  "Quảng Ngãi": [119, 121, 138, 145, 145, 136, 125, 129, 115, 108, 107, 108],
  "Gia Lai": [120, 116, 138, 150, 143, 133, 119, 141, 119, 113, 106, 98],
  "Đắk Lắk": [109, 114, 145, 148, 149, 142, 133, 139, 126, 113, 99, 92],
  "Khánh Hòa": [111, 115, 146, 152, 155, 152, 145, 153, 135, 117, 100, 94],
  "Lâm Đồng": [139, 139, 161, 152, 142, 129, 118, 130, 115, 121, 117, 120],
  "Đồng Nai": [140, 139, 150, 146, 141, 127, 122, 120, 113, 121, 122, 129],
  "Tây Ninh": [113, 106, 123, 122, 130, 124, 115, 125, 105, 114, 110, 110],
  "TP. Hồ Chí Minh": [119, 110, 132, 126, 133, 120, 115, 123, 106, 116, 112, 114],
  "Đồng Tháp": [118, 111, 126, 127, 124, 112, 110, 118, 99, 106, 104, 107],
  "An Giang": [123, 113, 121, 123, 123, 108, 104, 111, 96, 106, 105, 112],
  "Vĩnh Long": [112, 111, 128, 124, 121, 109, 104, 112, 97, 100, 100, 103],
  "Cần Thơ": [111, 108, 121, 121, 118, 103, 99, 106, 94, 97, 97, 102],
  "Cà Mau": [109, 104, 117, 120, 119, 99, 96, 100, 90, 97, 95, 101],
};
const DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const TARIFF = {                       // chưa VAT, áp dụng từ 1/11/2026
  home: [[100, 1901], [200, 2289], [400, 2894], [700, 3456], [Infinity, 3844]],
  biz: {normal: 3089, low: 1880, peak: 5313},
  prod: {normal: 1966, low: 1274, peak: 3586},
};
// GIÁ BÁN TẠM, đồng. Dòng nào có giá net (trong gia-net.js hoặc người dùng nhập) thì dòng đó tính bằng giá net × hệ số.
const NORM = {
  pv: 3630, bt: 2740e3,                                 // tấm pin đ/Wp, pin lưu trữ đ/kWh
  fr_ton: 800e3, fr_ngoi: 1450e3, fr_bt: 1150e3, fr_khung: 700e3, steel: 250e3,  // phụ kiện lắp đ/tấm; khung sắt đ/m²
  steel_thap: 210e3, steel_cao: 380e3, steel_hai: 240e3, steel_nhom: 280e3, steel_doi: 330e3,      // các mẫu khung khác, đ/m², giá bán tạm
  dc: 21600, ac: 59000, pe: 77000, ct: 49500, tube: 36000, tray: 1500e3,        // đ/m, riêng máng và phụ kiện tính theo hệ
  db1: 3500e3, db3: 6000e3, prio: 2500e3, meas: 1300e3, batw: 450e3,
  earth: 1500e3, earthP: 62000, work: 2200e3, ship: 3700e3, stand: 800e3, other: 0,
  thang: 450e3, walk: 650e3,                            // thang leo và lối đi rửa pin, thép mạ kẽm sơn vàng, đ/m, giá bán tạm
  sellPrice: 845, sellCap: 50, sell: 0, upkeep: 1, degrade: 0.5, growth: 0, battYear: 12,
  vat: new Date().getFullYear() >= 2027 ? 10 : 8,
};
const INVT = {on1: 'Hòa lưới 1 pha', on3: 'Hòa lưới 3 pha', hyb1: 'Hybrid 1 pha', hyb3: 'Hybrid 3 pha'};
const INVK = {on1: [3.5e6, 1.5e6], on3: [8e6, .85e6], hyb1: [4.5e6, 2.7e6], hyb3: [20e6, 2.15e6]};
const invKey = (hybrid, phase) => (hybrid ? 'hyb' : 'on') + phase;
const invType = t => INVK[t] ? t : invKey(INVS[t].hy, INVS[t].ph);
const invPrice = (t, kw) => Math.round((INVK[invType(t)][0] + INVK[invType(t)][1] * kw) / 1e5) * 1e5;
// B là sổ giá: {H: hệ số theo nhóm hoặc theo dòng, H0: hệ số gốc lúc chưa sửa, G: {mã dòng: {k: giá net, j: hệ số riêng, div, from}}}.
// Dòng chưa có giá net thì suy ngược từ giá bán tạm: giá net = giá bán ÷ hệ số. m quy đổi từ đơn vị trong sổ ra đơn vị của dòng.
function priceOf(B, gid, id, g, sell, m = 1) {
  const b = B?.G?.[gid], j = b?.j ?? B?.H?.[id] ?? B?.H?.[g] ?? 1, j0 = B?.H0?.[id] ?? B?.H0?.[g] ?? j, k = b?.k != null ? Math.round(b.k / (b.div ?? 1) * m) : Math.round(r100(sell) / j0);
  return {j, k, price: Math.round(+(j * k).toPrecision(14)), from: b?.from ?? '', own: !!b?.own, net: b?.k != null};
}
const pvPrice = (B, N, p) => priceOf(B, 'pv_' + p.key, 'pv', 'panel', N.pv * p.w, p.w);
const btPrice = (B, N, key) => priceOf(B, 'bess_' + key, 'bess', 'bess', N.bt * BESS[key].kwh, BESS[key].kwh);
const ivPrice = (B, fam, kw) => priceOf(B, `inv_${fam}_${kw}`, 'inv', 'inv', invPrice(fam, kw));
// Mốc thị trường: triệu cố định + triệu mỗi kWp, rút từ các gói đang bán công khai. Chỉ để đối chiếu, không dùng tính giá.
const MARKET = {1: [27.8, 7.7], 3: [35.5, 8.1], biz: [38.6, 9.13], prod: [174.6, 8.34], batt: [4, 5]};
const ROOFS = {
  ton: {name: 'Mái tôn, dốc', use: 0.85, pitch: 10},
  ngoi: {name: 'Mái ngói', use: 0.70, pitch: 28},
  bt: {name: 'Mái bê tông, bằng', use: 0.65, pitch: 0},
  khung: {name: 'Khung thép trên sân thượng', use: 0.75, pitch: 10},
};
// Mẫu khung đỡ tấm pin. Bỏ trống là tự chọn theo chiều cao chân. bt: chỉ dùng cho mái bằng có dãy khung. al: khung nhôm.
// leg, low: chỗ thấp nhất khi mới chọn, trên khung thép và trên mái bằng. tl: độ dốc khi mái bằng chưa có khung.
const FRAMES = {
  thap: {n: 'Áp mái thấp', ten: 'Khung thép hộp áp mái thấp', t: 'Chân ngắn, ít cản gió', leg: .3, low: .15, tl: 5},
  mot: {n: 'Một dốc', ten: 'Khung thép hộp mạ kẽm, gia công hàn lắp', t: 'Chân trước thấp, chân sau cao', leg: .6, low: .3, tl: 10},
  hai: {n: 'Hai dốc', ten: 'Khung thép hộp hai dốc', t: 'Hai dãy tựa lưng, nhìn hai hướng', bt: 1, low: .2, tl: 10},
  cao: {n: 'Khung cao', ten: 'Khung thép hộp cao, đi lại bên dưới', t: 'Kèo hai lớp, đi lại được bên dưới', leg: 2.4, low: 2.4, tl: 10},
  nhom: {n: 'Tam giác nhôm', ten: 'Khung tam giác nhôm', t: 'Nhẹ, lắp nhanh, khoan neo xuống sàn', bt: 1, al: 1, low: .1, tl: 10},
  doi: {n: 'Đối trọng', ten: 'Khung nhôm đối trọng, không khoan sàn', t: 'Đè khối bê tông, giữ lớp chống thấm', bt: 1, al: 1, low: .1, tl: 10},
};
const frKey = k => FRAMES[k] && k !== 'mot' ? 'steel_' + k : 'steel';
// DANH MỤC SẢN PHẨM. Kích thước, điện áp lấy theo số hãng và nhà phân phối công bố (tra tháng 12/2026). Số nào chưa thấy thì để trống.
// Tấm pin: w công suất Wp, a × b dài × rộng (m), voc điện áp hở mạch ở STC (V), isc, imp, vmp, kg, eff hiệu suất %. est: điện áp chưa thấy trong tài liệu hãng.
const PV = (key, brand, model, w, a, b, voc, o) => [key, {key, name: `${brand} ${w} Wp`, brand, model, w, a, b, voc, eff: +(w / a / b / 10).toFixed(1), ...o}];
const PANELS = Object.fromEntries([
  PV('ja640', 'JA Solar', 'JAM72D42-640/LB', 640, 2.465, 1.134, 52.87, {vmp: 44.29, isc: 15.31, imp: 14.45, kg: 34.6, eff: 22.9}),
  PV('ja640s', 'JA Solar', 'JAM66D45-640/LB', 640, 2.382, 1.134, 49.39, {isc: 16.24, imp: 15.48, kg: 33.1, name: 'JA Solar 640 Wp bản ngắn'}),
  PV('ja650', 'JA Solar', 'JAM66D50-650/GB', 650, 2.382, 1.134, 49.8, {est: 1, kg: 32.8, eff: 24.1}),
  PV('lg640', 'LONGi', 'LR7-72HVH-640M', 640, 2.382, 1.134, 53.7), PV('lg650', 'LONGi', 'LR7-72HVH-650M', 650, 2.382, 1.134, 53.9), PV('lg655', 'LONGi', 'LR7-72HVH-655M', 655, 2.382, 1.134, 54),
  PV('ae630', 'AE Solar', 'AE630CMER-132BDS', 630, 2.383, 1.133, 50.2, {vmp: 42, isc: 16.09, imp: 15, kg: 33.7, eff: 23.34}),
  PV('jk640', 'Jinko', 'JKM640N-66HL4M-BDV', 640, 2.382, 1.134, 49.88), PV('jk650', 'Jinko', 'JKM650N-66HL4M-BDV', 650, 2.382, 1.134, 50.28),
]);
// Inverter theo dòng: ph số pha, hy có cổng pin, v điện áp DC cao nhất (V), ns số chuỗi cắm được, w3 rộng × cao × sâu (m), kg, ip, eff, bh năm bảo hành, m(kW) ra tên model.
// Ô nào đổi theo công suất thì là hàm của kW.
const at = (x, k) => typeof x === 'function' ? x(k) : x;
const INVS = {
  solis_hy1: {brand: 'Solis', name: 'Solis S6 1 pha', ph: 1, hy: 1, kw: [3, 5, 6, 8, 10, 12, 14, 16, 18], v: k => k > 10 ? 550 : 500, ns: k => k > 10 ? 6 : k > 6 ? 4 : 2, w3: k => k > 10 ? [.459, .845, .313] : [.335, .56, .253], kg: k => k === 6 ? 23 : k === 12 ? 55.5 : null, eff: k => k === 6 ? 96.2 : null, ip: 'IP66', bh: 5, m: k => k > 10 ? `S6-EH1P${k}K03-NV-YD-L` : `S6-EH1P${k}K-L-${k === 3 ? 'PRO' : 'PLUS'}`},
  solis_hy3: {brand: 'Solis', name: 'Solis S6 3 pha, pin áp thấp', ph: 3, hy: 1, kw: [8, 10, 12, 15, 18], ns: k => k > 10 ? 4 : 3, w3: [.43, .66, .305], bh: 5, m: k => `S6-EH3P${k}K02-NV-YD-L`},
  solis_hv3: {brand: 'Solis', name: 'Solis S6 3 pha, pin áp cao', ph: 3, hy: 1, hv: 1, kw: [6, 10, 15, 20, 30, 40, 50], ns: k => k > 30 ? 8 : k > 20 ? 6 : k > 10 ? 4 : 2, w3: k => k > 20 ? [.7, .6, .36] : [.6, .5, .23], dim0: 1, bh: 5, m: k => `S6-EH3P${k}K${k < 15 ? '2' : ''}-H`},
  solis_on1: {brand: 'Solis', name: 'Solis bám tải 1 pha', ph: 1, kw: [3, 5, 6, 8, 10], v: 550, ns: k => k === 3 ? 1 : k === 10 ? 3 : 2, w3: k => k > 6 ? [.333, .543, .164] : [.31, .543, .16], dim0: 1, bh: 5, m: k => k === 10 ? 'S5-GR1P10K' : k === 8 ? 'S6-GR1P8K2' : `S6-GR1P${k}K-${k === 3 ? 'M' : 'S'}`},
  solis_on3: {brand: 'Solis', name: 'Solis bám tải 3 pha', ph: 3, kw: [5, 10, 15, 20, 25, 30, 40, 50, 60, 110, 125, 150], v: 1100, ns: k => k > 125 ? 21 : k > 60 ? 20 : k > 50 ? 12 : k > 30 ? 8 : k > 20 ? 6 : k > 10 ? 4 : 2, w3: k => k > 60 ? [1.05, .567, .345] : k > 20 ? [.647, .629, .252] : [.31, .563, .219], dim0: k => k > 20, bh: 5, m: k => ({60: 'S6-GC3P60K05-NV-ND', 125: 'S6-GC125K', 150: 'S6-GC3P150K07-NV-ND'})[k] ?? (k > 20 ? `S5-GC${k}K` : `S5-GR3P${k}K`)},
  hw_hy1: {brand: 'Huawei', name: 'Huawei 1 pha', ph: 1, hy: 1, hv: 1, kw: [5, 6, 8, 10], v: 600, w3: [.425, .3765, .15], m: k => `SUN2000-${k}K-${k < 8 ? 'LB0' : 'LC0'}`},
  hw_hy3: {brand: 'Huawei', name: 'Huawei 3 pha', ph: 3, hy: 1, hv: 1, kw: [8, 10, 12, 15, 20, 25], v: 1100, w3: [.546, .46, .228], m: k => `SUN2000-${k}K-${k < 15 ? 'MAP0' : 'MB0'}`},
  hw_on1: {brand: 'Huawei', name: 'Huawei L1', ph: 1, kw: [3, 5, 6], v: 600, ns: 2, w3: [.365, .375, .156], m: k => `SUN2000-${k}KTL-L1`},
  hw_on3: {brand: 'Huawei', name: 'Huawei bám tải 3 pha', ph: 3, kw: [100, 150], v: 1100, ns: k => k > 100 ? 21 : 20, w3: [1.035, .7, .365], dim0: k => k > 100, m: k => k > 100 ? 'SUN2000-150K-MG0' : 'SUN2000-100KTL-M2'},
  sg_hy1: {brand: 'Sungrow', name: 'Sungrow MG-RL', ph: 1, hy: 1, kw: [5, 6], v: 500, ns: 2, w3: [.532, .34, .208], kg: 18, bh: 5, m: k => `MG${k}RL`},
  sg_on1: {brand: 'Sungrow', name: 'Sungrow RS', ph: 1, kw: [8, 10], v: 600, w3: [.49, .34, .17], m: k => `SG${k}${k < 10 ? '.0' : ''}RS`},
  sg_on3: {brand: 'Sungrow', name: 'Sungrow RT', ph: 3, kw: [5, 6, 8, 10, 12, 15, 20], v: 1100, w3: [.37, .48, .195], m: k => `SG${k}${k < 10 ? '.0' : ''}RT`},
  aux_hy1: {brand: 'Auxsol', name: 'Auxsol 1 pha', ph: 1, hy: 1, kw: [6, 8, 10], w3: [.35, .56, .237], bh: 10, m: k => `ASG-${k}SL-ZL`},
  aux_hy3: {brand: 'Auxsol', name: 'Auxsol 3 pha, pin áp thấp', ph: 3, hy: 1, kw: [10, 12, 15], w3: [.38, .625, .27], bh: 10, m: k => `ASG-${k}TL-ZL`},
  aux_on1: {brand: 'Auxsol', name: 'Auxsol bám tải 1 pha', ph: 1, kw: [5, 6, 10], ns: 2, w3: [.33, .4, .16], dim0: 1, ip: 'IP66', bh: 10, m: k => `ASN-${k}SL${k < 10 ? '-Plus' : ''}`},
  aux_on3: {brand: 'Auxsol', name: 'Auxsol bám tải 3 pha', ph: 3, kw: [10, 20, 25, 30, 40, 50, 75, 80, 110], w3: k => k > 40 ? [.85, .6, .3] : [.5, .45, .2], dim0: 1, ip: 'IP66', bh: 10, m: k => ({10: 'ASN-10TL-G2', 30: 'ASN-30TL-G2', 50: 'ASN-50TL-G2', 75: 'ASN-75TL-G2', 80: 'ASN-80TL-G2', 110: 'ASN-110TL-PLUS'})[k] ?? `ASN-${k}TL`},
  deye_hy1: {brand: 'Deye', name: 'Deye SG05LP1', ph: 1, hy: 1, kw: [5, 6], ns: 2, w3: [.33, .58, .232], m: k => `SUN-${k}K-SG05LP1-EU`},
  deye_hy3: {brand: 'Deye', name: 'Deye SG04LP3', ph: 3, hy: 1, kw: [5, 6, 8, 10, 12], v: 800, w3: [.422, .658, .254], m: k => `SUN-${k}K-SG04LP3-EU`},
  // Fox ESS: tên máy, công suất, IP theo bảng giá nhà phân phối 06/2026. Kích thước là hình minh họa. kit: máy liền pin, mỗi máy kèm đúng một bộ pin đó.
  fox_on1: {brand: 'Fox ESS', name: 'Fox ESS F, G bám tải 1 pha', ph: 1, kw: [6, 8, 10.5], w3: [.36, .42, .17], dim0: 1, bh: 10, m: k => k === 6 ? 'F6000-G3' : `G${k}`},
  fox_on3: {brand: 'Fox ESS', name: 'Fox ESS T, V, R bám tải 3 pha', ph: 3, kw: [15, 20, 25, 30, 40, 50, 60, 75, 80, 100, 110, 125, 136], w3: k => k > 60 ? [1.05, .65, .35] : k > 25 ? [.65, .55, .26] : [.45, .5, .2], dim0: 1, bh: 10, m: k => k > 60 ? `R${k}-G2` : k > 25 ? `V${k}` : `T${k}-M`},
  fox_hy1: {brand: 'Fox ESS', name: 'Fox ESS KH 1 pha', ph: 1, hy: 1, hv: 1, kw: [8, 10.5], w3: [.45, .53, .2], dim0: 1, ip: 'IP65', bh: 10, m: k => `KH-${k}`},
  fox_hy3: {brand: 'Fox ESS', name: 'Fox ESS P3 3 pha', ph: 3, hy: 1, hv: 1, kw: [10, 12, 15, 20, 25, 30, 50, 80, 125], w3: k => k > 30 ? [1, .7, .35] : k > 15 ? [.6, .56, .225] : [.6, .45, .226], dim0: 1, ip: k => k > 30 ? null : k > 15 ? 'IP66' : 'IP65', bh: 10, m: k => k > 30 ? `P3-${k}-Plus` : k > 15 ? `P3-Pro-${k}` : `P3-${k}.0-Smart`},
  fox_p1: {brand: 'Fox ESS', name: 'Fox ESS P100 liền pin 10 kWh', ph: 1, hy: 1, hv: 1, kit: 'fox_p10', kw: [6, 8, 10], w3: [.6, .5, .25], dim0: 1, ip: 'IP66', bh: 10, m: k => `P100 ${k}K + 10KWh`},
};
const autoFam = (hybrid, phase) => `solis_${hybrid ? 'hy' : 'on'}${phase}`;
// Pin lưu trữ: kwh mỗi bộ, w3 rộng × cao × sâu (m), hv là pin điện áp cao, cyc số chu kỳ. dim0: kích thước là hình minh họa, chưa có số hãng.
const BESS = {
  ew5: {brand: 'Easyway', name: 'Easyway UNIV5200', kwh: 5.22, w3: [.45, .5, .16], dim0: 1, kg: 41, ip: 'IP20', cyc: 8000, bh: 10}, ew7: {brand: 'Easyway', name: 'Easyway UNIV7600W', kwh: 7.68, w3: [.45, .65, .18], dim0: 1, kg: 62, ip: 'IP20', cyc: 8000, bh: 10},
  ew10: {brand: 'Easyway', name: 'Easyway UNIV-10.5kWh WP', kwh: 10.55, w3: [.5, .8, .2], dim0: 1, kg: 82, ip: 'IP65', cyc: 8000, bh: 10}, ew16: {brand: 'Easyway', name: 'Easyway UNIV-16kWh WP', kwh: 16.08, w3: [.48, .86, .25], dim0: 1, kg: 120, ip: 'IP65', cyc: 8000, bh: 10},
  dy_pl: {brand: 'Dyness', name: 'Dyness PowerBrick PLUS', kwh: 16, w3: [.435, .857, .233], dim0: 1, kg: 116, ip: 'IP65', cyc: 8000, bh: 7}, dy_sc: {brand: 'Dyness', name: 'Dyness PowerBrick SC', kwh: 16, w3: [.435, .857, .233], dim0: 1, kg: 116, ip: 'IP20', cyc: 8000, bh: 7}, dy_pb: {brand: 'Dyness', name: 'Dyness PowerBrick', kwh: 14.336, w3: [.435, .857, .233], kg: 114, ip: 'IP20', cyc: 8000, bh: 10},
  aux16: {brand: 'Auxsol', name: 'Auxsol ABL02-16L65', kwh: 16.07, w3: [.48, .862, .246], kg: 120, ip: 'IP65', cyc: 8000, bh: 10}, so16: {brand: 'Solis', name: 'Solis IntelliHome-16kWh-OD', kwh: 16, w3: [.47, 1.075, .175], kg: 122, ip: 'IP66', cyc: 6000, bh: 10}, de_f16: {brand: 'Deye', name: 'Deye SE-F16', kwh: 16, w3: [.4, .708, .233]},
  hw_7: {brand: 'Huawei', name: 'Huawei LUNA2000-7-S1', kwh: 6.9, hv: 1, w3: [.59, .4, .255], dim0: 1}, hw_14: {brand: 'Huawei', name: 'Huawei LUNA2000-14-S1', kwh: 13.8, hv: 1, w3: [.59, .77, .255], dim0: 1}, hw_21: {brand: 'Huawei', name: 'Huawei LUNA2000-21-S1', kwh: 20.7, hv: 1, w3: [.59, 1.14, .255], dim0: 1},
  dy_t7: {brand: 'Dyness', name: 'Dyness Tower T7', kwh: 7.1, hv: 1, w3: [.504, .6, .38], dim0: 1, kg: 105, ip: 'IP54', cyc: 6000, bh: 10}, dy_t10: {brand: 'Dyness', name: 'Dyness Tower T10', kwh: 10.66, hv: 1, w3: [.504, .78, .38], dim0: 1, kg: 146, ip: 'IP54', cyc: 6000, bh: 10}, dy_t14: {brand: 'Dyness', name: 'Dyness Tower T14', kwh: 14.33, hv: 1, w3: [.504, .95, .38], dim0: 1, kg: 187, ip: 'IP54', cyc: 6000, bh: 10},
  dy_t17: {brand: 'Dyness', name: 'Dyness Tower T17', kwh: 17.76, hv: 1, w3: [.504, 1.12, .38], dim0: 1, ip: 'IP54', cyc: 6000, bh: 10}, dy_t21: {brand: 'Dyness', name: 'Dyness Tower T21', kwh: 21.31, hv: 1, w3: [.504, 1.3, .38], dim0: 1, kg: 228, ip: 'IP54', cyc: 6000, bh: 10},
  fox_e6: {brand: 'Fox ESS', name: 'Fox ESS EP6', kwh: 5.74, hv: 1, w3: [.38, .64, .185], dim0: 1, ip: 'IP65', bh: 5}, fox_e12: {brand: 'Fox ESS', name: 'Fox ESS EP12', kwh: 11.52, hv: 1, w3: [.6, .85, .2], dim0: 1, ip: 'IP65', bh: 5},
  fox_c14: {brand: 'Fox ESS', name: 'Fox ESS CQ7, 2 khối', kwh: 14.04, hv: 1, w3: [.66, .6, .36], dim0: 1, ip: 'IP65', bh: 5}, fox_c21: {brand: 'Fox ESS', name: 'Fox ESS CQ7, 3 khối', kwh: 21.06, hv: 1, w3: [.66, .8, .36], dim0: 1, ip: 'IP65', bh: 5}, fox_c28: {brand: 'Fox ESS', name: 'Fox ESS CQ7, 4 khối', kwh: 28.08, hv: 1, w3: [.66, 1, .36], dim0: 1, ip: 'IP65', bh: 5},
  fox_c64: {brand: 'Fox ESS', name: 'Fox ESS CQ16, 4 khối', kwh: 64.28, hv: 1, w3: [.8, 1.5, .6], dim0: 1, ip: 'IP20', bh: 5}, fox_p10: {brand: 'Fox ESS', name: 'Pin 10 kWh liền máy Fox ESS P100', kwh: 10, hv: 1, kit: 'fox_p1', w3: [.6, .8, .25], dim0: 1, ip: 'IP66', bh: 5},
};
// Chưa chọn hãng pin thì lấy bộ có thật gần dung lượng cần nhất. Inverter áp cao chỉ ghép pin áp cao.
function autoBess(want, fam) {
  const L = fam?.kit ? [fam.kit] : fam?.hv && fam.brand === 'Fox ESS' ? ['fox_e6', 'fox_e12', 'fox_c14', 'fox_c21', 'fox_c28', 'fox_c64'] : !fam?.hv ? ['ew5', 'ew7', 'ew10', 'dy_pl'] : fam.brand === 'Huawei' ? ['hw_7', 'hw_14', 'hw_21'] : ['dy_t7', 'dy_t10', 'dy_t14', 'dy_t17', 'dy_t21']; let b = null;
  for (const k of L) { const n = Math.max(1, Math.round(want / BESS[k].kwh)), cost = Math.abs(n * BESS[k].kwh - want) + (n - 1) * 1.5; if (!b || cost < b.cost) b = {k, cost}; }
  return b.k;
}
const YEARS = 20, USABLE = 0.9, EFF = 0.9, WEATHER = [0.5, 1, 1.5];
const SUN = Array.from({length: 12}, (_, i) => Math.sin(Math.PI * (i + 0.5) / 12)), SUNSUM = SUN.reduce((a, b) => a + b);
// Điện dùng ngoài giờ nắng: cao điểm 17h30-22h30 (trừ Chủ nhật), thấp điểm 0h-6h.
const NIGHT = {peak: 0.6 * 6 / 7, normal: 0.15 + 0.6 / 7, low: 0.25};

function homeBill(kwh, vat) {
  let from = 0, t = 0;
  for (const [to, p] of TARIFF.home) { if (kwh <= from) break; t += (Math.min(kwh, to) - from) * p; from = to; }
  return t * (1 + vat / 100);
}
const touAvg = (type, day) => { const p = TARIFF[type], n = 1 - day / 100;
  return day / 100 * p.normal + n * (NIGHT.peak * p.peak + NIGHT.normal * p.normal + NIGHT.low * p.low); };
const billOf = (type, kwh, day, vat) => type === 'home' ? homeBill(kwh, vat) : kwh * touAvg(type, day) * (1 + vat / 100);
function kwhOf(type, money, day, vat) {
  if (type !== 'home') return money / (touAvg(type, day) * (1 + vat / 100));
  let left = money / (1 + vat / 100), from = 0;
  for (const [to, p] of TARIFF.home) { if (left <= (to - from) * p) return from + left / p; left -= (to - from) * p; from = to; }
}

// Khoảng giá thị trường của gói cùng cỡ [thấp, cao], chỉ để so sánh. Hệ không pin: một con số.
function market(type, phase, kwp, batt = 0) {
  if (!kwp) return [0, 0];
  const f = ([a, b]) => a + b * kwp, biz = f(MARKET.biz), m = type === 'home' ? f(MARKET[phase]) : Math.max(f(MARKET[3]), type === 'prod' ? Math.min(biz, f(MARKET.prod)) : biz);
  return MARKET.batt.map(x => 1e6 * (m + batt * x));
}

// Một năm vận hành, tính từng tháng. o: {type, kwh, day, pv[12], batt, N}
function year(o, kwp) {
  const N = o.N, vat = 1 + N.vat / 100, months = [];
  let T = {gen: 0, direct: 0, fromBatt: 0, spare: 0, sold: 0, saving: 0, income: 0};
  const bill = billOf(o.type, o.kwh, o.day, N.vat);
  for (let m = 0; m < 12; m++) {
    const d = DAYS[m], load = o.kwh / d, hour = load * o.day / 100 / 12, night = load * (1 - o.day / 100), gen = kwp * o.pv[m] / d;
    let dir = 0, bat = 0, sp = 0;
    for (const w of WEATHER) {
      const g = gen * w, u = SUN.reduce((s, x) => s + Math.min(g * x / SUNSUM, hour), 0);
      const c = Math.min(g - u, o.batt * USABLE, night / EFF);
      dir += u; bat += c * EFF; sp += g - u - c;
    }
    dir *= d / 3; bat *= d / 3; sp *= d / 3;
    let saving;
    if (o.type === 'home') saving = bill - homeBill(Math.max(0, o.kwh - dir - bat), N.vat);
    else {
      const p = TARIFF[o.type]; let left = bat; saving = dir * p.normal;
      for (const k of ['peak', 'normal', 'low']) { const u = Math.min(left, night * d * NIGHT[k]); saving += u * p[k]; left -= u; }
      saving *= vat;
    }
    const total = kwp * o.pv[m], sold = N.sell ? Math.min(sp, total * N.sellCap / 100) : 0;
    const r = {gen: total, direct: dir, fromBatt: bat, spare: sp, sold, saving, income: sold * N.sellPrice};
    months.push({...r, before: bill, after: Math.max(0, bill - saving)});
    for (const k in T) T[k] += r[k];
  }
  return {...T, used: T.direct + T.fromBatt, months, bill};
}

const battCost = o => o.batt && o.bess ? battUnits(o) * btPrice(o.B, o.N, o.bess.key).price : 0;
function cash(o, r, cost) {
  const N = o.N, flow = [-cost], rows = [];
  let payback = null;
  for (let y = 1; y <= YEARS; y++) {
    const k = (1 - N.degrade / 100) ** (y - 1), g = (1 + N.growth / 100) ** (y - 1);
    const save = r.saving * k * g, income = r.income * k, up = N.upkeep / 100 * cost;
    const swap = o.batt && N.battYear === y ? battCost(o) : 0;
    const net = save + income - up - swap, before = flow[y - 1], after = before + net;
    if (payback === null && before < 0 && after >= 0) payback = y - 1 + -before / net;
    flow.push(after); rows.push({y, gen: r.gen * k, save, income, up, swap, net, after});
  }
  return {flow, rows, payback, irr: irr([-cost, ...rows.map(x => x.net)])};
}
function irr(v) {
  const f = i => v.reduce((s, x, n) => s + x / (1 + i) ** n, 0);
  let a = -0.5, b = 3; if (!(f(a) > 0) || f(b) > 0) return null;
  for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if (f(m) > 0) a = m; else b = m; }
  return a;
}
// Số pha do người dùng chọn. Chưa chọn thì nhà ở là 1 pha, còn lại 3 pha.
const phaseOf = (type, pick) => pick && pick !== 'auto' ? +pick : type === 'home' ? 1 : 3;

const STD = 15;                         // tab Dự toán: mỗi tuyến dây 15 m
// Tab 1. Công suất = điện dùng một năm × mức phủ ÷ sản lượng mỗi kWp. cap: số tấm mái đặt được sau khi chừa mép, tính y như tab Thiết kế.
function estimate(o, n) {
  const kw = o.panel.w / 1000, y1 = o.pv.reduce((a, b) => a + b), phase = phaseOf(o.type, o.phase); o = {...o, phase};
  const raw = o.kwh > 0 ? Math.max(1, Math.round(o.kwh * 12 * o.cover / 100 / y1 / kw)) : 0, suggested = evenN(raw, strMax(o.panel, phase));
  const own = o.cnt ? o.cnt.n : o.strs?.length ? o.strs.reduce((t, q) => t + q.r * q.c, 0) : 0, ownM = o.cnt ? Math.max(1, o.cnt.m) : o.strs?.length, panels = own || (n != null ? Math.max(2, Math.ceil(n / 2) * 2) : suggested), kwp = panels * kw, g = gear(o, kwp, panels, own ? ownM : 1); o = {...o, batt: g.batt, bess: g.bess};
  const perStr = strMax(o.panel, phase, g.vmax), strings = own ? ownM : splitStr(panels, perStr, g.units, g.maxStr).m;
  const b = panels ? bom({...o, ...g, n: panels, kwp, phase, strings, dPV: STD, dGrid: STD, dBack: STD, dCT: STD, pe: true, steel: undefined, ...(o.zs ? {mix: zoneMix(o, panels)} : {})}) : {total: 0, quote: [], items: []};
  const cost = b.total, r = year(o, kwp), cap = o.zs ? zoneCap(o) : o.area ? roofCap(o.len, o.area / o.faces / o.len, o.panel, o.roofT, o.dir, o.edge, o.faces, o.obs, frOf(o)) : Infinity;
  return {suggested, panels, n: panels, kwp, phase, cost, y1, strings, bn: b.bn, ...g, ac: g.kw * g.units, quote: b.quote, items: b.items, cap, need: panels * o.panel.a * o.panel.b / ROOFS[o.roofT].use, ...r, ...cash(o, r, cost)};
}
// Nhà kết hợp: tổng số tấm đặt được, và chia thử n tấm theo từng loại mái để ước phụ kiện.
const zoneCaps = o => { const F = zRoofs({...o, edge: o.edge ?? EDGE}), C = {F, obs: o.obs}; return {F, caps: F.map(q => capOn(C, q.k))}; };
const zoneCap = o => { const {F, caps} = zoneCaps(o); return o.zs.reduce((t, z, b) => t + Math.min(z.max || Infinity, F.filter(q => q.b === b).reduce((a, q) => a + caps[q.k], 0)), 0); };
const FRAMED = 'Mái bằng có khung nghiêng', mixOf = (F, on) => { const by = {}, st = {}; let fr, real; F.forEach(q => { if (on[q.k]) { const t = mtOf(q); by[t] = (by[t] ?? 0) + on[q.k]; if (t === 'khung') st[q.fr ?? ''] = (st[q.fr ?? ''] ?? 0) + on[q.k]; if (t !== q.roofT) fr = 1; else if (t === 'khung') real = 1; } }); return Object.keys(ROOFS).filter(t => by[t]).map(t => ({t, n: by[t], ...(t === 'khung' && {st}), ...(fr && t === 'khung' ? {nm: (real ? ROOFS.khung.name + ', ' : '') + FRAMED} : {})})); };
const zoneMix = (o, n) => { const {F, caps} = zoneCaps(o), m = mixOf(F, zShare(F, caps, n)), left = n - m.reduce((t, q) => t + q.n, 0); if (m.length) m[0].n += left; return m.length ? m : [{t: o.zs[0].roofT, n}]; };
// Pin lưu trữ nên lắp bao nhiêu: đủ chứa phần điện dư ban ngày mà ban đêm còn dùng hết, chia cho phần dùng được của pin.
function battAdvice(o, kwp) {
  const r = year({...o, batt: 0}, kwp), spare = r.spare / 365, night = o.kwh * 12 / 365 * (1 - o.day / 100), need = Math.min(spare, night) / USABLE;
  const packs = [5.22, 7.68, 10.55, 16, 21.1, 32], fit = packs.filter(x => x <= need * 1.15), size = need < 3.5 ? 0 : need > 40 ? Math.floor(need * 1.1 / 16) * 16 : fit[fit.length - 1] ?? packs[0];
  return {spare, night, need, size, short: spare < night ? 'spare' : 'night'};
}

// ---------- Tab 3: thiết kế theo điều kiện thật ----------
const EDGE = .3, GAP = 0.02;              // EDGE: chừa mép mái mặc định, m. Sửa được ở tab Thiết kế.
// Khung nghiêng trên mái bằng: tấm xếp thành từng dãy có khung riêng, mỗi dãy ra hàng × rb tấm (rb bỏ trống là chạy hết chiều dài mái).
// Chỗ đứng của tấm trên mái là hình chiếu bằng, nên chiều theo dốc ngắn lại theo ct = cos(độ dốc khung). rg, cg: lối giữa hai dãy, đủ để không che nắng nhau.
const TILT = 10, LOW = .3, TILTMAX = 35, legOf = (t, v) => Math.min(6, Math.max(.1, v ?? (t === 'bt' ? LOW : LEG))), tiltOf = v => Math.min(TILTMAX, Math.max(0, v || 0));
const frOf = o => o.roofT === 'bt' && o.tilt > 0 ? {tl: tiltOf(o.tilt), low: legOf('bt', o.leg), ra: Math.max(1, Math.round(o.ra || 1)), rb: Math.max(0, Math.round(o.rb || 0)), ...(o.fr === 'hai' && {st: 'hai'})} : null;
const mtOf = q => q.roofT === 'bt' && (q.f?.tl || q.tilt > 0) ? 'khung' : q.roofT;          // cách gá tấm: mái bằng có khung nghiêng thì gá như khung thép
const RIDGE = .12;               // khung hai dốc: khe trên đỉnh giữa hai dãy tựa lưng
const rackW = (f, c) => f.rb ? colU(f, c - 1) + f.w : c * f.w + (c - 1) * GAP;               // bề ngang của c cột
const colU = (f, c) => c * (f.w + GAP) + (f.rb ? Math.floor(c / f.rb) * (f.cg - GAP) : 0), rowG = (f, r) => f.st === 'hai' ? r * GAP + Math.ceil(Math.floor(r / f.ra) / 2) * (RIDGE - GAP) + Math.floor(Math.floor(r / f.ra) / 2) * (f.rg - GAP) : f.ct ? r * GAP + Math.floor(r / f.ra) * (f.rg - GAP) : r * f.rg;      // chỗ của cột c, phần khe trước hàng r
function fitRack(L, s, w, h0, dir, edge, fr) {
  const t = fr.tl * Math.PI / 180, ct = Math.cos(t), rise = (fr.ra * h0 + (fr.ra - 1) * GAP) * Math.sin(t), f = {dir, w, h: h0 * ct, rg: +Math.max(.5, Math.ceil(rise * 24 - 1e-6) / 20).toFixed(2), ct, tl: fr.tl, low: fr.low, ra: fr.ra, rb: fr.rb, cg: .5, cols: 0, rows: 0, ...(fr.st && {st: fr.st})}; if (f.st) f.rg = .5;
  while (colU(f, f.cols) + w <= L - 2 * edge + 1e-9) f.cols++; while ((f.rows + 1) * f.h + rowG(f, f.rows) <= s - 2 * edge + 1e-9) f.rows++; f.max = f.cols * f.rows; return f;
}
// Các dãy trên một mặt mái: tấm nào sát nhau và thẳng hàng thì chung một khung. Kéo một cụm ra riêng thì cụm đó thành một dãy.
function racksOf(l) {
  const P = l.map((_, i) => i), top = i => { while (P[i] !== i) i = P[i] = P[P[i]]; return i; }, grid = new Map(), e = .06, touch = (a, b) => { const x = Math.max(a.u, b.u) - Math.min(a.u + a.w, b.u + b.w), y = Math.max(a.v, b.v) - Math.min(a.v + a.h, b.v + b.h); return x <= e && y < -.05 && (Math.abs(a.v - b.v) < e || Math.abs(a.v + a.h - b.v - b.h) < e) || y <= e && x < -.05; }, by = {};
  l.forEach((q, i) => { for (let a = Math.floor((q.u - e) / 3); a <= Math.floor((q.u + q.w + e) / 3); a++) for (let b = Math.floor((q.v - e) / 3); b <= Math.floor((q.v + q.h + e) / 3); b++) { const k = a + ',' + b, c = grid.get(k); if (!c) { grid.set(k, [i]); continue; } for (const j of c) if (touch(q, l[j])) P[top(i)] = top(j); c.push(i); } });
  l.forEach((q, i) => { const k = by[top(i)] ??= {ids: [], pv: [], u0: 1e9, u1: -1e9, v0: 1e9, v1: -1e9}; k.ids.push(i); k.pv.push(q); k.u0 = Math.min(k.u0, q.u); k.u1 = Math.max(k.u1, q.u + q.w); k.v0 = Math.min(k.v0, q.v); k.v1 = Math.max(k.v1, q.v + q.h); });
  return Object.values(by);
}
// Khung hai dốc: dãy nằm sát ngay sau một dãy khác thì quay lưng lại, dốc về phía kia.
function flipRacks(L, st) { if (st === 'hai') for (const k of [...L].sort((a, b) => a.v0 - b.v0)) k.s = L.some(j => j !== k && j.s === 1 && k.v0 - j.v1 > -.02 && k.v0 - j.v1 < .3 && Math.min(j.u1, k.u1) - Math.max(j.u0, k.u0) > .3) ? -1 : 1; return L; }
function fitFace(L, s, p, roofT, dir, edge = EDGE, fr = null) {
  const rg = roofT === 'bt' ? 0.4 : GAP, best = [];
  for (const d of dir === 'auto' ? ['doc', 'ngang'] : [dir === 'ngang' ? 'ngang' : 'doc']) {   // doc: chiều dài tấm chạy theo độ dốc mái
    const [w, h] = d === 'doc' ? [p.b, p.a] : [p.a, p.b];
    if (fr) { best.push(fitRack(L, s, w, h, d, edge, fr)); continue; }
    const cols = Math.max(0, Math.floor((L - 2 * edge + GAP) / (w + GAP) + 1e-9)), rows = Math.max(0, Math.floor((s - 2 * edge + rg) / (h + rg) + 1e-9));
    best.push({dir: d, w, h, rg, cols, rows, max: cols * rows});
  }
  return best.sort((a, b) => b.max - a.max)[0];
}
// Chia k tấm thành các chuỗi đều nhau, ưu tiên mỗi chuỗi có số tấm chẵn. min: số chuỗi ít nhất.
function splitStr(k, perStr, min = 1, max = Infinity) {
  if (!k) return {m: 0, cost: 0};
  const base = Math.min(k, Math.max(Math.ceil(k / perStr), min)); let best = null;
  for (let m = base; m <= base + 3; m++) { if (m > base && (k / m < 4 || m > max)) break; const cost = m - base + (k % m ? 4 : k / m % 2 ? .5 : 0); if (!best || cost < best.cost) best = {m, cost}; }
  return best;
}
// Số tấm đề xuất: chẵn, chia đôi được cho hai mặt mái và chia đều được thành chuỗi. Lệch vài tấm so với số tính ra.
function evenN(raw, perStr) {
  if (raw < 3) return raw > 0 ? 2 : 0;
  let best = null;
  for (let n = Math.ceil(raw / 2) * 2 + 4; n >= Math.max(2, raw - 4); n -= 2) { const k = n / 2, cost = Math.abs(n - raw) + (k % 2 ? 2.5 : 0) + splitStr(k, perStr).cost; if (!best || cost < best.cost) best = {n, cost}; }
  return best.n;
}
// Lưới c cột × r hàng cho k tấm: ưu tiên hình chữ nhật đủ hàng, không được thì hàng cuối bớt đều hai đầu.
function gridOf(k, f) {
  let best = {c: 0, r: 0, cost: 0}, first = true;
  for (let c = Math.min(f.cols, k); c >= 1; c--) { const r = Math.ceil(k / c); if (r > f.rows) break; const gap = r * c - k, cost = r * .5 + (!gap ? 0 : gap > c / 2 ? 10 + gap : gap % 2 ? 4 : 2 + gap * .1); if (first || cost < best.cost) { best = {c, r, cost}; first = false; } }
  return best;
}
function place(L, s, f, n) {           // cả cụm nằm giữa mặt mái, đối xứng qua trục giữa
  const out = [], {c: cols, r: k} = gridOf(n, f), top = (s + k * f.h + rowG(f, k - 1)) / 2, line = f.ra > 1 || f.rb;      // dãy có số hàng, số cột định sẵn thì hàng thiếu dồn về bên trái cho thẳng cột
  for (let r = 0; r < f.rows && out.length < n; r++) {
    const c = Math.min(cols, n - out.length), x0 = (L - rackW(f, line ? cols : c)) / 2;
    for (let i = 0; i < c; i++) out.push({u: x0 + colU(f, i), v: top - (r + 1) * f.h - rowG(f, r), w: f.w, h: f.h});
  }
  return out;
}
const up = Math.ceil, more = x => up(x * 1.1 - 1e-9), r100 = x => x < 1e6 ? Math.round(x / 100) * 100 : Math.round(x / 1e3) * 1e3;
const strMax = (p, phase, v) => Math.floor(Math.min(v ?? (phase === 1 ? 500 : 950), phase === 1 ? 600 : 950) / (p.voc * 1.06));
// Ít máy nhất, rồi nhỏ nhất, miễn đủ công suất và đủ chỗ cắm chuỗi pin.
function pickInv(kwp, F, n, p, min = 1) {
  const t = kwp / 1.35, L = F.kw;
  for (let units = 1; units <= 60; units++) for (const kw of L) { if (kw * units < t - 1e-9) continue; const ns = at(F.ns, kw); if (ns && Math.max(min, up(n / strMax(p, F.ph, at(F.v, kw)))) > ns * units) continue; return {units, kw}; }
  return {units: 60, kw: L[L.length - 1]};
}

// Mỗi tấm pin có hai rail, chia theo chiều dài tấm: cách nhau 1,2 m, phần thừa hai đầu bằng nhau.
// Tấm đứng thì rail chạy ngang mái, tấm ngang thì rail chạy dọc dốc. Tấm liền nhau dùng chung một thanh.
const RAIL = 1.2, railGap = (len, own) => own ? Math.max(.4, Math.min(len - .2, own)) : len >= 2 ? RAIL : len * .5, lift = R => mtOf(R) === 'bt' ? .12 : .09;
// Chiều dài thật của một thanh rail. Rail chạy theo dốc của khung nghiêng thì dài hơn hình chiếu.
const railLen = (R, q) => Math.hypot(q.b[0] - q.a[0], (q.b[1] - q.a[1]) / (fa(R, q.f).f?.ct ?? 1));
function railsOf(R) {                    // {f: mặt mái, h: true là chạy ngang, a, b: hai đầu [u, v]}
  const out = [];
  R.layout.forEach((l, f) => { const ct = fa(R, f).f?.ct ?? 1; for (const hz of [true, false]) { const rows = {}, k1 = hz ? ct : 1, gap = len => railGap(len / k1, R.f.rail) * k1;          // tấm xoay ngang có hàng rail riêng
    for (const q of l) if (hz === q.h >= q.w) (rows[(hz ? q.v : q.u).toFixed(2)] ??= []).push(q);
    for (const k in rows) { const r = rows[k].map(q => hz ? [q.u, q.u + q.w, q.v, q.h] : [q.v, q.v + q.h, q.u, q.w]).sort((a, b) => a[0] - b[0]), run = [];
      for (const q of r) { const e = run[run.length - 1]; if (e && q[0] - e[1] < .5) e[1] = q[1]; else run.push([...q]); }
      for (const [a, b, c, len] of run) for (const t of [(len - gap(len)) / 2, (len + gap(len)) / 2]) out.push({f, h: hz, a: hz ? [a - .05, c + t] : [c + t, a - .05], b: hz ? [b + .05, c + t] : [c + t, b + .05]}); } } });
  return out;
}
// Đếm rail, kẹp, chân đỡ theo mặt bằng thật. Tab Dự toán chưa có mặt bằng thì ước theo số tấm.
function railCount(n, p, L, f, F) {
  const C = {layout: L, f, F}, r = L ? railsOf(C) : null, runs = r ? r.length / 2 : up(n / 8), m = r ? r.reduce((t, q) => t + railLen(C, q), 0) : 2 * n * (p.b + GAP) + runs * .2;
  return {runs: Math.round(runs), m, sticks: up(m * 1.05 / 4.2), feet: r ? r.reduce((t, q) => t + up((railLen(C, q) - .4) / 1.5) + 1, 0) : up(m / 1.5) + runs * 2};
}
// Bảng khối lượng dùng chung cho hai tab, chia tám nhóm như file báo giá mẫu của Domi.
// Mỗi dòng: g là hạng mục báo giá, id là mã dòng, qty, price; fx là công thức khối lượng khi xuất Excel; j, k là hệ số và giá net.
// d.B là sổ giá, xem priceOf. Mọi dòng đều có j (hệ số), k (giá net) và price = j × k.
function bom(d) {
  const N = d.N, p = d.panel, ac = d.kw * d.units, vn = x => String(+x.toFixed(2)).replace('.', ','), mm = x => String(Math.round(x * 1000)).replace(/(?=\d{3}$)/, '.');
  const ng = d.batt ? 2 : 1, own = (k, L, over) => { const f = s => acCable(ac, d.phase, L, s, d.el, ng, over), a = f(10), m = d.el?.[k]; return {...(m > a.s ? f(m) : a), auto: a.s}; },          // người dùng chọn được dây lớn hơn cỡ tối thiểu, không chọn nhỏ hơn
    grid = own('sG', d.dGrid, d.hybrid && d.batt ? (d.el?.byp ?? 0) * d.units : 0), back = d.batt ? own('sB', d.dBack, 0) : null, run = d.phase === 3 ? 4 : d.pe ? 2 : 3, peS = peSize(grid), peB = back ? peSize(back) : 0;
  const tubeG = conduit(grid, run, d.pe ? peS : 0), tubeB = back ? conduit(back, run, d.pe ? peB : 0) : null, per = d.strLen || Math.max(1, Math.ceil(d.n / Math.max(1, d.strings))), dcw = dcCable(p, per, d.dPV, d.strings, d.el?.sD), dcS = dcw.s, batw = d.batt ? batCable(d.kw, d.bess) : null;
  const mx = (L, t = 1) => ({qty: more(L) * t, fx: `ROUNDUP(ROUND(${+L}*1.1,4),0)${t > 1 ? '*' + t : ''}`}), dcL = mx(d.dPV, d.strings), gm = mx(d.dGrid, grid.runs), bm = back ? mx(d.dBack, back.runs) : {qty: 0}, pvcRun = up(d.strings / (dcS > 4 ? 2 : 3)), pvc = mx(d.dPV, pvcRun), dcM = dcL.qty, pem = d.pe ? more(d.dGrid) + (back ? more(d.dBack) : 0) : 0;
  const mix = d.mix ?? [{t: mtOf(d), n: d.n, ...(mtOf(d) !== d.roofT ? {nm: FRAMED} : {})}], many = mix.length > 1, khung = mix.find(q => q.t === 'khung')?.n ?? 0, roofs = mix.map(q => q.nm ?? ROOFS[q.t].name).join(', ');      // nhà kết hợp: mỗi loại mái một bộ phụ kiện riêng
  // Diện tích khung theo từng mẫu. Khung tự chọn và khung một dốc chung một dòng.
  const frBy = {}; if (khung) for (const [k, v] of Object.entries(d.steelBy ?? (st => Object.fromEntries(Object.entries(st).map(([k, n]) => [k, n * p.a * p.b / ROOFS.khung.use])))(mix.find(q => q.t === 'khung').st ?? {[d.fr ?? '']: khung}))) { const g = frKey(k); (frBy[g] ??= {k, v: 0}).v += v; } for (const g in frBy) frBy[g].v = up(frBy[g].v * 10) / 10;
  const steel = Object.values(frBy).reduce((t, q) => +(t + q.v).toFixed(1), 0), alu = steel > 0 && Object.values(frBy).every(q => FRAMES[q.k]?.al), sz = (r, s = r.s) => `${r.runs > 1 ? r.runs + ' tuyến × ' : ''}${run} × ${s} mm²`, RC = railCount(d.n, p, d.layout, d.f, d.F), bn = d.batt ? battUnits(d) : 0, hy = d.batt > 0, sg = (hy ? 6 : 3) * d.units, sb = 2 * d.units;
  const items = [];
  // m: hệ số quy đổi từ đơn vị trong sổ giá ra đơn vị của dòng (ví dụ đ/Wp ra đ/tấm).
  const it = (g, id, name, unit, q, price, note = '', m = 1, gid = id) => { const o = typeof q === 'object' ? q : {qty: q}, c = priceOf(d.B, gid, id, g, price, m); if (o.qty > 0 && c.price > 0) items.push({g, id, gid, m, name, unit, qty: o.qty, fx: o.fx, note, ...c}); };
  // Một khoản trọn gói trong bảng đơn giá, bóc ra từng dòng theo tỷ lệ giá tham khảo của mỗi dòng.
  const split = (g, total, rows) => { rows = rows.filter(r => (r[3].qty ?? r[3]) > 0); const s = rows.reduce((t, r) => t + (r[3].qty ?? r[3]) * r[4], 0), f = s ? total / s : 0; for (const [id, name, unit, q, ref, note] of rows) it(g, id, name, unit, q, ref * f, note); };
  it('panel', 'pv', `Tấm pin ${p.brand} ${p.model} ${p.w} Wp`, 'tấm', d.n, N.pv * p.w, `${mm(p.a)} × ${mm(p.b)} mm`, p.w, 'pv_' + p.key);
  it('inv', 'inv', `Inverter ${d.inv.name}`, 'bộ', d.units, invPrice(d.inv.fam, d.kw), `${INVT[invType(d.inv.fam)]} ${vn(d.kw)} kW`, 1, `inv_${d.inv.fam}_${d.kw}`);
  if (hy) it('bess', 'bess', `Pin lưu trữ ${d.bess.name} ${VNk(d.bess.kwh)} kWh`, 'bộ', bn, N.bt * d.bess.kwh, bn > 1 ? `Tổng ${VNk(d.batt)} kWh` : '', d.bess.kwh, 'bess_' + d.bess.key);
  for (const g in frBy) it('frame', g, (FRAMES[frBy[g].k] ?? FRAMES.mot).ten, 'm²', frBy[g].v, N[g], g === 'steel' ? 'Theo diện tích khung, chưa bóc theo cây thép' : 'Theo diện tích khung, giá tạm, chưa bóc vật tư');
  const footOf = ({t, n}) => { const feet = !many ? RC.feet : railCount(n, p, d.layout?.map((l, k) => mtOf(fa(d, k)) === t ? l : []), d.f, d.F).feet; return {ton: ['foot_ton', 'Chân L và kẹp sóng tôn', feet, 45e3, 'Mỗi 1,5 m rail một chân'], ngoi: ['hook', 'Bộ móc mái ngói inox kèm vít', {qty: n * 4, fx: many ? `${n}*4` : '{pv}*4'}, 130e3, '4 móc/tấm, chờ đo bước mè'], bt: ['foot_bt', 'Chân đỡ và bu lông nở', feet, 70e3, 'Mỗi 1,5 m rail một chân'], khung: ['patU', alu ? 'Kẹp nối rail vào khung nhôm' : 'Pat U inox 304 kẹp rail vào hộp thép', feet, 33600, 'Mỗi 1,5 m rail một pat']}[t]; }, rowF = f => [f[0], f[1], 'bộ', f[2], f[3], f[4]];
  split('frame', mix.reduce((t, q) => t + N['fr_' + q.t] * q.n, 0), [['rail', 'Rail nhôm', 'cây 4,2 m', RC.sticks, 455700, `2 rail/tấm, tổng ${vn(RC.m)} m`], ...mix.map(q => rowF(footOf(q))), ['mid', 'Kẹp giữa trên rail 30 mm', 'bộ', {qty: Math.max(0, d.n - RC.runs) * 2, fx: `MAX({pv}-${RC.runs},0)*2`}, 12e3, `${RC.runs} dãy, 2 kẹp/khe`], ['end', 'Kẹp biên trên rail 30 mm', 'bộ', {qty: RC.runs * 4, fx: `${RC.runs}*4`}, 12e3, '4 kẹp/dãy'], ['frx', 'Phụ kiện khung, neo và chống thấm', 'gói', 1, 1.5e6 + 60e3 * d.n, '']]);
  const thm = d.th?.length ? thM(d) : 0, wkm = d.obs?.some(o => o.n === WALK) ? wkM(d.obs) : 0;
  it('safe', 'thang', 'Thang leo sắt hộp 50 × 50, tay thang tròn 32', 'm', thm, N.thang, `${d.th?.length ?? 0} thang, mạ kẽm, sơn vàng an toàn, giá tạm`); it('safe', 'walk', 'Lối đi rửa pin rộng 500', 'm', wkm, N.walk, 'Khung thép hộp, nan chống trượt, sơn vàng an toàn, giá tạm');
  { const h = (id, t, q, note) => it('tube', id, `Ống xoắn HDPE ${t.od}/${t.id}`, 'm', q, N.tube * .5 * t.id / 30, note + (t.od > 40 ? ', giá quy đổi theo cỡ ống' : ''), t.id / 30, 'hdpe');
    if (!back || tubeG.od === tubeB.od) h('hdpe', tubeG, {qty: gm.qty + bm.qty, fx: gm.fx + (back ? '+' + bm.fx : '')}, hy ? 'Tuyến GRID và Backup' : 'Tuyến GRID'); else { h('hdpe', tubeG, gm, 'Tuyến GRID'); h('hdpeb', tubeB, bm, 'Tuyến Backup'); } }
  split('tube', N.tray, [['tray50', 'Máng cáp 50 × 50 mm', 'm', 1 + 2 * d.units, 48e3, 'Máng ngang dưới tủ và inverter'], ['lid', 'Nắp máng W50', 'm', {qty: 1 + 2 * d.units, fx: '{tray50}'}, 19800, 'Theo chiều dài máng'], ['flex25', 'Ruột gà bọc nhựa, cỡ 25', 'm', {qty: sg / 2, fx: `${sg}*0.5`}, 30960, `${sg} đoạn dưới thiết bị`], ['con25', 'Đầu nối ruột gà ID 25', 'cái', {qty: sg * 2, fx: `${sg}*2`}, 35760, '2 đầu/đoạn'], ['flex40', 'Ruột gà bọc nhựa, cỡ 40', 'm', sb, 54e3, `${sb} đoạn dưới thiết bị`], ['con38', 'Đầu nối ruột gà ID 38', 'cái', {qty: sb * 2, fx: `${sb}*2`}, 71520, '2 đầu/đoạn'], ['rtx', 'Phụ kiện tuyến và vật tư phụ', 'gói', 1, 9e5, 'Vít, kẹp, đầu ống, đầu cốt, nhãn']]);
  it('tube', 'pvc', 'Ống PVC D25 cho dây DC', 'm', pvc, N.tube * 2 / 3, `${pvcRun} ống, mỗi ống tối đa ${dcS > 4 ? 2 : 3} chuỗi`); it('tube', 'pvcj', 'Nối thẳng PVC D25', 'cái', {qty: Math.max(1, up(pvc.qty / 2) - pvcRun), fx: `MAX(ROUNDUP({pvc}/2,0)-${pvcRun},1)`}, N.tube * 2 / 3, 'Ống cây 2 m');
  { const nt = `${d.strings} chuỗi${dcS > 4 ? ', giá quy đổi từ 4 mm²' : ''}`; it('dc', 'dcp', `Cáp DC ${dcS} mm² cực dương`, 'm', dcL, N.dc * dcS / 4, nt, dcS / 4); it('dc', 'dcn', `Cáp DC ${dcS} mm² cực âm`, 'm', dcL, N.dc * dcS / 4, nt, dcS / 4); } it('dc', 'mc4', 'Đầu nối DC đồng bộ', 'cặp', {qty: d.strings * 2, fx: `${d.strings}*2`}, 25e3, '2 cặp/chuỗi'); if (hy) it('dc', 'batw', 'Dây lực pin lưu trữ ±', 'm', {qty: 2 * bn, fx: `${bn}*2`}, N.batw / 2, batw.hv ? '2 cực, theo bộ cáp của hãng' : `2 cực, ${batw.runs > 1 ? batw.runs + ' sợi × ' : ''}${batw.s} mm² mỗi cực, tạm tính`);
  const cv = s => s === 10 && run === 4 ? '' : ', giá quy đổi theo tiết diện';
  it('ac', 'grid', `GRID ${sz(grid)}`, 'm', gm, N.ac / 10 * run * grid.s, 'Tủ tổng đến DB Solar', run * grid.s); if (d.pe) it('ac', 'gpe', `GRID PE 1 × ${peS} mm²`, 'm', mx(d.dGrid), N.pe / 10 * peS, 'PE riêng tuyến GRID', peS);
  if (back) { it('ac', 'back', `Backup ${sz(back)}`, 'm', bm, N.ac / 10 * run * back.s, 'DB Solar đến tủ ưu tiên', run * back.s); if (d.pe) it('ac', 'bpe', `Backup PE 1 × ${peB} mm²`, 'm', mx(d.dBack), N.pe / 10 * peB, 'PE riêng tuyến Backup', peB); }
  { const s = acCable(d.kw, d.phase, 2, 10, {...d.el, meth: 'C'}, ng).s, L = (hy ? 4 : 2) * d.units; it('ac', 'acm', `Cáp ${run} × ${s} mm² từ DB đến máy`, 'm', {qty: L, fx: `${hy ? 4 : 2}*${d.units}`}, N.ac / 10 * run * s, hy ? 'GRID và Backup qua máng' : 'GRID qua máng', run * s); if (d.pe) it('ac', 'acmpe', 'PE 10 mm² từ DB đến máy', 'm', {qty: L, fx: '{acm}'}, N.pe, 'PE đi kèm cáp AC', 10); }
  it('ac', 'ct', 'Dây truyền thông đo đếm', 'm', mx(d.dCT), N.ct, 'Cáp CT, đi ống riêng');
  it('db', 'db', `Tủ DB Solar ${d.hybrid ? 'hybrid ' : ''}${d.phase} pha ${vn(ac)} kW`, 'bộ', 1, d.phase === 1 ? N.db1 : N.db3 + Math.max(0, ac - 12) * 250e3, `CB ngõ ra ${grid.cb} A, chờ chốt bảo vệ`, 1, `db${d.phase}_${ac <= 15 ? 15 : Math.ceil(ac / 30) * 30}`); if (hy) it('db', 'prio', 'Tủ ưu tiên', 'bộ', 1, N.prio); it('db', 'meas', hy ? `Đo đếm ${d.phase} pha và kết nối BMS` : `Đo đếm ${d.phase} pha`, 'bộ', 1, N.meas, 'Kiểm tra CT và meter đi kèm máy');
  const cv6 = d.dPE ? up(d.dPE + RC.runs * .3) : d.layout ? up((d.F ? d.F.reduce((t, q) => t + (d.layout[q.k]?.length ? q.s : 0), 0) : d.faces * d.s) + RC.runs * .3 + 3) : up(Math.sqrt(d.n * p.a * p.b) * 1.4 + 4);
  split('pe', N.earth + N.earthP * d.n, [['cv6', 'Dây liên kết khung CV 6 mm²', 'm', cv6, 40e3, 'Đi cặp cáp DC, nối các rail về DB Solar'], ['l20', 'Đầu nối tiếp địa rail', 'bộ', {qty: RC.runs * 2, fx: `${RC.runs}*2`}, 10950, '1 bộ/thanh rail'], ['leaf', 'Lá tiếp địa khung tấm PV', 'cái', {qty: d.n, fx: '{pv}'}, 1440, '1 lá/tấm'], ['clip', 'Kẹp cáp dưới tấm pin', 'cái', {qty: d.n * 2, fx: '{pv}*2'}, 1430, '2 kẹp/tấm'], ['rod', 'Cọc đồng tiếp địa D16, dài 2,4 m', 'cọc', 1, 3e5, 'Tạm 1 cọc, chờ đo điện trở'], ['box', 'Hộp kiểm tra, mối nối và dây tới cọc', 'gói', 1, 1e6, 'Chờ đo khoảng cách đến cọc'], ['test', 'Đo điện trở và biên bản', 'lần', 1, 8e5, '1 đợt đo điện trở tiếp địa']]);
  it('work', 'work', 'Lắp đặt tấm, đấu điện và chạy thử', 'kWp', {qty: d.kwp, fx: '{kwp}'}, N.work, 'Tính theo tổng công suất tấm pin');
  split('ship', N.ship + Math.max(0, d.kwp - 10) * 176e3, [['ship', 'Vận chuyển, giao công trình', 'gói', 1, 3e6, ''], ['lift', 'Nâng hạ thiết bị và an toàn trên mái', 'gói', 1, 3e6, 'Đưa thiết bị lên vị trí lắp đặt']]);
  it('stand', 'stand', 'Giá đỡ thiết bị', 'bộ', 1, N.stand, hy ? 'Đỡ tủ, inverter và bộ lưu trữ' : 'Đỡ tủ và inverter'); it('other', 'other', 'Khoản khác', 'hệ', 1, N.other);
  const hd = gm.qty + bm.qty, T = {
    panel: [p.brand, `Kích thước ${mm(p.a)} × ${mm(p.b)} × 30 mm.`], inv: [d.inv.brand, d.hybrid ? 'Có ngõ ra dự phòng.' : 'Hòa lưới, không dự phòng.'], bess: [d.bess?.brand, d.bess?.kit ? 'Liền trong máy, giá đã tính ở dòng inverter.' : 'Cấp điện cho nhóm tải ưu tiên.'],
    frame: ['Thép mạ kẽm, nhôm', roofs + '. Hai rail mỗi tấm, kẹp, chân đỡ.' + (steel ? ` ${alu ? 'Khung nhôm' : 'Khung sắt'}${Object.keys(frBy).filter(g => g !== 'steel').length ? ' ' + Object.values(frBy).map(q => (FRAMES[q.k] ?? FRAMES.mot).n.toLowerCase()).join(', ') : ''} ${vn(steel)} m².` : ''), 'Khung và phụ kiện lắp pin'],
    safe: ['DOMI Solar', `Thép mạ kẽm, sơn vàng an toàn.${thm ? ` Thang ${vn(thm)} m.` : ''}${wkm ? ` Lối đi ${vn(wkm)} m.` : ''}`, thm && wkm ? 'Thang leo và lối đi rửa pin' : thm ? 'Thang leo lên mái' : 'Lối đi rửa pin'], tube: ['Sino hoặc tương đương', `Ống DC ${pvc.qty} m, ống HDPE ${hd} m, máng và phụ kiện.`, 'Ống luồn và máng điện'],
    dc: ['Leader, Sunkean', `${dcM * 2} m cáp ${dcS} mm², ${d.strings * 2} cặp đầu nối.${hy ? ' Có dây lực pin lưu trữ.' : ''}`, 'Cáp DC và đầu nối'],
    ac: ['Cadivi hoặc tương đương', `GRID ${sz(grid)}, ${gm.qty} m.${back ? ` Backup ${sz(back)}, ${bm.qty} m.` : ''}${d.pe ? ` PE ${pem} m.` : ''} Cáp CT ${more(d.dCT)} m.`, 'Cáp AC và tín hiệu'],
    db: ['Theo cấu hình', `CB ngõ ra ${grid.cb} A, bảo vệ DC, chống sét, đo đếm.`, hy ? 'Tủ DB Solar và tủ ưu tiên' : 'Tủ DB Solar'], pe: ['Theo thiết kế', 'Dây liên kết khung, lá tiếp địa, cọc, hộp kiểm tra, đo điện trở.', 'Tiếp địa và liên kết đẳng thế'],
    work: ['DOMI Solar', 'Lắp tấm, đấu nối, chạy thử. Tính theo công suất DC.', 'Thiết kế và thi công điện'], ship: ['DOMI Solar', 'Giao tại công trình, đưa thiết bị lên mái.', 'Vận chuyển và nâng hạ'], stand: ['DOMI Solar', 'Đỡ inverter, tủ điện và pin lưu trữ.'], other: ['DOMI Solar', ''],
  };
  const quote = Object.keys(T).flatMap(id => { const L = items.filter(i => i.g === id); if (!L.length) return []; const one = L.length === 1, base = one ? L[0].price : L.reduce((t, i) => t + Math.round(i.qty * i.price), 0), own = d.prices?.[id], price = own ?? base, qty = one ? L[0].qty : 1;
    return [{id, name: T[id][2] ?? L[0].name, note: T[id][1], brand: T[id][0], unit: one ? L[0].unit : 'hệ', qty, base, price, own: own != null && own !== base, sum: Math.round(price * qty)}]; });
  return {items, quote, total: quote.reduce((t, q) => t + q.sum, 0), grid, back, run, peS, peB, tubeG, tubeB, dcw, batw, RC, bn, cab: {dc: dcM * 2, grid: gm.qty, back: bm.qty, pe: pem, ct: more(d.dCT)}};
}
const VNk = x => String(+x.toFixed(3)).replace('.', ',');
const battUnits = d => d.bess ? Math.max(1, Math.round(d.batt / d.bess.kwh)) : 0;

// d: {area, faces, len, dir, n, panel, phase, hybrid, kw, units, batt, dPV, dGrid, dBack, dCT, pe, roofT, floors, N, prices}
// Chọn thiết bị cho cả hai tab, nên cùng một khai báo thì ra cùng một cấu hình.
// Dòng máy đã chọn phải đúng số pha, và phải có cổng pin nếu hệ có lưu trữ. Không hợp hoặc chưa chọn thì lấy dòng Solis cùng loại.
function gear(d, kwp, n = 0, faces = 1) {
  const F = INVS[d.invf], ok = F && F.ph === d.phase && (F.hy || !d.batt) && (!F.kit || d.batt > 0), key = ok ? d.invf : autoFam(d.batt > 0 || d.hybrid, d.phase), fam = INVS[key], mine = !fam.kit && BESS[d.bessm] && !BESS[d.bessm].kit, bk = d.batt > 0 ? mine ? d.bessm : autoBess(d.batt, fam) : null, bess = bk && {key: bk, ...BESS[bk]};
  const own = fam.kw.includes(+d.kw), auto = pickInv(kwp, fam, n, d.panel, faces), kw = own ? +d.kw : auto.kw, units = own ? d.units || 1 : auto.units, batt = bess ? +((fam.kit ? units : mine && d.nb || Math.max(1, Math.round(d.batt / bess.kwh))) * bess.kwh).toFixed(3) : 0, ns = at(fam.ns, kw);
  return {batt, bess, hybrid: !!fam.hy, kw, units, auto, vmax: at(fam.v, kw) ?? null, maxStr: ns ? ns * units : Infinity, ownKw: own, inv: {fam: key, auto: !ok, brand: fam.brand, name: `${fam.brand} ${fam.m(kw)}`, model: fam.m(kw), w3: at(fam.w3, kw), hv: fam.hv, dim0: at(fam.dim0, kw), kg: at(fam.kg, kw), eff: at(fam.eff, kw), ip: at(fam.ip, kw), bh: fam.bh, ns}};
}
// Vật cản trên mái (bồn nước, giếng trời, tum...): {f mặt mái, u, v góc dưới trái, w ngang, d theo dốc, h cao}. Tấm pin cách vật cản 0,3 m.
// Lối đi rửa pin thì nằm sát tấm, chỉ cách 6 cm.
const WALK = 'Lối đi rửa pin', OBS_GAP = .3, overObs = (q, obs, f, gap0 = OBS_GAP) => (obs ?? []).some((o, _, __, gap = o.n === WALK ? Math.min(.06, gap0) : gap0) => (o.f || 0) === f && q.u < o.u + o.w + gap - 1e-6 && o.u - gap < q.u + q.w - 1e-6 && q.v < o.v + o.d + gap - 1e-6 && o.v - gap < q.v + q.h - 1e-6);
// Các ô còn đặt được tấm khi mái có vật cản: dịch lưới từng chút, lấy cách được nhiều tấm nhất.
const cellMem = new Map();
// oth: các tấm đã có chỗ, phải né. walk: mái lớn thì cứ 40 m chừa lối đi 1,5 m.
function freeCells(L, s, f, edge, obs, k, oth = [], walk = false) {
  const O = (obs ?? []).filter(o => (o.f || 0) === k); if (!O.length && !oth.length && !walk) return null; const key = JSON.stringify([L, s, f.w, f.h, f.rg, edge, O, walk, oth.map(q => [q.u, q.v, q.w]), ...(f.ct ? [f.ra, f.rb, f.ct] : []), ...(f.st ? [f.st] : [])]); if (cellMem.has(key)) return cellMem.get(key);
  const pu = colU(f, f.rb || 1), rp = (f.ra || 1) * (f.st === 'hai' ? 2 : 1), pv = f.ct ? rp * f.h + rowG(f, rp) : f.h + f.rg, big = f.max > 600 ? 5 : 12, ku = walk ? Math.max(1, Math.floor((40 + GAP) / pu)) * (f.rb || 1) : 1e9, kv = walk ? Math.max(1, Math.floor((40 + f.rg) / pv)) * rp : 1e9, O0 = O.map(o => ({...o, f: 0})), mod = (x, m) => (x % m + m) % m; let best = [];
  // Thử dịch lưới từng chút, và thử nối thẳng hàng với các tấm đã có.
  const A = [...Array(big).keys()].map(a => pu * a / big), Bv = [...Array(big).keys()].map(b => pv * b / big); for (const q of oth.slice(0, 40)) if (Math.abs(q.w - f.w) < .01) { const a = +mod(q.u - edge, pu).toFixed(4), b = +mod(s - edge - q.v - q.h, pv).toFixed(4); if (!A.some(x => Math.abs(x - a) < .001) && A.length < big + 6) A.unshift(a); if (!Bv.some(x => Math.abs(x - b) < .001) && Bv.length < big + 6) Bv.unshift(b); }
  for (const a of A) for (const b of Bv) { const u0 = edge + a, top = s - edge - b, out = [];
    for (let r = 0; ; r++) { const v = top - (r + 1) * f.h - rowG(f, r) - Math.floor(r / kv) * 1.5; if (v < edge - 1e-6) break; const near = oth.filter(q => v < q.v + q.h + f.rg - 1e-4 && q.v < v + f.h + f.rg - 1e-4); for (let c = 0; ; c++) { const u = u0 + colU(f, c) + Math.floor(c / ku) * 1.5; if (u + f.w > L - edge + 1e-6) break; const q = {u, v, w: f.w, h: f.h, r, c}; if (!overObs(q, O0, 0) && !near.some(t => u < t.u + t.w + GAP - 1e-4 && t.u < u + f.w + GAP - 1e-4 && !(f.ct && Math.abs(t.u - u) < .004 && Math.min(Math.abs(t.v - v - f.h - GAP), Math.abs(v - t.v - t.h - GAP)) < .004))) out.push(q); } }
    if (out.length > best.length) best = out; }
  if (cellMem.size > 200) cellMem.clear(); cellMem.set(key, best); return best;
}
// Điều kiện của mặt mái k. Nhà một mái thì mọi mặt như nhau. Nhà kết hợp có danh sách F, mỗi mặt một loại mái và kích thước riêng, xem nha.js.
const fa = (C, k) => C.F?.[k] ?? C, liveF = C => C.F ? C.F.filter(q => !q.dead).map(q => q.k) : Array.from({length: C.faces}, (_, k) => k), obsOf = C => C.F ? [...(C.obs ?? []), ...C.F.filter(q => !q.i).flatMap(q => q.cut)] : C.obs;
const cellsOn = (C, k, oth, walk) => { const q = fa(C, k); return q.dead ? [] : freeCells(q.len, q.s, q.f, q.edge ?? EDGE, obsOf(C), k, oth, walk); }, capOn = (C, k) => cellsOn(C, k)?.length ?? fa(C, k).f.max, putOn = (C, k, n) => { const q = fa(C, k); return placeFace(q.len, q.s, q.f, n, q.edge ?? EDGE, obsOf(C), k); };
const roofName = (C, k) => { if (!C.F) return C.faces === 2 ? k ? 'Mái sau' : 'Mái trước' : 'Mái'; const q = C.F[k] ?? C.F[0]; return q.zone + (q.two ? q.i ? ', mái sau' : ', mái trước' : ''); };
const roofCap = (L, s, p, roofT, dir, edge, faces, obs, fr) => { const f = fitFace(L, s, p, roofT, dir, edge, fr); return Array.from({length: faces}, (_, k) => freeCells(L, s, f, edge, obs, k)?.length ?? f.max).reduce((a, b) => a + b, 0); };
// Lấy n ô gọn nhất: ít hàng, ít chỗ khuyết, gần giữa mái.
function pickCells(cells, n, L, f) {
  if (n >= cells.length) return cells; const cs = [...new Set(cells.map(q => q.c))].sort((a, b) => a - b), rows = {}; for (const q of cells) (rows[q.r] ??= []).push(q); const R = Object.keys(rows).map(Number).sort((a, b) => a - b); let best = null;
  for (let w = 1; w <= cs.length; w++) for (let i = 0; i + w <= cs.length; i++) for (let j = 0; j < R.length; j++) { const lo = cs[i], hi = cs[i + w - 1]; let k = 0, r = j; for (; r < R.length && k < n; r++) k += rows[R[r]].filter(q => q.c >= lo && q.c <= hi).length; if (k < n) break;
    const used = R[r - 1] - R[j] + 1, mid = (cells.find(q => q.c === lo).u + cells.find(q => q.c === hi).u + f.w) / 2, cost = (hi - lo + 1) * used - n + used * .5 + Math.abs(mid - L / 2) * .15 + j * .05; if (!best || cost < best.cost) best = {cost, lo, hi, j, mid}; }
  const l = R.slice(best.j).flatMap(r => rows[r].filter(q => q.c >= best.lo && q.c <= best.hi).sort((a, b) => Math.abs(a.u + f.w / 2 - best.mid) - Math.abs(b.u + f.w / 2 - best.mid))); return l.slice(0, n);
}
function placeFace(L, s, f, n, edge, obs, k) { const l = place(L, s, f, Math.min(n, f.max)); if (l.length === n && !l.some(q => overObs(q, obs, k))) return l; const c = freeCells(L, s, f, edge, obs, k); return c ? pickCells(c, n, L, f).map(({u, v, w, h}) => ({u, v, w, h})) : l; }
// Người dùng tự khai báo chuỗi: mỗi chuỗi là một khối r hàng × c cột trên mặt mái f. Xếp từ nóc xuống, trái sang phải, mỗi dãy canh giữa mái.
// Chuỗi nào không còn chỗ thì ghi vào miss, không vẽ.
function placeStrs(L, s, f, strs, edge, faces) {
  const out = Array.from({length: faces}, () => []), miss = [], W = L - 2 * edge + 1e-6;
  for (let k = 0; k < faces; k++) { const rowsOf = [];
    strs.forEach((q, i) => { if (Math.min(q.f || 0, faces - 1) !== k) return; const w = rackW(f, q.c), h = q.r * f.h + rowG(f, q.r - 1); if (w > W) { miss.push(i); return; } const last = rowsOf.find(t => t.w + GAP + w <= W); if (last) { last.l.push([i, w, h, q]); last.w += GAP + w; last.h = Math.max(last.h, h); } else rowsOf.push({l: [[i, w, h, q]], w, h}); });
    let kept = rowsOf, H = () => kept.reduce((t, x) => t + x.h, 0) + (kept.length - 1) * f.rg; while (kept.length && H() > s - 2 * edge + 1e-6) kept.pop().l.forEach(x => miss.push(x[0]));
    let top = (s + H()) / 2; for (const t of kept) { let u = (L - t.w) / 2; for (const [i, w, , q] of t.l) { for (let a = 0; a < q.r; a++) for (let b = 0; b < q.c; b++) out[k].push({u: u + colU(f, b), v: top - (a + 1) * f.h - rowG(f, a), w: f.w, h: f.h, s: i, k: `${q.id ?? i}:${q.r}x${q.c}:${k}.${a * q.c + b}`}); u += w + GAP; } top -= t.h + f.rg; } }
  return {layout: out, miss};
}
// Chia một mặt mái thành m chuỗi, nối theo từng hàng kiểu chữ chi, ghi số chuỗi vào từng tấm để kéo tấm đi đâu cũng không đổi chuỗi.
const zigzag = l => { const rows = {}; l.forEach((q, i) => (rows[Math.round(q.v * 5)] ??= []).push(i)); return Object.keys(rows).map(Number).sort((a, b) => b - a).flatMap((k, r) => { const x = rows[k].sort((i, j) => l[i].u - l[j].u); return r % 2 ? x : x.reverse(); }); };
function tagStrs(l, m, from, st) {
  const o = zigzag(l); if (st === 'hai' && m > 1) {          // khung hai dốc: mỗi hướng nắng một chuỗi riêng
    const on = new Set(flipRacks(racksOf(l), st).filter(k => k.s < 0).flatMap(k => k.ids)), A = o.filter(i => !on.has(i)), B = o.filter(i => on.has(i)); if (A.length && B.length) { const a = Math.min(m - 1, Math.max(1, Math.round(m * A.length / o.length))), put = (L, n, k) => L.forEach((j, i) => { l[j].s = from + k + Math.min(n - 1, Math.floor(i * n / L.length)); }); put(A, a, 0); put(B, m - a, a); return; } }
  for (let i = 0; i < m; i++) for (const j of o.slice(Math.round(i * o.length / m), Math.round((i + 1) * o.length / m))) l[j].s = from + i; }

// Mái có vật cản thì hai mặt không còn bằng nhau: chia đều trước, mặt nào thiếu chỗ thì dồn sang mặt kia.
const share = (caps, n, used) => { const out = caps.map((c, i) => i < used ? Math.min(Math.floor(n / used), c) : 0); let left = n - out.reduce((a, b) => a + b, 0); for (const i of caps.map((_, i) => i).sort((a, b) => caps[b] - out[b] - caps[a] + out[a])) { const k = Math.min(left, caps[i] - out[i]); if (k > 0 && (out[i] || k >= 4 || used > i)) { out[i] += k; left -= k; } } return out; };
const flatRoof = t => t === 'bt' || t === 'khung';
// Tên riêng của từng tấm và từng chuỗi khi hệ thống tự bố trí. Chỉnh tay thì các tên này được giữ nguyên.
const idN = (p, n, k) => p + String(n).padStart(k, '0'), PVid = n => idN('PV', n, 3), STid = n => idN('S', n, 2), ZNid = n => idN('Z', n, 2);
const strsum = l => l.reduce((a, b) => a + b, 0);
function nameAll(layout) { let n = 0; for (const l of layout) for (const i of zigzag(l)) { const q = l[i]; q.id = PVid(++n); q.sid = STid(q.s + 1); q.z = 'Z01'; q.r = 0; } }
function design(d) {
  const F = d.zs ? zRoofs({...d, edge: d.edge ?? EDGE}) : null; if (F) d = {...d, F, roofT: F[0].roofT, len: F[0].len};
  const p = d.panel, faces = F ? F.length : flatRoof(d.roofT) ? 1 : d.faces, s = F ? F[0].s : d.area / faces / d.len, f = F ? F[0].f : {...fitFace(d.len, s, p, d.roofT, d.dir, d.edge, frOf(d)), rail: d.rail}, CX = {F, obs: d.obs, len: d.len, s, f, edge: d.edge ?? EDGE};
  // Hai mặt mái chia bằng nhau. Dưới 8 tấm thì dồn một mặt, vì chuỗi quá ngắn không đủ điện áp.
  const own = d.own ?? (d.strs?.length && !F ? placeStrs(d.len, s, f, d.strs, d.edge ?? EDGE, faces) : null), caps = Array.from({length: faces}, (_, k) => capOn(CX, k)), zon = F && !own ? zShare(F, caps, d.n) : null, blocked = F || caps.some(c => c !== f.max), max = caps.reduce((a, b) => a + b, 0), used = own ? own.layout.filter(l => l.length).length || 1 : zon ? zon.filter(Boolean).length || 1 : faces === 2 && (d.n >= 8 || d.n > f.max) ? 2 : 1, want = Math.floor(d.n / used), cap = Math.min(want, f.max); let each = cap;
  if (!own && !blocked && want > f.max && cap > 1) {        // mái không đủ chỗ: được bớt tối đa 3 tấm mỗi mặt để số tấm chẵn, chuỗi đều
    const ps = strMax(p, d.phase, gear(d, cap * used * p.w / 1000, cap * used, used).vmax), score = q => (cap - q) * 1.5 + gridOf(q, f).cost + splitStr(q, ps).cost + (q * used % 2 ? 5 : 0);
    for (let q = cap - 1; q >= Math.max(1, cap - 3); q--) if (score(q) < score(each)) each = q;
  }
  const onFace = own ? own.layout.map(l => l.length) : zon ?? (blocked ? share(caps, d.n, used) : Array.from({length: faces}, (_, i) => i < used ? each : 0)), n = onFace.reduce((a, b) => a + b, 0), kwp = n * p.w / 1000;
  const layout = own ? own.layout : onFace.map((k, i) => k ? putOn(CX, i, k) : []), g = gear(d, kwp, n, own ? new Set(own.layout.flat().map(q => q.s).filter(x => x >= 0)).size || 1 : used), {kw, units, inv, vmax} = g; d = {...d, ...g};
  const ac = kw * units, voc = p.voc * 1.06, perStr = strMax(p, d.phase, vmax);
  // Mỗi mặt mái một hướng nắng nên không nối chung chuỗi.
  const perFace = own ? layout.map(l => new Set(l.map(q => q.s).filter(x => x >= 0)).size) : onFace.map(k => splitStr(k, perStr, zon ? 1 : up(units / used), Math.max(1, Math.floor(g.maxStr / used))).m);
  if (zon) for (let k = strsum(perFace); k < units; k++) { const i = perFace.reduce((b, m, j) => m && onFace[j] / m > onFace[b] / (perFace[b] || 1e-9) ? j : b, perFace.findIndex(Boolean)); if (i < 0 || onFace[i] / (perFace[i] + 1) < 4) break; perFace[i]++; }
  if (!own) layout.forEach((l, i) => { if (fa(CX, i).f.st === 'hai' && perFace[i] % 2 && l.length >= 4 * (perFace[i] + 1) && g.maxStr > strsum(perFace)) perFace[i]++; }); if (!own) layout.reduce((from, l, i) => { tagStrs(l, perFace[i], from, fa(CX, i).f.st); return from + perFace[i]; }, 0);
  if (!d.own) nameAll(layout);
  const count = {}; for (const q of layout.flat()) if (q.s >= 0) count[q.s] = (count[q.s] ?? 0) + 1; const sizes = Object.values(count), evenStr = sizes.every(x => x === sizes[0]);
  const strings = perFace.reduce((a, b) => a + b, 0), strLen = Math.max(0, ...sizes);
  // Khung thép tính theo diện tích tấm. Tấm kéo rời nhau thì khung dài ra theo, nên nhân thêm phần hở.
  const steelOf = l => { const n = l.length, box4 = d.own && n ? (Math.max(...l.map(q => q.u + q.w)) - Math.min(...l.map(q => q.u))) * (Math.max(...l.map(q => q.v + q.h)) - Math.min(...l.map(q => q.v))) : 0; return n ? n * p.a * p.b / ROOFS.khung.use * Math.max(1, box4 / (n * p.a * p.b * 1.06)) : 0; }, framed = layout.map((l, k) => mtOf(fa(d, k)) !== 'khung' ? [] : (F ? F[k].f : f).tl ? racksOf(l).map(q => q.pv) : [l]);
  const steel = framed.flat().reduce((t, l) => t + steelOf(l), 0), steelBy = {}; framed.forEach((L, k) => { if (L.length) { const st = (F ? F[k].fr : d.fr) ?? ''; steelBy[st] = (steelBy[st] ?? 0) + L.reduce((t, l) => t + steelOf(l), 0); } });
  const b = bom({...d, inv, n, kwp, kw, units, strings, strLen, steel, steelBy, layout, f, s, faces, ...(F ? {mix: mixOf(F, onFace)} : {})}), pe = d.pe;
  const rows = layout.reduce((t, l) => t + new Set(l.map(q => q.v)).size, 0), tx = r => `${r.runs > 1 ? r.runs + ' tuyến × ' : ''}${b.run} sợi × ${r.s} mm²`;
  const cables = [
    ['Cáp DC: đầu chuỗi pin tới cụm inverter', `${strings} chuỗi × 2 dây × ${b.dcw.s} mm²`, b.cab.dc],
    ['Cáp AC GRID: cụm inverter tới tủ tổng', tx(b.grid), b.cab.grid],
    ...(b.back ? [['Cáp AC Backup: cụm inverter tới tủ ưu tiên', tx(b.back), b.cab.back]] : []),
    ...(pe ? [['Dây PE đi riêng', `1 × ${b.peS} mm²${b.peB && b.peB !== b.peS ? ` và 1 × ${b.peB} mm²` : ''}`, b.cab.pe]] : []),
    ['Cáp CT, tín hiệu đo đếm', 'cáp tín hiệu chống nhiễu', b.cab.ct],
  ];
  return {...d, ...b, edge: d.edge ?? EDGE, inv, vmax, faces, s, f, max, n, kwp, onFace, perFace, layout, kw, units, ac, ratio: ac ? kwp / ac : 0, sizes, miss: own?.miss ?? [], strings, strLen, evenStr, perStr, vocCold: strLen * voc, cables, rows};
}
if (typeof module !== 'undefined') module.exports = {WALK, FRAMES, frKey, flipRacks, fa, colU, rowG, FRAMED, mtOf, frOf, racksOf, railLen, legOf, tiltOf, TILT, LOW, liveF, obsOf, cellsOn, capOn, putOn, roofName, zoneCap, flatRoof, roofCap, freeCells, overObs, OBS_GAP, INVS, BESS, invType, priceOf, pvPrice, btPrice, ivPrice, PVOUT, NORM, INVK, INVT, invPrice, invKey, MARKET, ROOFS, PANELS, estimate, year, cash, design, bom, market, kwhOf, billOf, homeBill, fitFace, acCable, irr, railsOf, battAdvice, strMax, EDGE, lift, railGap, zigzag, GAP, splitStr, share, placeFace, placeStrs, pickCells, tagStrs, PVid, STid, ZNid, idN};

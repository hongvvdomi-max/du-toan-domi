// Từ đầu bài (JSON) ra model.json và file .rb cho SketchUp, tính đúng như trang Dự toán Domi Solar.
// Dùng: node tao_model.js dau-bai.json thu-muc-ra
// Hoặc: node tao_model.js --model model.json thu-muc-ra     (chỉ ghép lại .rb từ model.json đã sửa)
'use strict';
const fs = require('fs'), path = require('path'), here = __dirname, src = f => fs.existsSync(path.join(here, f)) ? path.join(here, f) : path.join(here, '../../..', f);
for (const f of ['dien.js', 'calc.js', 'nha.js', 'thang.js', 'vach.js', 'model.js', 'sketchup.js']) Object.assign(globalThis, require(src(f)));
const args = process.argv.slice(2), only = args[0] === '--model'; if (only) args.shift(); const [file, dir = '.'] = args; if (!file) { console.log('Thiếu file đầu bài. Xem assets/dau-bai-mau.json'); process.exit(1); }
const read = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '')), builder = fs.readFileSync(path.join(here, 'domi_model.rb'), 'utf8'); let M;
if (only) M = read(file);
else {
  const q = read(file), panel = PANELS[q.panel ?? 'ja640'], flat = ['bt', 'khung'].includes(q.roofT), V = q.V ?? {}; if (!panel) { console.log('Mã tấm pin phải là một trong: ' + Object.keys(PANELS).join(', ')); process.exit(1); }
  const o = {type: 'home', kwh: 800, day: 45, cover: q.batt ? 75 : 50, roofT: 'ton', faces: 2, area: 100, len: 10, phase: 1, pv: PVOUT[q.tinh] ?? Object.values(PVOUT)[0], batt: 0, dir: 'doc', edge: .3, leg: 2.4, N: NORM, kw: 0, units: 0, ...q, panel, ...(flat ? {faces: 1} : {})}; if (q.zs?.length) { o.zs = zArrange(q.zs).zs; o.area = zArea(o.zs); }       // nhà kết hợp nhiều Zone
  const E = estimate(o, q.n ?? null), std = 15, d = {...o, n: E.panels, phase: E.phase, dPV: std, dGrid: std, dBack: std, dCT: std, pe: true, floors: q.floors ?? 2, rail: V.rail}; let R = movePanels(design(d), V);
  if (!R.n) { console.log('Mái không đặt được tấm nào. Kiểm tra diện tích, chiều dài mái, khoảng chừa mép.'); process.exit(1); }
  Object.assign(d, measure(R, V)); R = movePanels(design(d), V); M = skModel(R, V, {ten: q.ten});
}
fs.mkdirSync(dir, {recursive: true}); fs.writeFileSync(path.join(dir, 'model.json'), JSON.stringify(M, null, 1)); fs.writeFileSync(path.join(dir, 'domi-model.rb'), skRuby(M, builder));
console.log(JSON.stringify(M.cong_trinh, null, 1)); console.log(`${M.doi_tuong.length} đối tượng, ${M.khoi_luong.length} dòng khối lượng. Đã ghi model.json và domi-model.rb vào ${path.resolve(dir)}`);

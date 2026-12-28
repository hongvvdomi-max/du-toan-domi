// Danh sách công trình. Luôn lưu trên máy này. Mở trong Claude và đã nối Google thì mỗi công trình có một file Google Sheet riêng,
// cộng một file danh sách chung. Thông tin khách không nằm trong mã nguồn.
'use strict';
const JKEY = 'domi-cong-trinh-v2', LKEY = 'domi-file-danh-sach', LIST_NAME = 'Domi Solar, danh sách công trình';
const JOB_ST = ['Mới tính', 'Đã khảo sát', 'Đã báo giá', 'Đã ký', 'Đang lắp', 'Hoàn thành', 'Dừng'];
const jobsAll = () => { try { return JSON.parse(localStorage.getItem(JKEY)) ?? []; } catch { return []; } };
const jobsPut = L => { try { localStorage.setItem(JKEY, JSON.stringify(L)); return true; } catch { return false; } };
const jobKeep = j => { const L = jobsAll(), i = L.findIndex(x => x.id === j.id); if (i < 0) L.unshift(j); else L[i] = {...L[i], ...j}; return jobsPut(L); };

// ---------- Google Sheet ----------
const gg = {mcp: null, ask: null};
const google = () => gg.ask ??= !window.claude?.use ? Promise.resolve(null) : Promise.race([window.claude.use('mcp').catch(() => null), new Promise(r => setTimeout(r, 20000, null))]).then(m => { if (!m) gg.ask = null; return m; });
const readBack = r => { if (r?.payload && typeof r.payload === 'object') return r.payload; for (const c of r?.content ?? []) if (c.type === 'text') try { return JSON.parse(c.text); } catch {} try { return JSON.parse(r?.payload); } catch { return {}; } };
const callG = async (server, tool, input) => readBack(await (await google()).callTool(server, tool, input));
const sheetURL = id => `https://docs.google.com/spreadsheets/d/${id}/edit`;
const cellOf = v => ({userEnteredValue: v == null || v === '' ? {} : typeof v === 'number' ? {numberValue: v} : typeof v === 'object' ? {formulaValue: v.f} : {stringValue: String(v)}});
const rowsOf = L => L.map(r => ({values: r.map(cellOf)}));
const rgb = h => ({rgbColor: {red: parseInt(h.slice(1, 3), 16) / 255, green: parseInt(h.slice(3, 5), 16) / 255, blue: parseInt(h.slice(5, 7), 16) / 255}});
const write = (sheetId, L, row = 0, col = 0) => ({updateCells: {start: {sheetId, rowIndex: row, columnIndex: col}, rows: rowsOf(L), fields: 'userEnteredValue'}});
const paint = (sheetId, r0, r1, c0, c1, fmt, fields) => ({repeatCell: {range: {sheetId, startRowIndex: r0, endRowIndex: r1, startColumnIndex: c0, endColumnIndex: c1}, cell: {userEnteredFormat: fmt}, fields: fields.split(',').map(f => 'userEnteredFormat.' + f).join(',')}});
const headFmt = (id, r, n) => paint(id, r, r + 1, 0, n, {backgroundColorStyle: rgb('#102541'), textFormat: {bold: true, foregroundColorStyle: rgb('#ffffff')}, wrapStrategy: 'WRAP'}, 'backgroundColorStyle,textFormat,wrapStrategy');
const widths = (sheetId, W) => W.map((pixelSize, i) => ({updateDimensionProperties: {range: {sheetId, dimension: 'COLUMNS', startIndex: i, endIndex: i + 1}, properties: {pixelSize}, fields: 'pixelSize'}}));
const numFmt = (id, r0, r1, c0, c1, pattern = '#,##0') => paint(id, r0, r1, c0, c1, {numberFormat: {type: 'NUMBER', pattern}}, 'numberFormat');
const newSheet = async title => { const f = await callG('Google Drive', 'create_file', {title, contentMimeType: 'application/vnd.google-apps.spreadsheet'}), id = f.id ?? f.fileId ?? f.file?.id; if (!id) throw Error('Google không trả về mã file'); return id; };
const batch = (spreadsheetId, requests) => callG('Google Sheets', 'update_spreadsheet', {spreadsheetId, requests});

const LISTH = ['Mã', 'Cập nhật', 'Khách hàng', 'Số điện thoại', 'Địa chỉ', 'Loại', 'Công suất, kWp', 'Số tấm', 'Inverter', 'Pin, kWh', 'Vốn, đ', 'Tiết kiệm mỗi năm, đ', 'Hoàn vốn, năm', 'Trạng thái', 'File công trình'];
const BOMH = ['STT', 'Nhóm', 'Nội dung', 'Đơn vị', 'Số lượng', 'Giá net, đ', 'Hệ số', 'Đơn giá, đ', 'Thành tiền, đ', 'Ghi chú'];
const T_INFO = 101, T_BOM = 102, T_RUN = 103, T_DO = 104;
// j: dòng tóm tắt của công trình, R: kết quả thiết kế, đưa ra đúng những gì đang thấy trên màn hình.
function jobTables(j, R) {
  const info = [['CÔNG TRÌNH ' + (j.owner || j.pname || j.id), ''], ['Khách hàng', j.owner], ['Số điện thoại', j.phone], ['Địa chỉ', j.pname], ['Nơi lắp', j.prov], ['Loại công trình', j.kind], ['Điện vào nhà', `${R.phase} pha`], ['Tiền điện mỗi tháng, đ', Math.round(j.bill)], ['Điện dùng mỗi tháng, kWh', Math.round(j.kwh)], ['Dùng ban ngày, %', j.day], ['', ''],
    ['Công suất, kWp', +R.kwp.toFixed(2)], ['Tấm pin', `${R.n} tấm ${R.panel.brand} ${R.panel.model}`], ['Inverter', `${R.units > 1 ? R.units + ' × ' : ''}${R.inv.name}`], ['Pin lưu trữ', R.batt ? `${R.bn > 1 ? R.bn + ' × ' : ''}${R.bess.name}, tổng ${VN(R.batt, 1)} kWh` : 'Không'], ['Sản lượng mỗi năm, kWh', Math.round(R.gen)], ['Vốn, đ', R.total], ['Tiết kiệm mỗi năm, đ', Math.round(R.saving + R.income)], ['Hoàn vốn, năm', R.payback ? +R.payback.toFixed(1) : 'Trên 20'], ['Ghi chú', j.note], ['Cập nhật', new Date().toLocaleString('vi-VN')]];
  const gname = {}; for (const [t, ids] of GROUPS) for (const id of ids) gname[id] = t;
  const bom = [BOMH]; for (const [, ids] of GROUPS) for (const id of ids) for (const i of R.items.filter(i => i.g === id)) { const r = bom.length + 1; bom.push([r - 1, gname[id], i.name, i.unit, +i.qty.toFixed(3), i.k, i.j, {f: `=F${r}*G${r}`}, {f: `=E${r}*H${r}`}, i.note]); }
  for (const q of R.quote.filter(q => q.own)) { const r = bom.length + 1; bom.push([r - 1, 'Điều chỉnh', `Giá riêng của khách: ${q.name}`, 'gói', 1, q.sum - Math.round(q.qty * q.base), 1, {f: `=F${r}*G${r}`}, {f: `=E${r}*H${r}`}, '']); }
  bom.push(['', '', 'TỔNG CỘNG', '', '', '', '', '', {f: `=SUM(I2:I${bom.length})`}, '']); return {info, bom};
}
async function saveGoogle(j, R) {
  const {info, bom} = jobTables(j, R), run = [new Date().toLocaleString('vi-VN'), +R.kwp.toFixed(2), R.n, R.inv.name, R.batt || 0, R.total, Math.round(R.saving + R.income), R.payback ? +R.payback.toFixed(1) : 'Trên 20'];
  const refresh = [{repeatCell: {range: {sheetId: T_BOM, startRowIndex: 0}, cell: {}, fields: 'userEnteredValue,userEnteredFormat'}}, write(T_INFO, info), write(T_BOM, bom), headFmt(T_BOM, 0, BOMH.length), numFmt(T_BOM, 1, bom.length, 5, 6), numFmt(T_BOM, 1, bom.length, 7, 9), paint(T_BOM, bom.length - 1, bom.length, 0, BOMH.length, {textFormat: {bold: true}}, 'textFormat'), {appendCells: {sheetId: T_RUN, rows: rowsOf([run]), fields: 'userEnteredValue'}}];
  let id = j.sheet;
  if (id) try { await batch(id, refresh); } catch (e) { if (e?.code && e.code !== 'tool_error') throw e; id = null; }
  if (!id) {
    id = await newSheet(`Domi, ${j.owner || j.pname || 'công trình'}, ${VN(R.kwp, 2)} kWp`); const add = (sheetId, title, columnCount, rowCount = 200, frozenRowCount = 1) => ({addSheet: {properties: {sheetId, title, gridProperties: {rowCount, columnCount, frozenRowCount}}}});
    const todo = ['Khảo sát', 'Gửi báo giá', 'Ký hợp đồng', 'Nhận cọc', 'Giao vật tư', 'Lắp đặt', 'Nghiệm thu', 'Thu đủ tiền'].map(t => [t, 'Chưa làm', '', '', '', '']);
    await batch(id, [add(T_INFO, 'Thông tin', 2, 60), add(T_BOM, 'Khối lượng nội bộ', BOMH.length), add(T_RUN, 'Các lần tính', 8), add(T_DO, 'Theo dõi', 6),
      write(T_RUN, [['Lúc', 'Công suất, kWp', 'Số tấm', 'Inverter', 'Pin, kWh', 'Vốn, đ', 'Tiết kiệm mỗi năm, đ', 'Hoàn vốn, năm']]), headFmt(T_RUN, 0, 8), numFmt(T_RUN, 1, 200, 5, 7), write(T_DO, [['Việc', 'Trạng thái', 'Ngày', 'Người làm', 'Số tiền, đ', 'Ghi chú'], ...todo]), headFmt(T_DO, 0, 6), numFmt(T_DO, 1, 200, 4, 5),
      {setDataValidation: {range: {sheetId: T_DO, startRowIndex: 1, endRowIndex: 200, startColumnIndex: 1, endColumnIndex: 2}, rule: {condition: {type: 'ONE_OF_LIST', values: ['Chưa làm', 'Đang làm', 'Xong'].map(v => ({userEnteredValue: v}))}, showCustomUi: true}}},
      headFmt(T_INFO, 0, 2), numFmt(T_INFO, 1, 30, 1, 2, '#,##0.##'), paint(T_INFO, 1, 60, 1, 2, {horizontalAlignment: 'LEFT', wrapStrategy: 'WRAP'}, 'horizontalAlignment,wrapStrategy'), ...widths(T_INFO, [210, 420]), ...widths(T_BOM, [44, 200, 320, 70, 80, 110, 60, 110, 130, 260]), ...widths(T_RUN, [150, 110, 80, 220, 80, 120, 150, 110]), ...widths(T_DO, [160, 110, 110, 150, 130, 300])]);
    try { await batch(id, [{deleteSheet: {sheetId: 0}}]); } catch {}      // bỏ trang trống có sẵn
    j.sheet = id; jobKeep({id: j.id, sheet: id}); await batch(id, refresh);
  }
  await saveList(j, R, id); return id;
}
// File danh sách chung: mỗi công trình một dòng, tìm theo mã. Cột Trạng thái chỉ ghi khi đổi từ trong phần mềm.
async function saveList(j, R, id, again) {
  let L = localStorage.getItem(LKEY);
  if (!L) { const f = await callG('Google Drive', 'search_files', {query: `title = '${LIST_NAME}' and mimeType = 'application/vnd.google-apps.spreadsheet'`, excludeContentSnippets: true, pageSize: 1}); L = (f.files ?? f.items ?? [])[0]?.id ?? null; }
  const T = 201;
  if (!L) { L = await newSheet(LIST_NAME); await batch(L, [{addSheet: {properties: {sheetId: T, title: 'Công trình', gridProperties: {rowCount: 1000, columnCount: LISTH.length, frozenRowCount: 1}}}}, write(T, [LISTH]), headFmt(T, 0, LISTH.length), numFmt(T, 1, 1000, 10, 12), ...widths(T, [90, 130, 180, 120, 260, 100, 90, 70, 220, 80, 120, 130, 90, 110, 260]), {setBasicFilter: {filter: {range: {sheetId: T, startRowIndex: 0, startColumnIndex: 0, endColumnIndex: LISTH.length}}}}]); try { await batch(L, [{deleteSheet: {sheetId: 0}}]); } catch {} }
  localStorage.setItem(LKEY, L);
  const row = [j.id, new Date().toLocaleString('vi-VN'), j.owner, j.phone, j.pname, j.kind, +R.kwp.toFixed(2), R.n, `${R.units > 1 ? R.units + ' × ' : ''}${R.inv.name}`, R.batt || 0, R.total, Math.round(R.saving + R.income), R.payback ? +R.payback.toFixed(1) : 'Trên 20', j.status, sheetURL(id)];
  try { const v = await callG('Google Sheets', 'get_values', {spreadsheetId: L, range: "'Công trình'!A1:A1000"}), at = (v.values ?? []).findIndex(r => r?.[0] === j.id); await batch(L, at > 0 ? [write(T, [row], at)] : [{appendCells: {sheetId: T, rows: rowsOf([row]), fields: 'userEnteredValue'}}]); }
  catch (e) { if (again || e?.code && e.code !== 'tool_error') throw e; localStorage.removeItem(LKEY); return saveList(j, R, id, true); }      // file danh sách đã bị xóa thì lập lại
}
const googleSays = e => ({server_not_connected: 'Tài khoản Claude của bạn chưa nối Google Drive và Google Sheets. Vào phần Connectors để nối, rồi bấm lại.', denied: 'Bạn chưa cho phép trang này dùng Google Sheet.', rate_limited: 'Google đang bận. Chờ một phút rồi bấm lại.'})[e?.code] ?? 'Chưa ghi được Google Sheet. Bản lưu trên máy vẫn còn, bấm lại để thử tiếp.';

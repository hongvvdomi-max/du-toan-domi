// Danh sách công trình: một danh sách chung, mỗi công trình một dòng. Lưu trên máy này và một file Google Sheet chung khi mở trong Claude.
// Thông tin khách không nằm trong mã nguồn.
'use strict';
const JKEY = 'domi-cong-trinh-v2', LKEY = 'domi-file-danh-sach', LIST_NAME = 'Domi Solar, danh sách công trình';
const JOB_ST = ['Mới tính', 'Đã khảo sát', 'Đã báo giá', 'Đã ký', 'Đang lắp', 'Hoàn thành', 'Dừng'], JOB_SRC = ['Khách giới thiệu', 'Facebook', 'TikTok', 'Zalo', 'Website', 'Khách cũ', 'Đi thị trường'];
const TRACK = ['status', 'src', 'next', 'due', 'paid', 'note'];           // phần theo dõi, sửa được cả trên phần mềm lẫn trên Google Sheet
const jobsRaw = () => { try { return JSON.parse(localStorage.getItem(JKEY)) ?? []; } catch { return []; } };
const jobsAll = () => jobsRaw().filter(j => !j.gone), jobsGone = () => jobsRaw().filter(j => j.gone), jobGet = id => jobsRaw().find(j => j.id === id);
// Hết chỗ thì bỏ bớt các bản cũ của những công trình lâu không sửa, không bỏ công trình nào.
const jobsPut = L => { for (;;) { try { localStorage.setItem(JKEY, JSON.stringify(L)); return true; } catch { const j = L.filter(j => j.hist?.length).sort((a, b) => a.at - b.at)[0]; if (!j) return false; delete j.hist; } } };
const jobKeep = j => { const L = jobsRaw(), i = L.findIndex(x => x.id === j.id); if (i < 0) L.unshift({born: Date.now(), status: JOB_ST[0], ...j}); else L[i] = {...L[i], ...j}; return jobsPut(L); };
const trackOf = j => Object.fromEntries(TRACK.map(k => [k, j[k] ?? (k === 'status' ? JOB_ST[0] : k === 'paid' ? 0 : '')]));
const jobWait = () => jobsRaw().filter(j => (j.gone ?? j.at) > (j.pushed ?? 0) && (!j.gone || j.pushed));            // chưa đưa lên Google Sheet
const dmy = s => /^\d{4}-\d\d-\d\d$/.test(s ?? '') ? s.split('-').reverse().join('/') : s ?? '', ymd = s => { s = String(s ?? '').trim(); const m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/); return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : /^\d{4}-\d\d-\d\d$/.test(s) ? s : ''; };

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

const T_LIST = 202, TAB = 'Danh sách', LISTH = ['Mã', 'Cập nhật', 'Ngày tạo', 'Khách hàng', 'Số điện thoại', 'Địa chỉ', 'Tỉnh', 'Vị trí bản đồ', 'Loại', 'Công suất, kWp', 'Số tấm', 'Tấm pin', 'Inverter', 'Pin, kWh', 'Vốn, đ', 'Tiết kiệm mỗi năm, đ', 'Hoàn vốn, năm', 'Trạng thái', 'Nguồn khách', 'Việc tiếp theo', 'Ngày hẹn', 'Đã thu, đ', 'Ghi chú', 'at', 'Dữ liệu'];
const LISTW = [120, 130, 100, 170, 115, 250, 120, 210, 95, 85, 65, 170, 210, 75, 120, 125, 85, 110, 120, 200, 95, 120, 260, 90, 90], T_COL = {status: 17, src: 18, next: 19, due: 20, paid: 21, note: 22};
const slim = s => { const {scenes, hide, tab, step, look, page, ...k} = s ?? {}; return k; };
const listRow = j => { const q = j.sum ?? {}, day = t => t ? new Date(t).toLocaleDateString('vi-VN') : '', M = j.s?.M, js = JSON.stringify({s: slim(j.s), sum: q, born: j.born, log: j.log}); return [j.id, new Date(j.at).toLocaleString('vi-VN'), day(j.born), j.owner, j.phone, j.pname, j.prov, M?.lat != null ? pinURL(M) : '', j.kind, q.kwp ? +q.kwp.toFixed(2) : '', q.n ?? '', q.panel ?? '', q.inv ?? '', q.batt || 0, q.total ?? '', q.save ? Math.round(q.save) : '', q.total ? q.payback ? +q.payback.toFixed(1) : 'Trên 20' : '', j.gone ? 'Đã xóa' : j.status, j.src ?? '', j.next ?? '', dmy(j.due), j.paid || 0, j.note ?? '', String(j.gone ?? j.at), js.length < 49000 ? js : '']; };
const readList = async id => (await callG('Google Sheets', 'get_values', {spreadsheetId: id, range: `'${TAB}'!A1:X3000`})).values ?? [];
const soft = e => !e?.code || e.code === 'tool_error';            // lỗi do file, khác với lỗi chưa nối hoặc chưa cho phép
async function setList(id) {
  const n = LISTH.length, rule = (c, l) => ({setDataValidation: {range: {sheetId: T_LIST, startRowIndex: 1, endRowIndex: 3000, startColumnIndex: c, endColumnIndex: c + 1}, rule: {condition: {type: 'ONE_OF_LIST', values: l.map(userEnteredValue => ({userEnteredValue}))}, showCustomUi: true}}});
  await batch(id, [{addSheet: {properties: {sheetId: T_LIST, title: TAB, index: 0, gridProperties: {rowCount: 3000, columnCount: n, frozenRowCount: 1, frozenColumnCount: 4}}}}, write(T_LIST, [LISTH]), headFmt(T_LIST, 0, n), numFmt(T_LIST, 1, 3000, 14, 16), numFmt(T_LIST, 1, 3000, 21, 22), rule(17, [...JOB_ST, 'Đã xóa']), ...widths(T_LIST, LISTW), paint(T_LIST, 1, 3000, 17, 23, {backgroundColorStyle: rgb('#fff7e6')}, 'backgroundColorStyle'), {updateDimensionProperties: {range: {sheetId: T_LIST, dimension: 'COLUMNS', startIndex: 23, endIndex: 25}, properties: {hiddenByUser: true}, fields: 'hiddenByUser'}}, {setBasicFilter: {filter: {range: {sheetId: T_LIST, startRowIndex: 0, startColumnIndex: 0, endColumnIndex: n}}}}]);
}
// Tìm file danh sách chung, chưa có thì lập. Trả về {id, rows}.
async function openList(again) {
  let id = localStorage.getItem(LKEY);
  if (!id) { const f = await callG('Google Drive', 'search_files', {query: `title = '${LIST_NAME}' and mimeType = 'application/vnd.google-apps.spreadsheet'`, excludeContentSnippets: true, pageSize: 1}); id = (f.files ?? f.items ?? [])[0]?.id ?? null; }
  if (!id) { id = await newSheet(LIST_NAME); await setList(id); try { await batch(id, [{deleteSheet: {sheetId: 0}}]); } catch {} localStorage.setItem(LKEY, id); return {id, rows: [LISTH]}; }
  try { let rows; try { rows = await readList(id); } catch (e) { if (!soft(e)) throw e; await setList(id); rows = [LISTH]; } localStorage.setItem(LKEY, id); return {id, rows}; }
  catch (e) { if (again || !soft(e)) throw e; localStorage.removeItem(LKEY); return openList(true); }          // file đã bị xóa thì lập lại
}
// Phần theo dõi: ô nào người dùng sửa tay trên Google Sheet mà trên máy chưa sửa thì lấy theo Sheet.
function mergeTrack(j, r) { const syn = j.syn, out = {}; if (!syn) return out; for (const k of TRACK) { let v = r[T_COL[k]] ?? ''; v = k === 'due' ? ymd(v) : k === 'paid' ? +String(v).replace(/[^\d]/g, '') || 0 : String(v).trim(); if (k === 'status' && !JOB_ST.includes(v)) continue; const mine = trackOf(j)[k]; if (String(v) !== String(syn[k] ?? '') && String(mine) === String(syn[k] ?? '')) out[k] = v; } return out; }
// only: chỉ đưa một công trình lên. Không có only thì đồng bộ hai chiều cả danh sách.
async function syncList(only) {
  const {id, rows} = await openList(), at = {}, add = [], req = [], done = []; rows.forEach((r, i) => { if (i && r?.[0]) at[r[0]] = i; }); let got = 0;
  if (!only) for (const [k, i] of Object.entries(at)) { const r = rows[i], mine = jobGet(k), t = +r[23] || 0; if (r[17] === 'Đã xóa' || mine && (mine.gone || mine.at >= t)) continue;
    const v = (await callG('Google Sheets', 'get_values', {spreadsheetId: id, range: `'${TAB}'!Y${i + 1}:Y${i + 1}`})).values?.[0]?.[0]; let d; try { d = JSON.parse(v); } catch { continue; }
    const j = {...d, id: k, at: t, pushed: t, owner: r[3] ?? '', phone: r[4] ?? '', pname: r[5] ?? '', prov: r[6] ?? '', kind: r[8] ?? ''}; for (const f of TRACK) { const x = r[T_COL[f]] ?? ''; j[f] = f === 'due' ? ymd(x) : f === 'paid' ? +String(x).replace(/[^\d]/g, '') || 0 : f === 'status' && !JOB_ST.includes(x) ? JOB_ST[0] : String(x); } j.syn = trackOf(j); jobKeep(j); got++; }
  for (const j0 of only ? [jobGet(only)].filter(Boolean) : jobsRaw()) { let j = j0; const i = at[j.id]; if (j.gone && !i) continue; if (i) { const m = mergeTrack(j, rows[i]); if (Object.keys(m).length) { jobKeep({id: j.id, ...m, at: Date.now()}); j = jobGet(j.id); got++; } if (!only && (j.pushed ?? 0) >= (j.gone ?? j.at)) continue; req.push(write(T_LIST, [listRow(j)], i)); } else add.push(listRow(j)); done.push([j.id, j.gone ?? j.at, trackOf(j)]); }
  if (add.length) req.push({appendCells: {sheetId: T_LIST, rows: rowsOf(add), fields: 'userEnteredValue'}});
  for (let i = 0; i < req.length; i += 40) await batch(id, req.slice(i, i + 40)); for (const [k, pushed, syn] of done) jobKeep({id: k, pushed, syn}); return {id, sent: done.length, got};
}
const googleSays = e => ({server_not_connected: 'Tài khoản Claude của bạn chưa nối Google Drive và Google Sheets. Vào phần Connectors để nối rồi bấm lại.', denied: 'Bạn chưa cho phép trang này dùng Google Sheet.', rate_limited: 'Google đang bận. Chờ một phút rồi bấm lại.'})[e?.code] ?? 'Chưa ghi được Google Sheet. Bấm Đồng bộ để thử lại.';
// Danh sách ra file Excel, dùng khi không nối Google.
async function makeList(L) {
  await need('exceljs.min.js'); const wb = new ExcelJS.Workbook(), w = wb.addWorksheet('Danh sách', {views: [{state: 'frozen', ySplit: 1, xSplit: 4}]}), n = LISTH.length - 2; w.columns = LISTW.slice(0, n).map(x => ({width: x / 7.2})); w.addRow(LISTH.slice(0, n)); for (const j of L) w.addRow(listRow(j).slice(0, n));
  w.getRow(1).eachCell(c => { c.font = {bold: true, color: {argb: 'FFFFFFFF'}}; c.fill = {type: 'pattern', pattern: 'solid', fgColor: {argb: 'FF102541'}}; c.alignment = {wrapText: true, vertical: 'middle'}; }); w.getRow(1).height = 32; for (const c of [15, 16, 22]) w.getColumn(c).numFmt = '#,##0'; w.autoFilter = {from: {row: 1, column: 1}, to: {row: 1, column: n}};
  return {name: `Danh-sach-cong-trinh-${today()}.xlsx`, blob: new Blob([await wb.xlsx.writeBuffer()], {type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})};
}

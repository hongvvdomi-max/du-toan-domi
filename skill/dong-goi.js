// Đóng gói skill thành skill-zip.js để trang tải về được. Chạy lại mỗi khi sửa skill hoặc phần tính: node skill/dong-goi.js
'use strict';
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..'), sk = path.join(__dirname, 'domi-sketchup'), out = {};
for (const f of ['SKILL.md', 'assets/dau-bai-mau.json', 'scripts/tao_model.js', 'scripts/domi_model.rb']) out[f] = fs.readFileSync(path.join(sk, f), 'utf8');
for (const f of ['dien.js', 'calc.js', 'nha.js', 'thang.js', 'vach.js', 'model.js', 'sketchup.js']) out['scripts/' + f] = fs.readFileSync(path.join(root, f), 'utf8');
fs.writeFileSync(path.join(root, 'skill-zip.js'), `// Tự tạo bởi skill/dong-goi.js, đừng sửa tay.\nvar SKILLZIP = ${JSON.stringify(out)};\n`); console.log('Đã đóng gói', Object.keys(out).length, 'file');

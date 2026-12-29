---
name: domi-sketchup
description: Dựng mô hình SketchUp điện mặt trời mái nhà theo chuẩn Domi Solar từ đầu bài mái, nhà, thiết bị. Ra file Ruby chạy trong Ruby Console, có component, tag, scene cho LayOut và bảng khối lượng. Dùng khi người dùng nhắc SketchUp, Ruby Console, LayOut, model 3D của công trình điện mặt trời, hoặc đưa file model.json xuất từ trang Dự toán Domi Solar.
---

# Dựng model SketchUp theo chuẩn Domi Solar

Luôn trả lời bằng tiếng Việt, ngắn, dễ hiểu.

## Có hai cách vào

1. Người dùng đưa `model.json` xuất từ trang Dự toán Domi Solar: sửa trong file đó rồi ghép lại.

   `node scripts/tao_model.js --model model.json thu-muc-ra`

2. Người dùng chỉ kể đầu bài: chép `assets/dau-bai-mau.json`, điền số, rồi chạy.

   `node scripts/tao_model.js dau-bai.json thu-muc-ra`

Kết quả là `domi-model.rb` và `model.json`. Đưa cả hai cho người dùng. Không viết lại phần dựng hình bằng tay, phần đó nằm trong `scripts/domi_model.rb`.

## Đầu bài cần có

| Trường | Nghĩa |
|---|---|
| `roofT` | Loại mái: `ton` mái tôn, `ngoi` mái ngói, `bt` mái bằng bê tông, `khung` khung thép trên mái bằng |
| `faces` | Số mặt mái lắp pin, 1 hoặc 2 |
| `area`, `len` | Diện tích mái trống (m²), chiều dài mái dọc nóc (m) |
| `floors` | Số tầng |
| `floorH` | Chiều cao mỗi tầng, từ sàn tới sàn (m). Bỏ trống thì 3,4 m |
| `phase` | Số pha, 1 hoặc 3 |
| `n` | Số tấm. Bỏ trống thì tính theo `kwh` |
| `kwh`, `day` | Điện dùng mỗi tháng, phần trăm dùng ban ngày |
| `batt` | Pin lưu trữ (kWh), 0 là không có |
| `panel` | Mã tấm pin, mặc định `ja640` |
| `dir` | `doc` là chiều dài tấm dọc theo dốc mái, `ngang` là nằm ngang |
| `zs` | Chỉ dùng khi công trình có nhiều nhà hoặc nhiều loại mái. Danh sách nhà, mỗi nhà là một khối chữ nhật có một mái: `id` (`Z1`, `Z2`), `name`, `roofT`, `len` dài dọc nóc, `w` rộng, `faces`, `floors`, `floorH`, `pitch`. Zone nằm trên mái bằng của Zone khác thì ghi `on` là `id` của Zone đỡ. Có `zs` thì bỏ `roofT`, `faces`, `area`, `len` |
| `obs` | Vật cản: `f` mặt mái, `u` cách mép trái, `v` cách diềm, `w`, `d`, `h`, `n` tên. Đơn vị mét |

Thiếu loại mái, diện tích, chiều dài mái thì hỏi người dùng một lần. Các số khác dùng mặc định và nói rõ đang dùng mặc định nào.

## Sửa model.json

- `doi_tuong` là danh sách đối tượng, đơn vị mét. Trục x dọc nóc mái, y vào trong nhà, z lên cao.
- Loại: `tam` tấm pin, `hop` thiết bị treo tường, `thanh` rail, thép hộp, máng cáp, `ong` tuyến dây, `mat` tường và mái, `net` nét nhà.
- Mỗi đối tượng có `id`, `ma`, `do` (thuộc dòng khối lượng nào), `luong`, `dvt`. Thêm bớt đối tượng thì phải giữ các trường này, vì khối lượng đếm lại từ đó.
- Dời thiết bị thì phải sửa luôn điểm đầu, điểm cuối của tuyến dây nối vào nó và sửa `luong` theo chiều dài mới.
- `goc_nhin` là các scene cho LayOut. Tên bắt đầu bằng "Domi 0" đến "Domi 7". Không đổi tên, vì LayOut liên kết theo tên.

## Chuẩn Domi

- Tủ DB Solar màu cam, Tủ Tổng xám đậm, Tủ Ưu Tiên xanh lá. Có pin lưu trữ thì có cả tuyến GRID và Backup.
- Inverter và tủ DB cùng hàng, pin lưu trữ đặt thấp hơn. Công tơ gần trụ điện, dây không xuyên nhà.
- Mỗi tấm pin có 2 rail cách nhau khoảng 1,2 m. Dây tiếp địa đi cặp cáp DC lên tới rail.
- Không có hộp gom DC.
- Mã vật tư lấy từ `ma` có sẵn. Không có thì để trống, không tự đặt mã.

## Trước khi giao file

- Chạy lệnh, đọc phần in ra: số tấm, công suất, số đối tượng có đúng đầu bài không.
- Nói rõ: file chưa mở thử trong SketchUp. Người dùng chạy bằng Ruby Console: `load 'D:/duong-dan/domi-model.rb'`.
- Nếu người dùng báo lỗi, xin đúng dòng lỗi trong Ruby Console rồi sửa `scripts/domi_model.rb`.

# Dự toán Domi Solar

Phần mềm nội bộ tính hệ điện mặt trời mái nhà: dự toán, hiệu quả đầu tư, thiết kế 3D, bộ bản vẽ PDF và Excel báo giá. Chạy thẳng trên trình duyệt, không cần cài đặt hay build.

## Dùng thế nào

0. **Công trình**: danh sách khách chung, có trạng thái, việc tiếp theo, ngày hẹn, tiền đã thu, nhật ký và các bản đã lưu. Bấm **Khách mới** để tạo, hoặc nạp phiếu đầu bài Excel đã điền ở công trường.
1. **Dự toán**: nhập khách, tiền điện, số pha, mái. Chọn một trong ba cỡ hệ. Phần mềm gợi ý pin lưu trữ theo điện dùng ngày và đêm.
2. **Hiệu quả**: dòng tiền 10, 15, 20 năm, so sánh cỡ hệ, so sánh có pin và không pin.
3. **Thiết kế**: bốn bước Mái, Thiết bị, Đi dây, Báo giá.
   - Bản đồ: dán link Google Maps, dán ảnh chụp vệ tinh, chỉnh tỷ lệ bằng một đoạn đã biết chiều dài, chấm mái, vật cản, nhà bên. Tấm pin tự né vật cản.
   - Đi dây: bảng tính chọn dây và bảo vệ theo bộ IEC 60364, tương ứng TCVN 7447.
   - Khai báo chuỗi (string) theo hàng × cột, hoặc để phần mềm tự bố trí.
   - Trên mô hình 3D, chọn Kéo từng tấm hoặc Kéo cả chuỗi. Ctrl + Z để hoàn tác.
4. **Xuất file**: bản vẽ PDF, Excel gửi khách, Excel nội bộ có hệ số, PDF gộp cho Domi Note.

## Giá net và hệ số

Giá bán = giá net × hệ số. Kho này công khai nên **không ghi giá net, giá vốn hay thông tin khách vào mã**. Bản mở từ kho này chạy bằng giá bán tạm.

- Bấm **Đơn giá**, rồi **Nạp bảng giá** để đưa file giá (`Bang-gia-Domi-….json`) vào trình duyệt đang dùng.
- Bấm **Lưu bảng giá ra file** để lấy file đó từ bản nội bộ.
- `gia-net.js` là bảng giá của bản nội bộ, đã nằm trong `.gitignore`.

## Công trình

Mọi thay đổi tự lưu vào danh sách trong trình duyệt. Bản nội bộ trên Claude đồng bộ danh sách đó với một Google Sheet chung, mỗi công trình một dòng. Ảnh vệ tinh chỉ nằm trên máy đã dán ảnh.

## Các file

| File | Việc |
|---|---|
| `index.html`, `app.css`, `app.js` | Giao diện bốn tab, bảng đơn giá, lưu công trình |
| `calc.js` | Thiết bị, sản lượng, tiền điện, vật tư, chia chuỗi, né vật cản |
| `dien.js` | Chọn dây, CB, PE, ống luồn, bảng tính điện |
| `model.js` | Hình học nhà, khung thép, vị trí thiết bị, đường dây |
| `view3d.js` | Mô hình 3D và kéo thả |
| `draw.js` | Các trang bản vẽ |
| `export.js` | Xuất PDF và Excel |
| `ban-do.js` | Bản đồ, ảnh vệ tinh, vẽ mái và vật cản |
| `cong-trinh.js` | Danh sách công trình, Google Sheet chung |
| `dau-bai.js` | Phiếu đầu bài Excel, xuất và nạp |

Thư viện kèm theo: three.js, jsPDF, svg2pdf.js, ExcelJS. Phông Be Vietnam Pro.

Thiết kế cơ sở. Kết cấu mái, tiết diện dây và CB phải kiểm tra lại theo khảo sát và tài liệu hãng trước khi thi công.

# Dự toán Domi Solar

Phần mềm nội bộ tính hệ điện mặt trời mái nhà: dự toán, hiệu quả đầu tư, thiết kế 3D, bộ bản vẽ PDF và Excel báo giá. Chạy thẳng trên trình duyệt, không cần cài đặt hay build.

## Dùng thế nào

1. **Dự toán**: nhập khách, tiền điện, số pha, mái. Chọn một trong ba cỡ hệ. Phần mềm gợi ý pin lưu trữ theo điện dùng ngày và đêm.
2. **Hiệu quả**: dòng tiền 10, 15, 20 năm, so sánh cỡ hệ, so sánh có pin và không pin.
3. **Thiết kế**: bốn bước Mái, Thiết bị, Đi dây, Báo giá.
   - Khai báo chuỗi (string) theo hàng × cột, hoặc để phần mềm tự bố trí.
   - Trên mô hình 3D, chọn Kéo từng tấm hoặc Kéo cả chuỗi. Ctrl + Z để hoàn tác.
4. **Xuất file**: bản vẽ PDF, Excel gửi khách, Excel nội bộ có hệ số, PDF gộp cho Domi Note.

## Giá net và hệ số

Giá bán = giá net × hệ số. Kho này công khai nên **không ghi giá net, giá vốn hay thông tin khách vào mã**. Bản mở từ kho này chạy bằng giá bán tạm.

- Bấm **Đơn giá**, rồi **Nạp bảng giá** để đưa file giá (`Bang-gia-Domi-….json`) vào trình duyệt đang dùng.
- Bấm **Lưu bảng giá ra file** để lấy file đó từ bản nội bộ.
- `gia-net.js` là bảng giá của bản nội bộ, đã nằm trong `.gitignore`.

## Công trình

Nút **Lưu công trình** cất vào trình duyệt. Bản nội bộ trên Claude còn tạo một file Google Sheet cho mỗi công trình và một file danh sách chung.

## Các file

| File | Việc |
|---|---|
| `index.html`, `app.css`, `app.js` | Giao diện, ba tab, bảng đơn giá, lưu công trình |
| `calc.js` | Thiết bị, sản lượng, tiền điện, vật tư, chọn dây, chia chuỗi |
| `model.js` | Hình học nhà, khung thép, vị trí thiết bị, đường dây |
| `view3d.js` | Mô hình 3D và kéo thả |
| `draw.js` | Các trang bản vẽ |
| `export.js` | Xuất PDF và Excel |
| `cong-trinh.js` | Danh sách công trình, Google Sheet |

Thư viện kèm theo: three.js, jsPDF, svg2pdf.js, ExcelJS. Phông Be Vietnam Pro.

Thiết kế cơ sở. Kết cấu mái, tiết diện dây và CB phải kiểm tra lại theo khảo sát và tài liệu hãng trước khi thi công.

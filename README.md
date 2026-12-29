# Dự toán Domi Solar

Phần mềm nội bộ tính hệ điện mặt trời mái nhà: dự toán, hiệu quả đầu tư, thiết kế 3D, bộ bản vẽ PDF và Excel báo giá. Chạy thẳng trên trình duyệt, không cần cài đặt hay build.

## Dùng thế nào

0. **Công trình**: danh sách khách chung, có trạng thái, việc tiếp theo, ngày hẹn, tiền đã thu, nhật ký và các bản đã lưu. Bấm **Khách mới** để tạo, hoặc nạp phiếu đầu bài Excel đã điền ở công trường.
1. **Dự toán**: nhập khách, tiền điện, số pha, mái. Chọn một trong ba cỡ hệ. Phần mềm gợi ý pin lưu trữ theo điện dùng ngày và đêm.
2. **Hiệu quả**: dòng tiền 10, 15, 20 năm, so sánh cỡ hệ, so sánh có pin và không pin.
3. **Thiết kế**: bốn bước Mái, Thiết bị, Đi dây, Báo giá.
   - Bản đồ: bản web tự nhúng ảnh vệ tinh theo link Google Maps hoặc địa chỉ công trình, nút hình ngôi nhà đưa về giữa. Hoặc dán ảnh chụp vệ tinh, chỉnh tỷ lệ bằng một đoạn đã biết chiều dài, **Vẽ Mái** (mái đang có hiện sẵn, kéo mép hoặc góc để đổi kích thước, kéo trong mái để dời, hoặc chấm lại 3 điểm), nhà bên (kéo để dời, nút xanh để xoay, xóa được). Vuốt hai ngón để dời khung nhìn, chụm mở để thu phóng. Vật cản khai ở bước Mái. Tấm pin tự né vật cản.
   - **Chia tấm theo mái**: nhà có từ hai mặt mái thì mỗi mặt một dòng, sửa thẳng số tấm và số chuỗi. Chia đều giữ nguyên tổng số tấm, chia lại cho các mặt đang có pin. Chỉ mặt nào đổi số tấm mới xếp lại.
   - **Khung thép, mái bằng**: khai độ dốc khung và chỗ thấp nhất cách sàn. Trên mái bằng, tấm xếp thành từng dãy có khung riêng, mỗi dãy a hàng × b tấm. Bấm nút Dãy để chọn và dời cả dãy, hoặc chọn một cụm a × b rồi dời riêng, khung, rail, dây và khối lượng thép đi theo. Mái bằng ghi 0 độ là đặt sát mái, không có khung.
   - **Mẫu khung**: áp mái thấp, một dốc, hai dốc, khung cao, tam giác nhôm, đối trọng. Bấm vào khung trên 3D rồi chọn Thay đổi. Hai dốc, tam giác nhôm và đối trọng dùng cho mái bằng. Giá theo mẫu là giá bán tạm, số cân nặng là số ước.
   - **Vách thiết bị**: vách trong nhà vuông góc với tường, hốc âm vào tường, hoặc lắp trên tường ngoài. Tủ, inverter, pin nằm trên vách và đi theo khi kéo vách sang tường khác, nhà khác. Tường ngoài được khoét để nhìn vào. Bấm một món bất kỳ là chọn cả cụm, kéo món nào cũng dời cả cụm. Bấm thêm lần nữa thì chỉnh riêng món đó. Nút hai mũi tên đổi chiều dài vách.
   - **Dây từ mái xuống**: ống ngoài tường hoặc hộp gen trong nhà, kéo được. Cáp DC và dây PE đi theo và đo mét theo đường này.
   - **Bảng thông số**: bấm đối tượng nào ở góc nhìn nào cũng hiện quy cách của nó. Ở chế độ toàn màn hình, bảng nằm bên phải và sửa được ngay: loại mái, kích thước, số tầng, khung, tấm pin, chuỗi.
   - **Góc Tổng thể và Mặt cắt**: mặt cắt có thanh chỉnh góc mở, kéo ba nút nhỏ trên nền để dời và xoay, đồ đạc phía trước tự ẩn. Tổng thể là góc mở đầu, có nhà xung quanh (chọn để xoay hoặc xóa từng căn), đường, vỉa hè, cổng, trụ điện và công tơ nằm phía đường.
   - **Sunlight tracker**: nút mặt trời ở góc nhìn 3D. Mặt trời chạy trên vòng cung đúng hướng và độ cao theo tọa độ, ngày giờ và hướng nhà, kéo được quả mặt trời hoặc thanh giờ. Tô tấm bị che cả ngày hoặc lúc đang xem, bấm một tấm để xem từng giờ, có bảng 12 tháng xuất Excel. Chưa khai hướng thì coi mặt trước hướng Đông. Nút Đậm nhạt chỉnh độ đậm của tia nắng và bóng râm. Tia mảnh lướt qua mép nhà và chạm đúng chỗ góc bóng, tính từ khối 3D. Mặt trời neo ở rất xa: phóng to, thu nhỏ hay dời khung thì đứng yên, chỉ dời khi xoay góc nhìn, ở sau lưng người xem thì không thấy. Nắm vòng cung kéo ra vào, hoặc dùng thanh Vòng cung trong nút Đậm nhạt, để đổi bán kính.
   - **Công suất theo bức xạ**: mở Sunlight tracker là thấy kW lúc này, W/m² lên tấm và kWh từ sáng tới giờ đang xem, kèm biểu đồ cả ngày. Tính theo hướng, độ dốc từng mái, bóng che, nhiệt độ tấm và mức cắt của inverter. Ngày trung bình khớp sản lượng tháng của tỉnh dùng tính hoàn vốn, ngày nắng đẹp là trời trong. Nút Bây giờ chạy theo đồng hồ thật. Số ước tính, chưa tính lệch chuỗi
   - **La bàn** ở góc phải dưới Bản đồ: kéo kim vàng hoặc gõ số độ để chỉnh hướng mặt trước nhà, Sunlight tracker lấy theo. Bắc luôn ở trên như Google Maps. Có ảnh vệ tinh thì xoay nhà cho khớp ảnh, chưa có ảnh thì nhà bên xoay theo.
   - **Bản đồ**: bấm Dời bản đồ rồi kéo góc, cạnh ảnh để đổi cỡ, luôn khóa tỷ lệ; Xóa bản đồ thì nhà và tấm pin giữ nguyên
   - **Ẩn bảng bên phải** khi xem toàn màn hình: bấm mép khung. Đang ẩn mà chọn một món thì bảng tự hiện, bỏ chọn thì tự ẩn.
   - **Thư viện trên mái**: máy nước nóng 120, 150, 200 lít, bồn inox đứng và ngang 1000, 1500, 2000 lít. Tấm pin tự né. Kích thước là số ước, sửa theo hàng thật.
   - **Nhiều nhà**: mỗi nhà một thẻ, mở thẻ nào sửa thẻ đó. Trong thẻ có mái (loại, kích thước, tầng), khung đỡ nếu là mái bằng, rồi tấm pin và chuỗi (hàng × cột), chia đều, lắp đầy mái. Các nhà đứng kề nhau hoặc nằm trên mái bằng của nhà khác, kéo trên bản đồ hoặc 3D để dời, cạnh tự hút vào nhau. Phụ kiện tính theo từng loại mái.
   - **Chuyển mái**: kéo tấm, chuỗi hoặc cả cụm thả sang mái khác, hoặc chọn ở ô Đang ở mái. Chuỗi đi trọn thì giữ nguyên, tấm lẻ ghép vào chuỗi còn thiếu ở mái mới. Mái đủ sức chứa mà cụm cũ nằm giữa thì tự dồn lại.
   - **Dây các nhà**: Mặc định đi chung: dây ra khỏi mái từng nhà rồi gom vào một tuyến sát dưới diềm mái, xuống cùng một chỗ hoặc cùng trong hộp gen. Ở bước Đi dây khai được từng nhà đi chung hay đi riêng. Kéo đoạn ngang thì cả tuyến chung lên xuống, kéo đoạn đứng thì đổi chỗ ra khỏi mái của riêng nhà đó.
   - **Inverter và pin**: Solis, Deye, Huawei, Sungrow, Auxsol, Fox ESS; pin có thêm Dyness, Easyway. Pin áp cao và áp thấp được chặn khi ghép sai. Fox ESS P100 là máy liền pin, mỗi máy tự kèm 10 kWh.
   - **Chuột phải** (điện thoại là nhấn giữ) mở menu các việc với thứ đang trỏ: tấm, thiết bị, dây, nhà, vật cản hoặc nền trống.
   - Đi dây: bảng tính chọn dây và bảo vệ theo bộ IEC 60364, tương ứng TCVN 7447.
   - Hệ thống luôn tự bố trí trước. Kéo hoặc sửa chỗ nào thì mặt bằng được giữ lại, bấm **Về tự bố trí** để bỏ phần chỉnh tay.
   - Chọn trực tiếp trên bản đồ hoặc 3D theo Tấm, Dãy, Chuỗi, Mái, Nhà, Nhóm. Ctrl và bấm để chọn thêm, Shift và kéo để quét chọn. Delete xóa, R xoay 90°, Ctrl + D sao chép, Ctrl + Z hoàn tác, Ctrl + Y làm lại, phím mũi tên dời 10 cm.
   - Bấm chọn món nào thì món đó sáng viền cam, kéo để dời: tấm pin, thiết bị, tủ, máng, mọi dây, rail, vật cản, công tơ, trụ điện. Dây DC kéo trên mái thì chỉ đoạn trên mái chạy, kéo trên tường thì chỉ đoạn trên tường chạy, đi vòng qua góc và sang tường nhà khác được. Dây luôn dính hai đầu vào thiết bị, trụ điện đi theo công tơ và luôn đứng ngoài nhà.
   - Nút **Đo**: bấm hai điểm để đo, số đo bằng mm, đổi sang m được. Con trỏ bắt dính vào góc mái, góc tấm pin, góc tủ.
   - Bố trí tự động theo số tấm, công suất hoặc tối đa mặt bằng, chọn nhà cần lắp, xem trước rồi mới xác nhận. Nhóm chứa chuỗi, tấm lẻ và inverter.
   - Tab Đối tượng liệt kê mọi đối tượng có ID và cho biết từng dòng khối lượng lấy từ đâu.
   - **Thang leo sắt và lối đi rửa pin**: chèn ở mục Vật cản trên mái, nhóm Thang và lối đi. Thang tự bám tường hoặc khung, kéo hai đầu để đổi dài. Lối đi tự nằm song song mặt tấm pin, tránh chỗ sát mép mái. Khối lượng vào vật tư và báo giá.
   - Chiều dài dây mặc định đo trên mô hình, cộng 10% khi tính khối lượng. Gõ chiều dài vào ô thì theo số đã gõ.
4. **Xuất file**, mỗi bộ PDF khổ A3 là một file riêng, xem trước ở nút **Bản vẽ**:
   - **Thiết kế cơ sở**: dùng khi gặp khách lần đầu, không có giá. Phối cảnh nhiều góc, bốn mặt nhà, nắng và bóng bốn thời điểm, mặt bằng, chuỗi, sơ đồ, mặt cắt, đường dây, tiếp địa, khung, chi tiết lắp, thông số, vật tư chính.
   - **Báo giá**.
   - **Quy trình thi công**: tiến độ, an toàn, các bước theo đúng loại mái, bảng tính dây, phiếu đo kiểm, nghiệm thu và bảo trì.
   - **Thủ tục đăng ký**: công trình thuộc diện nào, trình tự từng diện, bán điện dư, hồ sơ và người phụ trách. Theo Nghị định 58/2025 và 243/2026, xem lại khi có văn bản mới.
   - Excel gửi khách, Excel nội bộ có hệ số và danh mục đối tượng, model SketchUp (file Ruby), skill dựng model cho AI.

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
| `index.html`, `app.css`, `app.js` | Giao diện bốn tab, bảng đơn giá, lưu công trình, tách khung thiết kế ra cửa sổ riêng |
| `calc.js` | Thiết bị, sản lượng, tiền điện, vật tư, chia chuỗi, né vật cản |
| `nha.js` | Nhiều nhà: xếp chỗ các nhà, mặt mái, chia tấm, hình khối |
| `vach.js` | Vách thiết bị, trục xuống, mặt cắt, khu đất |
| `nang.js` | Vị trí mặt trời, dò bóng che trên tấm pin |
| `dien.js` | Chọn dây, CB, PE, ống luồn, bảng tính điện |
| `model.js` | Hình học nhà, khung thép, vị trí thiết bị, đường dây |
| `doi-tuong.js` | Đối tượng có ID, nhóm tấm pin, chuỗi, bố trí tự động, nguồn khối lượng |
| `view3d.js` | Mô hình 3D và kéo thả |
| `thang.js` | Thang leo sắt, lối đi rửa pin: vị trí tự bắt, kéo dài, khối lượng |
| `draw.js` | Các trang bản vẽ, danh sách trang của bốn bộ tài liệu |
| `tai-lieu.js` | Trang của Quy trình thi công và Thủ tục đăng ký |
| `export.js` | Xuất PDF và Excel |
| `ban-do.js` | Bản đồ, ảnh vệ tinh, vẽ và kéo mái |
| `cong-trinh.js` | Danh sách công trình, Google Sheet chung |
| `dau-bai.js` | Phiếu đầu bài Excel, xuất và nạp |
| `sketchup.js` | Đổi thiết kế thành model SketchUp |
| `skill/` | Skill dựng model cho AI. Sửa xong chạy `node skill/dong-goi.js` để cập nhật `skill-zip.js` |

Thư viện kèm theo: three.js, jsPDF, svg2pdf.js, ExcelJS. Phông Be Vietnam Pro.

Thiết kế cơ sở. Kết cấu mái, tiết diện dây và CB phải kiểm tra lại theo khảo sát và tài liệu hãng trước khi thi công.

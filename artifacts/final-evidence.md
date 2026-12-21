# Đối chiếu sân đình mùa thu

[Kéo so sánh](compare.html) · [Ảnh camera gốc](qa/hero.png) · [Báo cáo baseline](qa/report.json)

Ghi chú này mô tả lượt kiểm tra ban đầu. Các ảnh bổ sung và video có thể chỉ có trên máy đã chạy kiểm thử. `npm run build` tạo `san-thu.html`, `npm run verify` tạo các ảnh trong `qa`, và `npm run tour` tạo `courtyard.mp4`. Những đầu ra này được loại khỏi Git, ngoại trừ ảnh hero và report baseline đã chọn.

## Mốc hình chiếu

Camera trực giao, góc phương vị 46° tính từ +Z, nhìn xuống 28,35°. Tỷ lệ 34,5 pixel mỗi mét trên mặt phẳng ảnh ở 1793 × 877. Mặt sân XZ rộng 21,87 × 18,88 m theo tỷ lệ giả định. Cao độ nền sân bằng 0, nền đường bằng −0,08 m và sàn cổng cao 0,54 m. Mặt khuất, tỷ lệ thật và vật liệu được ước lượng từ một ảnh.

Mốc ảnh gốc được chọn bằng mắt. Cột hình chiếu tính từ tọa độ dựng trong mã nguồn. Sai số là khoảng cách Euclid trên ảnh tại từng mốc, chỉ phản ánh vị trí các điểm này.

| Mốc | Ảnh gốc (px) | Hình chiếu (px) | Độ lệch (px) |
| --- | --- | --- | --- |
| Góc sân phía sau | 830, 174 | 826.94, 168.02 | 6.72 |
| Góc phải | 1355, 424 | 1351.07, 425.75 | 4.3 |
| Góc trước | 891, 647 | 882.52, 640.61 | 10.62 |
| Góc trái | 356, 380 | 358.39, 382.88 | 3.74 |
| Chân trụ trái | 507, 507 | 510.05, 508.51 | 3.41 |
| Trụ giữa trái | 568, 539 | 570.21, 538.09 | 2.39 |
| Trụ giữa phải | 661, 584 | 662.48, 583.46 | 1.57 |
| Chân trụ phải | 723, 611 | 723.35, 613.39 | 2.42 |

Bóng lá, độ xốp của rơm, hoa văn và độ cũ trên mái khác bản gốc. Mặt khuất được dựng để xem ở các góc lân cận. Mô hình người ưu tiên dáng và trang phục khi nhìn từ trên cao. Gió và lá rơi do mã điều khiển, cư dân có chuyển động nhẹ tại chỗ.

## Kiểm thử bản production

- TypeScript và Vite build thành công. Vite báo một gói JavaScript khoảng 877 kB trước gzip, khoảng 253 kB sau gzip. Scene cần Three.js ngay khung đầu.
- [Báo cáo Playwright](qa/report.json) ghi nhận Chrome 159 trên Windows, WebGPU ở hai kích thước desktop. Không có lỗi trang, tải tài nguyên hay shader trong các lượt kiểm tra.
- Lượt đo 1920 × 1080 ghi 180 khoảng khung hình trong 3001,9 ms, tương đương 59,96 fps. Trung vị 16,7 ms, p95 18 ms. Đây là nhịp requestAnimationFrame trên máy thử, chưa phải thời gian riêng của GPU. Trình duyệt báo bộ điều hợp NVIDIA Ampere khi kiểm tra.
- 100 lượt vẽ, khoảng 1,48 triệu tam giác tính cả các pass, 55 geometry và 11 texture. Bóng nắng 4096², MSAA, GTAO từ depth và normal. Dung lượng texture ước tính theo renderer khoảng 184 MiB. Bản nhẹ dùng bóng 2048² cập nhật mỗi bốn khung hình.
- Zoom và xoay làm đổi ảnh. Phím Home ở thời gian cố định đưa ảnh về cùng độ sáng tại mọi pixel kiểm tra. [Kiểm tra chuyển động](qa/motion.webm) ghi nhận cây, lá và nhân vật thay đổi theo thời gian.
- Đã ép WebGL2 ở kích thước 390 × 844 trong Chrome trên máy tính. Chưa đo trên điện thoại thật. Đã kiểm tra HTML độc lập qua đường dẫn file với mạng tắt, xác nhận WebGPU, phát lại chuyển động và preset cổng.
- Bản [video di chuyển camera](courtyard.mp4) ghi trực tiếp từ canvas 1920 × 940. Đã đọc được 359 khung hình.

Nguồn dựng cảnh là các module trong [src](../src). Không có model hoặc texture từ dịch vụ bên ngoài. Ảnh tham chiếu trong trang so sánh do người dùng cung cấp. Quy trình tham khảo các skill director, graphics và QA từ [threejs-game-skills](https://github.com/majidmanzarpour/threejs-game-skills/tree/def2d5b/skills). Kho skill được tải riêng và không lưu trong repo project.

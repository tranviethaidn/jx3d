# Ba Lăng Huyện (jx3d)

Scene 3D tương tác tái hiện làng Ba Lăng huyện trong Võ Lâm Truyền Kỳ, dựng bằng
Three.js (WebGPU, tự chuyển WebGL2 khi cần) và TypeScript. Toàn bộ hình học,
vật liệu và nhân vật được tạo bằng code, không dùng model ngoài.

## Có gì trong scene

- Làng ven biển: cổng làng, chính điện, thư viện, chợ, nhà dân, bến thuyền, đảo hoa đào, rừng và thú hoang.
- 35 NPC đặt đúng vị trí theo bản đồ gốc, có hoạt ảnh sinh hoạt hằng ngày và character sheet riêng cho từng nhân vật (`src/npc/character-sheets/`).
- Thời tiết: nắng (bình minh/trưa/chiều), mưa, giông bão, tuyết, phản chiếu vũng nước.
- Chế độ hiển thị Tự động/Cao/Trung/Thấp: tự đo máy lúc mở trang, đổi tay trong bảng Tùy chọn, lựa chọn được lưu lại.
- Trang loading bến thuyền bình minh, bản đóng gói một file HTML chạy offline.

## Xem trực tuyến

Bản chạy trên web: https://tranviethaidn.github.io/jx3d/ (tự cập nhật mỗi lần push lên `main`).

## Chạy thử

Cần Node 24+ và Chrome/Edge mới.

```bash
npm ci
npm run dev        # mở http://127.0.0.1:5188
npm run build      # build production + file offline artifacts/san-thu.html
```

Điều khiển: kéo chuột xoay camera, cuộn để thu phóng, WASD di chuyển,
phím `1`–`9` tới các địa điểm, `M` xem toàn cảnh, `F` theo dõi thú,
`H` ẩn/hiện giao diện. Bảng **Tùy chọn** góc trên phải đổi thời tiết,
địa điểm và chế độ hiển thị.

Tham số URL tiện ích: `?rain`, `?storm`, `?snow`, `?time=dawn`,
`?view=map`, `?low`, `?webgl`.

## Cấu trúc

- `src/village/` — nhà cửa, địa hình, bến thuyền, cây cối, thú hoang.
- `src/npc/` — vị trí (`positions.ts`), nhân vật, hoạt ảnh, character sheet.
- `src/weather.ts`, `src/display.ts` — thời tiết và cấu hình hiển thị.
- `docs/` — bối cảnh dự án và quy trình phát triển. `artifacts/` — ghi chú tiến độ và bản offline.

## Ghi chú

Dự án fan-made, phi thương mại, làm để học và chia sẻ. Ba Lăng huyện và các
NPC là tên gọi thuộc về Võ Lâm Truyền Kỳ; vị trí NPC đối chiếu từ bản đồ
cộng đồng trên nubagame.com. Character sheet và ảnh loading là ảnh AI tạo riêng
cho dự án. Font Dancing Script theo SIL Open Font License (xem
`public/dancing-script/LICENSE`).

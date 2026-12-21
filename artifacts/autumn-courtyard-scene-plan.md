# Kế hoạch tái dựng Autumn Courtyard — Three.js / WebGPU

## 1. Mục tiêu và giới hạn

Tái dựng scene 3D khớp ảnh tham chiếu tại camera cố định trước, sau đó mới thêm chuyển động môi trường. Phạm vi là environment scene, chưa bao gồm combat, nhiệm vụ, UI hay game loop.

Ảnh nguồn được lưu cùng project tại [reference.png](reference.png). Đây là kế hoạch ban đầu. Trạng thái triển khai hiện tại nằm trong [project context](../docs/PROJECT_CONTEXT.md) và [ghi chú bàn giao](game-progress.md).

Một ảnh không xác định duy nhất hình học, camera, tỷ lệ thực hoặc mặt khuất. “Chính xác” ở đây được đánh giá bằng hình chiếu tại camera tham chiếu; không tuyên bố phục dựng kiến trúc hoặc lịch sử chính xác. Các số đo dưới đây là giả thuyết khởi đầu, phải hiệu chỉnh bằng render so sánh.

## 2. Phân tích hình ảnh

- Khung hình rộng khoảng 2.04:1, không có đường chân trời; camera nhìn xiên xuống, cảm giác orthographic hoặc perspective tiêu cự dài. Không nên mặc định góc isometric chuẩn 35.264°.
- Trọng tâm là sân lát đá rộng, hình tứ giác trên ảnh; phần trống có chủ ý làm nền cho người và bóng cây.
- Cổng đá dạng paifang nằm trước sân, lệch trái: bốn trụ, ba lối mở, mái nhỏ nhiều tầng, phù điêu và chân đế bậc cấp. Đây là asset quan trọng nhất ở tiền cảnh.
- Phía trên phải là chính điện/cổng nhà mái ngói nâu vàng, cột gỗ tối, cửa sâu, bậc đá và đôi linh vật đá. Tháp đá có chòi gỗ nằm cạnh phải; một khối đá khác bị cắt ở mép trên.
- Trên trái là dãy nhà mái ngói xám có gian mở bán hàng/xưởng: bàn, giỏ, chum và vải treo tạo điểm kể chuyện.
- Mép trái và dưới trái có các mái nhà cắt khung, tạo lớp tiền cảnh và cảm giác khu làng tiếp tục bên ngoài.
- Dưới phải có nhà nhỏ mái rơm, giàn gỗ, dụng cụ, chum, hàng rào và đá tảng; cần giữ silhouette mái rơm tách biệt với mái ngói.
- Tường trắng cũ, chân đá, mái ngói chạy quanh phía sau và bên phải. Lối đất nối vòng bên ngoài sân.
- Cây xanh vàng chiếm đa số; cây lá đỏ tạo điểm nhấn ở trên trái, phía sau và dưới phải. Có bụi thấp, cỏ, hoa trắng/vàng, đá và lá rụng theo cụm.
- Khoảng hơn một chục người mặc cổ phục, kích thước nhỏ, đứng rải thưa. Cần đếm và đặt lại theo ảnh khi làm manifest, tránh phân bố ngẫu nhiên.
- Nắng ấm, bóng đổ dài theo hướng chủ yếu sang phải/dưới ảnh; ánh sáng trời ở bóng râm trung tính hơn. Hướng đèn trong world phải suy ra sau khi khóa camera.
- Hình ảnh sắc nét xuyên suốt, không cần DOF mạnh, bloom rõ hoặc fog dày. Cảm giác giàu chi tiết đến từ hình khối, vật liệu và bóng đổ.

## 3. Các mốc để khớp camera

Tọa độ ảnh chuẩn hóa: u từ trái sang phải, v từ trên xuống dưới. Bảng là ước lượng bằng mắt, chưa phải kết quả đo pixel. Khi triển khai phải đặt mốc trực tiếp lên ảnh và lưu tọa độ chính xác.

| Mốc | u | v | Vai trò |
| --- | --- | --- | --- |
| Đỉnh sân phía sau | 0.46 | 0.20 | Chiều sâu sân |
| Góc phải sân | 0.76 | 0.48 | Chiều rộng, hướng trục |
| Góc trước sân | 0.45 | 0.73 | Khung và tỷ lệ |
| Góc trái sân, bị cổng che một phần | 0.21 | 0.43 | Giới hạn sân |
| Tâm silhouette cổng đá | 0.35 | 0.52 | Hero foreground |
| Tâm mặt đứng chính điện | 0.66 | 0.23 | Cân bằng kiến trúc |
| Tâm nhà mái rơm | 0.76 | 0.70 | Lớp dưới phải |
| Tâm gian hàng mở | 0.21 | 0.23 | Lớp trên trái |

Thứ tự solve: hướng hai trục cạnh sân → pitch/yaw camera → tỷ lệ sân → frustum/zoom → target và offset → chiều cao kiến trúc. Không chỉnh từng nhà để bù lỗi camera toàn cục.

Khởi đầu với OrthographicCamera, pitch khoảng 35–45° xuống mặt đất, yaw khoảng 35–55° so với trục sân. Nếu các cạnh/chiều cao không thể khớp đồng thời, thử PerspectiveCamera FOV đứng khoảng 15–25° với camera ở xa. Các khoảng này chỉ dùng để tìm nghiệm.

Giả định 1 unit = 1 m, người cao 1.65–1.75 m; sân thử khoảng 28 × 22 m, vùng cảnh khoảng 65 × 55 m. Chọn frustum từ tỷ lệ người và sân trên ảnh, không coi kích thước này là số đo thật. Dùng mặt đất XZ, Y hướng lên, tâm sân làm gốc.

## 4. Kiến trúc và asset

| Nhóm | Cách dựng | Chi tiết quyết định |
| --- | --- | --- |
| Cổng đá | Model riêng trong DCC, xuất GLB | Bốn trụ, ba nhịp, mái cong, phù điêu, chân trụ, bậc và ram dốc |
| Chính điện | Model riêng + kit gỗ/ngói | Độ dốc mái, độ vươn diềm, đầu hồi, hàng cột và độ sâu hiên |
| Tháp và tường | Kit đá, tường trát, chòi gỗ | Khối đá không đều, chân tường, nắp ngói, cửa mở |
| Nhà phụ | 3–5 biến thể từ kit | Roof footprint đúng, mặt đứng có độ sâu, mái cắt khung |
| Nhà mái rơm | Model riêng | Rơm phủ dày, diềm xơ, bề mặt thành từng bó |
| Sân đá | Patch mesh + bộ đá biên | Viên chữ nhật lệch hàng, ron tối, vỡ cạnh, biến thiên xám/nâu |
| Cây | 4–6 mẫu cây, biến thể màu/tỷ lệ | Nhánh bất đối xứng, tán có lỗ thủng, mật độ và silhouette khớp ảnh |
| Bụi/cỏ/hoa | Cụm mesh và alpha card | Cụm dày ở chân tường, rìa đường; tránh rải đều |
| Đạo cụ | Kit 20–35 món tái sử dụng | Bàn, chum, giỏ, sọt, vải, thùng, giàn, hàng rào, đá |
| Người | 4–6 base rig + biến thể phục trang | Silhouette áo dài, bảng màu trầm, vị trí và hướng nhìn |

Số lượng là budget sản xuất đề xuất, không phải số vật thể đã đếm chính xác trong ảnh.

Không tạo toàn cảnh bằng một lần image-to-3D: dễ sai bố cục, mái nhà và tỷ lệ. Có thể dùng generation để hỗ trợ texture hoặc prop phụ; hero architecture cần model có kiểm soát theo ảnh. Không dùng ảnh tham chiếu làm background thay thế scene.

Ưu tiên geometry cho silhouette, mái cong, cột, bậc, diềm và đá lớn. Phù điêu, vân gỗ, ron đá nhỏ dùng normal/bake. Ngói ở silhouette dùng geometry; phần giữa mái dùng patch mesh/normal để tránh hàng nghìn mesh riêng.

## 5. Vật liệu và ánh sáng

- Bộ PBR: đá sân, đá chạm, đá tháp, tường vữa, gỗ tối, ngói xám, ngói nâu, rơm, đất và lá. Dùng atlas/trim sheet khi hợp lý.
- Mỗi vật liệu cần biến thiên ở ba mức: mảng lớn do tuổi/mưa; vết trung bình do mòn/rêu; vi chi tiết từ normal/roughness. Không chỉ phủ noise đồng đều.
- Rêu và bẩn tập trung ở chân tường, khe đá, chân bậc và vùng khuất. Đất chuyển tiếp với sân bằng mảng vật liệu/mesh phủ sát bề mặt, không để đường cắt sạch tuyệt đối.
- Lá dùng alpha test, kiểm tra alpha-to-coverage nếu pipeline hỗ trợ tốt; kiểm soát số lớp chồng. Shading hai mặt và độ sáng lá cần kiểm tra để tránh mặt dưới đen.
- Một directional sun làm nguồn sáng chính; environment mềm làm fill, không chiếu ambient quá mạnh làm mất chiều sâu.
- Bóng tĩnh kiến trúc có thể bake vào lightmap; người và tán rung dùng shadow động. Khi phối hợp phải tránh nhân bóng hai lần.
- Shadow frustum chỉ bao vùng cần thấy; thử map 2048 trước, tăng 4096 khi aliasing còn ảnh hưởng. Bias/normal bias kiểm tra ở chân cột, mái và người.
- AO/contact shadow bổ sung ở chân vật thể, dưới hiên, giữa bậc; không dùng AO để thay bóng nắng.
- Tone mapping và exposure được khóa sớm. Điều chỉnh màu để giữ đá xám ấm, gỗ nâu tối, cây xanh vàng và điểm nhấn đỏ; bloom tắt mặc định.

## 6. Thiết kế kỹ thuật Three.js / WebGPU

Stack: TypeScript + Vite + Three.js, khóa phiên bản cụ thể và lockfile lúc bắt đầu. WebGPURenderer là renderer chính; kiểm tra backend thực tế trong diagnostics vì renderer có thể tự fallback WebGL2.

Tài liệu hiện hành:
- WebGPURenderer: https://threejs.org/docs/pages/WebGPURenderer.html
- OrthographicCamera: https://threejs.org/docs/pages/OrthographicCamera.html
- RenderPipeline: https://threejs.org/docs/pages/RenderPipeline.html
- InstancedMesh: https://threejs.org/docs/pages/InstancedMesh.html

Dùng node materials/TSL cho gió lá, biến thiên màu và blend vật liệu. Không chuyển nguyên các recipe GLSL onBeforeCompile/EffectComposer dành cho WebGL từ repo skill sang pipeline WebGPU. Post dùng RenderPipeline của phiên bản đã khóa; kiểm tra addon AO/AA bằng một scene nhỏ trước khi chọn.

Pipeline mục tiêu: scene HDR → AO tùy chất lượng → tone mapping/color output → AA phù hợp. Tránh chuyển color space hoặc tone mapping hai lần. Nếu cần g-buffer phải xác minh material/pass trên phiên bản thực tế.

GLB cho mesh, KTX2 cho texture phù hợp, mesh compression nếu đo được lợi ích tải. Texture màu khai báo sRGB; normal/roughness/AO là dữ liệu tuyến tính. Kiểm tra uv/lightmap channel theo bản Three.js đã khóa.

Instancing cho cây cùng mẫu, lá, cỏ, ngói patch, đá và prop lặp. Chia batch theo cụm không gian để culling có tác dụng; không gom cả bản đồ thành một batch khổng lồ. Không instance rig người như mesh tĩnh thông thường.

Chuyển động: wind nhẹ theo world position và trọng số cành/lá; ít lá rơi, người idle chậm. Cần đồng bộ biến dạng với shadow pass. Seed và thời điểm animation có thể khóa để chụp đối chiếu.

Đề xuất cấu trúc:

```text
src/render/       renderer, pipeline, quality, diagnostics
src/scene/        camera-match, lighting, courtyard, buildings
src/materials/    material-library, foliage-nodes, ground-nodes
src/environment/ foliage-scatter, wind, leaf-particles
src/characters/  population, animation
src/debug/       reference-overlay, landmarks, capture
public/assets/   models, textures, lightmaps
config/          reference-camera.json, scene-layout.json, asset-manifest.json
artifacts/       captures, comparisons, performance
```

## 7. Trình tự dựng và cổng nghiệm thu

| Chặng | Việc làm | Điều kiện chuyển bước |
| --- | --- | --- |
| A — Đo ảnh | Đánh mốc, phân lớp, chốt vùng che khuất và manifest | Có ảnh mốc, danh mục asset và giả thuyết camera |
| B — Blockout | Sân, đường, cổng, khối mái, tháp, tán cây proxy và người chuẩn | Render xám cùng tỷ lệ khung; các mốc chính lệch dưới khoảng 1–2% đường chéo ảnh |
| C — Mẫu hoàn chỉnh | Hoàn thiện cổng + góc sân + một cây + mái chính | Đạt silhouette, scale chi tiết và lighting trước khi nhân rộng |
| D — Kiến trúc | Các nhà, mái, tường, bậc, tháp, rơm | Overlay cạnh mái và footprint khớp; đủ lớp tiền/trung/hậu cảnh |
| E — Surface | Vật liệu, ánh sáng, sân, dirt, lightmap/AO | So ảnh grayscale và màu; bóng đúng hướng, không mất contact |
| F — Trang trí | Tán cây, bụi, hoa, prop và người theo manifest | Mật độ theo từng vùng khớp ảnh; giữ khoảng trống sân |
| G — Chuyển động | Gió, idle, lá rơi rất nhẹ | Video không lộ trượt chân, rung đồng pha hoặc bóng tách lá |
| H — Tối ưu | Instancing, LOD, texture, culling, quality tiers | Đạt budget trên thiết bị kiểm thử đã ghi tên; hình ảnh còn khớp |
| I — Đối chiếu | Capture final, overlay, difference và crop | Có bằng chứng hình ảnh + thông số renderer/backend + các sai lệch còn lại |

Không đánh bóng texture khi camera/blockout còn sai. Không nhân rộng foliage khi mẫu cây đầu tiên chưa đạt silhouette và bóng.

## 8. Budget và kiểm chứng

Budget khởi đầu cho desktop GPU tầm trung, chưa phải số đã đo: 1920×1080, mục tiêu 60 fps, tổng frame khoảng 16.7 ms; 1–2 triệu triangle nhìn thấy; 200–350 draw calls cho main view trước các pass phụ; texture resident khoảng 256–512 MB. Các mức phải điều chỉnh sau vertical slice; foliage overdraw, shadow và post có thể là nút thắt trước triangle count.

Chất lượng cao: geometry mái/cổng đầy đủ, bóng sắc hợp lý, foliage dày. Mức trung bình: giảm shadow map, mật độ cỏ và post. Ưu tiên giữ silhouette kiến trúc và bố cục hơn chi tiết nhỏ. Giới hạn DPR để tránh chi phí pixel tăng ngoài kiểm soát.

Ghi CPU/GPU timing nếu API cho phép, draw calls, triangles, texture estimate, kích thước render, DPR, browser, GPU và backend. Kiểm tra máy hỗ trợ WebGPU và một lượt fallback riêng; fallback không được tính là đã kiểm chứng WebGPU.

Capture cùng kích thước ảnh nguồn, camera/exposure/seed/time cố định. Bộ so sánh gồm overlay 50%, cạnh silhouette, grayscale, 5 crop (cổng, chính điện, gian hàng, nhà rơm, cây/sân). Difference pixel chỉ là công cụ tìm sai lệch, không phải một điểm số duy nhất cho chất lượng.

Tiêu chí nhìn: đúng tỷ lệ khoảng trống, cổng và mái không lệch, bóng thống nhất, đá không lặp lộ, foliage không thành khối cầu, chân người/đạo cụ chạm đất. Build production không lỗi; asset không 404; resize không méo hình; không phát sinh shader error.

## 9. Rủi ro và quyết định mặc định

- Camera gần orthographic là giả thuyết, cần thử nghiệm B để chốt.
- Mặt khuất dựng đủ hợp lý; ưu tiên camera tham chiếu trước khi cam kết xoay tự do 360°.
- Độ giống phụ thuộc phần lớn vào asset kiến trúc và foliage được author kỹ. WebGPU hỗ trợ thực thi pipeline, không tự tạo chất lượng mỹ thuật.
- Recipe trong repo là tài liệu tham khảo; những phần WebGL cần chuyển sang thiết kế tương thích WebGPU có kiểm chứng.
- Chưa có benchmark thiết bị, chưa tạo model hoặc render; toàn bộ budget và thông số camera là giá trị dự kiến.
- Không tự thêm HUD, hiệu ứng chiến đấu, đèn phát sáng mạnh hoặc thời tiết làm khác ảnh.

Đầu ra triển khai cần có: source app, bộ asset có nguồn/license, camera/layout manifest, ảnh đối chiếu, video chuyển động ngắn, báo cáo performance và danh sách sai lệch còn lại.

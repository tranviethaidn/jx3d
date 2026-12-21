# jx3d project skills

Bộ skill dành riêng cho project jx3d. Hướng dẫn được chọn lọc và viết lại từ threejs-game-skills và CloudAI-X/threejs-skills theo kiến trúc Three.js r184 / WebGPU và quá trình dựng scene thực tế của project.

## Chọn skill

| Skill | Áp dụng khi |
| --- | --- |
| [jx3d-scene-director](jx3d-scene-director/SKILL.md) | Yêu cầu rộng, cần chọn module, phối hợp các bước hoặc bàn giao |
| [jx3d-reference-architecture](jx3d-reference-architecture/SKILL.md) | Phân tích ảnh, dựng/sửa nhà, căn vị trí và tích hợp asset |
| [jx3d-webgpu-rendering](jx3d-webgpu-rendering/SKILL.md) | Vật liệu, ánh sáng, post, lỗi shader, profiling |
| [jx3d-world-expansion](jx3d-world-expansion/SKILL.md) | Thêm đường, khu vực, địa hình, culling và vòng đời tài nguyên |
| [jx3d-environment-life](jx3d-environment-life/SKILL.md) | Cây, cỏ, hoa, NPC, gió và hiệu ứng môi trường |
| [jx3d-interaction](jx3d-interaction/SKILL.md) | Camera, viewer, input, giao diện xem nhà và gameplay được yêu cầu |
| [jx3d-qa-release](jx3d-qa-release/SKILL.md) | Kiểm thử, evidence, Git, build, offline export và triển khai |

Ví dụ dùng trong chat hoặc chỉ dẫn cho agent

- Dùng $jx3d-reference-architecture dựng riêng ngôi nhà theo bảng phân tích mới.
- Dùng $jx3d-world-expansion mở thêm con đường phía sau chính điện.
- Dùng $jx3d-webgpu-rendering tìm nguyên nhân scene giật khi tăng mật độ cây.
- Dùng $jx3d-qa-release kiểm tra bản production trước khi push.

## Cách agent đọc

Bắt đầu từ AGENTS.md của repo. Yêu cầu rộng dùng scene-director. Yêu cầu hẹp đọc trực tiếp skill phù hợp. Chỉ tải các reference cần cho công việc hiện tại.

Thư mục .skill là vị trí người dùng yêu cầu cho project này. Các runner có thể không tự khám phá thư mục tùy chỉnh này. AGENTS.md liên kết catalog để agent đọc trực tiếp, không cần cài toàn cục. Nếu runner hỗ trợ đăng ký skill, trỏ tới từng thư mục con có SKILL.md. Không cần tải kho threejs-game-skills để sử dụng bộ này.

## Kiểm tra bộ skill

Chạy từ repo

```powershell
python .skill/scripts/validate_pack.py
```

Script kiểm tra cấu trúc, frontmatter, metadata và các liên kết file cục bộ. Kiểm tra này không chứng minh một thay đổi scene đạt chất lượng thị giác.

[Ánh xạ nguồn và các điều chỉnh](PROVENANCE.md) ghi rõ phần kế thừa. [Thông báo giấy phép](UPSTREAM-LICENSE.txt) giữ giấy phép của nguồn tham khảo.

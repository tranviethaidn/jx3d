// Vị trí 35 NPC Ba Lăng huyện, người dùng tự chỉnh và chốt ngày 2026-12-20.
// Nguồn: chấm NPC trên bản đồ nubagame.com/thu-vien-vo-lam/ban-do/ba-lang-huyen-53/
// đối chiếu tương đối vào scene (nhà lớn trên web = thư viện phía bắc), sau đó người dùng
// kéo thả từng chấm trên ảnh scene nhìn từ trên xuống (1600x1000, ?view=map) để chốt.
// worldX/worldZ là toạ độ mặt đất của scene (Y hướng lên, 1 đơn vị = 1 mét giả định),
// tính từ pixel qua góc camera map: azimuth 46 độ, target fromMap(-16, 1).
// Agent nạp NPC vào scene dùng thẳng worldX/worldZ; x/y là pixel gốc để đối chiếu lại ảnh.
// Không tự dời các vị trí này khi chưa có ý kiến người dùng.

export interface NpcPosition {
  id: number
  name: string
  /** Pixel trên ảnh scene 1600x1000 (?view=map) */
  x: number
  y: number
  /** Toạ độ mặt đất trong scene */
  worldX: number
  worldZ: number
}

export const npcPositions: NpcPosition[] = [
  { id: 1, name: 'Thuyền phu Bính 1', x: 635, y: 78, worldX: -154.6, worldZ: -62.5 },
  { id: 2, name: 'Lãng nhân 6', x: 1116, y: 272, worldX: -36.0, worldZ: -86.4 },
  { id: 3, name: 'Thư sinh 3', x: 1535, y: 262, worldX: 21.7, worldZ: -151.3 },
  { id: 4, name: 'Chủ tửu điếm Giáp', x: 923, y: 397, worldX: -31.9, worldZ: -26.9 },
  { id: 5, name: 'Đệ tử Cái Bang', x: 872, y: 411, worldX: -35.7, worldZ: -15.9 },
  { id: 6, name: 'Đệ tử Thiếu Lâm', x: 853, y: 419, worldX: -36.4, worldZ: -11.1 },
  { id: 7, name: 'Lãng nhân 3', x: 820, y: 436, worldX: -36.8, worldZ: -2.0 },
  { id: 8, name: 'Nữ trung niên 5', x: 767, y: 424, worldX: -47.5, worldZ: 2.9 },
  { id: 9, name: 'Bé trai 1', x: 782, y: 431, worldX: -43.6, worldZ: 2.4 },
  { id: 10, name: 'Thợ rèn 2', x: 823, y: 469, worldX: -28.0, worldZ: 5.7 },
  { id: 11, name: 'Thuyền phu Giáp', x: 1465, y: 468, worldX: 64.1, worldZ: -90.2 },
  { id: 12, name: 'Đệ tử Thiên Nhẫn 1', x: 940, y: 480, worldX: -8.4, worldZ: -9.1 },
  { id: 13, name: 'Chủ tạp hoá', x: 865, y: 493, worldX: -15.8, worldZ: 5.3 },
  { id: 14, name: 'Dã tẩu', x: 970, y: 496, worldX: 0.0, worldZ: -9.6 },
  { id: 15, name: 'Nam thanh niên 4', x: 626, y: 469, worldX: -56.3, worldZ: 35.0 },
  { id: 16, name: 'Đệ Đường Môn', x: 895, y: 499, worldX: -10.0, worldZ: 2.3 },
  { id: 17, name: 'Thuyền phu Bính', x: 1478, y: 505, worldX: 75.4, worldZ: -83.0 },
  { id: 18, name: 'Nga Mi Ni Cô Diệu Như', x: 1004, y: 523, worldX: 11.8, worldZ: -8.0 },
  { id: 19, name: 'Nam thanh niên 15', x: 779, y: 508, worldX: -24.4, worldZ: 21.8 },
  { id: 20, name: 'Nam trung niên 9', x: 869, y: 519, worldX: -8.6, worldZ: 11.1 },
  { id: 21, name: 'Đệ tử Võ Đang', x: 980, y: 538, worldX: 12.2, worldZ: -0.8 },
  { id: 22, name: 'Nam trung niên 13', x: 951, y: 555, worldX: 12.3, worldZ: 7.7 },
  { id: 23, name: 'Đệ tử Thiên Vương 2', x: 899, y: 546, worldX: 2.5, worldZ: 13.3 },
  { id: 24, name: 'Ông già ất', x: 741, y: 507, worldX: -30.1, worldZ: 27.2 },
  { id: 25, name: 'Dược 1', x: 872, y: 563, worldX: 3.0, worldZ: 21.5 },
  { id: 26, name: 'Đệ tử Thúy Yên môn', x: 808, y: 542, worldX: -11.6, worldZ: 25.8 },
  { id: 27, name: 'Đệ tử Ngũ Độc', x: 935, y: 564, worldX: 12.3, worldZ: 12.3 },
  { id: 28, name: 'Chủ dược điếm 1', x: 857, y: 573, worldX: 3.4, worldZ: 26.2 },
  { id: 29, name: 'Bé gái 1', x: 1010, y: 583, worldX: 27.9, worldZ: 5.8 },
  { id: 30, name: 'Bán tôm cá 2', x: 982, y: 580, worldX: 23.1, worldZ: 9.3 },
  { id: 31, name: 'Nam trung niên 3', x: 702, y: 527, worldX: -30.6, worldZ: 37.9 },
  { id: 32, name: 'Xa phu Đinh', x: 798, y: 592, worldX: -0.3, worldZ: 39.6 },
  { id: 33, name: 'Bà già Giáp', x: 935, y: 616, worldX: 25.6, worldZ: 25.1 },
  { id: 34, name: 'Nữ thanh niên 12', x: 896, y: 627, worldX: 22.7, worldZ: 33.6 },
  { id: 35, name: 'Thủ khố', x: 922, y: 487, worldX: -9.2, worldZ: -4.7 },
]

// Bảng cấu hình hiển thị: dữ liệu khai báo sẵn 3 mức, áp lên renderer lúc
// mở trang hoặc khi người dùng bấm nút. Scene và code dựng cảnh không đổi.

export type QualityMode = 'auto' | 'high' | 'medium' | 'low'
export type QualityTier = Exclude<QualityMode, 'auto'>

export interface QualityPreset {
  /** Trần tổng điểm ảnh render (triệu px) */
  megaPixels: number
  shadowSize: number
  shadowRadius: number
  /** Hậu kỳ AO/grade (chỉ WebGPU) */
  post: boolean
  /** Cập nhật bóng mỗi N khung khi trời nắng */
  shadowEvery: number
}

export const qualityPresets: Record<QualityTier, QualityPreset> = {
  high:   { megaPixels: 3.0, shadowSize: 4096, shadowRadius: 2.55, post: true,  shadowEvery: 1 },
  medium: { megaPixels: 1.8, shadowSize: 2048, shadowRadius: 1.8,  post: true,  shadowEvery: 2 },
  low:    { megaPixels: 1.1, shadowSize: 1024, shadowRadius: 1.4,  post: false, shadowEvery: 4 },
}

const KEY = 'jx3d-quality'

export function storedQualityMode(opts: URLSearchParams): QualityMode {
  const q = opts.get('quality')
  if (q === 'auto' || q === 'high' || q === 'medium' || q === 'low') return q
  if (opts.has('low')) return 'low'
  try {
    const saved = localStorage.getItem(KEY)
    if (saved === 'auto' || saved === 'high' || saved === 'medium' || saved === 'low') return saved
  } catch { /* file:// hoặc trình duyệt chặn */ }
  return 'auto'
}

export function saveQualityMode(mode: QualityMode) {
  try { localStorage.setItem(KEY, mode) } catch { /* bỏ qua */ }
}

/** Đo máy một lần lúc loading để chọn mức cho chế độ Tự động. */
export function detectTier(gpu: boolean): QualityTier {
  const coarse = matchMedia('(pointer: coarse)').matches
  const cores = navigator.hardwareConcurrency || 4
  const memory = (navigator as { deviceMemory?: number }).deviceMemory || 4
  const pixels = innerWidth * innerHeight * Math.min(devicePixelRatio, 2) ** 2
  if (coarse && innerWidth < 900) return cores >= 8 && memory >= 6 ? 'medium' : 'low'
  if (!gpu) return 'medium'
  if (cores >= 12 && memory >= 8 && pixels <= 3_200_000) return 'high'
  return 'medium'
}

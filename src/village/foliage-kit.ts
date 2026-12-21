import * as T from 'three/webgpu'
import { attribute, normalViewGeometry, positionLocal, sin, uniform, vec3 } from 'three/tsl'
import { botanicalAtlas } from '../botany-atlas'
import { rng } from '../masonry'

const V = T.Vector3
const UP = new V(0, 1, 0)
const VIEW = new V(0.633, 0.475, 0.611)
const TAU = Math.PI * 2
const BASE_ROCK = new T.DodecahedronGeometry(1, 2).getAttribute('position')

export const PALETTES = {
  bark: [0x433327, 0x5a4433, 0x594635, 0x453324, 0x3e332b],
  maple: [0x97331e, 0xb6492b, 0xb73324, 0xd2633e, 0x9a2d1b],
  blossom: [0xd58192, 0xf8b4c1, 0xca6f8b, 0xf6c1bd],
  amber: [0xeb7822, 0xf7ad2b, 0xc14210, 0xec5d10],
  olive: [0xa1ae39, 0x839334, 0xadae3f, 0xaab739, 0x799128, 0x718438],
  oak: [0x728638, 0x566928, 0x889146, 0x576629, 0x66803d, 0x869449],
  willow: [0x647947, 0x516236, 0x62773c, 0x768340, 0x91984e, 0x837834],
  ochre: [0xa7a04c, 0x8a8634, 0x9b963e, 0xb2a54e, 0x7c7b2b],
  deep: [0x556922, 0x4f5e18, 0x334711, 0x485821, 0x596e29],
  gold: [0xd3bd3b, 0xcab025, 0xacb12e, 0xba9d2b, 0xa4a332],
  grass: [0x838230, 0x7c8521, 0x81892c, 0xa4a739, 0xb99a44, 0x757433],
  stones: [0x685d52, 0x918071, 0x71655b, 0x77695b, 0x685e55],
}

/** Indexed mesh builder matching the courtyard botanical shader attributes. */
export class FoliageBatch {
  p: number[] = []
  n: number[] = []
  c: number[] = []
  uv: number[] = []
  i: number[] = []
  wind: number[] = []

  vertex(p: T.Vector3, n: T.Vector3, color: T.Color, u = 0, v = 0, wind = 0) {
    this.p.push(p.x, p.y, p.z)
    this.n.push(n.x, n.y, n.z)
    this.c.push(color.r, color.g, color.b)
    this.uv.push(u, v)
    this.wind.push(wind)
  }

  empty() {
    return this.p.length === 0
  }

  mesh(material: T.Material, label: string) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(this.p, 3))
    geo.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(this.c, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    geo.setAttribute('flutter', new T.Float32BufferAttribute(this.wind, 1))
    geo.setIndex(this.i)
    const mesh = new T.Mesh(geo, material)
    mesh.name = label
    mesh.receiveShadow = mesh.castShadow = true
    return mesh
  }
}

export interface SharedFoliageMaterials {
  atlas: T.CanvasTexture
  canopy: T.MeshStandardNodeMaterial
  verge: T.MeshStandardNodeMaterial
  bark: T.MeshStandardMaterial
  setTime: (seconds: number) => void
  dispose: () => void
}

/** Create shared atlas and wind-deformed node materials for all village expansion zones. */
export function createSharedFoliageMaterials(): SharedFoliageMaterials {
  const time = uniform(0)
  const atlas = botanicalAtlas(rng(94121))
  const flutter = attribute<'float'>('flutter', 'float')
  const makeWindMat = (cutoff: number) => {
    const mat = new T.MeshStandardNodeMaterial()
    // A spray represents a volume of leaves with an upward normal field.
    // Keep that field lit from either side during a full camera orbit.
    mat.normalNode = normalViewGeometry
    mat.map = atlas
    mat.roughness = 0.93
    mat.vertexColors = true
    mat.alphaTest = cutoff
    mat.side = T.DoubleSide
    mat.shadowSide = T.DoubleSide
    const breeze = sin(positionLocal.z.mul(0.82).add(time.mul(1.9)).add(positionLocal.x.mul(0.45)))
    const tremor = sin(positionLocal.x.mul(2.2).add(positionLocal.y).add(time.mul(3.73)))
    const wind = breeze.add(tremor.mul(0.39)).mul(flutter)
    mat.positionNode = positionLocal.add(vec3(wind, wind.mul(0.24), wind.mul(-0.5)))
    return mat
  }
  // Keep the narrow blades and fine foliage visible after atlas mipmapping
  // in the aerial view. Flowers use the same alpha-tested verge material.
  const canopy = makeWindMat(0.24)
  const verge = makeWindMat(0.22)
  const bark = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 })
  return {
    atlas,
    canopy,
    verge,
    bark,
    setTime(seconds: number) {
      time.value = seconds
    },
    dispose() {
      atlas.dispose()
      canopy.dispose()
      verge.dispose()
      bark.dispose()
    },
  }
}

function vector(angle: number, length: number, height: number) {
  return new V(Math.cos(angle) * length, height, Math.sin(angle) * length)
}

export function makeBotanyHelpers(r: () => number) {
  const range = (a: number, b: number) => a + (b - a) * r()
  const pick = <U>(a: U[]): U => a[Math.floor(r() * a.length)]!
  const tone = (shades: number[], gain = 1) => new T.Color(pick(shades)).multiplyScalar(gain)
  const scatter = (p: T.Vector3, w: number, h: number, d = w) =>
    p.clone().add(new V(range(-w, w), range(-h, h), range(-d, d)))

  function branch(timber: FoliageBatch, start: T.Vector3, end: T.Vector3, base: number, top: number, n = 5) {
    const offset = timber.p.length / 3
    const dir = end.clone().sub(start).normalize()
    const axis = dir.clone().cross(Math.abs(dir.y) > 0.92 ? VIEW : UP).normalize()
    const other = dir.clone().cross(axis).normalize()
    for (let j = 0; j < n; j++) {
      const a = (j * TAU) / n
      const normal = axis.clone().multiplyScalar(Math.cos(a)).addScaledVector(other, Math.sin(a))
      const color = tone(PALETTES.bark, range(0.82, 1.4))
      timber.vertex(start.clone().addScaledVector(normal, base), normal, color)
      timber.vertex(end.clone().addScaledVector(normal, top), normal, color)
      const k = offset + j * 2
      const l = offset + ((j + 1) % n) * 2
      timber.i.push(k, l, k + 1, l, l + 1, k + 1)
    }
  }

  function spray(batch: FoliageBatch, start: T.Vector3, axis: T.Vector3, w: number, tile: number, color: T.Color, sway: number) {
    const dir = axis.clone().normalize()
    const side = dir.clone().cross(scatter(VIEW, 0.43, 0.39)).normalize().multiplyScalar(w / 2)
    if (side.clone().cross(dir).dot(VIEW) < 0) side.negate()
    const normal = dir.clone().multiplyScalar(0.51).addScaledVector(UP, 0.87).normalize()
    const k = batch.p.length / 3
    const u = (tile % 4) * 0.25
    const v = 1 - Math.floor(tile / 4) * 0.25
    const low = color.clone().multiplyScalar(tile >= 14 ? 0.92 : 0.52)
    for (const sign of [-1, 1]) {
      const n = normal.clone().addScaledVector(side, (0.55 * sign) / w).normalize()
      const x = sign === 1 ? u + 0.25 : u
      batch.vertex(start.clone().addScaledVector(side, sign), n, low, x, v - 0.25)
      batch.vertex(start.clone().addScaledVector(side, sign).add(axis), n, color, x, v, sway)
    }
    batch.i.push(k, k + 2, k + 1, k + 1, k + 2, k + 3)
  }

  function addTree(
    timber: FoliageBatch,
    canopy: FoliageBatch,
    x: number,
    z: number,
    h: number,
    spread: number,
    palette: number[],
    density = 1,
    y = -0.1,
    flowerTiles = false,
    distant = false,
  ) {
    let p = new V(x, y, z)
    const radius = Math.min(h * 0.045, spread * 0.079)
    const roots = distant ? 0 : h >= 6.0 ? 6 : 5
    for (let i = 0; i < roots; i++) {
      const e = p.clone().add(vector((i * TAU) / roots + range(-0.2, 0.2), radius * range(1.9, 3.6), -0.03))
      branch(timber, p.clone().addScaledVector(UP, radius * 2.5), e, radius * 0.76, 0.022, 6)
    }
    const side = r() * TAU
    const steps = distant ? 8 : h > 4.2 ? 12 : 9
    const twigCount = distant ? 2 : h > 4.2 ? 4 : 3
    const leanX = range(-0.115, 0.115) * h / steps
    const leanZ = range(-0.115, 0.115) * h / steps
    const startBranchStep = Math.floor(steps * range(0.24, 0.43))
    const lateralGrowth = range(0.66, 1.14)
    const arch = range(0.14, 0.38)
    const isAccent = palette === PALETTES.maple || palette === PALETTES.blossom
    for (let i = 0; i < steps; i++) {
      const f = i / steps
      const rad = radius * Math.pow(1 - f, 1.42)
      const next = scatter(p, h * 0.022, 0).add(new V(leanX, h / steps, leanZ))
      branch(timber, p, next, rad * 1.17, rad * 0.95, !distant && rad > 0.1 ? 8 : 5)
      if (i >= startBranchStep) {
        const angle = side + i * 2.4 + range(-0.26, 0.26)
        const size = spread * range(0.62, 1.04) * Math.sin(0.77 + f * 2.12)
        const dir = vector(angle, size, h * (1 - f) * range(0.29, 0.68))
        dir.z *= lateralGrowth
        let node = p
        for (let s = 1; s <= 3; s++) {
          const q = scatter(p.clone().addScaledVector(dir, s / 3), (0.07 * h) / 3, 0.012 * h)
          q.y += s === 3 ? 0 : dir.y * arch
          branch(timber, node, q, rad * (4 - s) * 0.21 + 0.006, rad * (3.5 - s) * 0.21 + 0.004, distant ? 3 : 5)
          node = q
          if (s === 1) continue
          const family = isAccent ? 4 : pick([0, 2, 6])
          for (let j = 0; j < twigCount; j++) {
            const twig = node.clone().add(vector(angle + range(-1.8, 1.8), range(0.08, 0.39) * spread, range(0.019, 0.17) * h))
            branch(timber, node, twig, rad * 0.21 + 0.007, 0.009, distant ? 3 : 4)
            const cGain = palette === PALETTES.blossom ? range(1.27, 1.83) : range(0.86, 2.26) * (0.66 + f * 0.64)
            const leafColor = tone(palette, cGain)
            const length = Math.min(1.51, spread * 0.235 + 0.58) * (isAccent ? 0.84 : h < 5.5 ? 0.88 : 1) * (distant ? 1.41 : 1)
            const count = Math.max(1, Math.floor(range(2.5, 6.2) * density))
            for (let l = 0; l < count; l++) {
              const from = twig.clone().lerp(node, r() * 0.5)
              const a = angle + range(-2.41, 2.41)
              // Distant sprays connect directly to their twig. Subpixel branchlets
              // are the most expensive part of the high-detail village trees.
              const tip = distant ? from : from.clone().add(vector(a, length * range(0.1, 0.48), length * range(0.07, 0.44)))
              if (!distant) branch(timber, from, tip, 0.012, 0.005, 3)
              const d = vector(a, length * range(0.59, 1.17), length * range(-0.23, 0.88))
              const tile = flowerTiles && r() < 0.32 ? pick([11, 12, 13]) : family + (r() > 0.52 ? 1 : 0)
              const col = flowerTiles && tile >= 11 ? new T.Color(1.5, 1.46, 1.4) : leafColor
              spray(canopy, tip, d, length * range(0.74, 1.15), tile, col, length * 0.048)
            }
          }
        }
      }
      p = next
    }
  }

  function addBush(verge: FoliageBatch, p: T.Vector3, height: number, leaves: number[], flowers: number) {
    const a = r() * TAU
    for (let i = 0; i < 16; i++) {
      const t = i * 2.4 + a
      const rad = Math.sqrt(r())
      const dir = vector(t, height * 1.15 * rad, height * (1.04 - rad * 0.52) * range(0.91, 1.67))
      const pos = p.clone().addScaledVector(dir, 0.33)
      const scale = Math.min(1.35, height)
      spray(verge, p, dir, scale * range(0.84, 1.21), pick([1, 3, 6, 7]), tone(leaves, range(0.77, 2.04)), 0.029)
      if (i < 7 && flowers) {
        spray(verge, pos, dir.clone().multiplyScalar(0.96), scale * 0.69, flowers, new T.Color(1.65, 1.57, 1.52), 0.035)
      }
    }
  }

  function addRock(timber: FoliageBatch, p: T.Vector3, w: number, h: number, d: number) {
    const color = tone(PALETTES.stones)
    const a = r() * TAU
    const getPoint = (j: number) => {
      const pt = new V().fromBufferAttribute(BASE_ROCK, j)
      const amp = 1 + Math.sin(10 * pt.x - 2 * pt.y + pt.z * 5 + a) * 0.12 + Math.cos(19 * pt.z + 10 * pt.y + a) * 0.074
      pt.y = Math.min(0.76, pt.y + pt.x * 0.25)
      pt.x += pt.y * 0.14
      return pt.multiplyScalar(amp).multiply(new V(w, h, d)).applyAxisAngle(UP, a).add(p)
    }
    for (let j = 0; j < BASE_ROCK.count; j += 3) {
      const x = getPoint(j)
      const y = getPoint(j + 1)
      const z = getPoint(j + 2)
      const n = y.clone().sub(x).cross(z.clone().sub(x)).normalize()
      const cr = color.clone().multiplyScalar(range(0.68, 1.43))
      const k = timber.p.length / 3
      for (const vert of [x, y, z]) timber.vertex(vert, n, cr)
      timber.i.push(k, k + 1, k + 2)
    }
  }

  return { range, pick, tone, scatter, vector, spray, addTree, addBush, addRock }
}

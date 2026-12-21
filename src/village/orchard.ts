import * as T from 'three/webgpu'
import { Masonry, rng, shade, type Point } from '../masonry'
import { FoliageBatch, makeBotanyHelpers, PALETTES, type SharedFoliageMaterials } from './foliage-kit'
import type { GroundPoint } from './paths'
import { ORCHARD, VILLAGE_BOUNDS } from './types'

const y = VILLAGE_BOUNDS.groundY
const { xmin, xmax, zmin, zmax } = ORCHARD
const middle = (zmin + zmax) / 2
const saplings = [0x4e6123, 0x648133, 0x8b9a34, 0x859235, 0x699039]

/** Close-spaced split bamboo tied to a heavier post and rail frame. */
function fence(m: Masonry, random: () => number) {
  const gate = 1.15
  const route: GroundPoint[] = [
    [xmax, middle - gate], [xmax, zmin], [xmin, zmin], [xmin, zmax],
    [xmax, zmax], [xmax, middle + gate],
  ]
  for (let i = 1; i < route.length; i++) {
    const [ax, az] = route[i - 1]
    const [bx, bz] = route[i]
    const length = Math.hypot(bx - ax, bz - az)
    const sections = Math.round(length / 1.8)
    const at = (t: number, h: number, offset = 0): Point => [
      ax + (bx - ax) * t + (bz - az) * offset / length, y + h, az + (bz - az) * t - (bx - ax) * offset / length,
    ]
    for (let j = 0; j <= sections; j++) {
      const t = j / sections
      const endPost = (i === 1 && j === 0) || (i === route.length - 1 && j === sections)
      if (i === 1 || j > 0) {
        const width = endPost ? 0.145 : 0.095
        const h = endPost ? 1.46 : 1.12 + random() * 0.19
        m.beam(at(t, -0.06), at(t, h), width, width, shade(0x795731, 0.79 + random() * 0.48), 1)
        for (const joint of [0.33, 0.98]) {
          m.beam(at(t, joint - 0.046), at(t, joint + 0.046), width + 0.038, width + 0.038, 0x48341c, 2)
        }
      }
      if (j === sections) break
      for (const h of [0.32, 0.65, 0.97]) {
        const center = 0.5 / sections
        const sag = h - 0.025 - random() * 0.06
        const color = shade(0xab8347, 0.76 + random() * 0.37)
        m.beam(at(t, h, 0.045), at(t + center, sag, 0.06), 0.067, 0.067, color, 1)
        m.beam(at(t + center, sag, 0.06), at(t + center * 2, h, 0.045), 0.067, 0.067, color, 1)
      }
      for (let k = 1; k < 6; k++) {
        const u = (j + k / 6) / sections
        m.beam(at(u, 0.03), at(u + (random() - 0.5) * 0.11 / length, 1.01 + random() * 0.18),
          0.042, 0.043, shade(0x866839, 0.74 + random() * 0.67), 0)
      }
    }
  }
  // A braced gate rests open against the inside fence, clear of the cross aisle.
  for (const z of [middle - gate - 0.12, middle - gate - 2.38]) {
    m.box(xmax - 0.18, y + 0.63, z, 0.085, 1.05, 0.105, 0x715333)
  }
  for (const h of [0.25, 0.66, 1.05]) m.box(xmax - 0.19, y + h, middle - gate - 1.25, 0.07, 0.09, 2.29, 0x906841)
  m.beam([xmax - 0.24, y + 0.21, middle - gate - 0.12], [xmax - 0.24, y + 1.07, middle - gate - 2.38],
    0.085, 0.09, 0x8c683e)
}


// Each row has two raised vegetable beds and shallower watering channels
// at the roots of the trees. Planting and earth follow the same curve.
function line(x: number, z: number) {
  return z + 0.115 * Math.sin(x * 0.55 + z) + 0.05 * Math.sin(x * 1.5 - z)
}

function furrow(m: Masonry, random: () => number, z: number) {
  const profile = [[1.51,-0.03],[1.2,0.125],[0.95,0.182],[0.68,0.16],[0.46,0.059],
    [0,0.136],[-0.42,0.055],[-0.7,0.168],[-1,0.176],[-1.24,0.123],[-1.5,-0.03]]
  const slices = 43
  let prev: Point[] = []
  for (let i = 0; i <= slices; i++) {
    const x = xmin + 0.85 + (xmax - xmin - 1.7) * i / slices
    const section: Point[] = profile.map(([offset, h]) => [
      x + (random() - 0.5) * 0.12,
      y + (i === 0 || i === slices ? -0.03 : h + random() * 0.028),
      line(x,z) + offset + (random() - 0.5) * 0.13,
    ])
    if (i) {
      for (let k = 1; k < profile.length; k++) {
        const soil = k === 5 || k === 6 ? 0x62442c : k === 1 || k === 10 ? 0x956d45 : 0x785438
        m.quad(prev[k - 1], section[k - 1], section[k], prev[k], shade(soil, 0.77 + 0.42 * random()))
      }
    }
    prev = section
  }
}

type Botany = ReturnType<typeof makeBotanyHelpers>
type Crop = 'cabbage' | 'chard' | 'leek' | 'radish'

function vegetable(m: Masonry, b: Botany, foliage: FoliageBatch, x: number, z: number, crop: Crop) {
  const base = y + 0.138
  const p = new T.Vector3(x,base,z)
  const phase = b.range(0,6.28)
  const size = b.range(0.75,1.28)
  if (crop === 'leek' || crop === 'radish') {
    const leek = crop === 'leek'
    if (!leek) m.stone(x,base+0.057,z,0.143,0.16,0.132,0x9e3a44)
    for (let i = 0; i < 5; i++) {
      const height = size * (leek ? b.range(0.38,0.59) : b.range(0.26,0.42))
      const dir = b.vector(phase + i*2.4,b.range(0.035,0.198),height)
      const tint = leek ? [0x78a463,0x8eae70,0x51855a] : [0x739a32,0x92b240,0x56853d]
      b.spray(foliage,p,dir,size*(leek ? 0.28 : 0.35),leek ? b.pick([8,9]) : b.pick([6,7]),b.tone(tint,1.38),0.019)
    }
    return
  }

  // Cupped leaves folded along lighter ribs keep the heads legible from above.
  const pale = crop === 'cabbage'
  const heart = pale ? 0xbaca68 : 0x9eb54e
  m.stone(x,base+0.145*size,z,0.228*size,0.249*size,0.21*size,heart,false,phase)
  for (let i = 0; i < 9; i++) {
    const a = phase + i * 2.4
    const inner = i / 9
    const length = size * b.range(0.238,0.34) * (1 - inner*0.56)
    const width = size * b.range(0.064,0.116)
    const h = size * (b.range(0.1,0.19) + 0.224 * inner) * (pale ? 1 : 1.21)
    const at = (r: number, w: number, v: number): Point => [
      x+Math.cos(a)*r-Math.sin(a)*w,base+v,z+Math.sin(a)*r+Math.cos(a)*w,
    ]
    const stalk = at(0,0,0.049)
    const rib = at(length*0.65,0,h*0.61)
    const tip = at(length,0,h)
    const left = at(length*0.61,-width,h*0.88)
    const right = at(length*0.61,width,h*0.88)
    const tint = b.tone(pale ? [0x779532,0x87a843,0x74a14a] : [0x477647,0x38724e,0x588344],0.82+inner*0.78)
    m.quad(stalk,rib,tip,left,tint)
    m.quad(stalk,right,tip,rib,shade(tint,1.24))
  }
}

function fruitTree(m: Masonry, b: Botany, foliage: FoliageBatch, x: number, z: number, h: number) {
  const lean = b.range(-0.19,0.19)
  const fork: Point = [x+lean,y+h*0.35,z+b.range(-0.14,0.14)]
  m.beam([x,y+0.055,z],fork,h*0.081,h*0.078,b.pick(PALETTES.bark),1)
  const phase = b.range(0,6.28)
  const spread = b.range(0.29,0.46)*h
  const count = b.pick([4,5,6])
  for (let i = 0; i < count; i++) {
    const a = phase + i * 2.4
    const r = i === 0 ? 0.13 : spread*b.range(0.56,1.05)
    const p = new T.Vector3(fork[0]+Math.cos(a)*r,y+h*(i===0 ? 0.91 : b.range(0.55,0.81)),fork[2]+Math.sin(a)*r)
    const mid: Point = [(p.x+fork[0])/2,p.y*0.55+fork[1]*0.45-0.11,(p.z+fork[2])/2]
    m.beam(fork,mid,0.08,0.075,0x59452f,1)
    m.beam(mid,[p.x,p.y+0.07,p.z],0.058,0.053,0x60462e,0)
    b.addBush(foliage,p,h*b.range(0.24,0.41),saplings,0)
    for (let j = 0; j < 3; j++) {
      const q = b.scatter(p,0.239,0.067)
      m.beam([p.x,p.y+0.053,p.z],[q.x,q.y,q.z],0.018,0.018,0x4b4129)
      m.stone(q.x,q.y-0.035,q.z,0.11,0.099,0.114,b.pick([0xc57621,0xb64c1c,0xe5a02a]))
    }
  }
}

export function buildOrchard(root: T.Group, mats: SharedFoliageMaterials) {
  const random = rng(82422)
  const b = makeBotanyHelpers(random)
  const m = new Masonry()
  const foliage = new FoliageBatch()
  const timber = new FoliageBatch()
  fence(m, random)

  const crops: Crop[] = ['cabbage','leek','chard','radish']
  const rows = [zmin+2.42,middle-2.62,middle+2.62,zmax-2.42]
  for (const [row,z] of rows.entries()) {
    furrow(m, random, z)
    const count = [5,6,5,6][row]
    for (let i = 0; i < count; i++) {
      const x = xmin+1.05 + (i+0.5)*(xmax-xmin-2.1)/count + b.range(-0.44,0.44)
      const cz = line(x,z) + b.range(-0.18,0.18)
      if ((row+i)%3 === 1 || random()<0.26) {
        fruitTree(m,b,foliage,x,cz,b.range(1.13,2.03))
      } else {
        const height = b.range(1.57,2.95)
        b.addTree(timber,foliage,x,cz,height,b.range(0.32,0.47)*height,b.pick([PALETTES.oak,PALETTES.olive,saplings]),
          b.range(0.62,0.97),y+0.086,random()<0.31)
      }
    }

    // Short runs of alternating crops flank each line of trees. Keep the
    // wide central aisle clear from the gate all the way to the back fence.
    for (const side of [-1,1]) {
      let start = xmin + 1.5
      let index = row + side
      while (start < xmax-1.72) {
        const crop = crops[(index+4)%4]
        const end = Math.min(xmax-1.45,start+b.range(2.1,3.93))
        const spacing = crop === 'cabbage' || crop === 'chard' ? 0.525 : 0.368
        for (let x = start; x < end; x += spacing*b.range(0.93,1.1)) {
          if (random()<0.06) continue
          vegetable(m,b,foliage,x,line(x,z)+side*b.range(0.82,1.02),crop)
          if (spacing < 0.5) {
            vegetable(m,b,foliage,x+0.17,line(x,z)+side*b.range(0.58,0.68),crop)
          }
        }
        start = end + b.range(0.32,0.56)
        index++
      }
      for (let i = 0; i < 58; i++) {
        const x = b.range(xmin+1.28,xmax-1.28)
        const r = b.range(0.06,0.19)
        const edge = b.range(1.23,1.55)
        const cz = line(x,z)+side*edge
        const h = y + (1.5-edge)*0.39
        m.stone(x,h,cz,r,r*0.69,r*1.15,b.pick([0x644833,0x62432c,0x987958]),false,b.range(0,3.14))
        if (i%3 === 0) b.spray(foliage,new T.Vector3(x,h,cz),b.vector(i,0.08,r*1.6),0.26,
          b.pick([8,9,10]),b.tone(PALETTES.grass,1.34),0.014)
      }
    }
  }

  m.build(root, 'Orchard bamboo fence, fruit trees and raised earth', true, 0.94)
  root.add(timber.mesh(mats.bark,'Orchard trunks and branches'),foliage.mesh(mats.verge,'Orchard crowns and greens'))
}

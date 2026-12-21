import * as T from 'three/webgpu'
import { Masonry, rng, shade, type Tint } from '../masonry'
import { disposeGroup, VILLAGE_BOUNDS, VILLAGE_GATES, type GateSpec, type VillageLayer } from './types'

const FIELDSTONE = [0x8e8578, 0x787166, 0x9f9585, 0x696258, 0xaba08f, 0x83796c, 0x958b7c]
const CAPSTONE = [0x9c9283, 0x867d70, 0xa89d8d, 0x766e63]

function pick<U>(rand: () => number, items: U[]): U {
  return items[Math.floor(rand() * items.length)]!
}

export function crestHeight(u: number) {
  return 1.24 + 0.12 * Math.sin(u * 0.23) + 0.07 * Math.cos(u * 0.61)
}

function wallMeander(u: number) {
  return 0.08 * Math.sin(u * 0.17 + 1.3)
}

// Blunt the corners while retaining broad bearing faces. These two source
// shapes are baked into wall sections and never uploaded as separate meshes.
function fieldstone(rounding: number) {
  const shape = new T.DodecahedronGeometry(0.5)
  const p = shape.getAttribute('position')
  const facet = (v: number) => Math.sign(v)*0.5*Math.pow(Math.abs(v*2),rounding)
  for (let i = 0; i < p.count; i++) p.setXYZ(i,facet(p.getX(i)),facet(p.getY(i)),facet(p.getZ(i)))
  shape.computeVertexNormals()
  return shape
}
const stones = [fieldstone(0.36), fieldstone(0.61)]

function buildRubbleWallRun(
  m: Masonry, rand: () => number, gate: GateSpec, from: number, to: number, groundY: number,
) {
  const alongX = gate.axis === 'x'
  const fixed = alongX ? gate.z : gate.x
  const gap = alongX ? gate.x : gate.z
  const angle = new T.Euler()
  const rotation = new T.Quaternion()
  const center = (u: number, y: number, inset = 0): T.Vector3Tuple => {
    const lat = fixed + wallMeander(u) + inset
    return alongX ? [u,groundY+y,lat] : [lat,groundY+y,u]
  }
  const height = (u: number) => {
    const shoulder = Math.max(0, 1 - (Math.abs(u-gap)-gate.width/2)/2.3)
    return crestHeight(u) + 0.49*shoulder
  }
  const rock = (u: number, y: number, l: number, h: number, d: number, tint: Tint) => {
    angle.set((rand()-0.5)*0.15,(rand()-0.5)*0.33,(rand()-0.5)*0.16)
    rotation.setFromEuler(angle)
    m.solid(pick(rand,stones),...center(u,y,(rand()-0.5)*0.081),alongX ? l : d,h,alongX ? d : l,tint,rotation)
  }
  // Continuous dark core behind the staggered joints.
  for (let u = from; u < to; u += 1) {
    const length = Math.min(1,to-u)
    const mid = u+length/2
    const h = height(mid)*0.86
    m.box(...center(mid,h/2),alongX ? length : 0.34,h,alongX ? 0.34 : length,0x474238)
  }

  for (let row = 0; row <= 5; row++) {
    const cap = row === 5
    let u = from
    while (u < to-0.01) {
      const remaining = to-u
      let length = 0.304 + rand()*0.43
      if (remaining-length < 0.265) length = remaining
      const mid = u+length/2
      const tier = height(mid)/5.84
      const mossy = Math.sin(mid*0.84 + row*0.45) + rand() > 1.48
      const tint = mossy ? 0x73734b : pick(rand,cap ? CAPSTONE : FIELDSTONE)
      const depth = (0.68 - 0.033*row + rand()*0.09) * (Math.abs(mid-gap)<gate.width/2+1.15 ? 1.32 : 1)
      rock(mid,tier*(row+0.46),length*1.095,tier*(1.01+rand()*0.23),depth,shade(tint,0.75+rand()*0.39))
      if (row === 0 && rand()<0.23 && Math.abs(mid-gap)>gate.width/2+0.35) {
        const size = 0.091+rand()*0.23
        m.stone(...center(mid,size*0.21,(rand()<0.5 ? -1 : 1)*(0.4+rand()*0.32)),size,size*0.74,size*0.83,tint,false,rand()*3)
      }
      u += length
    }
  }
}

/** Stage 1: Natural irregular dry-stone village perimeter wall with four open gates. */
export function buildVillagePerimeter(): VillageLayer {
  const root = new T.Group()
  root.name = 'Village dry-stone perimeter'
  const rand = rng(40217)
  const { xmin, xmax, zmin, zmax, groundY } = VILLAGE_BOUNDS

  for (const gate of VILLAGE_GATES) {
    const m = new Masonry()
    const [from,center,to] = gate.axis === 'x' ? [xmin,gate.x,xmax] : [zmin,gate.z,zmax]
    buildRubbleWallRun(m,rand,gate,from,center-gate.width/2,groundY)
    buildRubbleWallRun(m,rand,gate,center+gate.width/2,to,groundY)
    m.build(root,'Dry-stone wall · '+gate.id,true,0.93)
  }

  // Rounded organic rubble corner clusters where walls meet.
  const corners = new Masonry()
  for (const cx of [xmin, xmax]) {
    for (const cz of [zmin, zmax]) {
      for (let layer = 0; layer < 5; layer++) {
        const y = groundY + 0.16 + layer * 0.26
        for (let k = 0; k < 3; k++) {
          const ang = (k / 3) * Math.PI * 2 + layer * 0.7
          const rad = 0.22 * (1 - layer * 0.12)
          const sz = 0.34 + rand() * 0.18
          corners.stone(
            cx + Math.cos(ang) * rad,
            y,
            cz + Math.sin(ang) * rad,
            sz,
            sz * 0.76,
            sz * 0.94,
            shade(pick(rand, FIELDSTONE), 0.85 + rand() * 0.24),
            rand() < 0.4,
            rand() * 1.4,
          )
        }
      }
    }
  }
  corners.build(root, 'Perimeter rubble corners', true, 0.93)

  const bounds = new T.Box3().setFromObject(root)

  return {
    name: root.name,
    bounds,
    root,
    dispose() {
      disposeGroup(root)
    },
  }
}

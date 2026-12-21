import { Masonry, shade, type Point } from '../masonry'
import { roofCover, roofHeight, type Roof } from './roofs'

export const oak = 0x5d3e2b, pine = 0x906a47, dark = 0x36251e
export const stone = 0x928777, lime = 0xdacdb5
type Bay = 'entry' | 'lattice' | 'cutout' | 'panel' | 'wall' | 'open'
interface House extends Roof {
  bays: Bay[]
  setBack?: number
  plinth?: number
  facing?: number
  stonework?: boolean
  through?: boolean
  loft?: boolean
  timber?: boolean
}

export function column(m: Masonry, x: number, z: number, floor: number, top: number) {
  m.slab(x,floor+0.083,z,0.36,0.17,0.36,stone,0.03,0.052)
  m.beam([x,floor+0.17,z],[x,floor+0.26,z],0.31,0.31,0xab9e8c,3)
  m.beam([x,floor+0.26,z],[x,top,z],0.19,0.19,oak,3)
  m.box(x,top-0.22,z,0.34,0.14,0.3,dark)
  m.box(x,top-0.106,z,0.68,0.102,0.21,pine)
  m.box(x,top-0.04,z,0.29,0.14,0.65,oak)
  for (const s of [-1,1]) m.beam([x,top-0.49,z],[x+s*0.40,top-0.10,z],0.092,0.10,oak)
}

function screen(m: Masonry, x: number, z: number, y: number, w: number, h: number) {
  m.box(x,y,z-0.05,w,h,0.051,0x30221b)
  for (const side of [-1,1]) {
    m.box(x+side*w/2,y,z,0.071,h+0.06,0.115,oak)
    m.box(x,y+side*h/2,z,w+0.15,0.085,0.13,pine)
  }
  const n = Math.max(4,Math.round(w/0.154))
  for (let i = 1; i < n; i++) {
    m.box(x+(i/n-0.5)*w,y,z,i%4 ? 0.032 : 0.057,h,0.061,i%4 ? pine : oak)
  }
  for (const f of [-0.36,-0.22,0.22,0.36]) m.box(x,y+f*h,z+0.014,w,0.032,0.055,pine)
}

// Stiles, rails and ironwork are offset from individual door boards.
function doors(m: Masonry, x: number, z: number, floor: number, w: number, h: number, rand: () => number) {
  for (const sign of [-1,1]) {
    const center = x+sign*w*0.25
    for (let i = 0; i < 5; i++) {
      m.box(x+sign*w*(i+0.5)/10,floor+h/2,z,w/10-0.008,h,0.056,shade(0x7c563a,0.73+0.46*rand()))
    }
    for (const s of [-1,1]) m.box(center+s*(w/4-0.043),floor+h/2,z+0.045,0.074,h,0.067,oak)
    for (const fraction of [0.085,0.42,0.9]) {
      const y = floor+h*fraction
      m.box(center,y,z+0.05,w/2-0.083,0.11,0.052,oak)
      for (const s of [-1,1]) m.stone(center+s*w*0.149,y,z+0.085,0.039,0.04,0.026,0x28211b)
    }
    m.box(x+sign*0.12,floor+h*0.50,z+0.05,0.15,0.19,0.046,0x392e21)
    m.beam([x+sign*0.12,floor+h*0.5,z+0.094],[x+sign*0.12,floor+h*0.46,z+0.116],0.034,0.034,0xb68b4d,1)
  }
}

function facade(m: Masonry, style: Bay, x: number, z: number, floor: number, top: number, span: number,
                plaster: number, rand: () => number) {
  const fill = (lo: number, hi: number, cx = x, width = span) => {
    if (hi > lo) m.box(cx,(lo+hi)/2,z,width,hi-lo,0.17,plaster)
  }
  if (style === 'open') return
  if (style === 'wall') return fill(floor,top)
  if (style === 'lattice') {
    const sill = floor + (top-floor)*0.32, head = top-0.24
    fill(floor,sill)
    fill(head,top)
    screen(m,x,z+0.045,(sill+head)/2,span-0.115,head-sill)
    m.box(x,sill-0.04,z+0.056,span,0.096,0.22,oak)
    return
  }
  const w = style === 'panel' ? span-0.12 : Math.min(1.65,span-0.19)
  const h = Math.min(top-floor-0.12,2.04)
  for (const sign of [-1,1]) {
    fill(floor,floor+h,x+sign*(w+span)/4,(span-w)/2)
    m.box(x+sign*w/2,floor+h/2,z+0.044,0.117,h,0.19,oak)
  }
  m.box(x,floor+0.052,z,w,0.105,0.24,dark)
  m.box(x,floor+h,z,w+0.19,0.125,0.22,oak)
  if (top-floor-h > 0.31) screen(m,x,z, floor+(h+top-floor)/2,span-0.102,top-floor-h-0.12)
  else fill(floor+h,top)
  if (style === 'cutout') {
    for (const s of [-1,1]) m.box(x+s*(w/2-0.064),floor+h/2,z-w/4,0.072,h-0.05,w/2,oak)
  } else doors(m,x,z-0.038,floor,w-0.11,h-0.035,rand)
}

function masonryCourse(m: Masonry, axis: 'side'|'front', length: number, offset: number, start: number,
                       bottom: number, height: number, rand: () => number) {
  const count = Math.ceil(length/(0.42+rand()*0.23))
  for (let i = 0; i < count; i++) {
    const along = start + length*(i+0.5)/count
    const size = length/count - 0.013
    const tint = shade(stone,0.62+rand()*0.68)
    const y = bottom + height/2 + (rand()-0.5)*0.012
    const thick = 0.14+rand()*0.065
    if (axis === 'front') m.slab(along,y,offset,size,height-0.01,thick,tint,0.021,0.035)
    else m.slab(offset,y,along,thick,height-0.01,size,tint,0.022,0.035)
  }
}

function gable(m: Masonry, spec: House, side: number, facing: number, rand: () => number) {
  const {width,depth,eave,overhang = 0.51,stonework,timber} = spec
  const x = (width/2-0.087)*side
  const infill = stonework ? 0x786e60 : facing
  m.box(x,eave/2,0,0.173,eave,depth,infill)
  const courseCount = stonework ? 9 : 2
  const h = stonework ? (eave-0.12)/courseCount : 0.162
  for (let row = 0; row < courseCount; row++) {
    masonryCourse(m,'side',depth,x+side*0.066,-depth/2,row*h,h,rand)
  }
  if (!stonework && !timber) {
    // Loss of limewash is concentrated along the splash line and corners.
    const n = Math.ceil(depth/0.292)
    for (let j = 0; j < n; j++) {
      const wear = Math.abs(j/n-0.5)*2
      const rows = Math.floor(rand()*2.24 + wear**5*4.3)
      for (let k = 0; k < rows; k++) {
        const z = ((j+0.5+(k%2)*0.41)/n-0.5)*depth
        if (Math.abs(z) > depth/2-0.195) continue
        m.box(x+side*0.081,0.381+k*0.121,z,0.027,0.112,depth/n-0.017,shade(0xa29580,0.63+rand()*0.51))
      }
    }
  }
  if (timber) {
    const n = Math.round(depth/0.205)
    for (let i = 0; i < n; i++) {
      m.box(x+side*0.09,eave*0.53,((i+0.5)/n-0.5)*depth,0.063,eave*0.91,depth/n-0.011,shade(pine,0.52+rand()*0.41))
    }
  }
  for (const s of [-1,1]) {
    // Cut the end infill to the inner roof curve, including the final purlin.
    const at = (j: number, dy: number): Point => {
      const z = depth/2*j/8
      return [x+side*0.085,roofHeight(spec,z/(depth/2+overhang))+dy,s*side*z]
    }
    for (let i = 0; i < 8; i++) {
      const a = at(s > 0 ? i : i+1,-0.025), b = at(s > 0 ? i+1 : i,-0.025)
      m.quad([b[0],eave-0.095,b[2]],[a[0],eave-0.095,a[2]],a,b,timber ? oak : facing)
      const p = at(i,-0.121), q = at(i+1,-0.121)
      m.beam(p,q,0.15,0.142,oak)
      if (i%3 === 0) m.beam(p,[p[0]+side*0.25,p[1],p[2]],0.161,0.161,pine,2)
    }
    const z = s*(depth/2-0.09)
    m.box(x+side*0.016,eave/2,z,0.205,eave,0.178,oak)
    m.beam([x+side*0.094,eave,0],[x+side*0.094,eave+spec.rise*0.45,z*0.48],0.07,0.08,oak)
  }
  m.box(x+side*0.043,eave-0.076,0,0.218,0.166,depth,oak)
  m.box(x+side*0.096,eave+spec.rise/2-0.05,0,0.125,spec.rise,0.145,oak)
  if (stonework || timber || spec.straw) {
    m.box(x+side*0.184,1.38,0.32,0.092,0.77,0.83,dark)
    for (let i = -2; i <= 2; i++) m.box(x+side*0.241,1.38,0.32+i*0.159,0.045,0.78,0.047,pine)
    for (const y of [0.99,1.77]) m.box(x+side*0.213,y,0.32,0.16,0.089,0.99,oak)
  }
}

/** The recessed front wall and roof-bearing columns share a common bay grid. */
export function buildHouse(m: Masonry, spec: House, rand: () => number) {
  const {width,depth,eave,bays,setBack = 0.28,plinth = 0.244,facing = lime} = spec
  const floor = plinth
  const front = depth/2 - setBack
  const span = (width-0.2)/bays.length
  const ceiling = eave-0.19
  const top = spec.loft ? 2.42 : ceiling
  m.slab(0,floor/2,0,width+0.21,floor,depth+0.22,0x796f61,0.04,0.07)
  for (const s of [-1,1]) {
    gable(m,spec,s,facing,rand)
    masonryCourse(m,'front',width,s*(depth/2+0.065),-width/2,0,floor-0.038,rand)
    m.box(0,eave-0.128,s*(depth/2-0.08),width,0.21,0.21,dark)
  }
  for (let i = 0; i < bays.length; i++) {
    const x = span*(i+0.5-bays.length/2)
    facade(m,bays[i],x,front,floor,top,span,facing,rand)
    if (spec.stonework && bays[i] === 'lattice') {
      for (let k = 0; k < 3; k++) masonryCourse(m,'front',span,front+0.06,x-span/2,floor+k*0.172,0.172,rand)
    }
    if (spec.loft) screen(m,x,front, (top+ceiling)/2,span-0.052,ceiling-top-0.08)
    if (spec.through && bays[i] === 'open') {
      for (const s of [-1,1]) {
        m.box(x+s*span/2,(floor+top)/2,0,0.17,top-floor,depth-0.25,facing)
        m.box(x+s*(span/2-0.14),(floor+top)/2,front-0.55,0.095,top-floor,1.06,oak)
      }
    } else {
      m.box(x,(floor+ceiling)/2,-depth/2+0.084,span,ceiling-floor,0.167,spec.timber ? oak : facing)
    }
  }
  m.box(0,ceiling+0.135,0,width,0.27,depth,0x4f3527)
  m.box(0,top-0.045,front,width,0.13,0.24,oak)
  if (spec.loft) m.box(0,top,0,width,0.14,depth,oak)
  for (let i = 0; i <= bays.length; i++) {
    const x = span*(i-bays.length/2)
    m.box(x,(floor+ceiling)/2,front,0.154,ceiling-floor,0.21,oak)
    if (i && i < bays.length && setBack > 0.54) column(m,x,depth/2-0.066,floor,eave-0.18)
    m.box(x,(floor+ceiling)/2,-depth/2+0.031,0.126,ceiling-floor,0.157,oak)
  }
  roofCover(m,spec,rand)
}

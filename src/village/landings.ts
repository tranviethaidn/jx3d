import * as T from 'three/webgpu'
import { Masonry, rng, shade, type Point } from '../masonry'
import { column, dark, oak, pine, stone } from './bays'
import { jar } from './fixtures'
import { roofCover, roofHeight } from './roofs'
import { bindChannels } from '../runoff'

const deck = 0.12, water = -0.66, hemp = 0xc3a271
type Random = () => number

function line(m: Masonry, a: Point, b: Point, sag: number) {
  let prev = a
  for (let i = 1; i <= 8; i++) {
    const t = i/8
    const next: Point = [a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t-4*sag*t*(1-t), a[2]+(b[2]-a[2])*t]
    m.beam(prev,next,0.037,0.037,hemp,1)
    prev = next
  }
}

function crate(m: Masonry, x: number, y: number, z: number, w: number) {
  const h = w*0.74, d = w*0.83
  m.box(x,y+h/2,z,w,h,d,0x91603b)
  for (let i = 0; i < 5; i++) m.box(x+w*(i-2)/5,y+h,z,w/5-0.009,0.026,d,0xb68b5a)
  for (const s of [-1,1]) {
    const a = x+w*0.45*s
    m.box(a,y+h+0.018,z,0.052,0.038,d+0.054,oak)
    for (const side of [-1,1]) {
      m.box(a,y+h/2,z+side*d/2,0.052,h,0.058,oak)
      m.box(x+s*w/2,y+h*(0.5+side*0.41),z,0.054,0.055,d,oak)
    }
    m.beam([x-w*0.4,y+0.04,z+s*d/2],[x+w*0.4,y+h-0.04,z+s*d/2],0.058,0.047,0xbc8e59)
  }
}

/** Each run has its own pile bents, longitudinal bearers and transverse decking. */
function jetty(m: Masonry, x: number, w: number, start: number, end: number, rand: Random) {
  const spans = Math.ceil(w/2.7), bays = Math.ceil((end-start)/2.6)
  for (let i = 0; i <= spans; i++) {
    const px = x+(i/spans-0.5)*(w-0.34)
    m.box(px,deck-0.19,(start+end)/2,0.18,0.22,end-start,dark)
    for (let j = 0; j <= bays; j++) {
      const z = start+0.17+(end-start-0.34)*j/bays
      m.beam([px,-2.4,z],[px,deck-0.15,z],0.256,0.256,oak,2)
      if (z < 0) continue
      m.beam([px,water-0.05,z],[px,water+0.18*rand(),z],0.269,0.269,0x463826,2)
      if (i === 0 || i === spans) {
        const dz = j === bays ? -0.69 : 0.69
        m.beam([px,water+0.04,z],[px,deck-0.17,z+dz],0.115,0.124,pine)
      }
    }
  }
  const n = Math.ceil((end-start)/0.242)
  for (let i = 0; i < n; i++) {
    const z = start+(end-start)*(i+0.5)/n
    for (let j = 0; j < spans; j++) {
      m.box(x+w*((j+0.5)/spans-0.5),deck-0.047+rand()*0.006,z,
        w/spans-0.006,0.089,(end-start)/n-0.012,shade(0x956d4c,0.73+rand()*0.49))
    }
    for (const s of [-1,1]) m.box(x+(w/2-0.17)*s,deck+0.003,z,0.033,0.01,0.033,dark)
  }
}

// The store room occupies one outer bay. Its shutter opens towards the river.
function store(m: Masonry, w: number, d: number, eave: number, rand: Random) {
  const x = w/3, width = w/3
  const paint = () => shade(0x7f563a,0.63+rand()*0.68)
  for (const side of [-1,1]) {
    const px = x+side*width/2
    for (let i = 0; i < 19; i++) {
      m.box(px,(eave+deck)/2,(i-9)*d/19,0.098,eave-deck,d/19-0.008,paint())
    }
    for (const y of [deck+0.22,eave-0.47]) m.box(px,y,0,0.164,0.108,d,oak)
    m.box(x,deck+0.107,side*d/2,width,0.214,0.17,oak)
  }
  const z = d/2, top = eave-0.12
  for (let i = -7; i <= 7; i++) {
    const px = x+i*width/15
    m.box(px,(top+deck)/2,-z,width/15-0.009,top-deck,0.107,paint())
    const sill = Math.abs(i) < 5 ? 1.05 : top
    m.box(px,(sill+deck)/2,z,width/15-0.01,sill-deck,0.101,paint())
    if (sill < top) m.box(px,1.62,z,0.035,1.18,0.048,pine)
  }
  for (const y of [1.05,2.21]) m.box(x,y,z,width*0.63,0.086,0.187,oak)
  m.box(x,(top+2.21)/2,z,width*0.61,top-2.21,0.096,oak)
  for (const s of [-1,1]) {
    m.box(x+s*width*0.302,1.62,z,0.077,1.19,0.154,oak)
    m.box(x+s*width*0.23,1.31,-z,0.093,2.38,0.195,dark)
    m.box(x+s*0.115,1.24,-z-0.068,0.115,0.218,0.046,0x413628)
    m.stone(x+s*0.115,1.24,-z-0.101,0.07,0.082,0.08,0xcf9c54)
  }
  for (const y of [0.37,1.02,2.34]) m.box(x,y,-z,width*0.46,0.093,0.155,oak)
}

function shelter(parent: T.Group, x: number, z: number, small: boolean, rand: Random) {
  const m = new Masonry()
  const w = small ? 5.74 : 8.7, d = small ? 2.28 : 3.74
  const eave = small ? 2.49 : 2.96, rise = small ? 1.02 : 1.37
  const roof = { width: w, depth: d, eave, rise, overhang: 0.49, lift: 0.13,
    tile: small ? 0x76685d : 0x5d5a54 }
  const run = d/2+roof.overhang
  const ridge = eave+rise-0.14
  m.box(0,ridge,0,w+0.74,0.16,0.175,oak)
  for (const s of [-1,1]) {
    m.box(0,eave-0.072,s*d/2,w+0.55,0.187,0.181,dark)
    m.box(0,roofHeight(roof,0.43)-0.14,s*0.43*run,w+0.62,0.134,0.145,pine)
  }
  for (const px of [-w/2,-w/6,w/6,w/2]) {
    m.box(px,eave-0.164,0,0.182,0.18,d+0.42,oak)
    m.box(px,(eave-0.164+ridge)/2,0,0.124,ridge-eave+0.164,0.134,pine)
    for (const s of [-1,1]) {
      const pz = s*d/2
      column(m,px,pz,deck,eave-0.136)
      m.beam([px,eave-0.84,pz],[px,eave-0.15,pz-s*0.69],0.109,0.109,pine)
      const joint: Point = [px,roofHeight(roof,0.43)-0.144,s*0.43*run]
      m.beam([px,ridge,0],joint,0.105,0.134,oak)
      m.beam(joint,[px,eave-0.144,s*run],0.105,0.134,oak)
    }
  }
  if (!small) {
    store(m,w,d,eave,rand)
    for (const side of [-1,1]) {
      const px = side*w/6, pz = -d/2-0.264
      m.beam([px,eave-0.13,pz],[px,2.55,pz],0.027,0.027,dark,1)
      m.stone(px,2.32,pz,0.315,0.484,0.315,0xbf4823,true)
      for (const y of [2.08,2.52]) m.beam([px,y,pz],[px,y+0.044,pz],0.187,0.187,oak,3)
      m.beam([px,2.08,pz],[px,1.938,pz],0.036,0.036,0xad5321,1)
    }
    // A long bench in the waiting bay, clear of the central passage.
    m.box(-w/3,deck+0.44,0,0.45,0.081,d-0.49,pine)
    for (const s of [-1,1]) m.box(-w/3,deck+0.2,s*(d/2-0.53),0.31,0.41,0.1,oak)
  }
  roofCover(m,roof,rand)
  const mesh=m.build(parent,small ? 'Pier awning' : 'Ferry store and waiting hall')
  mesh.position.set(x,0,z)
  bindChannels(m,mesh,(_px,pz)=>small && pz>0 ? water : deck)
}

/** Station t runs from the broad stern to the pointed bow. Height h flares
 * the strakes from keel to gunwale, with a steeper sheer towards the bow. */
function sampan(parent: T.Group, side: number, covered: boolean, rand: Random) {
  const m = new Masonry()
  const x = 3.02*side, z = 6.32
  const hull = (t: number, h: number, s: number): Point => {
    const breadth = 0.94 - 0.45*t*t - 0.22*t**4 - 0.16*t**3
    const lift = 0.17*t*t + 0.18*t**4 + 0.08*t**3
    return [x + s*breadth*(0.62+0.38*h), water-0.22+lift+0.66*h, z+t*(3+0.23*h)]
  }
  const tones = [0x452e20,0x604431,0x886449,0x74442a]
  for (let i = -10; i < 10; i++) {
    const a = i/10, b = (i+1)/10
    for (const s of [-1,1]) {
      for (let j = 0; j < 4; j++) {
        const lo = j/4, hi = (j+1)/4
        m.quad(hull(a,lo,s),hull(a,hi,s),hull(b,hi,s),hull(b,lo,s),shade(tones[j],0.87+rand()*0.22))
      }
      m.beam(hull(a,1,s),hull(b,1,s),0.089,0.078,0xb08250)
      m.beam(hull(a,0.77,s),hull(b,0.77,s),0.038,0.044,dark)
      if (i%2 === 0) m.beam(hull(a,0.42,s*0.95),hull(a,1,s*0.96),0.084,0.067,oak)
    }
    for (let j = 0; j < 6; j++) {
      const l = j/3-1, r = l+1/3
      m.quad(hull(a,0.47,l),hull(b,0.47,l),hull(b,0.47,r),hull(a,0.47,r),shade(pine,0.66+rand()*0.38))
    }
  }
  for (const s of [-1,1]) {
    m.quad(hull(s,0,-1),hull(s,1,-1),hull(s,1,1),hull(s,0,1),oak)
    m.beam(hull(s,1,-1),hull(s,1,1),0.114,0.123,pine)
    for (let i = 7; i < 10; i++) {
      const a = s*i/10, b = s*(i+1)/10
      m.quad(hull(a,0.94,-1),hull(b,0.94,-1),hull(b,0.94,1),hull(a,0.94,1),shade(pine,0.94+rand()*0.3))
    }
    for (const t of [0.34,0.57]) {
      m.beam(hull(s*t,0.88,-1),hull(s*t,0.88,1),0.091,0.217,0xb18658)
    }
    line(m,hull(s*0.85,1,-side),[1.55*side,0.51,z+s*3.19],0.19)
  }
  if (covered) {
    // Split-bamboo hoops hold the arched rush mat over the passenger benches.
    const arc = (i: number, j: number): Point => {
      const a = i*Math.PI/14
      return [x+0.8*Math.cos(a),water+0.49+1.02*Math.sin(a),z-1.57+j*0.23]
    }
    for (const i of [0,14]) {
      const s = i === 0 ? 1 : -1
      m.beam(arc(i,0),arc(i,9),0.07,0.07,pine)
      for (const j of [0,3,6,9]) m.beam(arc(i,j),hull((-1.57+j*0.23)/3.23,1,s),0.047,0.047,oak)
    }
    for (let i = 0; i < 14; i++) for (let j = 0; j <= 9; j++) {
      if (j < 9) m.quad(arc(i,j),arc(i+1,j),arc(i+1,j+1),arc(i,j+1),shade(0x70523a,0.69+rand()*0.6))
      if (j%3 === 0) m.beam(arc(i,j),arc(i+1,j),0.057,0.075,0xac8452)
    }
  } else {
    crate(m,x+0.21,water+0.094,z-0.27,0.61)
    jar(m,x-0.33,water+0.094,z+0.34,0.56,0x704730)
  }
  m.beam([x-0.38,water+0.61,z-0.83],[x+0.83,water+0.49,z-3.11],0.061,0.061,pine,2)
  m.beam([x+0.83,water+0.49,z-3.11],[x+1.15,water+0.46,z-3.71],0.179,0.046,0xbe9562)
  m.build(parent,'Moored sampan').material.side = T.DoubleSide
}

/** Origin is at the waterline, +Z seaward. The road approaches the middle bay. */
export function buildLanding(parent: T.Group, variant: 'north'|'east') {
  const east = variant === 'east', side = east ? -1 : 1
  const rand = rng(east ? 64081 : 44029)
  const m = new Masonry()
  jetty(m,0,10.4,-3.4,2.25,rand)
  if (east) jetty(m,1.65,6.46,2.25,5.14,rand)
  jetty(m,0,3.16,east ? 5.14 : 2.25,10.19,rand)
  for (let i = -2; i <= 2; i++) m.slab(i*0.96,-0.05,-3.62,0.949,0.15,0.45,stone)
  for (const z of [3.13,9.51]) {
    const x = 1.55*side
    m.beam([x,-2.4,z],[x,0.707,z],0.224,0.224,oak,3)
    m.beam([x,0.705,z],[x,0.716,z],0.194,0.194,pine,3)
    for (const y of [0.46,0.505,0.55]) m.beam([x,y,z],[x,y+0.041,z],0.252,0.252,hemp,3)
  }
  const rail = -side*1.48
  for (const z of [5.52,7.7,9.88]) {
    m.beam([rail,-2.4,z],[rail,0.945,z],0.155,0.155,oak,2)
    m.beam([rail,0.91,z],[rail,0.97,z],0.164,0.164,pine,2)
    if (z < 9.88) line(m,[rail,0.82,z],[rail,0.82,z+2.18],0.156)
  }
  for (let j = 0; j < 3; j++) {
    crate(m,-3.95+j*0.92,-0.08,-4.66+rand()*0.27,0.79)
    jar(m,4.69,deck,-1.85+j*0.63,0.62+rand()*0.175)
  }
  crate(m,-4.03,deck,1.67,0.88)
  crate(m,-3.17,deck,1.51,0.72)
  crate(m,-4.01,deck+0.69,1.66,0.55)
  if (east) {
    crate(m,3.49,deck,3.69,0.92)
    crate(m,2.56,deck,3.41,0.75)
    shelter(parent,1.65,3.64,true,rand)
  }
  shelter(parent,0,east ? -0.94 : -0.6,false,rand)
  m.build(parent,'Wharf and cargo')
  sampan(parent,side,east,rand)
}

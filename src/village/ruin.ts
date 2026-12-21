import { Masonry, shade, type Point } from '../masonry'
import { dark, lime, oak, pine, stone } from './bays'
import { roofHeight } from './roofs'

const roof = { width: 8.6, depth: 3.92, overhang: 0.36, eave: 2.46, rise: 1.55 }
const run = roof.depth/2+roof.overhang
const edge = roof.width/2+roof.overhang
const wall = roof.depth/2-0.125
const tile = 0x514e46
const lichen = 0x929136
const plaster = 0xe0d2b4
const sill = 0.16

function walls(m: Masonry, r: () => number) {
  m.slab(0,sill/2,0,roof.width+0.12,sill,roof.depth+0.16,0x827257,0.034,0.085)
  const top = roofHeight(roof,wall/run)-0.09
  const back = -wall
  m.box(0,top/2,back,8.19,top,0.252,0xc2b394)
  m.box(0,top-0.031,back,8.46,0.17,0.26,oak)
  for (const x of [-3.11,-0.91,1.23,3.19]) {
    m.box(x,top/2,back+0.106,0.153,top,0.126,shade(oak,0.82))
  }

  for (const s of [-1,1]) {
    // Gable ends survive, with eroded bands of exposed grey brickwork.
    const x = s*(roof.width/2-0.125)
    m.box(x,roof.eave/2,0,0.25,roof.eave,roof.depth,plaster)
    for (let i = 0; i < 15; i++) {
      const z = (i-7)*roof.depth/15
      const h = roofHeight(roof,Math.abs(z)/run)-roof.eave
      m.box(x,roof.eave+h/2,z,0.248,h,roof.depth/15,plaster)
      const count = Math.floor(r()*2.6+Math.pow(Math.abs(z)/2,4)*6)
      for (let j = 0; j <= count; j++) {
        m.box(x+s*0.124,j*0.136+0.076,z,0.042,0.122,0.247,shade(stone,0.67+r()*0.56))
      }
    }
    m.box(x+s*0.075,roof.eave-0.045,0,0.164,0.127,roof.depth,oak)
    m.box(x+s*0.071,roof.eave+roof.rise*0.45,0,0.157,roof.rise,0.149,pine)
    for (let i = 0; i < 8; i++) {
      let z = (r()-0.5)*3.56
      let y = r()*1.89+0.21
      for (let k = 0; k < 5; k++) {
        const z1 = z+(r()-0.5)*0.26
        const y1 = y-r()*0.204
        m.beam([x+s*0.126,y,z],[x+s*0.126,y1,z1],0.013,0.012,0x857159)
        z = z1
        y = y1
      }
    }
  }

  // Two remnants frame the open room. Vertical scars cut through the
  // limewash along the break, down to the exposed rubble core of the sill.
  for (const [a,b] of [[-4.05,-3.07],[0.76,4.05]]) {
    const center = (a+b)/2
    m.box(center,top/2,wall,b-a,top,0.25,plaster)
    m.box(center,top-0.033,wall,b-a,0.163,0.267,oak)
    const outer = center<0 ? -3.07 : 0.76
    const direction = center<0 ? 1 : -1
    for (let j = 0; j < 17; j++) {
      const w = r()*0.191+0.093
      m.box(outer+direction*(w*0.5-0.046),0.076+0.147*j,wall,w,0.142,0.267+r()*0.052,
        shade(j%3 ? stone : lime,0.71+r()*0.54),0,0,(r()-0.5)*0.13)
    }
  }
  // Recessed boards, cross rails and crumbling lintels.
  for (const [x,w] of [[-3.63,0.61],[1.49,0.926]]) {
    m.box(x,1.17,wall+0.14,w+0.125,2.12,0.051,dark)
    for (let i = 0; i < 6; i++) {
      const h = 1.942-r()*0.09
      m.box(x+w*((i+0.5)/6-0.5),0.18+h/2,wall+0.171,w/6-0.009,h,0.058,shade(pine,0.49+0.4*r()))
    }
    for (const s of [-1,1]) m.box(x+s*w/2,1.12,wall+0.18,0.074,2.12,0.082,oak)
    for (const y of [0.35,1.28,1.99,2.165]) m.box(x,y,wall+0.198,w+0.14,0.084,0.088,oak)
  }

  // A fallen section of the sill leaves a walkable breach in the ruin.
  const pitch=3.83/13
  for(const [start,end] of [[0,1],[5,13]]){
    m.box(-3.07+(start+end)*pitch/2,0.323,wall,(end-start)*pitch,0.542,0.255,0x867863)
  }
  for (let i = 0; i < 13; i++) {
    const breach=i>=1 && i<=4
    const x = -3.07+(i+0.5)*3.83/13
    const n = 4+Math.round(Math.pow(Math.abs(i-6)/6,3)*4+r()*1.52)
    for (let j = 0; j < n; j++) {
      const exposed = j >= n-2
      const color = shade(exposed ? stone : 0x9c917f,r()*0.47+0.67)
      // Consume the same draws so the rest of the roof and walls stay put.
      const z=wall+(r()-0.5)*0.04, depth=0.326+r()*0.033
      const yaw=(r()-0.5)*0.157, roll=exposed ? (r()-0.5)*0.25 : 0
      if(!breach)m.box(x,0.084+0.149*j,z,0.287,0.142,depth,color,0,yaw,roll)
    }
    if (r()<0.72) {
      const color=shade(lichen,0.6+r()*0.68)
      if(!breach)m.stone(x,0.15*n,wall,0.34,0.104,0.31,color)
    }
  }
}

function brokenRoof(m: Masonry, r: () => number) {
  const cols = 44, rows = 8
  const pos = (i: number, t: number, offset = 0): Point => {
    const u = i*2/cols - 1
    const lift = 0.119*u**8*(1+Math.abs(t)*0.48)
    return [u*edge,roofHeight(roof,Math.abs(t))+lift+offset,t*run]
  }
  // The ridge pole still spans the room. Clay ridge caps survive only
  // over the two end walls. The back slope retains more pan tiles.
  m.beam(pos(0,0,-0.17),pos(cols,0,-0.17),0.192,0.211,oak,2)
  for (const side of [-1,1]) {
    for (let i = 0; i < cols; i++) {
      const gap = Math.min(i-6,26-i)
      const keep = Math.max(0,Math.min(rows, Math.round((side>0 ? 7.4 : 11.5) - gap*1.56 + (r()-0.5)*3.3)))
      if (side>0 && gap<3) {
        m.beam(pos(i,0,0.021),pos(i+1,0,0.021),0.207,0.193,shade(tile,1.51),2)
        m.beam(pos(i,0,0.131),pos(i+1,0,0.131),0.097,0.094,shade(stone,1.21),1)
      }
      // Broken rafters project past torn edges and splinter toward the opening.
      if (i%2===0 || gap > 0) {
        const segments = Math.min(rows,keep+Math.floor(r()*3+1))
        for (let j = 0; j < segments; j++) {
          const a = side*j/rows, b = side*(j+1)/rows
          const drop = j >= keep ? (j-keep)*0.104 : 0
          m.beam(pos(i,a,-0.112-drop),pos(i,b,-0.112-drop-(j>=keep ? 0.104 : 0)),
            0.106,0.114,shade(pine,r()*0.43+0.49))
        }
      }
      const mossy = Math.sin(i*0.69) + Math.cos(i*0.28) > 0.57 || gap > -1
      for (let j = 0; j < keep; j++) {
        const a = side*j/rows, b = side*(j+1)/rows
        const first = side>0 ? i : i+1
        const last = side>0 ? i+1 : i
        const cap = shade(tile,r()*0.57+0.96)
        m.quad(pos(first,a),pos(first,b,0.02),pos(last,b,0.02),pos(last,a),shade(tile,0.77+r()*0.61))
        m.quad(pos(first,b,0.02),pos(first,b,-0.065),pos(last,b,-0.065),pos(last,b,0.02),dark)
        m.quad(pos(last,a,-0.06),pos(last,b,-0.06),pos(first,b,-0.06),pos(first,a,-0.06),oak)
        m.beam(pos(i,a,0.014),pos(i,b,0.036),0.097,0.092,cap,1)
        if (mossy && r()<0.64) {
          const patch = shade(lichen,0.58+r()*0.82)
          m.quad(pos(first+side*0.14,a,0.018),pos(first+side*0.08,b,0.033),
            pos(last-side*0.24,b,0.038),pos(last-side*0.11,a,0.009),patch)
        }
      }
    }
    for (const i of [0,cols]) {
      for (let j = 0; j < rows; j++) {
        m.beam(pos(i,side*j/rows),pos(i,side*(j+1)/rows),0.151,0.158,shade(tile,1.44),1)
      }
    }
  }

  // Rails left exposed at the back, one failed purlin hanging down.
  m.beam(pos(0,-0.51,-0.23),pos(cols,-0.51,-0.23),0.151,0.164,oak,1)
  m.beam(pos(4,0.46,-0.198),pos(12,0.46,-0.36),0.151,0.128,oak,1)
  m.beam(pos(26,0.54,-0.223),[-1.54,0.294,0.61],0.144,0.128,shade(pine,0.68))
}

export function ruinedDwelling(m: Masonry, r: () => number) {
  walls(m,r)
  brokenRoof(m,r)
  // Concentrate the heaviest fragments beneath the break and taper the
  // scatter into the yard, leaving an open patch outside the surviving door.
  for (let i = 0; i < 154; i++) {
    let x = -3.34+r()*4.21
    const inside = i<92
    const z = inside ? -1.49+r()*2.99 : 2.13+r()**2*2.54
    const floor = inside ? sill : 0
    const size = 0.056+r()**2*(inside ? 0.497 : 0.313)
    if(z>0.15 && Math.abs(x+2.18)<0.48+size/2)x+=x< -2.18?-.83:.83
    if (i%3) {
      m.stone(x,floor+size*0.111,z,size,size*0.58,size*0.81,shade(i%4 ? stone : lime,0.62+r()*0.59),false,r()*3)
    } else {
      m.box(x,floor+0.03,z,size*0.71,0.052,size,shade(tile,0.62+r()*0.66),r()*0.15,r()*3,r()*0.4)
    }
  }
  for (let i = 0; i < 6; i++) {
    const x=-1.17+(r()-0.5)*1.98, y=0.213+r()*0.082, z=r()-0.26, length=1.14+r()*1.73
    m.box(Math.max(x,-1.72+length/2),y,z,length,0.121,0.139,
      shade(pine,0.51+r()*0.35),0,(r()-0.5)*1.76,(r()-0.5)*0.091)
  }
}

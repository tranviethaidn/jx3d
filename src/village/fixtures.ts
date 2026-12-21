import { Masonry, shade, type Point } from '../masonry'
import { oak, pine, dark, stone } from './bays'
import { roofCover } from './roofs'

type Location = [number,number]

export function fence(m: Masonry, points: Location[], rand: () => number) {
  for (let i = 1; i < points.length; i++) {
    const [x,z] = points[i-1], [a,b] = points[i]
    const length = Math.hypot(x-a,z-b)
    const posts = Math.ceil(length/1.38)
    const segments = posts*6
    for (let j = i === 1 ? 0 : 1; j <= segments; j++) {
      const heavy = j%6 === 0
      const d = heavy ? 0.089 : 0.036
      const px = x+(a-x)*j/segments, pz = z+(b-z)*j/segments
      const h = heavy ? 1.02 : 0.72 + rand()*0.19
      m.beam([px,-0.03,pz],[px+rand()*0.084-0.042,h,pz+rand()*0.084-0.042],d,d,shade(pine,0.78+rand()*0.64),1)
      if (heavy) for (const y of [0.24,0.62]) m.beam([px,y,pz],[px,y+0.06,pz],0.122,0.122,oak,1)
    }
    for (const y of [0.23,0.41,0.64]) {
      m.beam([x,y,z],[a,y,b],0.047,0.047,shade(pine,1.15),1)
    }
  }
}

export function jar(m: Masonry, x: number, y: number, z: number, size: number, tint = 0x80503a) {
  const profile = [[0,0.245],[0.12,0.32],[0.57,0.428],[0.76,0.41],[0.875,0.253],[0.92,0.227],[0.98,0.285],[1,0.219],[0.86,0.177]]
  function point(i: number, j: number): Point {
    const [h,r] = profile[i]
    const a = j*Math.PI/6
    return [x+size*r*Math.cos(a),y+h*size,z+size*r*Math.sin(a)]
  }
  for (let i = 1; i < profile.length; i++) {
    for (let j = 0; j < 12; j++) {
      m.quad(point(i-1,j),point(i,j),point(i,j+1),point(i-1,j+1),shade(tint,i===7 ? 1.68 : i===8 ? 0.44 : 1))
    }
  }
  m.beam([x,y+size*0.84,z],[x,y+size*0.865,z],0.367*size,0.367*size,0x1b1712,4)
}

export function woodpile(m: Masonry, x: number, z: number, rand: () => number) {
  for (let j = 0; j < 4; j++) {
    for (let i = 0; i < 9-j; i++) {
      const px = x+(i-4+j/2)*0.191
      const y = 0.106+0.171*j
      const end = z+0.3+0.145*rand()
      m.beam([px,y,z-0.29],[px,y,end],0.198,0.198,shade(oak,0.71+rand()*0.42),1)
      m.beam([px,y,end],[px,y,end+0.014],0.151,0.151,shade(0xb68a56,0.73+rand()*0.52),1)
    }
  }
}

export function wheel(m: Masonry, x: number, y: number, z: number, radius: number, alongX = false, lean = 0) {
  const point = (i: number, r: number): Point => {
    const angle = i*Math.PI/10
    const offset = r*Math.cos(angle)
    return [x+(alongX ? offset : 0)+lean*r*Math.sin(angle),y+r*Math.sin(angle),z+(alongX ? 0 : offset)]
  }
  for (let i = 0; i < 20; i++) {
    m.beam(point(i,radius),point(i+1,radius),0.093,0.085,pine)
    m.beam(point(i,radius+0.044),point(i+1,radius+0.044),0.063,0.024,0x453a32)
    if (i%2 === 0) m.beam([x,y,z],point(i,radius),0.051,0.041,oak)
  }
  const dx = alongX ? 0 : 0.137
  const dz = alongX ? 0.137 : 0
  m.beam([x-dx,y,z-dz],[x+dx,y,z+dz],0.21,0.21,oak,2)
}

export function cart(m: Masonry, x: number, z: number) {
  m.beam([x,0.631,z-0.974],[x,0.631,z+0.974],0.132,0.132,dark,2)
  for (const sign of [-1,1]) {
    wheel(m,x,0.628,z+sign*0.857,0.569,true)
    const pz = z+0.57*sign
    m.beam([x-1.13,0.74,pz],[x+2.57,0.65,pz],0.12,0.114,oak)
    m.box(x,1.142,pz,2.15,0.087,0.1,pine)
    for (let i = -3; i <= 3; i++) m.box(x+i*0.327,0.994,pz,0.058,0.44,0.067,oak)
  }
  for (let i = -5; i <= 5; i++) m.box(x+i*0.191,0.827,z,0.179,0.084,1.188,shade(pine,1+i*0.035))
  m.box(x-1.01,1.021,z,0.071,0.265,1.15,pine)
  m.box(x+2.51,0.66,z,0.105,0.113,1.51,oak)
  m.box(x+0.899,0.372,z,0.105,0.735,0.17,oak)
}

export function hayShed(m: Masonry, rand: () => number) {
  const w = 7.48, d = 3.14, h = 2.28
  const peak: Point = [0,h+1.26,0]
  for (const s of [-1,1]) {
    m.box(0,h-0.08,s*d/2,w+0.28,0.162,0.16,dark)
    for (const y of [0.43,0.84]) m.box(s*w/2,y,0,0.09,0.11,d,oak)
  }
  m.box(0,peak[1]-0.07,0,w+0.6,0.13,0.12,oak)
  for (const x of [-w/2,-w/6,w/6,w/2]) {
    m.box(x,h-0.147,0,0.175,0.14,d+0.22,oak)
    m.box(x,h+0.477,0,0.12,1.13,0.143,pine)
    for (const sign of [-1,1]) {
      const z = sign*d/2
      m.slab(x,0.09,z,0.266,0.18,0.265,stone)
      m.beam([x,0.18,z],[x,h,z],0.134,0.134,oak,2)
      m.beam([x,1.71,z],[x,h-0.12,z-sign*0.55],0.092,0.094,oak)
      m.beam([x,h-0.04,z],[x,peak[1]-0.11,0],0.118,0.115,pine)
      for (const y of [1.99,2.048]) m.beam([x,y,z],[x,y+0.035,z],0.163,0.163,0xb58d5d,2)
    }
  }
  m.box(0,0.765,-d/2,w,0.12,0.1,pine)
  roofCover(m,{width:w,depth:d,eave:h,rise:1.39,straw:true,overhang:0.473},rand)
}

export function well(m: Masonry, rand: () => number) {
  const point = (radius: number, y: number, angle: number): Point =>
    [radius*Math.sin(angle),y,radius*Math.cos(angle)]
  const angle = Math.PI/8
  m.beam([0,0.022,0],[0,0.074,0],1.45,1.45,0x203334,5)
  for (let row = 0; row < 4; row++) {
    for (let i = 0; i < 16; i++) {
      const a = (i+row*0.5)*angle, b = a+angle-0.008
      const r = row === 3 ? 1.03 : 0.974+rand()*0.047
      const inside = row === 3 ? 0.627 : 0.68
      const y = 0.206*row
      const top = y+0.202
      const tint = shade(stone, (row === 3 ? 1.12 : 0.71)+0.37*rand())
      m.quad(point(r,y,a),point(r,y,b),point(r,top,b),point(r,top,a),tint)
      m.quad(point(inside,y,b),point(inside,y,a),point(inside,top,a),point(inside,top,b),shade(tint,0.63))
      m.quad(point(r,top,a),point(r,top,b),point(inside,top,b),point(inside,top,a),tint)
      m.quad(point(inside,y,a),point(r,y,a),point(r,top,a),point(inside,top,a),shade(tint,0.56))
    }
  }
  for (const x of [-0.945,0.945]) m.box(x,0.545,-0.39,0.15,1.09,0.146,oak)
  m.beam([-1.187,1.071,-0.39],[1.232,1.071,-0.39],0.11,0.11,pine,2)
  for (let i = -4; i <= 4; i++) m.beam([i*0.033,1.071,-0.39],[i*0.033+0.029,1.071,-0.39],0.178,0.178,0xab8d5b,2)
  m.beam([0,1.06,-0.316],[0,0.189,-0.203],0.019,0.019,0x96794f,1)
  m.beam([1.14,1.07,-0.39],[1.14,0.86,-0.29],0.048,0.057,oak)
  m.beam([1.14,0.86,-0.29],[1.37,0.86,-0.29],0.042,0.047,pine,1)
  // Hooped pail resting beside the curb.
  const px = -1.23, pz = 0.51
  m.beam([px,0.01,pz],[px,0.447,pz],0.447,0.447,pine,4)
  for (const y of [0.082,0.369]) m.beam([px,y,pz],[px,y+0.045,pz],0.465,0.465,dark,4)
  m.beam([px,0.444,pz],[px,0.452,pz],0.388,0.388,0x30271c,4)
  for (const s of [-1,1]) m.box(px+s*0.203,0.499,pz,0.036,0.282,0.044,oak)
  m.beam([px-0.221,0.631,pz],[px+0.221,0.631,pz],0.049,0.049,pine,1)
}

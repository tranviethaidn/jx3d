import type * as T from 'three/webgpu'
import { Masonry, rng, shade, type Point } from '../masonry'

const field = [0xa19891, 0xaa9c8e, 0x968a81, 0xb09f8f, 0xa59a90, 0x9b8c83, 0xae9e92, 0x978e88]
const border = [0xb7a890, 0xbfb4a1, 0xb19d88, 0xaca193, 0xc6b8a6]
const moss = [0x5e632a, 0x76743e, 0x515529, 0x7f8343, 0x92904e]

export function buildPlaza(scene: T.Scene) {
  const m = new Masonry()
  const rand = rng(90448)
  const pick = (palette: number[]) => palette[Math.floor(rand() * palette.length)]
  const west = -10.72, east = 11.15, north = -9.02, south = 9.86
  const pitch = 0.95, columns = 20, rows = 19
  const x0 = east - columns * pitch, z0 = 9.52 - rows * pitch

  // Broken cushions of moss hug the joints, with sporadic lichen either side.
  function joint(x: number, y: number, z: number, dx: number, dz: number, length: number) {
    const at = (t: number, w: number, h: number): Point =>
      [x + t*dx - w*dz, y + h, z + t*dz + w*dx]
    const count = 4 + Math.floor(rand()*7)
    const span = length * (0.26 + rand()*0.71)
    const start = (length-span)*rand()
    const size = 0.032 + 0.089*rand()
    let left = -0.003, right = 0.004
    for (let k = 0; k < count; k++) {
      const t = start + k * span/count, next = t + span/count
      const radius = size * Math.sin(Math.PI * (k+1)/count)
      const a = -0.002 - radius*rand(), b = 0.002 + radius*rand()
      if (rand() > 0.14) {
        const tone = shade(pick(moss), 0.68+rand()*0.46)
        m.quad(at(t,left,0.002),at(t,right,0.002),at(next,b,0.004),at(next,a,0.004),tone)
      }
      for (let i = 0; i < 3; i++) {
        const u = t + rand()*span/count, v = (rand()-0.5)*(0.05+radius*3)
        const r = 0.004 + rand()**2*0.025
        const h = 0.005 + rand()*0.003
        m.quad(at(u-r,v,h),at(u,v+r,h),at(u+1.3*r,v,h),at(u+0.3*r,v-r,h),pick(moss))
      }
      left = a
      right = b
    }
  }

  function course(x: number, z: number, w: number, d: number, nx: number, nz: number,
                  tiles = border, apron = false) {
    m.box(x+w/2,apron ? -0.084 : -0.069,z+d/2,w,0.081,d,0x564942)
    const sx = w/nx, sz = d/nz
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const l = x + i*sx, b = z + j*sz
      const gap = 0.012 + rand()*(apron ? 0.019 : 0.008)
      const top = (rand()-0.5)*0.009 - (apron ? 0.012 : 0)
      // Foot traffic keeps the route between paifang and hall comparatively clean.
      const sheltered = Math.min(1, Math.abs(l-2.55)/10 + Math.abs(b)/23)
      const patches = Math.sin(l*1.85+b*0.55) + Math.cos(b*1.72-l*0.36)
      const damp = Math.max(0, sheltered*0.56 + patches*0.22 - 0.13)
      const tone = shade(pick(tiles),0.91 + rand()*0.23 - damp*0.26)
      tone.lerp(shade(0x787441,0.84),damp*damp*0.66)
      m.slab(l+sx/2,top-0.028,b+sz/2,sx-gap,0.056,sz-gap,tone,
        0.009+rand()*0.009,0.012+rand()**3*(apron ? 0.078 : 0.048))
      if (rand() < 0.06+damp*0.73) joint(l,top,b,1,0,sx)
      if (rand() < 0.06+damp*0.73) joint(l,top,b,0,1,sz)
      if (tiles === field && rand() < 0.12) {
        // Tapered hairline fracture starting at the edge of one flagstone.
        const y = top+0.001
        let u = l + sx*(0.24+rand()*0.52), v = b+0.02
        const drift = (rand()-0.5)*0.07
        for (let k = 0; k < 6; k++) {
          const a = u + drift + (rand()-0.5)*0.088, c = v + 0.024 + rand()*0.06
          const r = 0.002*(6-k)
          m.quad([u,y,v],[a,y,c],[a+r-0.002,y,c],[u+r,y,v],0x695c50)
          u = a
          v = c
        }
      }
    }
  }

  // Use a common gauge on both axes. Only the perimeter walks use oblong blocks.
  course(x0,z0,columns*pitch,rows*pitch,columns,rows,field)
  course(west,z0,x0-west,rows*pitch,6,21)
  course(west,north,east-west,z0-north,24,1)
  course(west,9.52,east-west,south-9.52,24,1)
  course(east,north,2.2,south-north,5,23,border,true)
  course(-5.9,-10.95,14.96,1.93,18,4,border,true)
  course(-11.7,-6,0.98,5.31,2,6,border,true)
  m.build(scene,'Flagstones',false,0.865)
}

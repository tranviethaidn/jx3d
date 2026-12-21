import { Masonry, shade, type Point, type Tint } from '../masonry'
import { roofChannels } from '../runoff'

export interface Roof {
  width: number
  depth: number
  eave: number
  rise: number
  overhang?: number
  lift?: number
  tile?: number
  straw?: boolean
}

// Local X runs along the ridge. Both the bargeboards and the infill below
// them use this section so the gable never pokes through the dipped pan tiles.
export function roofHeight(roof: Roof, t: number) {
  const dip = roof.straw ? -0.26 : 0.245
  return roof.eave + roof.rise * (1 - t) * (1 - dip * t)
}

export function roofCover(m: Masonry, roof: Roof, rand: () => number) {
  const {width, depth, overhang = 0.51, lift = 0.14, tile = 0x62615b, straw} = roof
  const length = width + 2 * overhang
  const run = depth / 2 + overhang
  const cols = Math.ceil(length / (straw ? 0.135 : 0.225))
  const rows = Math.ceil(run / (straw ? 0.63 : 0.315))
  const ridge = shade(tile, 1.48)
  for (const side of [-1, 1]) {
    // Reverse the horizontal parameter on the far face to keep outward normals.
    function pos(col: number, t: number, dy = 0): Point {
      const u = 2 * col / cols - 1
      const sweep = straw ? 0.03*Math.sin(u*7)+0.02*Math.cos(u*15) : lift * u ** 8 * (0.65 + t * 0.85)
      return [side * u * (length / 2 + t * t * lift * 0.47), roofHeight(roof, t) + sweep + dy, side * t * run]
    }
    roofChannels(m,cols,(i,t)=>straw ? pos(i,t*1.035,-.07) : pos(i,t,.032),straw)
    for (let i = 0; i < cols; i++) {
      const rowTint = 0.84 + rand() * 0.29
      const end = straw ? 0.99 + 0.063 * rand() : 1
      for (let j = 0; j < rows; j++) {
        const a = j / rows, b = j === rows - 1 ? end : (j + 1) / rows
        const lip = straw ? 0.027 + 0.02 * rand() : 0.019 + 0.012 * rand()
        const tone = shade(straw ? 0x836948 : tile, rowTint * (0.68 + 0.56 * rand()))
        m.quad(pos(i,a),pos(i,b,lip),pos(i+1,b,lip),pos(i+1,a),tone)
        m.quad(pos(i,b,lip),pos(i,b,-0.012),pos(i+1,b,-0.012),pos(i+1,b,lip),shade(tone,0.44))
        if (!straw) {
          // Three facets catch grazing light on the rolled tile over each seam.
          const cap = shade(tile, rowTint * (1.05 + rand() * 0.54))
          const offsets = [-0.21, -0.10, 0.10, 0.21]
          const heights = [0.007, 0.070, 0.070, 0.007]
          for (let k = 0; k < 3; k++) {
            const u = i + offsets[k], v = i + offsets[k+1]
            const h = heights[k], g = heights[k+1]
            m.quad(pos(u,a,h),pos(u,b,h+lip),pos(v,b,g+lip),pos(v,a,g),cap)
          }
          m.quad(pos(i-0.1,b,0.07+lip),pos(i-0.21,b,0.007),pos(i+0.21,b,0.007),
            pos(i+0.1,b,0.07+lip),shade(cap,0.64))
          const damp = Math.sin(i * 0.41 + j * 0.78) + Math.cos(i * 0.23 - j * 0.52)
          if (damp + rand() > 1.89) {
            const t = a + (b-a)*rand()*0.8
            const u = i+0.18+rand()*0.29
            m.quad(pos(u,t,lip),pos(i+0.14,b,lip+0.006),pos(i+0.76,b,lip+0.008),
              pos(u+0.14,t,lip+0.004),shade(0x777540,0.62+rand()*0.72))
          }
        }
      }
      const thickness = straw ? 0.24 + rand() * 0.075 : 0.16
      m.quad(pos(i,end),pos(i,end,-thickness),pos(i+1,end,-thickness),pos(i+1,end),straw ? 0x806244 : 0x473328)
      if (straw) {
        // Thin overlapping rushes comb down the whole slope, bending over the drip edge.
        for (let j = 0; j < 10; j++) {
          const c = i + j/10
          const tip = end + rand()*0.066
          const height = rand()*0.086
          const fiber = shade(0x977e5b,0.45+rand()*1.23)
          let prev = pos(c,0,height)
          for (let k = 1; k <= rows; k++) {
            const u = c+Math.sin(c*0.9+k)*0.183+rand()*0.167
            const next = pos(u,tip*k/rows,height+rand()*0.047)
            m.beam(prev,next,0.023,0.017,fiber)
            prev = next
          }
          m.beam(prev,pos(c+rand()*0.27,tip+0.02,-0.092-rand()*0.209),0.019,0.016,fiber)
        }
      } else {
        m.beam(pos(i,0.982,0.006),pos(i,1.022,0.002),0.128,0.128,ridge,2)
        m.beam(pos(i,1.022,0.002),pos(i,1.026,0.002),0.066,0.066,shade(tile,0.54),1)
      }
      if (i % 2 === 0) {
        m.beam(pos(i,0.66,-0.09),pos(i,0.996,-0.14),0.094,0.095,0x755034)
      }
      if (side > 0) {
        const color = straw ? shade(0xa98a61,0.71 + rand()*0.36) : ridge
        m.beam(pos(i,0,0.065),pos(i+1,0,0.065),straw ? 0.34 : 0.235,0.23,color,2)
        if (!straw) m.beam(pos(i,0,0.18),pos(i+1,0,0.18),0.108,0.108,0xafa492,1)
      }
    }
    // Continuous soffit on the underside, curved end trim and restrained ridge tips.
    for (let j = 0; j < rows; j++) {
      const a = j / rows, b = (j+1) / rows
      for (const edge of [0,cols]) {
        const color: Tint = straw ? 0x805e3d : ridge
        m.beam(pos(edge,a,0.02),pos(edge,b,0.02),0.14,0.16,color,2)
        m.beam(pos(edge,a,-0.086),pos(edge,b,-0.086),0.154,0.17,straw ? 0x8d6e49 : 0x5c4737)
      }
      for (let k = 0; k < 8; k++) {
        const l = cols*k/8, r = cols*(k+1)/8
        m.quad(pos(l,a,-0.073),pos(r,a,-0.073),pos(r,b,-0.073),pos(l,b,-0.073),0x493329)
      }
    }
    if (straw) {
      for (let col = 2; col < cols; col += 6) {
        m.beam(pos(col,0,0.199),pos(col,0.14,0.103),0.037,0.037,0x58442a,1)
        m.beam(pos(col,0.14,0.103),pos(col,0.31,0.069),0.026,0.026,0x664e34,1)
      }
    } else {
      const tip = pos(cols,0,0.15)
      const head: Point = [tip[0]+side*0.135,tip[1]+lift*1.55,0]
      m.beam(pos(cols-1,0,0.145),head,0.15,0.19,ridge,2)
      m.beam(head,[head[0]+side*0.016,head[1]+0.102,0],0.114,0.128,ridge,1)
    }
  }
}

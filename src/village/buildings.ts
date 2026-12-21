import * as T from 'three/webgpu'
import { Masonry, rng, shade } from '../masonry'
import { bindChannels } from '../runoff'
import { buildHouse, oak, pine, stone } from './bays'
import { cart, fence, hayShed, jar, well, wheel, woodpile } from './fixtures'
import { FoliageBatch, makeBotanyHelpers, PALETTES, type SharedFoliageMaterials } from './foliage-kit'
import { ruinedDwelling } from './ruin'
import { disposeGroup, VILLAGE_BOUNDS, type VillageLayer } from './types'

const east = Math.PI / 2

function academyPlaque() {
  const canvas = document.createElement('canvas')
  canvas.width = 640
  canvas.height = 160
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#271f19'
  ctx.fillRect(0,0,640,160)
  ctx.strokeStyle = '#af8950'
  ctx.lineWidth = 3
  ctx.strokeRect(8,8,624,144)
  ctx.lineWidth = 1.5
  ctx.strokeRect(15,15,610,130)
  ctx.font = 'bold 111px KaiTi, STKaiti, SimSun, serif'
  ctx.fillStyle = '#e1b867'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  // Mingde Academy, in traditional right-to-left reading order.
  Array.from('明德書院').forEach((glyph,i) => ctx.fillText(glyph,528-i*138,86))
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const face = new T.Mesh(new T.PlaneGeometry(2.55,0.638), new T.MeshBasicMaterial({map}))
  face.position.set(0,2.67,2.996)
  return face
}

function doorstep(m: Masonry, width: number, z: number, n: number, height: number) {
  for (let row = 0; row < n; row++) {
    const h = height * (1-row/n)
    m.slab(0,h/2,z+row*0.34,width+0.087*row,h,0.37,shade(stone,1.18-row*0.082),0.024,0.057)
  }
}

function bench(m: Masonry, x: number, z: number, width: number, floor = 0) {
  m.box(x,floor+0.46,z,width,0.098,0.37,pine)
  m.box(x,floor+0.355,z,width-0.095,0.126,0.21,oak)
  for (const s of [-1,1]) m.box(x+s*width*0.399,floor+0.17,z,0.104,0.34,0.282,oak)
}

export function buildVillageBuildings(mats: SharedFoliageMaterials): VillageLayer {
  const root = new T.Group()
  root.name = 'Village buildings'
  root.position.y = VILLAGE_BOUNDS.groundY

  // One local frame per roof or court. Keep the architectural surfaces in
  // the common weathering pass and the small plants in the shared wind atlas.
  function place(name: string, x: number, z: number, yaw: number, seed: number,
                 draw: (m: Masonry, rand: () => number) => void) {
    const m = new Masonry()
    draw(m,rng(seed))
    const mesh = m.build(root,name,true,0.91)
    bindChannels(m,mesh)
    mesh.position.set(x,0,z)
    mesh.rotation.y = yaw
    return mesh
  }
  function borders(name: string, seed: number, pockets: number[][]) {
    const rand = rng(seed)
    const botany = makeBotanyHelpers(rand)
    const plants = new FoliageBatch()
    for (const [x,z,w,d,h] of pockets) {
      const n = Math.ceil(5+w*d*1.9)
      for (let i = 0; i < n; i++) {
        const p = new T.Vector3(x+(rand()-0.5)*w,0,z+(rand()-0.5)*d)
        botany.addBush(plants,p,h*(0.3+rand()*0.73),rand()>0.5 ? PALETTES.deep : PALETTES.olive,rand()<0.23 ? 11 : 0)
      }
    }
    root.add(plants.mesh(mats.verge,name))
  }

  // The academy has a deep entry bay open all the way to a paved skywell.
  const front = place('Minh Duc Thu Vien · entrance',-35.35,-26.2,east,2561,(m,r) => {
    buildHouse(m,{width:13.48,depth:5.58,eave:3.15,rise:1.86,lift:0.21,
      plinth:0.47,setBack:1.27,bays:['panel','lattice','open','lattice','panel'],through:true},r)
    doorstep(m,4.88,3.05,3,0.408)
    for (const s of [-1,1]) {
      m.slab(s*4.57,0.127,3.11,3.42,0.256,0.47,stone)
      bench(m,s*4.65,2.106,2.12,0.47)
      m.box(s*1.07,2.951,2.765,0.075,0.36,0.11,oak)
    }
    m.box(0,2.67,2.908,2.71,0.76,0.16,oak)
    for (let i = 0; i < 31; i++) m.box(0,0.484,-2.7+0.18*i,2.51,0.051,0.175,shade(pine,0.71+r()*0.25))
    for (const [j,h] of [[0,0.32],[1,0.168]]) m.slab(0,h/2,-3.04-j*0.34,3.1,h,0.375,stone)
  })
  const plaque = academyPlaque()
  front.add(plaque)
  place('Minh Duc Thu Vien · reading hall',-47.36,-26.2,east,1043,(m,r) => {
    buildHouse(m,{width:14.23,depth:6.22,eave:4.27,rise:2.06,loft:true,setBack:1.04,
      tile:0x555856,lift:0.22,plinth:0.41,bays:['lattice','panel','entry','panel','lattice']},r)
    doorstep(m,3.5,3.36,2,0.29)
    for (const x of [-5.51,5.51]) jar(m,x,0.41,2.55,0.69,0x505e57)
  })
  for (const s of [-1,1]) {
    place('Minh Duc Thu Vien · cloister',-41.22,-26.2+s*5.13,s>0 ? Math.PI : 0,491+s,(m,r) => {
      buildHouse(m,{width:6.19,depth:3.18,eave:2.38,rise:1.12,overhang:0.29,
        lift:0.07,setBack:0.7,bays:['lattice','cutout','lattice']},r)
    })
  }
  place('Minh Duc Thu Vien · skywell',-41.3,-26.2,0,1517,(m,r) => {
    for (let j = -5; j <= 5; j++) {
      for (let i = -4; i <= 4; i++) {
        m.slab(i*0.653,0.041,j*0.65,0.643,0.093,0.638,shade(0xa29a89,0.68+r()*0.4),0.018,0.032)
      }
    }
    for (const s of [-1,1]) {
      bench(m,0,s*3.11,2.46,0.087)
      jar(m,1.94*s,0.087,s*2.98,0.71,0x5d5046)
    }
  })
  borders('Academy · side gardens',324,[[-38,-17.64,4.2,1.35,1.31],[-32.07,-20,0.69,1.46,0.68],
    [-47.76,-18.32,3.23,1.54,1.32],[-51.08,-27,0.85,5.26,0.99],[-32.28,-32.96,2.92,1.33,0.72]])

  place('Storehouse behind market',-27.95,2.22,0,713,(m,r) => {
    buildHouse(m,{width:5.67,depth:3.74,eave:2.52,rise:1.25,setBack:0.734,
      facing:0xcabc9f,bays:['panel','cutout','lattice']},r)
    doorstep(m,1.96,2.13,1,0.132)
    woodpile(m,-1.96,2.39,r)
    jar(m,1.7,0,2.39,0.73)
    jar(m,2.29,0,2.44,0.57,0x4c4944)
  })
  borders('Storehouse · embankment',603,[[-31.18,1.19,0.984,2.96,0.84],[-28.15,-0.43,4.23,0.63,0.67]])

  place('Well keeper’s cottage',-43.5,-2.41,0,1761,(m,r) => {
    buildHouse(m,{width:7.58,depth:4.58,eave:2.36,rise:1.73,straw:true,overhang:0.58,
      facing:0xb49a72,setBack:0.816,bays:['lattice','entry','lattice']},r)
    doorstep(m,1.96,2.55,1,0.138)
    bench(m,-2.52,2.01,1.83,0.244)
    woodpile(m,-2.39,2.84,r)
    jar(m,4.23,0,0.75,0.971,0x5d5248)
    jar(m,4.53,0,-0.027,0.63)
    // Leave room for the resident to turn on the lane side of the fence.
    fence(m,[[-5.26,4.78],[-5.26,-3.68],[5.27,-3.68],[5.27,5.37],[4.33,5.37]],r)
    fence(m,[[-5.26,4.78],[-1.61,4.78]],r)
  })
  place('Lined well and windlass',-40.43,1.86,0.13,204,well)
  borders('Well · hedgerow',942,[[-47.98,-1.14,0.74,4.47,1.02],[-47.04,1.96,1.68,1.07,0.74],
    [-38.95,0.58,0.72,1.31,0.62],[-42.15,-5.89,5.67,1.48,0.94]])

  // The northern timber wing survives beside the collapsed western rooms.
  place('Western court · collapsed side dwelling',-62.5,32.95,east,930,ruinedDwelling)
  place('Western court · old timber hall',-55.47,28.17,0,4207,(m,r) => {
    buildHouse(m,{width:8.35,depth:4.69,eave:2.67,rise:1.61,timber:true,lift:0.12,
      setBack:0.58,bays:['panel','cutout','panel','open'],facing:0x85694a,tile:0x54504a},r)
    m.slab(-1,0.066,2.54,2.06,0.133,0.42,0x847970,0.032,0.088)
    // One shutter hangs off its hinge, the other has fallen across the sill.
    for (let i = 0; i < 4; i++) {
      m.box(2.28+0.128*i,1.2,1.75+0.084*i,0.146,1.93,0.059,shade(pine,0.51+0.33*r()),-0.058,-0.58,-0.044)
    }
    for (const y of [0.49,1.82]) m.box(2.48,y,1.93,0.61,0.083,0.064,oak,-0.058,-0.58)
    for (let i = 0; i < 3; i++) m.box(3.31,0.28,1.56+i*0.14,1.28,0.071,0.13,shade(pine,0.52+r()*0.39),0,0.15)
    for (let i = 0; i < 44; i++) {
      const size = 0.06+r()**2*0.33
      m.stone((r()-0.5)*7.84,0.019,2.7+r()**2*2.6,size,size*0.46,size*0.81,shade(stone,0.51+r()*0.7),false,r()*3)
    }
  })
  borders('Western court · footings',321,[[-59.43,31.13,1.13,0.83,0.54],[-62.74,37.64,4.16,0.94,0.87],
    [-60.16,36.56,0.55,1.95,0.49],[-62.73,34.24,1.02,2.5,0.74],[-53.11,30.79,1.57,0.48,0.4],
    [-51.14,32.76,1.56,3.16,0.86],[-54.19,25.09,4.56,0.92,1.13],[-64.78,27.6,0.95,2.88,1.36]])

  place('South lane · west wing',-22.93,18.36,0,344,(m,r) => {
    buildHouse(m,{width:7.15,depth:4.08,eave:2.37,rise:1.49,setBack:0.93,
      bays:['lattice','panel','open'],tile:0x605c51},r)
    jar(m,-2.67,0,2.56,0.589)
    jar(m,-2.25,0,2.71,0.402)
    doorstep(m,1.89,2.27,1,0.127)
  })
  borders('South lane · footings',845,[[-27.18,17.25,1,3.52,1.06],[-26.6,20.24,1.13,1.39,0.61]])

  // Open U-shaped cart court: a tiled workshop closes the gap between reed sheds.
  place('Cartwright · workshop',-14.31,37.24,east,216,(m,r) => {
    buildHouse(m,{width:8.27,depth:4.02,eave:2.63,rise:1.57,setBack:0.85,
      bays:['lattice','cutout','panel'],tile:0x605f57},r)
    doorstep(m,2.03,2.23,1,0.129)
    bench(m,-2.61,1.68,1.76,0.244)
  })
  place('Cartwright · thatched byre',-8.07,33.39,0,639,hayShed)
  place('Cartwright · open barn',-8.07,41.05,Math.PI,735,(m,r) => {
    hayShed(m,r)
    woodpile(m,2.08,0.63,r)
    for (let i = 0; i < 4; i++) {
      m.stone(-1.87+i*0.42,0.48,0.201,0.81,1.18,0.889,shade(0xb59554,0.78+r()*0.26),true,0.28)
    }
  })
  place('Cartwright · hurdles and handcart',-9.5,37.34,0,609,(m,r) => {
    cart(m,1.92,-0.65)
    fence(m,[[5.94,-0.99],[5.94,-6.16],[-7.05,-6.16],[-7.05,5.59],[5.94,5.59],[5.94,2.02]],r)
    for (let i = 0; i < 3; i++) m.box(5.18+i*0.239,0.033,0.516,0.204,0.083,2.46,shade(pine,0.77+r()*0.254),0,0.026+r()*0.04)
  })
  borders('Cartwright · yard edge',718,[[-14.5,31.9,2.48,0.82,0.912],[-16,42.05,1.75,1.55,0.69],
    [-5.42,43.4,3.26,0.62,0.634],[-3.3,32.59,0.74,2.61,0.77],[-3.86,41.64,0.65,2.22,0.831]])

  // The gable with the spare wheel faces south. The door opens east onto the bend.
  place('Stone cottage · wheel and kiln chimney',21.75,22.63,east-0.061,847,(m,r) => {
    buildHouse(m,{width:7.21,depth:4.65,eave:2.61,rise:1.472,stonework:true,
      bays:['cutout','lattice','lattice'],setBack:0.34,plinth:0.27,tile:0x595957,facing:0xaca28c},r)
    wheel(m,-3.87,0.683,1.37,0.625,false,0.22)
    for (let j = 0; j < 6; j++) {
      m.box(1.72,3.943+j*0.162,-0.333,0.525,0.157,0.539,shade(stone,0.74+r()*0.32))
    }
    m.slab(1.72,4.884,-0.333,0.686,0.132,0.692,stone)
    m.box(1.72,4.961,-0.333,0.395,0.034,0.39,0x302922)
    jar(m,0.42,0,2.878,0.69,0x504944)
    jar(m,1.13,0,2.842,0.427)
    for (let j = 0; j < 6; j++) {
      m.slab(-2.31-j*0.214,0.037,2.656+j*0.509,0.821+r()*0.141,0.079,0.481,shade(stone,0.81+r()*0.229),0.024,0.071)
    }
    fence(m,[[-4.79,1.919],[-4.79,-3.628],[4.842,-3.628],[4.842,4.91],[-1.03,4.91]],r)
  })
  borders('Stone cottage · herbs',239,[ [19.01,21.82,0.951,5.35,1.21],[20.42,26.965,2.88,0.81,0.72],
    [25.85,18.01,1.78,1.39,0.816],[24.81,20.51,0.98,1.92,0.54],[25.05,22,0.73,0.91,0.34]])

  return {
    name: root.name,
    bounds: new T.Box3().setFromObject(root),
    root,
    dispose() {
      plaque.material.map?.dispose()
      disposeGroup(root,new Set([mats.verge]))
    },
  }
}

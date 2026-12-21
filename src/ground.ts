import { paintTrainingGround } from './village/training-site'
import * as T from 'three/webgpu'
import { Masonry, rng } from './masonry'
import { at } from './space'
import { VILLAGE_ROADS } from './village/paths'
import { buildPlaza } from './village/plaza'
import { FIELD_SIZE, landHeight, MAP_ANGLE } from './village/coast'
import { ORCHARD, VILLAGE_BOUNDS } from './village/types'

const random=rng(2045)
const pick=(a:number[])=>a[Math.floor(random()*a.length)]
const dirt=-.08

// The channels of the noise texture store independent scales of erosion.
// Generate once. Each mip level is filtered when the camera pulls away.
export function minerals() {
  const size=512, data=new Uint8Array(size*size*4)
  const r=rng(88)
  for(let layer=0;layer<3;layer++){
    const map=new Float32Array(size*size)
    const levels=[[16,32,64,128,256,512],[4,8,16,32,64,128,256],[64,128,256,512]][layer]
    for(const [octave,n] of levels.entries()){
      const src=Float32Array.from({length:n*n},()=>r()-.5)
      const amp=Math.pow(layer===0?.83:.72,octave)
      for(let j=0;j<size;j++){
        const v=j*n/size, t=(v%1)**2*(3-2*(v%1))
        const a=(v|0)*n, b=(a+n)%(n*n)
        for(let i=0;i<size;i++){
          const u=i*n/size, s=(u%1)**2*(3-2*(u%1))
          const l=u|0,h=(l+1)%n
          map[j*size+i]+=amp*((1-t)*((1-s)*src[a+l]+s*src[a+h])+t*((1-s)*src[b+l]+s*src[b+h]))
        }
      }
    }
    for(let i=0;i<map.length;i++) {
      data[i*4+layer]=Math.min(255,Math.max(0,128+map[i]*117))
      data[i*4+3]=255
    }
  }
  const tex=new T.DataTexture(data,size,size)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.magFilter=T.LinearFilter
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.generateMipmaps=true
  tex.anisotropy=4
  tex.needsUpdate=true
  return tex
}

// One world-space texture for foot traffic (R), paired cart-wheel tracks (G)
// and the farm's worked earth (B). 'lighten' keeps paths continuous at forks.
export const ROAD_MASK_SIZE = 534

function roadMask() {
  const cv = document.createElement('canvas')
  const n = cv.width = cv.height = 4096
  const ctx = cv.getContext('2d')!
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, n, n)
  ctx.scale(n / ROAD_MASK_SIZE, n / ROAD_MASK_SIZE)
  ctx.translate(ROAD_MASK_SIZE / 2, ROAD_MASK_SIZE / 2)
  ctx.lineJoin = ctx.lineCap = 'round'
  ctx.globalCompositeOperation = 'lighten'

  for (const {width, route, cart} of VILLAGE_ROADS) {
    ctx.beginPath()
    for (const [x, z] of route) ctx.lineTo(x, z)
    for (let i = 16; i > 0; i--) {
      ctx.lineWidth = width * i / 11
      const strength = Math.min(255, (17 - i) * 22)
      ctx.strokeStyle = 'rgb(' + strength + ',0,0)'
      ctx.stroke()
    }
    if (!cart) continue
    for (const side of [-1, 1]) {
      ctx.beginPath()
      for (const [i, [x, z]] of route.entries()) {
        const [ax, az] = route[Math.max(0, i - 1)]
        const [bx, bz] = route[Math.min(i + 1, route.length - 1)]
        const gauge = side * 0.71 / Math.hypot(bx - ax, bz - az)
        ctx.lineTo(x + (bz - az) * gauge, z - (bx - ax) * gauge)
      }
      ctx.lineWidth = 0.51
      ctx.strokeStyle = '#004c00'
      ctx.stroke()
      ctx.lineWidth = 0.246
      ctx.strokeStyle = '#00db00'
      ctx.stroke()
    }
  }

  paintTrainingGround(ctx)

  // Bare yards taper into the grass along irregular edges beneath the eaves.
  for (const [x, z, rx, rz] of [
    [-32.2, -26.3, 4.1, 9.2], [-43, 1.1, 6, 3.8], [-56.2, 33.6, 7.8, 6.5],
    [-10.3, 36.8, 8.8, 7.4], [22.4, 24.1, 4.6, 3.8], [22, 7.2, 5.6, 6.5],
    [-27.1, 4, 4.7, 3.9], [-22.4, 19.5, 5.8, 4.3],
  ]) {
    ctx.save()
    ctx.translate(x, z)
    ctx.scale(rx, rz)
    const wear = ctx.createRadialGradient(0, 0, 0.36, 0, 0, 1)
    wear.addColorStop(0, '#ba0000')
    wear.addColorStop(1, '#000000')
    ctx.fillStyle = wear
    ctx.fillRect(-1, -1, 2, 2)
    ctx.restore()
  }

  for (let i = 10; i >= 0; i--) {
    const pad = i * 0.13
    ctx.fillStyle = 'rgb(0,0,' + (255 - i * 24) + ')'
    ctx.fillRect(ORCHARD.xmin - pad, ORCHARD.zmin - pad,
      ORCHARD.xmax - ORCHARD.xmin + pad * 2, ORCHARD.zmax - ORCHARD.zmin + pad * 2)
  }

  const t=new T.CanvasTexture(cv)
  t.flipY=false
  return t
}

export function ground(scene:T.Scene){
  // Keep the height field in map space. Material sampling stays in world XZ.
  const land=new T.Group()
  land.position.set(VILLAGE_BOUNDS.centerX, 0, VILLAGE_BOUNDS.centerZ)
  land.rotation.y=MAP_ANGLE
  const earth=new T.MeshStandardMaterial({map:roadMask()})
  const size=FIELD_SIZE/8
  for(let row=0;row<8;row++)for(let col=0;col<8;col++){
    // Cull the coast and the opposite valley when looking at one building.
    const geometry=new T.PlaneGeometry(size,size,64,64).rotateX(-Math.PI/2)
      .translate((col-3.5)*size,0,(row-3.5)*size)
    const position=geometry.attributes.position
    for(let i=0;i<position.count;i++)position.setY(i,landHeight(position.getX(i),position.getZ(i)))
    geometry.computeVertexNormals()
    const base=new T.Mesh(geometry,earth)
    base.receiveShadow=true
    base.name='Roads'
    land.add(base)
  }
  scene.add(land)

  buildPlaza(scene)
  const xmin=-10.72,xmax=11.15,zmin=-9.02,zmax=9.86
  const gravel=new Masonry()
  const palette=[0xae9480,0xd8be9a,0x857465,0x937a60,0x705a49,0xcab59a,0x544a3d]
  // Eroded patches expose river stones and flecks of lime in the earth.
  for(let i=0;i<640;i++) {
    const u=random()*1990-80,v=random()*994-55
    const p=at(u,v,dirt)
    if(p.x>xmin-.5&&p.x<xmax+.5&&p.z>zmin-.8&&p.z<zmax+.4)continue
    const k=.04+random()**2*.19
    for(let j=0;j<11;j++){
      const r=k*(.17+random()**3*.85)
      gravel.stone(p.x+(random()-.5)*2.7,dirt-r*.054,p.z+(random()-.5)*1.55,
        r,r*.59,r*(.53+random()*.52),pick(palette),false,random()*4)
    }
  }
  gravel.build(scene,'Gravel',false,.98)
}

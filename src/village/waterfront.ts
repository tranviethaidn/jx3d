import { inTrainingArea } from './training-site'
import { npcPositions } from '../npc/positions'
import type { RegisterObstacle } from './fauna/forest'
import * as T from 'three/webgpu'
import { color, mix, positionLocal, sin, smoothstep, texture, uniform, vec2 } from 'three/tsl'
import { minerals } from '../ground'
import { Masonry, rng, shade } from '../masonry'
import { bridges, FIELD_SIZE, landHeight, landings, MAP_ANGLE, reserved, shore, WATER_Y, world } from './coast'
import { FoliageBatch, makeBotanyHelpers, PALETTES, type SharedFoliageMaterials } from './foliage-kit'
import { buildLanding } from './landings'
import { roadEdgeDistance } from './paths'
import { disposeGroup, VILLAGE_BOUNDS, type VillageLayer } from './types'

function water(root: T.Group) {
  // Filtered shore distance resolves thin strands of surf without tracing
  // the island outlines per fragment or adding geometry over deep water.
  const n = 640
  const depth = new Uint8Array(n*n)
  for (let j=0; j<n; j++) for(let i=0; i<n; i++) {
    const d = shore(((i+.5)/n-.5)*FIELD_SIZE, ((j+.5)/n-.5)*FIELD_SIZE)
    depth[j*n+i]=Math.min(255,Math.max(0,Math.round(16-d*14)))
  }
  const soundings = new T.DataTexture(depth,n,n,T.RedFormat)
  soundings.magFilter=soundings.minFilter=T.LinearFilter
  soundings.needsUpdate=true
  const noise=minerals(), time=uniform(0)
  const p=positionLocal.xz
  const dist=texture(soundings,p.div(FIELD_SIZE).add(.5)).r.mul(255).sub(16).div(14)
  const wind=texture(noise,p.mul(vec2(.031,.116)).add(vec2(time.mul(.012),time.mul(.026))))
  const chop=texture(noise,p.mul(vec2(.061,.22)).sub(vec2(time.mul(.018),time.mul(.036))))
  const swell=texture(noise,p.mul(.016).add(time.mul(.002))).g
  const ridges=wind.g.mul(.49).add(chop.r.mul(.31)).add(wind.b.mul(.2))
  const wave=sin(dist.mul(5.5).sub(time.mul(1.75)).add(wind.g.mul(11)))
  const sand=mix(color(0x457669),color(0x23656a),smoothstep(.35,4.4,dist.add(wind.r)))
  const sea=mix(sand,color(0x1e4856),smoothstep(2,15,dist.add(swell.mul(5))))
  const foam=smoothstep(.55,.85,ridges.add(wave.mul(.21))).mul(
    smoothstep(-2.35,-.32,dist.negate().add(chop.r.sub(.5).mul(2.2))))
  const flecks=smoothstep(.67,.853,ridges.add(wind.r.sub(.5).mul(.24)))
  const mat=new T.MeshStandardNodeMaterial()
  mat.fog=false
  mat.roughness=.79
  mat.colorNode=sea.mul(ridges.mul(.89).add(swell.mul(.42)).add(.39))
    .add(color(0xc8e2db).mul(foam.mul(.82).add(flecks.mul(.59))))
  const sheet=new T.Mesh(new T.PlaneGeometry(3200,3200).rotateX(-Math.PI/2),mat)
  sheet.position.y=WATER_Y
  sheet.receiveShadow=true
  sheet.name='Estuary, shallows and surf'
  root.add(sheet)
  return { update: (seconds:number)=>{time.value=seconds}, dispose(){soundings.dispose(); noise.dispose()} }
}

function footbridge(root:T.Group, index:number) {
  const {u,v,angle,width,length}=bridges[index]
  const m=new Masonry(), rand=rng(801+index)
  const span=length/2, count=Math.round(length/.29), step=length/count
  const deck=(z:number)=> .03+.36*(1-(z/span)**2)
  const beam=0x59402d, timber=0x936e47
  for(let i=0;i<count;i++) {
    const z=-span+(i+.5)*step
    const lean=Math.atan((deck(z-step/2)-deck(z+step/2))/step)
    m.box(rand()*.05-.025,deck(z)-.06,z,width+rand()*.082,.133,step-.012,
      shade(rand()<.28?0xa18763:timber,.74+rand()*.52),lean,rand()*.009-.0045)
    for (const side of [-1,1]) m.box(side*(width/2-.36),deck(z)+.011,z,.036,.013,.035,0x392e25)
  }
  const piers=6
  for(let j=0;j<=piers;j++){
    const z=length*j/piers-span, next=z+length/piers
    const y=deck(z), h=deck(next)
    m.box(0,y-.37,z,width+.17,.21,.27,beam)
    for(const side of [-1,1]){
      const x=side*(width/2-.105)
      m.beam([x,-2.5,z],[x,y+.81,z],.184,.184,beam,2)
      m.beam([x,y+.805,z],[x,y+.847,z],.195,.195,0xb89770,2)
      for(let k=0;k<3;k++) m.beam([x,y+.48+k*.042,z],[x,y+.522+k*.042,z],.226,.226,0xaf9164,3)
      if(j===piers)continue
      m.beam([x*.8,y-.21,z],[x*.8,h-.21,next],.21,.19,beam)
      m.beam([x,y+.64,z],[x,h+.64,next],.089,.096,0x765133,1)
      m.beam([x,y-.86,z],[x,h-.28,z+.88],.12,.12,beam)
    }
  }
  for(const side of [-1,1]) for(let i=0;i<4;i++)
    m.slab(width*((i+.5)/4-.5),-.085,side*(span+.26),width/4-.012,.155,.53,0x948473)
  const mesh=m.build(root,'Plank crossing '+(index+1))
  mesh.position.set(u,0,v)
  mesh.rotation.y=angle
}

function banks(root:T.Group, mats:SharedFoliageMaterials, obstacle:RegisterObstacle) {
  const scholar=npcPositions.find(p=>p.id===3)!
  // The broad fields use the same datum as the sloping banks. Scatter
  // broken groups of shingle, outcrops, reeds and wildflowers in patches.
  for(let a=-180;a<150;a+=60) for(let b=-180;b<170;b+=60) {
    const rand=rng(7741+a*273+b)
    const plant=makeBotanyHelpers(rand)
    const grass=new FoliageBatch(), stone=new Masonry()
    let hasStones=false
    for(let i=0;i<590;i++){
      const u=a+60*rand(),v=b+60*rand()
      const d=shore(u,v)
      if(d < -2.6 || Math.hypot(u,v)<82 || reserved(u,v,-2.5)) continue
      const margin=d<3.2
      if(!margin && rand()>.175)continue
      const [x,z]=world(u,v)
      if(inTrainingArea(x,z,2.7)||roadEdgeDistance(x,z)<1.65) continue
      if(margin || rand()<.18){
        const size=plant.range(.35,2.18)
        for(let j=0;j<8;j++){
          const px=u+plant.range(-1.65,1.65),pz=v+plant.range(-1.65,1.65)
          const k=size*(j===0?1:plant.range(.1,.57))
          const y=landHeight(px,pz)
          if(y+k*.6<WATER_Y)continue
          const [sx,sz]=world(px,pz)
          // Keep the small landing by the scholar free without changing
          // the random stream or the neighbouring stretch of shoreline.
          const rock=Math.hypot(sx-scholar.worldX,sz-scholar.worldZ)<k*.67+.29?.13:k
          if(rock>.38)obstacle(sx,sz,rock*.63)
          stone.stone(px,y+rock*.075,pz,rock,rock*plant.range(.52,1.08),rock*plant.range(.56,1.34),
            shade(plant.pick(PALETTES.stones),plant.range(.68,1.55)),j===0,rand()*5)
          hasStones=true
        }
      }
      if(d<.15) continue
      for(let j=0;j<(margin?9:17);j++) {
        const px=u+plant.range(-2.1,2.1),pz=v+plant.range(-1.45,1.45)
        const y=landHeight(px,pz)
        if(y<WATER_Y-.07)continue
        const pos=new T.Vector3(px,y-.035,pz)
        const h=plant.range(.21,margin?.91:.61)
        if(j===1 && h>.39)obstacle(...world(px,pz),h)
        if(j===1)plant.addBush(grass,pos,h*1.58,plant.pick([PALETTES.deep,PALETTES.olive]),rand()<.5?11:0)
        for(let k=0;k<4;k++){
          const flower=k===0&&rand()<.16
          plant.spray(grass,pos,plant.vector(k*1.63,h*.47,h*plant.range(.71,1.36)),h*1.64,
            flower?11:plant.pick([8,9,10]),flower?new T.Color(1.48,1.37,1.2):plant.tone(PALETTES.grass,1.48),.024)
        }
      }
    }
    if(hasStones)stone.build(root,'Shingle '+a+','+b)
    if(!grass.empty())root.add(grass.mesh(mats.verge,'Riverside grass '+a+','+b))
  }
}

export function buildWaterfront(mats:SharedFoliageMaterials, obstacle:RegisterObstacle):VillageLayer {
  const root=new T.Group()
  root.name='Coast, southern islands and ferry landings'
  root.position.set(VILLAGE_BOUNDS.centerX,0,VILLAGE_BOUNDS.centerZ)
  root.rotation.y=MAP_ANGLE
  for (const key of ['north','east'] as const) {
    const p=landings[key], pier=new T.Group()
    pier.name=key+' ferry'
    pier.position.set(p.u,0,p.v)
    pier.rotation.y=p.angle
    buildLanding(pier,key)
    root.add(pier)
  }
  bridges.forEach((_,i)=>footbridge(root,i))
  banks(root,mats,obstacle)
  const bounds=new T.Box3().setFromObject(root)
  const sea=water(root)
  return {
    name:root.name,root,bounds,update:sea.update,
    dispose(){ sea.dispose(); disposeGroup(root,new Set<T.Material>([mats.verge])) },
  }
}

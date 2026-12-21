import * as T from 'three/webgpu'
import { attribute, color, positionLocal, sin, smoothstep, uniform, vec3 } from 'three/tsl'
import { rng, type Masonry, type Point } from './masonry'

// Roof factories already know the camber, overhang and spacing of the tiles.
// Keep their local coordinates until the whole compound has been positioned.
type Roof = {
  count:number
  sample:(channel:number,t:number)=>Point|undefined
  straw:boolean
  landing?:(x:number,z:number)=>number
}
const slopes=new WeakMap<T.Object3D|Masonry,Roof[]>()
export function roofChannels(owner:T.Object3D|Masonry,count:number,sample:Roof['sample'],straw=false,landing?:Roof['landing']){
  const rows=slopes.get(owner)??[]
  rows.push({count,sample,straw,landing})
  slopes.set(owner,rows)
}
export function bindChannels(builder:Masonry,mesh:T.Mesh,landing?:Roof['landing']){
  const rows=slopes.get(builder)
  if(!rows)return
  if(landing)for(const roof of rows)roof.landing=landing
  slopes.set(mesh,rows)
  slopes.delete(builder)
}

class Ribbons {
  positions:number[]=[]
  flow:number[]=[]
  seed:number[]=[]
  indices:number[]=[]

  // The lateral offset on a roof follows the tile bed. Falling water has a
  // view-facing width instead, so a thin filament can be seen at any yaw.
  section(point:T.Vector3,side:T.Vector3|null,width:number,lag:number,opacity:number,seed:Point,start=false){
    const i=this.positions.length/3
    for(const dir of [-1,1]){
      const r=width*dir
      this.positions.push(point.x+(side?.x??0)*r,point.y,point.z+(side?.z??0)*r)
      this.flow.push(dir,side?0:r,lag,opacity)
      this.seed.push(...seed)
    }
    if(!start)this.indices.push(i-2,i-1,i,i,i-1,i+1)
  }

  mesh(material:T.Material){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.positions,3))
    // The high-tier scene pass also writes normals to a second attachment.
    const normals=new Float32Array(this.positions.length)
    for(let i=1;i<normals.length;i+=3)normals[i]=1
    g.setAttribute('normal',new T.BufferAttribute(normals,3))
    g.setAttribute('flow',new T.Float32BufferAttribute(this.flow,4))
    g.setAttribute('streamSeed',new T.Float32BufferAttribute(this.seed,3))
    g.setIndex(this.indices)
    g.computeBoundingSphere()
    g.boundingSphere!.radius+=.2
    const mesh=new T.Mesh(g,material)
    mesh.name='Rain · roof runoff'
    return mesh
  }
}

export function createRunoff(scene:T.Scene,low:boolean){
  const random=rng(9217)
  const tiles=new Map<string,Ribbons>()
  const clock=uniform(0),amount=uniform(0),right=uniform(new T.Vector2())
  const flow=attribute<'vec4'>('flow','vec4'),seed=attribute<'vec3'>('streamSeed','vec3')
  const material=new T.MeshBasicNodeMaterial()
  material.transparent=true
  material.alphaTest=.018
  material.depthWrite=false
  material.side=T.DoubleSide
  material.forceSinglePass=true
  material.fog=false
  const shift=right.mul(flow.y)
  material.positionNode=positionLocal.add(vec3(shift.x,0,shift.y))
  // Each glint moves along a single travel-time coordinate from the ridge
  // through the accelerating free fall and into the spray at impact.
  const phase=clock.sub(flow.z).mul(seed.y).add(seed.x)
  const swell=sin(phase.mul(4.3)).mul(.20).add(sin(phase.mul(11.9)).mul(.14)).add(sin(phase.mul(23.7)).mul(.09))
  const supply=seed.z.add(amount.mul(.56)).add(swell)
  const breakup=smoothstep(.04,.51,flow.z)
  const stream=smoothstep(.59,.96,supply.sub(breakup.mul(.29)))
  const glints=sin(phase.mul(57)).mul(.68).add(sin(phase.mul(81)).mul(.32))
  const beads=smoothstep(.37,.92,glints).mul(smoothstep(.4,.68,supply))
  const profile=flow.x.mul(flow.x).oneMinus().clamp()
  material.colorNode=color(0xc8dfeb)
  material.opacityNode=stream.mul(.48).add(beads.mul(.71)).mul(profile).mul(flow.w).mul(amount.sqrt())

  function bake(owner:T.Object3D,roof:Roof){
    const world=(p:Point)=>new T.Vector3(...p).applyMatrix4(owner.matrixWorld)
    const local=owner.matrixWorld.clone().invert()
    for(let i=0;i<roof.count;i++){
      const col=i+.5
      const lip=roof.sample(col,1),upper=roof.sample(col,0)
      if(!lip||!upper||random()<(low?.39:.09))continue
      const start=world(lip),down=start.clone().sub(world(upper))
      const length=down.length()
      down.y=0
      down.normalize()
      const side=new T.Vector3(down.z,0,-down.x)
      const key=Math.round(start.x/32)+','+Math.round(start.z/32)
      const batch=tiles.get(key)??new Ribbons()
      tiles.set(key,batch)

      const feed=random()**1.35
      const seed:Point=[random()*51,.78+random()*.49,.13+feed*.56]
      const speed=1.45+random()*.92
      const width=.013+.012*feed
      const segments=low?5:9
      const straw=roof.straw
      if(!straw)for(let j=0;j<=segments;j++){
        const t=.08+.92*j/segments
        const p=world(roof.sample(col,t)!)
        p.addScaledVector(side,(random()-.5)*.014)
        batch.section(p,side,width*1.37,(t-1)*length/speed,.31*t+.04,seed,j===0)
      }

      // A faster tile channel throws farther from the fascia. The launch
      // velocity is lower on absorbent straw than on hard ceramic.
      const velocity=(straw?.075:.23)+feed*(straw?.08:.28)
      const initial=straw?.46:.65
      const flight=(height:number)=>(Math.sqrt(initial**2+19.62*Math.max(0,height))-initial)/9.81
      let duration=flight(start.y+.08)
      if(roof.landing){
        const foot=start.clone().addScaledVector(down,duration*velocity).applyMatrix4(local)
        const floor=world([foot.x,roof.landing(foot.x,foot.z),foot.z])
        duration=flight(start.y-floor.y)
      }
      const p=new T.Vector3()
      for(let j=0;j<=segments;j++){
        const t=j/segments,age=t*duration
        p.copy(start).addScaledVector(down,velocity*age)
        p.y-=age*(initial+4.905*age)
        batch.section(p,null,width*(1-.39*t),age,.64-.19*t,seed,straw&&j===0)
      }
      const contact=p.clone()
      for(let k=0;k<(low?1:3);k++){
        const yaw=random()*Math.PI*2
        const v=.61+random()*.92, off=.38+random()*.64
        for(let j=0;j<=3;j++){
          const age=(2*v/9.81)*j/3
          p.copy(contact)
          p.x+=age*off*Math.cos(yaw)
          p.y+=.012+age*(v-4.905*age)
          p.z+=age*off*Math.sin(yaw)
          batch.section(p,null,.019,age+duration,.46*(1-j/3),seed,j===0)
        }
      }
    }
  }

  scene.updateMatrixWorld(true)
  scene.traverse(obj=>{
    const rows=slopes.get(obj)
    if(!rows)return
    for(const row of rows)bake(obj,row)
    slopes.delete(obj)
  })
  const root=new T.Group()
  for(const batch of tiles.values())root.add(batch.mesh(material))
  root.visible=false
  scene.add(root)
  return {update(camera:T.OrthographicCamera,seconds:number,intensity:number){
    const fade=T.MathUtils.smoothstep(camera.zoom,.29,.74)
    root.visible=intensity*fade>0
    if(!root.visible)return
    clock.value=seconds
    amount.value=intensity*fade
    const basis=camera.matrixWorld.elements
    right.value.set(basis[0],basis[2])
  }}
}

import * as T from 'three/webgpu'
import { attribute, color, float, fract, sin, positionWorld, smoothstep, texture, uniform, uv, varying, vec2, vec3 } from 'three/tsl'
import {rng} from './masonry'
import {WATER_Y} from './village/coast'

// A static overhead view supplies a landing height for each drop. Render this
// just once for both precipitation and surface accumulation, keeping moving fauna and leaf cards out.
export function catchment(low:boolean) {
  const size=low?1024:2048, half=240
  const heights=new T.RenderTarget(size,size,{
    format:T.RedFormat,type:T.HalfFloatType,minFilter:T.NearestFilter,magFilter:T.NearestFilter
  })
  const top=new T.OrthographicCamera(-half,half,half,-half,.1,40)
  top.layers.set(2)
  top.position.set(0,26,0)
  top.up.set(0,0,-1)
  top.lookAt(0,0,0)
  const material=new T.MeshBasicNodeMaterial({side:T.DoubleSide,fog:false})
  material.colorNode=vec3(positionWorld.y.sub(WATER_Y).max(0))
  let baked=false
  return {map:heights.texture,extent:half*2,bake(renderer:T.WebGPURenderer,scene:T.Scene){
    if(baked)return
    const target=renderer.getRenderTarget(),previous=scene.overrideMaterial,sky=scene.background
    try{
      scene.overrideMaterial=material
      scene.background=null
      renderer.setRenderTarget(heights)
      renderer.render(scene,top)
      baked=true
    }finally{
      renderer.setRenderTarget(target)
      scene.overrideMaterial=previous
      scene.background=sky
      material.dispose()
    }
  }}
}

export function precipitation(scene:T.Scene,low:boolean,catchmentMap:ReturnType<typeof catchment>){
  const rand=rng(41731),count=low?11200:21700
  const seeds=new Float32Array(count*4)
  for(let i=0;i<seeds.length;i++)seeds[i]=rand()
  const quad=new T.PlaneGeometry(1,1)
  const batch=new T.InstancedBufferGeometry()
  batch.setIndex(quad.index)
  for(const key of ['position','uv','normal'])batch.setAttribute(key,quad.getAttribute(key))
  batch.setAttribute('dropSeed',new T.InstancedBufferAttribute(seeds,4))

  const time=uniform(0),alpha=uniform(0),size=uniform(0),span=uniform(0),blend=uniform(0)
  const origin=uniform(new T.Vector3()),slant=uniform(new T.Vector2()),right=uniform(new T.Vector2())
  const gust=uniform(new T.Vector2())
  const seed=attribute<'vec4'>('dropSeed','vec4')
  const weight=seed.w.mul(seed.w)
  const speed=seed.z.mul(2.6).add(weight.mul(3.2)).add(5.1)
  // Change landing site each flight. Distribute drops between two fixed
  // world grids at adjoining zoom levels to avoid pulling rain with the lens.
  const cycle=time.mul(speed).div(20).add(seed.y)
  const tile=fract(seed.x.mul(113)).lessThan(blend).select(span.mul(2),span)
  const jitter=cycle.floor().mul(vec2(.75488,.56984)).add(seed.zy.mul(89.7))
  const landing=fract(seed.xy.add(jitter)).sub(.5).mul(tile)
  const distance=fract(cycle).oneMinus().mul(20).sub(1.58)
  const relative=origin.xz.add(slant.mul(distance.sub(origin.y)))
  const cell=relative.sub(landing).div(tile).add(.5).floor()
  const xz=landing.add(cell.mul(tile))
  const base=texture(catchmentMap.map,xz.div(catchmentMap.extent).add(.5),float(0)).r.add(WATER_Y)
  const drift=gust.mul(seed.z.mul(.34).add(.83)).add(fract(seed.yx.mul(37)).sub(.5).mul(.047))
  const flight=xz.add(drift.mul(distance))
  // A second test along the slanted path cuts drops off at projecting eaves.
  const cover=texture(catchmentMap.map,flight.div(catchmentMap.extent).add(.5),float(0)).r.add(WATER_Y)
  const air=distance.max(0)
  const t=distance.negate().max(0).div(speed)
  const hit=distance.lessThan(0)
  const age=t.mul(6.8)
  const exposure=seed.x.mul(.018).add(.014).add(weight.mul(.015))
  const length=hit.select(float(.035).add(weight.mul(.028)),speed.mul(exposure))
  const width=size.mul(weight.mul(.61).add(.67)).mul(hit.select(1.45,1))
  const along=uv().y.mul(length)
  const across=right.mul(uv().x.mul(2).sub(1).mul(width))
  // The same instance becomes a short-lived secondary bead after contact.
  const hop=age.mul(age.oneMinus()).mul(weight.mul(.22).add(.11))
  const kick=fract(seed.xy.mul(91.7)).sub(.5).mul(t.mul(1.72))
  const shift=hit.select(kick,drift.mul(air.add(along)))
  const at=xz.add(shift).add(across)
  const height=base.add(hit.select(hop.max(0),air)).add(along)
  const opacity=hit.select(age.oneMinus().max(0).mul(.87),
    smoothstep(0,.13,base.add(air).sub(cover)).mul(smoothstep(14,18.4,air).oneMinus()))
  const strength=varying(opacity.mul(weight.mul(.54).add(.14)))
  const material=new T.MeshBasicNodeMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,fog:false})
  material.forceSinglePass=true
  material.positionNode=vec3(at.x,height,at.y)
  const edge=smoothstep(.03,1,uv().x.mul(2).sub(1).abs()).oneMinus()
  const trail=smoothstep(0,.13,uv().y).mul(smoothstep(.12,1,uv().y).oneMinus())
  material.colorNode=color(0xcfe4ee)
  material.opacityNode=edge.mul(trail).mul(strength).mul(alpha)
  const mesh=new T.Mesh(batch,material)
  mesh.name='Rain and impact spray'
  mesh.frustumCulled=false
  mesh.visible=false
  mesh.renderOrder=4
  scene.add(mesh)

  // Slow, wind-borne flakes share the rain seed buffer. Wrap in world space
  // and fade at the overhead height so flakes disappear on roofs and roads.
  const up=uniform(new T.Vector3())
  const fall=time.mul(seed.z.mul(1.04).add(.62)).div(18).add(seed.y)
  const altitude=fract(fall).oneMinus().mul(18).sub(1)
  const phase=seed.x.mul(83).add(time.mul(seed.y.add(.6)))
  const wander=vec2(sin(phase).mul(.56),sin(phase.mul(.78)).mul(.34))
  const site=fract(seed.xy.add(fall.floor().mul(vec2(.348,.765)))).sub(.5).mul(tile)
    .add(wander).add(vec2(.17,-.065).mul(altitude))
  const offset=origin.xz.add(slant.mul(altitude.sub(origin.y))).sub(site)
  const point=offset.div(tile).add(.5).floor().mul(tile).add(site)
  const landingY=texture(catchmentMap.map,point.div(catchmentMap.extent).add(.5),float(0)).r.add(WATER_Y)
  const visibility=varying(smoothstep(0,.16,altitude.sub(landingY))
    .mul(smoothstep(13,17,altitude).oneMinus()).mul(weight.mul(.54).add(.42)))
  const corner=uv().sub(.5)
  const billboard=vec3(right.x,0,right.y).mul(corner.x).add(up.mul(corner.y))
  const ice=new T.MeshBasicNodeMaterial({transparent:true,depthWrite:false,fog:false})
  ice.positionNode=vec3(point.x,altitude,point.y).add(billboard.mul(size.mul(weight.mul(3.9).add(2.2))))
  ice.colorNode=color(0xf3faff)
  ice.opacityNode=smoothstep(.09,.5,corner.length()).oneMinus().mul(visibility)
  const flakes=new T.Mesh(batch,ice)
  flakes.name='Drifting snow'
  flakes.frustumCulled=false
  flakes.visible=false
  flakes.renderOrder=4
  scene.add(flakes)

  const viewport=new T.Vector2()
  return function update(renderer:T.WebGPURenderer,camera:T.OrthographicCamera,center:T.Vector3,seconds:number,
    amount:number,snowfall:number,wind:number){
    mesh.visible=amount>0
    flakes.visible=snowfall>0
    if(!mesh.visible&&!flakes.visible)return
    time.value=seconds
    const {sin,cos}=Math,view=camera.matrixWorld.elements
    origin.value.copy(center)
    right.value.set(view[0],view[2])
    up.value.set(view[4],view[5],view[6])
    slant.value.set(view[8],view[10]).divideScalar(Math.max(.3,view[9]))
    gust.value.set(.095+.039*sin(seconds*.93)+.022*sin(seconds*1.86)+.54*wind,-.039-.22*wind+.028*cos(seconds*.75))
    const w=2*camera.right/camera.zoom,h=2*camera.top/camera.zoom
    const diameter=Math.hypot(w,h/Math.max(.3,view[9]))+7
    const ratio=Math.log2(diameter/12)
    span.value=12*2**Math.ceil(ratio)
    blend.value=T.MathUtils.smoothstep(diameter/span.value,.74,1)
    renderer.getDrawingBufferSize(viewport)
    size.value=T.MathUtils.clamp(w/viewport.x,.007,.085)
    alpha.value=(.54+.4*amount)*Math.min(1,camera.zoom*2.5)
    batch.instanceCount=Math.floor(count*(flakes.visible?.74*snowfall:.12+.88*amount))
  }
}

import * as T from 'three/webgpu'
import { cameraViewMatrix, color, dot, float, fract, mix, normalWorldGeometry, positionWorld, screenUV,
  sin, smoothstep, texture, uniform, vec2, vec3, vec4 } from 'three/tsl'
import { ROAD_MASK_SIZE } from './ground'
import { rng } from './masonry'

export function wetGround(mirror:T.Texture,low:boolean){
  const wet=uniform(0),time=uniform(0),amount=uniform(0),reflection=uniform(0)
  const scale=uniform(new T.Vector2()),heightOffset=uniform(0),grazing=uniform(0),detail=uniform(1)
  // Mineral noise is correlated. Independent texels give impacts unrelated
  // start times, drifts and strengths, even on two adjacent stones.
  const random=rng(11777)
  const seeds=new T.DataTexture(Uint8Array.from({length:128*128*4},()=>random()*256),128,128)
  seeds.wrapS=seeds.wrapT=T.RepeatWrapping
  seeds.needsUpdate=true
  const p=positionWorld.xz

  function ripples(frequency:number,shift:number){
    const grid=p.mul(frequency).add(shift)
    const seed=texture(seeds,grid.floor().add(.5).div(128),float(0))
    const cycle=time.mul(seed.b.mul(.58).add(.62)).add(seed.r)
    const age=fract(cycle).mul(1.55)
    const center=fract(seed.ga.add(cycle.floor().mul(vec2(.618,.414)))).sub(.5).mul(.38)
    const delta=fract(grid).sub(.5).sub(center)
    const radius=delta.length()
    // A narrow positive wave followed by a weaker trough and a second crest.
    // Damping before the cell edge keeps the wavefront free of square cuts.
    const phase=radius.sub(age.mul(.35))
    const envelope=smoothstep(.015,.07,age).mul(smoothstep(.12,1,age).oneMinus())
      .mul(smoothstep(.19,.32,radius).oneMinus()).mul(smoothstep(-.19,-.038,phase))
      .mul(smoothstep(.012,.052,phase).oneMinus())
    const strength=envelope.mul(seed.a.mul(.7).add(.45)).mul(smoothstep(seed.b.sub(.28),seed.b.add(.1),amount))
    const slope=sin(phase.mul(72).add(1.25)).mul(strength)
    return delta.mul(slope).div(radius.max(.02))
  }
  const waves=ripples(1.27,0).add(ripples(1.93,41.7).mul(.69)).mul(detail)

  function surface(mat:T.MeshStandardNodeMaterial,grain:T.Texture,roadMask?:T.Texture){
    const broad=texture(grain,p.mul(.026)).g
    const grit=texture(grain,p.mul(.11)).rgb
    const mask=roadMask?texture(roadMask,p.div(ROAD_MASK_SIZE).add(.5)):null
    const lanes=mask?smoothstep(.19,.62,mask.r):float(1)
    const runoff=broad.mul(.58).add(grit.g.mul(.22)).add(grit.r.mul(.1))
      .add(texture(grain,p.mul(.048)).r.mul(.1))
    // Shallow dips collect roof runoff along the steps and the gateway.
    const hollow=(x:number,z:number,w:number,h:number)=>
      smoothstep(.24,1.06,p.sub(vec2(x,z)).div(vec2(w,h)).length()).oneMinus()
    const basin=mask?mask.g.mul(.058):hollow(5,-6.85,6.6,3.55).mul(.17)
      .add(hollow(-2.2,-.9,4.4,2.8).mul(.078)).add(hollow(3.7,6.8,4.3,2.55).mul(.104))
    const depth=runoff.add(basin).add(amount.sub(.7).mul(.088))
    const pond=smoothstep(mask?.515:.506,mask?.619:.616,depth)
    const flat=smoothstep(.62,.97,normalWorldGeometry.y.abs())
    const pool=pond.mul(lanes).mul(wet).mul(flat)
    const film=lanes.mul(wet).mul(flat)
    // Break up long reflections with directional capillary waves. Keep the
    // distortion in metres, projected on to the current mirror camera axes.
    const breeze=texture(grain,p.mul(vec2(.072,.19)).add(vec2(.018,-.039).mul(time))).rg.sub(.5)
    const rough=grit.rb.sub(.5).mul(mix(.16,.031,pond))
    const slope=waves.mul(.106).add(rough).add(breeze.mul(.074))
    const warp=cameraViewMatrix.mul(vec4(slope.x,0,slope.y,0)).xy
    const deltaY=roadMask?positionWorld.y.mul(heightOffset):float(0)
    const uv=vec2(screenUV.x,screenUV.y.oneMinus().sub(deltaY)).add(warp.mul(scale))
    const reflected=texture(mirror,uv,mix(low?1.58:2.16,low?.05:.38,pond)).rgb
    const skyColor=mix(color(0x677480),color(0x9baeb8),broad)
    const sheen=mix(skyColor,reflected,reflection)
    const facing=dot(warp,vec2(-.55,.83))
    const fresnel=grazing.add(facing.mul(1.35))
    const gloss=film.mul(.115).add(pool.mul(.79)).mul(fresnel)
    const absorption=wet.mul(mask?.43:.34)
    mat.colorNode=mat.colorNode!.mul(absorption.oneMinus()).mul(gloss.mul(.94).oneMinus())
    mat.roughnessNode=mix(float(mat.roughness),float(.54).sub(pond.mul(.31)),wet)
    const sparkle=facing.max(0).mul(.92).add(waves.length().mul(.022))
    mat.emissiveNode=sheen.mul(gloss).add(sparkle.mul(pool.add(film.mul(.11))).mul(vec3(.79,.91,1)))
  }
  function update(camera:T.OrthographicCamera,seconds:number,rain:number,overcast:number,reflections:boolean){
    wet.value=overcast
    amount.value=rain
    time.value=seconds
    const pitch=camera.matrixWorld.elements[9]
    scale.value.set(camera.zoom/(2*camera.right),camera.zoom/(2*camera.top))
    heightOffset.value=2*Math.sqrt(Math.max(0,1-pitch*pitch))*scale.value.y
    grazing.value=.32+.52*(1-pitch)+.38*(1-pitch)**4
    detail.value=T.MathUtils.smoothstep(camera.zoom,.33,1.22)
    reflection.value=reflections&&rain>0 ? T.MathUtils.smoothstep(camera.zoom,.25,.57):0
    return reflection.value>0
  }
  return {surface,update,wet}
}

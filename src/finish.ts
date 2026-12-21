import { yard } from './village/training-site'
import * as T from 'three/webgpu'
import { ao } from 'three/addons/tsl/display/GTAONode.js'
import { color, float, mix, normalViewGeometry, pass, positionWorld as p, smoothstep, texture, vec2, vec3, vec4, screenUV, dot, cameraViewMatrix, mrt, output, normalView } from 'three/tsl'
import { minerals, ROAD_MASK_SIZE } from './ground'

import { seasonalSurfaces } from './season'
import type { Weather } from './weather'

export function finish(scene:T.Scene,weather:Weather) {
  const grain=minerals()
  // Skewed world-space coordinates carry scale across stone courses and eaves.
  const st=vec2(p.x.add(p.y.mul(.75)),p.z.sub(p.y.mul(.87)))
  const coarse=texture(grain,st.mul(.043)).rgb
  const fine=texture(grain,st.mul(.171)).rgb
  const pores=texture(grain,st.yx.mul(.322)).rgb
  const micro=vec3(fine.b,pores.r,fine.r).sub(.5)
  const detail=cameraViewMatrix.mul(vec4(micro,0)).xyz
  const variation=coarse.r.sub(.5).mul(.37)
    .add(fine.r.sub(.5).mul(.55)).add(fine.b.sub(.5).mul(.53)).add(pores.r.sub(.5).mul(.36))
  const flecks=smoothstep(.68,.935,fine.b).mul(smoothstep(.4,.7,coarse.b))
  const patina=smoothstep(.55,.74,coarse.g.mul(.45).add(fine.g.mul(.36)).add(pores.b.mul(.19)))
  let roadMask:T.Texture|undefined
  const library=new Map<T.Material,T.Material>()
  scene.traverse(mesh=>{
    if(!(mesh instanceof T.Mesh)||mesh instanceof T.SkinnedMesh)return
    const old=mesh.material
    if(!old.isMeshStandardMaterial||old.isNodeMaterial||mesh instanceof T.InstancedMesh||/^(Hen|Rooster)/.test(mesh.name))return
    if(library.has(old)){mesh.material=library.get(old);return}
    const mat=new T.MeshStandardNodeMaterial()
    mat.side=old.side
    mat.vertexColors=old.vertexColors
    mat.roughness=old.roughness
    mat.shadowSide=old.side===T.DoubleSide ? T.DoubleSide : null
    if(mesh.userData.authoredSurface){
      mat.map=old.map
      mat.bumpMap=old.bumpMap
      mat.bumpScale=old.bumpScale
      library.set(old,mat)
      mesh.material=mat
      return
    }
    if(mesh.name==='Roads'){
      roadMask=old.map
      const drift=texture(grain,st.mul(.014)).rgb
      const mask=texture(old.map,p.xz.add(coarse.rb.sub(.5).mul(.32)).div(ROAD_MASK_SIZE).add(.5))
      const worn=smoothstep(.15,.76,mask.r.add(coarse.r.sub(.5).mul(.86))
        .add(fine.r.sub(.5).mul(.54)).add(fine.b.sub(.5).mul(.46)))
      const green=smoothstep(.30,.72,drift.g.mul(.42).add(coarse.g.mul(.58)).add(fine.r.sub(.5).mul(.39)))
      const meadow=mix(color(0x574c31),color(0x797a3b),green)
      const turf=mix(meadow,color(0x425122),smoothstep(.55,.81,drift.r.add(coarse.g.sub(.5).mul(.5))))
      const clay=mix(color(0x665038),color(0xbba17d),mask.r.mul(.58).add(drift.b.sub(.5).mul(.4))
        .add(coarse.g.sub(.5).mul(.8)).clamp())
      const ruts=mask.g.mul(smoothstep(.13,.57,coarse.r.add(fine.b.sub(.5).mul(.56))))
      const trail=clay.mul(float(1).sub(ruts.mul(.64)))
      const soil=mix(mix(turf,trail,worn),color(0x806343),mask.b)
      const gravel=smoothstep(.69,.88,pores.r.add(fine.g.sub(.5).mul(.26))).mul(worn)
      // Fine, warm packed loam on the training terrace. Retain the same
      // continuous road shader for the transition back into the meadows.
      const yardEdge=p.xz.sub(vec2(yard.x,yard.z)).div(vec2(19,13)).length()
      const packed=smoothstep(.68,1.17,yardEdge).oneMinus().mul(worn)
      const pigment=mix(soil,soil.mul(vec3(.71,.61,.53)),packed)
      const grit=flecks.mul(.12).add(gravel.mul(.129))
      mat.colorNode=pigment.mul(variation.mul(1.22).add(.88).max(.21)).add(grit.mul(packed.mul(.74).oneMinus()))
      mat.normalNode=normalViewGeometry.add(detail.mul(.52)).normalize()
    } else {
      const pavement=mesh.name==='Flagstones'
      const relief=mesh.name.startsWith('Paifang')
      const mixin=variation.mul(pavement?1.16:1.51).add(.96).max(.09)
      const height=smoothstep(.08,1.24,p.y.add(coarse.r.sub(.5).mul(.95)).add(fine.b.mul(.24)))
      const stains=mix(vec3(1),vec3(.52,.53,.36),patina.mul(pavement?.27:.81))
      const light=mixin.add(flecks.mul(.56)).mul(pavement||relief?float(1):height.mul(.35).add(.65))
      mat.colorNode=stains.mul(light.add(smoothstep(.75,.99,pores.r).mul(relief?.31:.137))).mul(pavement?vec3(.83,.856,.92):vec3(1))
      if(relief){
        // Vertical runoff follows the shaft. Rain darkens the lower courses,
        // with broken lichen patches under the cornices and on the plinths.
        const runoff=texture(grain,p.xz.mul(.17).add(p.y.mul(.013))).g
        const damp=float(1).sub(smoothstep(.4,2.54,p.y.add(coarse.g.sub(.5))))
        const moss=smoothstep(.57,.77,coarse.g.mul(.54).add(fine.r.mul(.26))
          .add(pores.g.mul(.2)).add(damp.mul(.115)))
        const oxide=mix(vec3(1),vec3(.44,.53,.22),moss)
        const streak=smoothstep(.42,.83,runoff.add(coarse.r.sub(.5).mul(.32)))
        mat.colorNode=mat.colorNode.mul(oxide).mul(float(1).sub(streak.mul(.31)).sub(damp.mul(.14)))
      }
      mat.normalNode=normalViewGeometry.add(detail.mul(pavement?.18:relief?.42:.35)).normalize()
    }
    if(mesh.name==='Roads')weather.surface(mat,grain,old.map)
    if(mesh.name==='Flagstones')weather.surface(mat,grain)
    if(mesh.name!=='Roads'&&mesh.name!=='Flagstones'){
      const exposed=smoothstep(1.7,2.8,p.y).mul(smoothstep(.32,.84,normalViewGeometry.dot(cameraViewMatrix.mul(vec4(0,1,0,0)).xyz).abs())).mul(weather.wet)
      mat.colorNode=mat.colorNode.mul(exposed.mul(.29).oneMinus())
      mat.roughnessNode=mix(float(mat.roughness),float(.31),exposed)
      mat.emissiveNode=vec3(.026,.039,.055).mul(exposed).mul(fine.g)
    }
    library.set(old,mat)
    mesh.material=mat
  })
  seasonalSurfaces(scene,weather,grain,roadMask)
}

export function compositor(renderer:T.WebGPURenderer,scene:T.Scene,camera:T.OrthographicCamera,high:boolean) {
  const pipeline=new T.RenderPipeline(renderer)
  const beauty=pass(scene,camera)
  if(high) beauty.setMRT(mrt({output, normal:normalView}))
  const pixels=beauty.getTextureNode('output')
  const depth=beauty.getTextureNode('depth')
  const occlusion=high?ao(depth,beauty.getTextureNode('normal'),camera):null
  if(occlusion){
  occlusion.radius.value=.85
  occlusion.thickness.value=1.4
  occlusion.resolutionScale=.75
  occlusion.samples.value=12
  }
  const contact=occlusion?occlusion.getTextureNode().r.mul(.76).add(.24):float(1)
  const dx=screenUV.sub(.5)
  const corners=float(1.075).sub(dot(dx,dx).mul(.47))
  const lit=pixels.rgb.mul(contact).mul(corners)
  // Soft rolloff on the sunlit stone and a little cool sky in the shadows.
  const grade=lit.pow(vec3(1.18)).mul(vec3(1.294,1.32,1.37)).add(vec3(.004,.005,.008))
  const hot=grade.sub(.69).max(0)
  const exposed=grade.min(.69).add(hot.div(hot.mul(2.76).add(1)))
  const out=mix(exposed,vec3(dot(exposed,vec3(.2126,.7152,.0722))),.042)
  pipeline.outputNode=vec4(out,1)
  return pipeline
}

import * as T from 'three/webgpu'
import { attribute, float, materialColor, mix, normalWorldGeometry, positionLocal, positionWorld,
  sin, smoothstep, texture, vec3, vec4, vertexColor } from 'three/tsl'
import { ROAD_MASK_SIZE } from './ground'
import { WATER_Y } from './village/coast'
import type { Weather } from './weather'

// Work on each shared material once, including the spatially batched forest.
export function seasonalSurfaces(scene:T.Scene,weather:Weather,grain:T.Texture,roadMask?:T.Texture) {
  const {clock,wind,cover,heights}=weather
  const v=positionLocal
  const wave=sin(v.x.mul(.23).sub(v.z.mul(.19)).add(clock.mul(3.2)))
  const flutter=attribute<'float'>('flutter','float')
  const bend=smoothstep(1.3,9,v.y).mul(.89).add(flutter.mul(1.85))
    .mul(wind).mul(wave.mul(.31).add(1))
  const sway=vec3(bend.negate(),bend.mul(-.08),bend.mul(.39))

  const p=positionWorld
  const top=texture(heights.map,p.xz.div(heights.extent).add(.5)).r.add(WATER_Y)
  const exposed=smoothstep(.24,.79,top.sub(p.y)).oneMinus()
  const slope=normalWorldGeometry.y.abs()
  const broad=texture(grain,p.xz.mul(.033)).g
  const fleck=texture(grain,p.xz.mul(.21).add(p.y.mul(.09))).rgb
  const depth=cover.mul(.92).add(broad.sub(.5).mul(.87)).add(fleck.r.sub(.5).mul(.6))
  const powder=vec3(.689,.77,.859).mul(fleck.b.mul(.24).add(.76))
  const seen=new Set<T.Material>()
  scene.traverse(mesh=>{
    if(!(mesh instanceof T.Mesh)||mesh instanceof T.SkinnedMesh||mesh instanceof T.InstancedMesh)return
    const mat=mesh.material
    if(!(mat instanceof T.MeshStandardNodeMaterial)||seen.has(mat))return
    if(!mesh.geometry.hasAttribute('color')&&mesh.name!=='Roads')return
    seen.add(mat)
    const plant=mesh.geometry.hasAttribute('flutter')
    if(plant)mat.positionNode=((mat.positionNode??v) as T.Node<"vec3">).add(sway)
    const leaves=plant&&!!mat.map
    // Keep the travelled centre of paths and the paving visible longer.
    const wear=mesh.name==='Roads'&&roadMask
      ? texture(roadMask,p.xz.div(ROAD_MASK_SIZE).add(.5)).r.mul(.29)
      : float(mesh.name==='Flagstones'?.21:0)
    const facing=leaves?smoothstep(.06,.84,slope).mul(.85):smoothstep(.27,.87,slope)
    const mask=smoothstep(.28,.66,depth.sub(wear)).mul(facing)
      .mul(exposed).mul(smoothstep(0,.22,cover))
    // Fold vertex pigment into the original colour before adding white.
    // Preserve atlas alpha so leaf silhouettes stay intact.
    const base=mat.colorNode?vec4(mat.colorNode as T.Node<"vec3">,1):materialColor as unknown as T.Node<"vec4">
    const original=mat.vertexColors?base.mul(vertexColor()):base
    mat.vertexColors=false
    mat.colorNode=vec4(mix(original.rgb,powder,mask),original.a)
  })
}

import * as T from 'three/webgpu'
import { cameraFar, positionView, rand as dither, screenCoordinate, smoothstep, uniform } from 'three/tsl'
import { VIEW_DISTANCE } from '../../space'
import { rng } from '../../masonry'
import { disposeGroup, type VillageLayer } from '../types'
import { world } from '../coast'
import { deer } from './deer'
import { pig } from './pig'
import { cat } from './cat'
import { Sculpt } from './sculpt'
import { rig } from './rig'
import { Forest, Wildlife } from './forest'

// Short streaks in the coat are sampled in bind-space UVs, so the grain
// stays on the animal instead of sliding as it turns or bends its neck.
function coat(){
  const rand=rng(1065), n=512
  const canvas=document.createElement('canvas')
  canvas.width=n
  canvas.height=n*2
  const ctx=canvas.getContext('2d')!
  ctx.fillStyle='#fbfaf9'
  ctx.fillRect(0,0,n,n*2)
  const back=ctx.createLinearGradient(0,10,0,494)
  for(const [t,color] of [[0,'#6b3c28'],[.083,'#97532c'],[.37,'#b56d3c'],[.67,'#c4844a'],
    [.78,'#cd925c'],[.87,'#f2d7ab'],[1,'#faf2d6']] as const) back.addColorStop(t,color)
  ctx.fillStyle=back
  ctx.fillRect(0,0,n,n)
  // Cream flecks taper off in irregular offset rows above the pale belly.
  for(let row=0;row<5;row++){
    const count=10-row
    for(let i=0;i<count;i++){
      const x=64+row*15+i*41+rand()*10
      const y=53+row*61+(rand()-.5)*27+Math.sin(2.37*i)*9
      const w=7+rand()*5,h=10+rand()*11
      const fade=ctx.createRadialGradient(0,0,.48,0,0,1)
      fade.addColorStop(0,'#fff0d5')
      fade.addColorStop(.6,'#f7dbb4')
      fade.addColorStop(1,'#f7d3a000')
      ctx.save()
      ctx.translate(x,y)
      ctx.rotate((rand()-.5)*.82)
      ctx.scale(w,h)
      ctx.fillStyle=fade
      ctx.fillRect(-1,-1,2,2)
      ctx.restore()
    }
  }
  // Mottling and combed guard hairs soften the transitions at game scale.
  for(let i=0;i<4600;i++){
    ctx.fillStyle=rand()<.58?'#371d1010':'#fff9e61a'
    ctx.beginPath()
    ctx.ellipse(rand()*n,rand()*2*n,4+rand()*14,2+rand()*9,-.36,0,Math.PI*2)
    ctx.fill()
  }
  for(let i=0;i<108000;i++){
    const x=rand()*n,y=rand()*2*n
    ctx.strokeStyle=rand()<.45?'#45271349':'#fff8df67'
    ctx.lineWidth=.42+rand()*.64
    ctx.beginPath()
    ctx.moveTo(x,y)
    ctx.lineTo(x-2-rand()*7,y+.6+rand()*4)
    ctx.stroke()
  }
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.wrapS=T.RepeatWrapping
  map.anisotropy=4
  return new T.MeshStandardMaterial({map,vertexColors:true,roughness:.91})
}

export function buildWildlife(forest:Forest,seed:number) {
  const root=new T.Group()
  root.name='Forest wildlife'
  const make=(build:(m:Sculpt)=>void)=>{
    const sculpt=new Sculpt()
    build(sculpt)
    return sculpt.finish()
  }
  const models={deer:make(m=>deer(m,true)),doe:make(m=>deer(m,false)),pig:make(pig),cat:make(cat)}
  const material=coat()
  const wildlife=new Wildlife(forest,seed)
  const rigs=wildlife.animals.map((a,i)=>{
    const type=a.kind==='deer' && i%2 ? 'doe':a.kind
    const actor=rig(models[type],material,a.kind)
    root.add(actor.mesh)
    return actor
  })
  // Only thin foreground branches along the sightline in follow mode.
  // Keep the directional shadow pass and normal free camera unchanged.
  const focus=uniform(0)
  function prepareFollow(){
    const edge=smoothstep(1.35,2.59,positionView.xy.length())
    const clear=positionView.z.add(VIEW_DISTANCE).lessThan(.75)
      .or(cameraFar.lessThan(VIEW_DISTANCE)).or(focus.lessThan(.5))
      .or(edge.greaterThan(dither(screenCoordinate.xy.floor())))
    root.parent?.traverse(obj=>{
      if(obj instanceof T.Mesh && /^Grove (foliage|timber)/.test(obj.name))obj.material.maskNode=clear
    })
  }
  const clearing=world(wildlife.glade.u,wildlife.glade.v)
  const layer:VillageLayer={
    name:root.name,root,
    bounds:new T.Box3(new T.Vector3(-266,-1,-250),new T.Vector3(234,7,257)),
    update(seconds){
      const mix=wildlife.advance(seconds)
      for(let i=0;i<rigs.length;i++)rigs[i].pose(wildlife.animals[i],seconds,mix)
    },
    dispose(){
      for(const {mesh} of rigs)mesh.skeleton.dispose()
      material.map?.dispose()
      disposeGroup(root)
    },
  }
  layer.update!(0)
  return {layer,clearing,animals:wildlife.animals,prepareFollow,focus}
}

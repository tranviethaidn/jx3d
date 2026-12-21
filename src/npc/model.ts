import * as T from 'three/webgpu'
import catalog from './character-sheets/manifest.json'
import {anatomy,costumes} from './tailoring'
import {makeBody} from './body'
import {makeHead} from './heads'
import {makeProps} from './props'

const urls=import.meta.glob<string>('./character-sheets/*.webp',{eager:true,query:'?inline',import:'default'})

// Per-instance ownership: one texture shared by the clothes, face and props.
// The viewer only decodes the active sheet. Coordinates are metres, facing +Z.
export async function createNpc(id=32,variant:'preview'|'village'='preview'){
  const entry=catalog.find(item=>item.id===id)
  if(!entry)throw new RangeError('Unknown NPC '+id)
  const source=await new T.TextureLoader().loadAsync(urls['./character-sheets/'+entry.sheet])
  let map:T.Texture=source
  const village=variant==='village'
  if(village){
    const image=source.image
    const canvas=document.createElement('canvas')
    canvas.width=image.width/2
    canvas.height=image.height/2
    canvas.getContext('2d')!.drawImage(image,0,0,canvas.width,canvas.height)
    map=new T.CanvasTexture(canvas)
    source.dispose()
  }
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=8
  const root=new T.Group()
  root.name=entry.name
  const [stature,build]=costumes[id]
  const [length]=anatomy[build]
  const {body,left,right,soles,rig}=makeBody(id,map,village)
  const head=makeHead(id,map,village)
  head.scale.setScalar(length)
  head.position.set(0,1000-length,length*.04)
  head.name='Head'
  body.name='Body'
  const props=makeProps(id,map,left,right)
  props.name='Accessories'
  root.add(body,head,props)
  root.scale.setScalar(stature/1000)
  root.traverse(o=>{if(o instanceof T.Mesh)o.castShadow=true})
  const height=new T.Box3().setFromObject(root,true).max.y
  function dispose(){
    root.removeFromParent()
    const materials=new Set<T.Material>(),geometries=new Set<T.BufferGeometry>()
    root.traverse(o=>{
      if(!(o instanceof T.Mesh))return
      if(o instanceof T.SkinnedMesh)o.skeleton.dispose()
      geometries.add(o.geometry)
      for(const m of [o.material].flat())materials.add(m)
    })
    materials.forEach(m=>m.dispose())
    geometries.forEach(g=>g.dispose())
    map.dispose()
  }
  return {root,height,stature,soles,rig,head,props,headRest:head.position.clone(),dispose}
}

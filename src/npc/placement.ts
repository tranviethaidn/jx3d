import * as T from 'three/webgpu'
import { azimuth } from '../space'
import { villageFooting, type Footing } from './footing'
import type { VillageLayer } from '../village/types'
import { createNpc } from './model'
import { npcPositions } from './positions'
import { routines } from './choreography'
import { createRoutine } from './routine-runtime'
import { faceOut } from './destinations'

const up = new T.Vector3(0,1,0)
export interface NpcPlacement {
  id:number
  name:string
  x:number
  y:number
  z:number
  height:number
  stature:number
  yaw:number
  contacts:{surface:string,gap:number,x:number,y:number,z:number,groundY:number}[][]
}

function fitPose(npc:Awaited<ReturnType<typeof createNpc>>, x:number, z:number, yaw:number, ground:Footing,offset:number){
  const points=npc.soles.map(foot=>foot.map(local=>local.clone().multiplyScalar(npc.root.scale.x).addScaledVector(new T.Vector3(0,0,1),offset)))
  const orientation=new T.Quaternion().setFromAxisAngle(up,yaw)
  const offsets=points.map(foot=>foot.map(point=>point.clone().applyQuaternion(orientation)))
  const initial=offsets.map(foot=>foot.map(point=>ground.at(x+point.x,z+point.z)))
  if(initial.some(foot=>foot.some(contact=>!contact)))return null
  // Use the median sample on each foot to fit the cross-slope. Heel and toe
  // determine the forward slope. Limit the tilt on uneven masonry.
  const elevations=initial.map((foot,i)=>foot.map((hit,j)=>hit!.y-points[i][j].y))
  const across=(elevations[1][1]-elevations[0][1])/(points[1][1].x-points[0][1].x)
  const along=(elevations[0][2]-elevations[0][0]+elevations[1][2]-elevations[1][0])/(2*(points[0][2].z-points[0][0].z))
  const normal=new T.Vector3(-T.MathUtils.clamp(across,-.14,.14),1,-T.MathUtils.clamp(along,-.14,.14)).normalize()
  orientation.multiply(new T.Quaternion().setFromUnitVectors(up,normal))
  const contacts=points.map(foot=>foot.map(point=>{
    const p=point.clone().applyQuaternion(orientation)
    const hit=ground.at(x+p.x,z+p.z)
    if(!hit)return null
    return {x:x+p.x,z:z+p.z,sole:p.y,...hit}
  }))
  if(contacts.some(foot=>foot.some(hit=>!hit)))return null
  const supportsAtFeet=contacts.map(foot=>foot.map(hit=>hit!))
  const corrections=supportsAtFeet.flat().map(hit=>hit.y-hit.sole)
  // Balance the tiny offsets left by stone joints and non-planar terrain.
  const y=(Math.min(...corrections)+Math.max(...corrections))/2
  return {
    y,yaw,orientation,error:(Math.max(...corrections)-Math.min(...corrections))/2,
    contacts:supportsAtFeet.map(foot=>foot.map(hit=>({
      x:hit.x,z:hit.z,y:hit.sole+y,groundY:hit.y,gap:hit.sole+y-hit.y,surface:hit.surface,
    }))),
  }
}

function settle(npc:Awaited<ReturnType<typeof createNpc>>, x:number, z:number, heading:number, ground:Footing,offset:number){
  let best=fitPose(npc,x,z,heading,ground,offset)
  // Flagstone edges and stairs can split the feet between levels. Try other
  // headings around the same anchor until both soles have even footing.
  if(!best||best.error>.006){
    for(let step=1;step<=12;step++){
      for(const sign of [1,-1]){
        const candidate=fitPose(npc,x,z,heading+sign*step*Math.PI/12,ground,offset)
        if(candidate&&(!best||candidate.error+.0001<best.error))best=candidate
      }
      if(best&&best.error<.003)break
    }
  }
  if(!best)throw new Error('No footing for '+npc.root.name)
  npc.root.position.set(x,best.y,z)
  npc.root.quaternion.copy(best.orientation)
  return {y:best.y,yaw:best.yaw,contacts:best.contacts}
}

export async function buildVillageNpcs(scene:T.Scene,seed:number){
  const root=new T.Group()
  root.name='NPC Ba Lăng huyện'
  const ground=villageFooting(scene)
  const activities:ReturnType<typeof createRoutine>[]=[]
  const models:Awaited<ReturnType<typeof createNpc>>[]=[]
  const placements:NpcPlacement[]=[]
  function dispose(){
    root.removeFromParent()
    for(const model of models)model?.dispose()
  }

  try{
    // Limit concurrent image decoding and upload a half-resolution atlas per
    // actor in the village. The standalone viewer retains full resolution.
    for(let start=0;start<npcPositions.length;start+=4){
      const batch=await Promise.allSettled(npcPositions.slice(start,start+4).map(async entry=>{
        const npc=await createNpc(entry.id,'village')
        models[entry.id-1]=npc
        // On the inn's narrow tread the ankle sits a little behind the
        // hips. Preserve the authored origin while facing the road.
        const offset=entry.id===4?-.077:0
        const heading=faceOut[entry.id]??azimuth
        const pose=settle(npc,entry.worldX,entry.worldZ,heading,ground,offset)
        npc.root.userData.npcId=entry.id
        npc.root.traverse(object=>{
          if(!(object instanceof T.Mesh))return
          object.receiveShadow=true
          object.layers.enable(1)
        })
        placements[entry.id-1]={
          id:entry.id,name:entry.name,x:entry.worldX,z:entry.worldZ,
          height:npc.height,stature:npc.stature,...pose,
        }
        const home={x:entry.worldX,y:pose.y,z:entry.worldZ,yaw:pose.yaw,offset,rotation:npc.root.quaternion.clone()}
        const activity=createRoutine(npc,entry.id,home,ground,seed)
        activities[entry.id-1]=activity
        activity.update(0)
      }))
      for(const result of batch)if(result.status==='rejected')throw result.reason
    }
    root.add(...models.map(model=>model.root))
    function update(seconds:number){
      for(const activity of activities)activity.update(seconds)
    }
    return {
      name:root.name,root,bounds:new T.Box3().setFromObject(root),placements,dispose,
      motion:activities.map(activity=>activity.report),
      obstacle:(x:number,y:number,z:number)=>ground.obstacle(x,z,y,.21),
      workPoints:activities.map(activity=>activity.workPoint),
      update,
      inspect(seconds:number,id?:number,variation=false,phase=.50){
        if(id===undefined){update(seconds);return}
        const activity=activities[id-1], script=routines[id]
        if(activity&&script)activity.update(seconds,{activity:variation?script.extra:script.main,phase})
      },
    } satisfies VillageLayer & Record<string,unknown>
  }catch(error){
    dispose()
    throw error
  }
}

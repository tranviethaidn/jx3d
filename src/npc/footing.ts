import * as T from 'three/webgpu'
import { WATER_Y } from '../village/coast'
import { npcPositions } from './positions'
import { routines } from './choreography'

// Index only the parts of the mounted scene within residents' walking ranges.
// Each 1 m cell contains upward-facing support triangles and solid wall edges.
// No scene traversals or large mesh raycasts while residents choose new goals.
type Floor = { x:number,y:number,z:number,ax:number,ay:number,az:number,bx:number,by:number,bz:number,inv:number,surface:string }
type Edge = {x:number,z:number,dx:number,dz:number,len2:number,low:number,high:number,surface:string}
type Cell = { floors:Floor[], edges:Edge[] }
const key=(x:number,z:number)=>Math.floor(x)*1024+Math.floor(z)
const walkable=/^(Roads|Flagstones|Paifang ·|Wharf and cargo|Plank crossing |Minh Duc Thu Vien · entrance|Stone cottage ·|Storehouse behind market|Hall of the autumn court|Western court ·|Cartwright ·|Foundation and working apron|Interior and workshop|Orchard bamboo)/
const {min,max}=Math

export function villageFooting(scene:T.Scene){
  const cells=new Map<number,Cell>()
  for(const {id,worldX:x,worldZ:z} of npcPositions){
    const radius=routines[id].radius+1
    for(let i=Math.floor(x-radius);i<=x+radius;i++)for(let j=Math.floor(z-radius);j<=z+radius;j++)
      cells.set(key(i,j),{floors:[],edges:[]})
  }
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
  scene.updateMatrixWorld(true)
  scene.traverse(mesh=>{
    if(!(mesh instanceof T.Mesh)||mesh instanceof T.InstancedMesh||mesh instanceof T.SkinnedMesh)return
    const surface=mesh.name||mesh.parent?.name||''
    const ground=walkable.test(surface)
    if(!ground&&(!mesh.castShadow||mesh.geometry.hasAttribute('flutter')||/^Gravel/.test(surface)))return
    const {geometry}=mesh
    if(!geometry.boundingBox)geometry.computeBoundingBox()
    const bounds=geometry.boundingBox!.clone().applyMatrix4(mesh.matrixWorld)
    if(bounds.min.y>2.3||bounds.max.y<WATER_Y)return
    if(!npcPositions.some(({worldX:x,worldZ:z,id})=>{
      const r=routines[id].radius+1
      return x+r>=bounds.min.x&&x-r<=bounds.max.x&&z+r>=bounds.min.z&&z-r<=bounds.max.z
    }))return
    const {index,attributes:{position}}=geometry
    const vertex=(v:T.Vector3,i:number)=>v.fromBufferAttribute(position,index?index.getX(i):i).applyMatrix4(mesh.matrixWorld)
    const count=index?.count??position.count
    for(let n=0;n<count;n+=3){
      vertex(a,n);vertex(b,n+1);vertex(c,n+2)
      const low=min(a.y,b.y,c.y), high=max(a.y,b.y,c.y)
      if(low>2.3||high<WATER_Y)continue
      const ax=b.x-a.x,ay=b.y-a.y,az=b.z-a.z,bx=c.x-a.x,by=c.y-a.y,bz=c.z-a.z
      const det=ax*bz-az*bx
      const isFloor=ground&&det< -1e-8&&low<.81&&
        (surface==='Roads'||high<.81)&&(ay*bz-az*by)**2+(ax*by-ay*bx)**2<.6*det*det
      const vertical=high-low>.04&&high>.09&&surface!=='Roads'&&surface!=='Flagstones'
      if(!isFloor&&!vertical)continue
      // Project the longest horizontal edge for rails, trunks and wall faces.
      let x=a.x,z=a.z,dx=ax,dz=az,len2=ax*ax+az*az
      if(bx*bx+bz*bz>len2){dx=bx;dz=bz;len2=dx*dx+dz*dz}
      if((bx-ax)**2+(bz-az)**2>len2){x=b.x;z=b.z;dx=bx-ax;dz=bz-az;len2=dx*dx+dz*dz}
      const pad=vertical?.4:0
      let floor:Floor|undefined,edge:Edge|undefined
      for(let i=Math.floor(min(a.x,b.x,c.x)-pad);i<=max(a.x,b.x,c.x)+pad;i++){
        for(let j=Math.floor(min(a.z,b.z,c.z)-pad);j<=max(a.z,b.z,c.z)+pad;j++){
          const cell=cells.get(key(i,j))
          if(!cell)continue
          if(isFloor)cell.floors.push(floor??={x:a.x,y:a.y,z:a.z,ax,ay,az,bx,by,bz,inv:1/det,surface})
          if(vertical)cell.edges.push(edge??={x,z,dx,dz,len2,low,high,surface})
        }
      }
    }
  })

  function at(x:number,z:number){
    const cell=cells.get(key(x,z))
    if(!cell)return null
    let y=WATER_Y+.005,surface=''
    for(const t of cell.floors){
      const u=((x-t.x)*t.bz-(z-t.z)*t.bx)*t.inv
      if(u< -1e-6||u>1.000001)continue
      const v=((z-t.z)*t.ax-(x-t.x)*t.az)*t.inv
      if(v< -1e-6||u+v>1.000001)continue
      const height=t.y+u*t.ay+v*t.by
      if(height>y){y=height;surface=t.surface}
    }
    return surface?{y,surface}:null
  }
  function obstacle(x:number,z:number,y:number,radius=.27){
    const cell=cells.get(key(x,z))
    if(!cell)return false
    for(const e of cell.edges){
      if(e.high<=y+.22||e.low>=y+1.66)continue
      const dx=x-e.x,dz=z-e.z
      const u=e.len2?T.MathUtils.clamp((dx*e.dx+dz*e.dz)/e.len2,0,1):0
      if((dx-e.dx*u)**2+(dz-e.dz*u)**2<radius*radius)return e
    }
    return null
  }
  return {at,obstacle,clear:(x:number,z:number,y:number,radius?:number)=>obstacle(x,z,y,radius)===null}
}
export type Footing=ReturnType<typeof villageFooting>

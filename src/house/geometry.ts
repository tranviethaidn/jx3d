import * as T from 'three/webgpu'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

export type P=[number,number,number]
export type Palette=Record<string,T.Material>
const cube=new T.BoxGeometry()
const round=new Map<number,T.CylinderGeometry>()
const ball=new T.SphereGeometry(1,12,8)
const axis=new T.Vector3(0,1,0)
export function random(seed=28415){return()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296}

export class Batch {
  bins=new Map<string,T.BufferGeometry[]>()
  private scratch=new T.Vector3()
  private color=new T.Color()
  constructor(public parent:T.Object3D,public palette:Palette){}
  add(geo:T.BufferGeometry,at:P,size:P,c:number|string,material:string,q=new T.Quaternion()){
    const g=geo.clone()
    g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(...at),q,new T.Vector3(...size)))
    const p=g.getAttribute('position'),n=g.getAttribute('normal')
    const tint=this.color.set(c)
    const colors=new Float32Array(p.count*3),uv=new Float32Array(p.count*2)
    for(let i=0;i<p.count;i++){
      colors.set([tint.r,tint.g,tint.b],i*3)
      const nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i)),nz=Math.abs(n.getZ(i))
      uv[i*2]=ny>nx&&ny>nz?p.getX(i):nx>nz?p.getZ(i):p.getX(i)
      uv[i*2+1]=ny>nx&&ny>nz?p.getZ(i):p.getY(i)
    }
    g.setAttribute('color',new T.BufferAttribute(colors,3))
    g.setAttribute('uv',new T.BufferAttribute(uv,2))
    if(!g.index)g.setIndex(Array.from({length:p.count},(_,i)=>i))
    g.deleteAttribute('uv1')
    if(!this.bins.has(material))this.bins.set(material,[])
    this.bins.get(material)!.push(g)
  }
  box(x:number,y:number,z:number,w:number,h:number,d:number,c:number|string,mat='plaster',rotation:P=[0,0,0]){
    this.add(cube,[x,y,z],[w,h,d],c,mat,new T.Quaternion().setFromEuler(new T.Euler(...rotation)))
  }
  beam(a:P,b:P,width:number,c:number|string,mat='wood',n=8,r2=width){
    if(!round.has(n))round.set(n,new T.CylinderGeometry(1,1,1,n))
    const delta=this.scratch.set(b[0]-a[0],b[1]-a[1],b[2]-a[2])
    const len=delta.length()
    if(len<1e-6)return
    if(width===r2){
      this.add(round.get(n)!,[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2],[width,len,width],c,mat,new T.Quaternion().setFromUnitVectors(axis,delta.normalize()))
    }else{
      const geo=new T.CylinderGeometry(r2,width,len,n)
      this.add(geo,[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2],[1,1,1],c,mat,new T.Quaternion().setFromUnitVectors(axis,delta.normalize()))
      geo.dispose()
    }
  }
  orb(p:P,s:P,c:number|string,mat='stone'){
    this.add(ball,p,s,c,mat)
  }
  polygon(pts:P[],c:number|string,mat='plaster'){
    if(pts.length<3)return
    const p:number[]=[]
    for(let j=1;j<pts.length-1;j++)p.push(...pts[0],...pts[j],...pts[j+1])
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(p,3))
    g.computeVertexNormals()
    this.add(g,[0,0,0],[1,1,1],c,mat)
    g.dispose()
  }
  quad(a:P,b:P,c:P,d:P,col:number|string,mat='plaster'){this.polygon([a,b,c,d],col,mat)}
  finish(name:string){
    for(const [mat,parts] of this.bins){
      const geo=mergeGeometries(parts)
      if(!geo)throw new Error('Unable to merge '+mat)
      const mesh=new T.Mesh(geo,this.palette[mat])
      mesh.name=name+' / '+mat
      mesh.castShadow=mesh.receiveShadow=true
      mesh.frustumCulled=true
      this.parent.add(mesh)
      parts.forEach(p=>p.dispose())
    }
    this.bins.clear()
  }
}

export function tint(c:number,gain:number){return new T.Color(c).multiplyScalar(gain).getHex()}

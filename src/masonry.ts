import * as T from 'three/webgpu'
export type Point = [number, number, number]
export type Tint = T.Color | number | string
export function rng(seed:number) {
  return () => ((seed = Math.imul(seed, 1664525) + 1013904223 | 0) >>> 0) / 4294967296
}

const up = new T.Vector3(0,1,0)
const cube = new T.BoxGeometry()
const round = [4,6,8,10,12,16].map(n=>new T.CylinderGeometry(.5,.5,1,n))
const pebble = new T.IcosahedronGeometry(.5,0)
const orb = new T.IcosahedronGeometry(.5,1)
export const shade = (c:Tint,m:number)=>new T.Color(c).multiplyScalar(m)

// Bake each architectural section into one mesh. Color lives on the stonework,
// so even the small mouldings and reliefs share a draw call.
export class Masonry {
  private xyz:number[]=[]
  private rgb:number[]=[]
  private normals:number[]=[]
  private indices:number[]=[]
  private transform = new T.Matrix4()
  private nmat = new T.Matrix3()
  private v = new T.Vector3()
  private base = new T.Color()
  private quat = new T.Quaternion()
  private p = new T.Vector3()
  private scale = new T.Vector3()

  solid(geo:T.BufferGeometry, x:number,y:number,z:number, w:number,h:number,d:number,c:Tint,q?:T.Quaternion) {
    this.transform.compose(this.p.set(x,y,z),q || this.quat.identity(),this.scale.set(w,h,d))
    this.nmat.getNormalMatrix(this.transform)
    const a=geo.attributes.position, n=geo.attributes.normal, i0=this.xyz.length/3
    const col=this.base.set(c), pt=this.v
    for(let i=0;i<a.count;i++){
      pt.fromBufferAttribute(a,i).applyMatrix4(this.transform)
      this.xyz.push(pt.x,pt.y,pt.z)
      pt.fromBufferAttribute(n,i).applyNormalMatrix(this.nmat)
      this.normals.push(pt.x,pt.y,pt.z)
      this.rgb.push(col.r,col.g,col.b)
      if(!geo.index) this.indices.push(i0+i)
    }
    if(geo.index)for(const j of geo.index.array)this.indices.push(i0+j)
  }

  box(x:number,y:number,z:number,w:number,h:number,d:number,c:Tint,rx=0,ry=0,rz=0) {
    this.solid(cube,x,y,z,w,h,d,c,rx||ry||rz ? this.quat.setFromEuler(new T.Euler(rx,ry,rz)) : undefined)
  }
  stone(x:number,y:number,z:number,w:number,h:number,d:number,c:Tint,full=false,angle=0) {
    this.solid(full ? orb : pebble,x,y,z,w,h,d,c,this.quat.setFromEuler(new T.Euler(angle*.2,angle,angle*.13)))
  }
  beam(a:Point,b:Point,w:number,d:number,c:Tint,style=-1) {
    const axis = this.v.set(b[0]-a[0],b[1]-a[1],b[2]-a[2])
    const len=axis.length()
    if (len<1e-5) return
    this.solid(round[style]||cube,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,w,len,d,c,this.quat.setFromUnitVectors(up,axis.normalize()))
  }

  quad(a:Point,b:Point,c:Point,d:Point,col:Tint) {
    const n=this.v.set(b[0]-a[0],b[1]-a[1],b[2]-a[2])
      .cross(this.p.set(d[0]-a[0],d[1]-a[1],d[2]-a[2])).normalize()
    const t=this.base.set(col), j=this.xyz.length/3
    for(const p of [a,b,c,d]){
      this.xyz.push(...p)
      this.normals.push(n.x,n.y,n.z)
      this.rgb.push(t.r,t.g,t.b)
    }
    this.indices.push(j,j+1,j+2,j,j+2,j+3)
  }

  // Worn upper bevel with four clipped corners. XZ rings run clockwise as
  // viewed from above, so the top fan uses reversed indices.
  slab(x:number,y:number,z:number,w:number,h:number,d:number,c:Tint,e=.025,chip=e){
    const l=w/2, k=d/2
    const ring=(inset:number,level:number):Point[]=>{
      const a=l-inset, b=k-inset, r=Math.min(chip,a*.6,b*.6)
      return [[x-a+r,level,z-b],[x+a-r,level,z-b],[x+a,level,z-b+r],[x+a,level,z+b-r],
        [x+a-r,level,z+b],[x-a+r,level,z+b],[x-a,level,z+b-r],[x-a,level,z-b+r]]
    }
    const top=ring(e,y+h/2), mid=ring(0,y+h/2-e), bottom=ring(0,y-h/2)
    const edge=shade(c,.96), side=shade(c,.83)
    for(let i=0;i<8;i++){
      const j=(i+1)%8
      this.quad(mid[i],top[i],top[j],mid[j],edge)
      this.quad(bottom[i],mid[i],mid[j],bottom[j],side)
    }
    this.quad(top[0],top[5],top[4],top[1],c)
    this.quad(top[1],top[4],top[3],top[2],c)
    this.quad(top[0],top[7],top[6],top[5],c)
    this.quad(bottom[0],bottom[1],bottom[4],bottom[5],side)
  }
  build(scene:T.Object3D,name:string,cast=true,roughness=.84) {
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3))
    geo.setAttribute('normal',new T.Float32BufferAttribute(this.normals,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3))
    geo.setIndex(this.indices)
    const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness}))
    mesh.name=name
    mesh.castShadow=cast
    mesh.receiveShadow=true
    scene.add(mesh)
    return mesh
  }
}

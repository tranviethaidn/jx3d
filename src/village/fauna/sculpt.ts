import * as T from 'three/webgpu'

export type Point = [number,number,number]
type Section = [x:number,y:number,ry:number,rz:number]
type Joint = {name:string, pivot:T.Vector3, parent:number}
export type Model = { geometry:T.BufferGeometry, joints:Joint[] }

const tau = Math.PI*2
const V = T.Vector3

// Author every piece in the same rest frame (+X forward, feet at y=0).
// Concatenate the parts into one indexed skin, shared by all animals of a kind.
export class Sculpt {
  private positions:number[]=[]
  private colors:number[]=[]
  private indices:number[]=[]
  private coords:number[]=[]
  private bones:number[]=[]
  private weights:number[]=[]
  private joints:Joint[]=[{name:'body',pivot:new V(),parent:-1}]
  private active=0
  private tint=new T.Color()

  joint(name:string,pivot:Point,parent='body') {
    const current=this.joints.findIndex(j=>j.name===name)
    if(current>=0){this.active=current;return}
    const owner=this.joints.findIndex(j=>j.name===parent)
    if(owner<0)throw Error('Missing joint '+parent)
    this.active=this.joints.length
    this.joints.push({name,pivot:new V(...pivot),parent:owner})
  }

  private vertex(p:T.Vector3,light:number) {
    const i=this.positions.length/3
    this.positions.push(p.x,p.y,p.z)
    this.coords.push((p.x+.63*p.z)*.93,.03+(p.y-.41*p.z)*.195)
    this.colors.push(this.tint.r*light,this.tint.g*light,this.tint.b*light)
    this.bones.push(this.active,0,0,0)
    this.weights.push(1,0,0,0)
    return i
  }

  // Adjacent rings share vertex normals, including around bends in the
  // horns and tail. Single vertices cap both ends without a seam.
  private rings(count:number,n:number,point:(i:number,angle:number)=>T.Vector3,color:number) {
    this.tint.set(color)
    const start=this.positions.length/3
    for(let i=0;i<count;i++)for(let j=0;j<n;j++){
      const a=tau*j/n
      const k=this.vertex(point(i,a),1+.052*Math.cos(a))
      if(!i)continue
      const next=start+i*n+(j+1)%n
      this.indices.push(k-n,next-n,k,k,next-n,next)
    }
    for(const end of [0,count-1]){
      const center=new V()
      const offset=start+end*n
      for(let j=0;j<n;j++)center.add(new V().fromArray(this.positions,(offset+j)*3))
      const pole=this.vertex(center.multiplyScalar(1/n),1)
      for(let j=0;j<n;j++){
        const a=offset+j,b=offset+(j+1)%n
        this.indices.push(pole,end?a:b,end?b:a)
      }
    }
  }

  ell(center:Point,radii:Point,color:number,rotation:Point=[0,0,0],segments=10) {
    const rot=new T.Quaternion().setFromEuler(new T.Euler(...rotation))
    const p=new V(...center), rings=Math.max(4,Math.round(segments*.65))
    this.rings(rings,segments,(i,a)=>{
      const u=Math.PI*(i+.18)/(rings-.64)
      return new V(-Math.cos(u)*radii[0],Math.sin(u)*Math.cos(a)*radii[1],
        Math.sin(u)*Math.sin(a)*radii[2]).applyQuaternion(rot).add(p)
    },color)
  }

  loft(sections:Section[],color:number,sides=18,spotted=false) {
    const offset=this.coords.length
    this.rings(sections.length,sides,(i,a)=>{
      const [x,y,ry,rz]=sections[i]
      return new V(x,y+Math.cos(a)*ry,Math.sin(a)*rz)
    },color)
    if(spotted){
      // Mirror both flanks across the back and belly. The atlas seam
      // follows the spine and the ivory underside.
      for(let j=0;j<sections.length;j++)for(let i=0;i<sides;i++){
        const k=offset+(j*sides+i)*2
        this.coords[k]=(sections[j][0]+.7)/1.3
        this.coords[k+1]=.988-.473*Math.min(i,sides-i)*2/sides
      }
    }
  }

  tube(points:Point[],radii:number[],color:number,sides=8) {
    const knots=points.map(p=>new V(...p))
    const axes:T.Vector3[]=[],cross:T.Vector3[]=[]
    let axis=new V(0,1,0)
    for(let i=0;i<knots.length;i++){
      const tangent=knots[Math.min(i+1,knots.length-1)].clone()
        .sub(knots[Math.max(i-1,0)]).normalize()
      if(Math.abs(axis.dot(tangent))>.97)axis=new V(0,0,1)
      axis=axis.clone().addScaledVector(tangent,-axis.dot(tangent)).normalize()
      axes.push(axis)
      cross.push(tangent.cross(axis))
    }
    this.rings(points.length,sides,(i,a)=>knots[i].clone()
      .addScaledVector(axes[i],Math.cos(a)*radii[i])
      .addScaledVector(cross[i],Math.sin(a)*radii[i]),color)
  }

  leg(i:number,hip:Point,knee:Point,ankle:Point,radii:Point,coat:number,lower:number) {
    const [thigh,joint,shin]=radii
    this.joint('hip'+i,hip)
    const muscle=new V(...hip).lerp(new V(...knee),.37).toArray()
    this.tube([hip,muscle,knee],[thigh,thigh*.78+joint*.22,joint],coat,10)
    this.ell(hip,[thigh*1.05,thigh*1.5,thigh*.94],coat,undefined,12)
    this.joint('knee'+i,knee,'hip'+i)
    this.ell(knee,[joint,joint*1.07,joint],lower,undefined,8)
    const calf=new V(...knee).lerp(new V(...ankle),.38).toArray()
    this.tube([knee,calf,ankle],[joint*.95,shin*.87+joint*.13,shin],lower)
    this.joint('foot'+i,ankle,'knee'+i)
    this.ell(ankle,[shin,shin*1.19,shin],lower,undefined,8)
  }

  finish():Model {
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(this.positions,3))
    geometry.setAttribute('color',new T.Float32BufferAttribute(this.colors,3))
    geometry.setAttribute('uv',new T.Float32BufferAttribute(this.coords,2))
    geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(this.bones,4))
    geometry.setAttribute('skinWeight',new T.Float32BufferAttribute(this.weights,4))
    geometry.setIndex(this.indices)
    geometry.computeVertexNormals()
    return {geometry,joints:this.joints}
  }
}

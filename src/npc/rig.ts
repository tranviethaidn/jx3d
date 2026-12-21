import * as T from 'three/webgpu'

export type Limb = {
  joints:[T.Vector3,T.Vector3,T.Vector3]
  indices:[number,number,number]
  tip:T.Vector3
  direction:T.Vector3
  upperLength:number
  lowerLength:number
  pole:T.Vector3
}

// Body construction and the rig use thousandths of the authored stature.
// The bones are siblings so planted feet can be solved independently of the torso.
export class NpcRig {
  readonly bones:T.Bone[]=[]
  readonly arms:Limb[]=[]
  readonly legs:Limb[]=[]
  readonly torsoPivot=new T.Vector3(0,505,0)
  readonly torso=this.addBone('Torso',this.torsoPivot)
  readonly drape=this.addBone('Lower garment',this.torsoPivot)
  private readonly axis=new T.Vector3()
  private readonly rest=new T.Vector3()
  private readonly a=new T.Vector3()
  private readonly b=new T.Vector3()
  private readonly c=new T.Vector3()
  private readonly pole=new T.Vector3()
  private readonly middle=new T.Vector3()
  private readonly end=new T.Vector3()
  private readonly rotation=new T.Quaternion()

  addBone(name:string, point:T.Vector3){
    const bone=new T.Bone()
    bone.name=name
    bone.position.copy(point)
    this.bones.push(bone)
    return this.bones.length-1
  }

  limb(kind:'Arm'|'Leg', joints:Limb['joints'], tip:T.Vector3, direction:T.Vector3){
    const list=kind==='Arm'?this.arms:this.legs
    const side=list.length===0?'Left':'Right'
    const indices=joints.map((point,i)=>this.addBone(side+kind+i,point)) as Limb['indices']
    const pole=joints[1].clone().sub(joints[0])
    const line=joints[2].clone().sub(joints[0]).normalize()
    pole.addScaledVector(line,-pole.dot(line)).normalize()
    const limb={joints,indices,tip,direction,upperLength:joints[0].distanceTo(joints[1]),
      lowerLength:joints[1].distanceTo(joints[2]),pole}
    list.push(limb)
    return limb
  }

  attach(geometry:T.BufferGeometry, material:T.Material){
    const mesh=new T.SkinnedMesh(geometry,material)
    mesh.add(...this.bones)
    mesh.updateMatrixWorld(true)
    mesh.bind(new T.Skeleton(this.bones))
    geometry.computeBoundingSphere()
    mesh.boundingSphere=geometry.boundingSphere!.clone()
    mesh.boundingSphere.radius+=270
    return mesh
  }

  spine(drop:number, lean:number, twist:number, shift=0, forward=0, roll=0){
    const bone=this.bones[this.torso]
    bone.position.set(shift,this.torsoPivot.y-drop,forward)
    bone.rotation.set(lean,twist,roll,'YXZ')
    const cloth=this.bones[this.drape]
    cloth.position.set(shift*.55,this.torsoPivot.y-drop*.25,forward*.55)
    cloth.rotation.set(lean*.10,twist*.33,roll*.42,'YXZ')
  }

  // Allow the pelvis to dip as the support leg reaches over a riser. Even
  // at full extension the ankle must stay at its planted world coordinate.
  accommodateFeet(targets:T.Vector3[]){
    let dip=0
    for(const [side,leg] of this.legs.entries()){
      const hip=this.moveWithTorso(leg.joints[0],this.a), foot=targets[side]
      const span=leg.upperLength+leg.lowerLength-1
      const height=Math.sqrt(Math.max(0,span*span-(hip.x-foot.x)**2-(hip.z-foot.z)**2))
      dip=Math.max(dip,hip.y-foot.y-height)
    }
    this.bones[this.torso].position.y-=dip
    this.bones[this.drape].position.y-=dip*.25
  }

  moveWithTorso(rest:T.Vector3, target:T.Vector3){
    const bone=this.bones[this.torso]
    return target.copy(rest).sub(this.torsoPivot).applyQuaternion(bone.quaternion).add(bone.position)
  }

  aimBone(index:number, oldStart:T.Vector3, oldEnd:T.Vector3, newStart:T.Vector3, newEnd:T.Vector3){
    const bone=this.bones[index]
    bone.position.copy(newStart)
    this.rest.subVectors(oldEnd,oldStart).normalize()
    this.axis.subVectors(newEnd,newStart).normalize()
    bone.quaternion.setFromUnitVectors(this.rest,this.axis)
  }

  // Analytic two-bone IK. The end segment stays independent so a foot can
  // hold its world-space orientation while the knees and hips flex.
  solve(limb:Limb, start:T.Vector3, target:T.Vector3, preferred:T.Vector3, endRotation:T.Quaternion){
    const axis=this.c.subVectors(target,start)
    const length=axis.length()
    axis.divideScalar(Math.max(.001,length))
    const {upperLength,lowerLength}=limb
    const reach=T.MathUtils.clamp(length,Math.abs(upperLength-lowerLength)+1,upperLength+lowerLength-.05)
    const d=(reach*reach+upperLength*upperLength-lowerLength*lowerLength)/(2*reach)
    const bend=Math.sqrt(Math.max(0,upperLength*upperLength-d*d))
    const pole=this.pole.copy(preferred).addScaledVector(axis,-preferred.dot(axis))
    if(pole.lengthSq()<1e-5)pole.copy(limb.pole).addScaledVector(axis,-limb.pole.dot(axis))
    pole.normalize()
    this.middle.copy(start).addScaledVector(axis,d).addScaledVector(pole,bend)
    this.end.copy(start).addScaledVector(axis,reach)
    const [a,b,c]=limb.joints
    const [upper,lower,terminal]=limb.indices
    this.aimBone(upper,a,b,start,this.middle)
    this.aimBone(lower,b,c,this.middle,this.end)
    this.bones[terminal].position.copy(this.end)
    this.bones[terminal].quaternion.copy(endRotation)
    return Math.abs(reach-length)
  }

  grip(side:number, target:T.Vector3, direction:T.Vector3, achieved:T.Vector3){
    const limb=this.arms[side]
    this.moveWithTorso(limb.joints[0],this.a)
    this.rotation.setFromUnitVectors(limb.direction,direction)
    const wrist=this.b.copy(limb.tip).sub(limb.joints[2]).applyQuaternion(this.rotation)
    wrist.multiplyScalar(-1).add(target)
    // The elbow bends down and out, so reaching across the chest never sends
    // the elbow through the rib cage.
    this.rest.set(side===0?-.42:.42,-.93,-.30)
    const error=this.solve(limb,this.a,wrist,this.rest,this.rotation)
    const end=this.bones[limb.indices[2]]
    achieved.copy(limb.tip).sub(limb.joints[2]).applyQuaternion(end.quaternion).add(end.position)
    return error
  }

  foot(side:number, target:T.Vector3, rotation:T.Quaternion, achieved:T.Vector3){
    const limb=this.legs[side]
    this.moveWithTorso(limb.joints[0],this.a)
    const error=this.solve(limb,this.a,this.b.copy(target),this.rest.set(0,0,1),rotation)
    achieved.copy(this.bones[limb.indices[2]].position)
    return error
  }
}

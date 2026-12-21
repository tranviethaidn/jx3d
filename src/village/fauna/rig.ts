import * as T from 'three/webgpu'
import { groundAt } from '../coast'
import type { Walker } from './forest'
import type { Model } from './sculpt'

const {sin,cos,atan2,hypot,max,min}=Math
const tau=2*Math.PI
const { lerp, smoothstep }=T.MathUtils

// Solve both leg segments in the sagittal plane. The bend direction comes
// from the rest pose so hocks and knees flex in their anatomical directions.
function leg(hip:T.Bone,knee:T.Bone,foot:T.Bone){
  const a=knee.position,b=foot.position
  const dx=a.x+b.x,dy=a.y+b.y,upper=hypot(a.x,a.y),lower=hypot(b.x,b.y)
  const start=atan2(a.y,a.x),rest=atan2(a.x*b.y-a.y*b.x,a.x*b.x+a.y*b.y)
  return (shift:number,lift:number,tip:number)=>{
    const x=dx+shift,y=dy+lift
    const cosine=(x*x+y*y-upper*upper-lower*lower)/(2*upper*lower)
    const bend=Math.sign(rest)*Math.acos(max(-1,min(1,cosine)))
    hip.rotation.z=atan2(y,x)-atan2(lower*sin(bend),upper+lower*cos(bend))-start
    knee.rotation.z=bend-rest
    foot.rotation.z=tip-hip.rotation.z-knee.rotation.z
  }
}

const pace={
  deer:{cycle:.83,clearance:.112,neck:-1.87,head:1.23,dip:.033},
  pig:{cycle:.55,clearance:.071,neck:-.50,head:-.04,dip:.019},
  cat:{cycle:.60,clearance:.074,neck:-1.05,head:-.18,dip:.021},
}

export function rig(model:Model,material:T.MeshStandardMaterial,kind:Walker['kind']){
  const mesh=new T.SkinnedMesh(model.geometry,material)
  mesh.name=kind==='deer'?'Hươu đốm':kind==='pig'?'Heo trắng':'Kim miêu'
  mesh.castShadow=mesh.receiveShadow=true
  mesh.userData.authoredSurface=true
  const parts:Record<string,T.Bone>={}
  const skeleton:T.Bone[]=[]
  for(const {name,pivot,parent} of model.joints){
    const bone=new T.Bone()
    bone.name=name
    bone.position.copy(pivot)
    if(parent>=0)bone.position.sub(model.joints[parent].pivot)
    ;(skeleton[parent]??mesh).add(bone)
    parts[name]=bone
    skeleton.push(bone)
  }
  mesh.updateMatrixWorld(true)
  mesh.bind(new T.Skeleton(skeleton))
  // Conservative rest-frame extent covers the rack, tail and grazing pose.
  mesh.boundingSphere=new T.Sphere(new T.Vector3(0,.79,0),1.88)
  const legs=[0,1,2,3].map(i=>leg(parts['hip'+i],parts['knee'+i],parts['foot'+i]))
  const spec=pace[kind]
  const offsets=kind==='cat'?[0,.5,.78,.28]:[0,.5,.72,.22]

  function pose(a:Walker,time:number,t:number) {
    const x=lerp(a.lastX,a.x,t),z=lerp(a.lastZ,a.z,t),angle=lerp(a.lastHeading,a.heading,t)
    const c=cos(angle),s=sin(angle)
    const h=groundAt(x,z)
    const front=groundAt(x+.43*c,z-.43*s),rear=groundAt(x-.43*c,z+.43*s)
    const side=groundAt(x+.23*s,z+.23*c),other=groundAt(x-.23*s,z-.23*c)
    mesh.position.set(x,(front+rear+2*h)*.25-.004,z)
    mesh.scale.setScalar(a.size)
    mesh.rotation.set(atan2(other-side,.46),angle,atan2(front-rear,.86),'YZX')

    const turn=min(1,Math.abs(a.heading-a.lastHeading)*15)
    const speed=smoothstep(a.speed/a.size,0,.48)
    const distance=lerp(a.lastDistance,a.distance,t)
    const gait=distance/(spec.cycle*a.size)+a.phase/tau
    const clock=time+a.phase*3
    const bob=-speed*spec.dip*(1+.26*cos(2*tau*gait))
    parts.body.position.y=bob
    for(let i=0;i<4;i++){
      const cycle=(gait+offsets[i])%1
      // During stance the paw travels backward at ground speed. It lifts
      // and swings forward only during the recovery portion of the stride.
      const stance=.61
      const flight=max(0,(cycle-stance)/(1-stance))
      const travel=cycle<stance?stance*.5-cycle:stance*(smoothstep(flight,0,1)-.5)
      const lift=sin(Math.PI*flight)*speed
      const turning=sin(clock*11+tau*offsets[i])*turn
      legs[i](speed*travel*spec.cycle+.034*turning,
        lift*spec.clearance-bob+max(0,turning)*.056,-lift*.28)
    }
    const down=smoothstep(a.elapsed,0,.82)*smoothstep(a.rest,0,.82)
    const sniff=down*(.96+.04*sin(clock*4.3))
    parts.neck.rotation.z=spec.neck*sniff+.024*sin(clock*1.86)+speed*.039*sin(2*tau*gait)
    parts.head.rotation.z=spec.head*sniff+.032*sin(clock*2.83)
    parts.head.rotation.y=(.07+.19*(1-speed))*sin(clock*1.19)
    parts.neck.rotation.y=.09*cos(clock*.81)
    parts.earL.rotation.x=.09*sin(clock*2.02)+.39*max(0,sin(clock*3.03))**19
    parts.earR.rotation.x=-.08*sin(clock*2.09)-.38*max(0,cos(clock*3.48))**22
    parts.tail.rotation.y=(kind==='cat'?.22:.47)*sin(clock*(kind==='pig'?6.3:3.06))
    parts.tail.rotation.z=kind==='cat'?.035*sin(clock*2.08):.19*sin(clock*4.17)
    if(kind==='cat'){
      parts.tailMid.rotation.y=.33*sin(clock*3.06-.96)
      parts.tailEnd.rotation.y=.42*sin(clock*3.06-1.87)
    }
  }
  return {mesh,pose}
}

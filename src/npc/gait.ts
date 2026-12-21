import * as T from 'three/webgpu'
import type { createNpc } from './model'
import type { Footing } from './footing'
import type { Stop } from './destinations'

export type Resident=Awaited<ReturnType<typeof createNpc>>
export type Stance={x:number,y:number,z:number,yaw:number,rotation:T.Quaternion,offset?:number}
type Plant={ankle:T.Vector3,rotation:T.Quaternion}
export type Feet=[Plant,Plant]
type Step={
  start:Stance,end:Stance,from:Feet,to:Feet,moving:number,
  begin:number,duration:number,turn:boolean,rise:number,
}
export type Walk={steps:Step[],duration:number}
export const up=new T.Vector3(0,1,0)
export const wrap=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a))
export const smooth=(v:number)=>v*v*(3-2*v)
const {lerp,clamp}=T.MathUtils

export function stance(x:number,y:number,z:number,yaw:number):Stance{
  return {x,y,z,yaw,rotation:new T.Quaternion().setFromAxisAngle(up,yaw)}
}
function interpolate(out:Stance,a:Stance,b:Stance,t:number){
  out.x=lerp(a.x,b.x,t)
  out.y=lerp(a.y,b.y,t)
  out.z=lerp(a.z,b.z,t)
  out.yaw=a.yaw+wrap(b.yaw-a.yaw)*t
  out.rotation.copy(a.rotation).slerp(b.rotation,t)
}
export function feetAt(npc:Resident,p:Stance,ground:Footing):Feet{
  const scale=npc.root.scale.x
  return npc.rig!.legs.map(({joints},side)=>{
    const ankle=joints[2].clone().multiplyScalar(scale)
    ankle.z+=p.offset??0
    ankle.applyQuaternion(p.rotation).add(new T.Vector3(p.x,p.y,p.z))
    // At the home pose both soles have already been fitted to the terrain.
    // On a tread, keep the entire rigid shoe above the highest contact.
    if(p.offset===undefined){
      const h=soleLevel(npc,side,ankle,p.rotation,ground)
      if(Number.isFinite(h))ankle.y=h
    }
    return {ankle,rotation:p.rotation}
  }) as Feet
}

const point=new T.Vector3()
export function soleLevel(npc:Resident,side:number,ankle:T.Vector3,rotation:T.Quaternion,ground:Footing){
  let top=-Infinity
  const offset=npc.rig!.legs[side].joints[2]
  for(const sample of npc.soles[side]){
    point.copy(sample).sub(offset).multiplyScalar(npc.root.scale.x).applyQuaternion(rotation)
    const h=ground.at(ankle.x+point.x,ankle.z+point.z)
    if(h)top=Math.max(top,h.y-point.y)
  }
  return top
}

// Each new footprint moves just one foot. Turn steps use the same mechanism
// as forward steps, including when the person turns around inside a house.
export function makeWalk(npc:Resident,ground:Footing,from:Stance,via:Stop[],to:Stance,speed:number):Walk{
  const steps:Step[]=[]
  let duration=0,last=from,body=from,feet=feetAt(npc,from,ground)
  const refs=[from,from]
  const stride=.225*npc.stature
  let moving=0
  function place(next:Stance,turn:boolean,finish=false){
    const targets:Feet=[feet[0],feet[1]]
    targets[moving]=feetAt(npc,next,ground)[moving]
    refs[moving]=next
    const end=stance(0,0,0,0)
    interpolate(end,refs[0],refs[1],.5)
    const rise=targets[moving].ankle.y-feet[moving].ankle.y
    const interval=(turn?.224:stride/speed)+Math.min(.105,Math.abs(rise)*.55)
    steps.push({start:body,end,from:feet,to:targets,moving,begin:duration,duration:interval,turn,rise})
    duration+=interval
    body=end
    feet=targets
    last=next
    moving=1-moving
    if(finish)body=next
  }
  function pivot(yaw:number,terminal?:Stance){
    const start=last
    const arc=wrap(yaw-start.yaw)
    const count=Math.ceil(Math.abs(arc)/.57)
    if(!steps.length)moving=arc>0?1:0
    for(let i=1;i<=count;i++){
      const p=stance(start.x,start.y,start.z,start.yaw+arc*i/count)
      // A small shift on the inn steps keeps the instep on the tread.
      if(start.offset)p.offset=start.offset*(1-i/count)
      place(i===count&&terminal?terminal:p,true)
    }
  }
  for(const target of [...via,to]){
    const {x,z}=target,dx=x-last.x,dz=z-last.z
    const span=Math.hypot(dx,dz)
    if(span<.001)continue
    const heading=Math.atan2(dx,dz)
    const turn=wrap(heading-last.yaw)
    if(Math.abs(turn)>.36)pivot(heading)
    const start=last
    const count=Math.max(1,Math.round(span/stride))
    for(let i=1;i<=count;i++){
      const u=i/count,xx=start.x+dx*u,zz=start.z+dz*u
      const y=i===count&&'floor' in target&&target.floor!==undefined?target.floor:
        ground.at(xx,zz)?.y??start.y
      const p=stance(xx,y,zz,heading)
      if(i===count&&target===to&&Math.abs(wrap(to.yaw-heading))<.27)place(to,false)
      else place(p,false)
    }
  }
  if(last!==to)pivot(to.yaw,to)
  if(last!==to)place(to,true)
  place(to,steps.at(-1)?.turn??false,true)
  return {steps,duration}
}

export function gait(npc:Resident,home:Stance,ground:Footing){
  const position=stance(0,0,0,0)
  const feet=feetAt(npc,home,ground)
  for(const foot of feet)foot.rotation=foot.rotation.clone()
  const frame={position,feet,moving:-1,sway:0,swing:0,bob:0,turn:0,effort:0}
  function hold(p:Stance,plants:Feet){
    interpolate(position,p,p,0)
    for(let i=0;i<2;i++){
      feet[i].ankle.copy(plants[i].ankle)
      feet[i].rotation.copy(plants[i].rotation)
    }
    frame.moving=-1
    frame.sway=frame.swing=frame.bob=frame.turn=frame.effort=0
    return frame
  }
  function advance(walk:Walk,elapsed:number){
    const steps=walk.steps
    const step=steps.find(s=>elapsed<s.begin+s.duration)??steps[steps.length-1]
    const {start,end,from,to,moving,rise,turn}=step
    const t=clamp((elapsed-step.begin)/step.duration,0,1)
    // Continuous root velocity through each stride, easy start and braking.
    const weight=step===steps[0]?t*t:step===steps.at(-1)?t*(2-t):t
    interpolate(position,start,end,weight)
    const lift=Math.sin(Math.PI*t)
    const phase=smooth(t)
    for(let i=0;i<2;i++){
      const a=from[i],b=to[i]
      const ankle=feet[i].ankle.copy(a.ankle).lerp(b.ankle,phase)
      feet[i].rotation.copy(a.rotation).slerp(b.rotation,phase)
      if(i===moving){
        const stair=rise>0?smooth(Math.min(1,t*2.15)):smooth(Math.max(0,1-(1-t)*2.15))
        ankle.y=lerp(a.ankle.y,b.ankle.y,stair)+(turn?.044:.086)*lift
      }
    }
    frame.moving=moving
    frame.sway=(moving===0?1:-1)*lift
    frame.effort=smooth(clamp(Math.min(elapsed,walk.duration-elapsed)/.32,0,1))
    frame.turn=wrap(end.yaw-start.yaw)*frame.effort
    const l=feet[0].ankle,r=feet[1].ankle
    frame.swing=clamp(((r.x-l.x)*Math.sin(position.yaw)+(r.z-l.z)*Math.cos(position.yaw))/
      (npc.stature*.22),-1,1)*frame.effort
    frame.bob=frame.effort*(turn?.45:1)*(1-lift)
    return frame
  }
  return {advance,hold}
}

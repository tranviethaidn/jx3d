import * as T from 'three/webgpu'
import { choreograph, routines, type Activity } from './choreography'
import type { Footing } from './footing'
import { gait, smooth, soleLevel, type Resident, type Stance } from './gait'
import { performForm } from './martial'
import { schedule } from './schedule'
import { makeWorkProps } from './work-props'

const {clamp}=T.MathUtils
const xAxis=new T.Vector3(1,0,0)
const pair=()=>[new T.Vector3(),new T.Vector3()]
const walking:Record<string,string>={
  inside:'Bước vào nhà',home:'Trở ra',meet:'Đến trò chuyện',pick:'Men theo luống rau',
  search:'Vào nhà hoang',practice:'Đổi chỗ luyện võ',lane:'Đi dạo',outside:'Ra đón khách',
}

export function createRoutine(npc:Resident,id:number,home:Stance,ground:Footing,seed:number){
  const spec=routines[id],rig=npc.rig!,scale=npc.root.scale.x
  const timeline=schedule(npc,id,home,ground,seed)
  const {at}=timeline.preview
  const workPoint={position:npc.root.position,yaw:at.yaw}
  const stride=gait(npc,home,ground)
  const tool=makeWorkProps(spec.tool)
  if(tool)npc.root.add(tool.group)
  npc.props.visible=[12,21,26].includes(id)

  const goals=pair(),hands=pair(),ankles=pair()
  const inverse=new T.Quaternion(),endRotation=new T.Quaternion()
  const cursor=new T.Vector3(),direction=new T.Vector3(),actual=new T.Vector3()
  const center=new T.Vector3(),grip=new T.Vector3(),axis=new T.Quaternion()
  const report={
    id,label:'',phase:'home',place:'home',gesture:'',progress:0,
    x:home.x,y:home.y,z:home.z,yaw:home.yaw,radius:spec.radius,
    footError:0,contactError:0,handError:0,grip:false,movingFoot:-1,
    planted:[[0,0,0],[0,0,0]],hand:[0,0,0],socket:[0,0,0],
    palms:[[0,0,0],[0,0,0]],drop:0,twist:0,
  }

  function update(seconds:number,preview?:{activity:Activity,phase:number}){
    const clip=timeline.at(seconds)
    const time=seconds-clip.start
    const progress=preview?.phase??clamp(time/(clip.end-clip.start),0,1)
    const action=preview?.activity??('action' in clip?clip.action:undefined)
    const frame=preview?stride.hold(at,timeline.preview.feet):
      'walk' in clip?stride.advance(clip.walk,time):stride.hold(clip.at,clip.feet)
    const {position,feet,effort,swing,sway,bob,turn}=frame
    const form=action?.gesture==='train'?performForm(id,progress,action===spec.extra):undefined
    const pose=form??(action?choreograph(id,action.gesture,progress):undefined)
    const blend=pose?smooth(clamp(Math.min(progress,1-progress)/.10,0,1)):0
    report.gesture=action?.gesture??''
    report.progress=progress
    report.phase=action?'work':'walk' in clip?'walk':clip.start===0?'home':'rest'
    report.place=preview?'preview':clip.place
    report.label=action?.label??(report.phase==='walk'?walking[clip.place]:'Nghỉ')
    report.movingFoot=form?.moving??frame.moving
    report.x=position.x;report.y=position.y;report.z=position.z;report.yaw=position.yaw
    npc.root.position.set(position.x,position.y,position.z)
    npc.root.quaternion.copy(position.rotation)
    inverse.copy(position.rotation).invert()

    // The stance foot remains in world space through a turn, a punch or a
    // weight transfer. In a form, only the choreographed ankle may lift.
    for(let i=0;i<2;i++){
      const {ankle,rotation}=feet[i]
      if(form){
        const offset=form.feet[i]
        if(offset[0]||offset[1]||offset[2]){
          ankle.add(cursor.set(offset[0],0,offset[2]).multiplyScalar(scale).applyQuaternion(position.rotation))
          const y=soleLevel(npc,i,ankle,rotation,ground)
          if(Number.isFinite(y))ankle.y=y
          ankle.y+=offset[1]*scale
          if(offset[1]>82){
            rotation.multiply(axis.setFromAxisAngle(xAxis,-.36*clamp((offset[1]-82)/155,0,1)))
          }
        }
      }
      ankles[i].copy(ankle).sub(npc.root.position).applyQuaternion(inverse).multiplyScalar(1/scale)
    }
    const breath=Math.sin(seconds*(1.94+(id%5)*.14)+id)*1.9*(1-blend)
    const lean=pose?.lean??(.057*effort)
    const twist=pose?.twist??(.107*swing+turn*.36)
    rig.spine((pose?.drop??18+12*bob)+breath,lean,twist,form?.shift??sway*18,
      form?.forward??0,form?.roll??(-sway*.031))
    rig.accommodateFeet(ankles)
    const torso=rig.bones[rig.torso]
    report.drop=rig.torsoPivot.y-torso.position.y
    report.twist=twist
    rig.moveWithTorso(npc.headRest,npc.head.position)
    const listen=action?.gesture==='listen'
    const nod=listen?.14*Math.sin(progress*Math.PI*5)*blend:0
    const glance=(1-blend)*(1-effort)*.09*Math.sin(seconds*1.43+id)
    npc.head.rotation.set(lean*(form?.38:.74)+nod,(pose?.head??turn*.65)+glance,
      (form?.roll??0)*.6,'YXZ')
    npc.props.position.copy(torso.position).sub(cursor.copy(rig.torsoPivot).applyQuaternion(torso.quaternion))
    npc.props.quaternion.copy(torso.quaternion)

    report.footError=report.contactError=0
    for(let i=0;i<2;i++){
      const {rotation}=feet[i]
      endRotation.copy(inverse).multiply(rotation)
      const error=rig.foot(i,ankles[i],endRotation,actual)
      actual.multiplyScalar(scale).applyQuaternion(position.rotation).add(npc.root.position)
      actual.toArray(report.planted[i])
      report.footError=Math.max(report.footError,error*scale)
      if(i!==report.movingFoot){
        const y=soleLevel(npc,i,actual,rotation,ground)
        report.contactError=Math.max(report.contactError,Math.abs(actual.y-y))
      }
      const side=i===0?-1:1
      goals[i].set(side*151+sway*11,435+Math.abs(swing)*36-breath,91-side*swing*123)
      if(pose)goals[i].lerp(cursor.set(...(i===0?pose.left:pose.right)),blend)
    }

    // One-handed objects follow the palm. A rigid two-handed load has
    // fixed sockets, so first solve a shared centre reachable by both hands.
    report.grip=!!tool&&(tool.kind!=='greens'||!!pose?.support)
    report.handError=0
    if(tool)tool.group.visible=report.grip
    if(tool?.gripWidth){
      center.copy(goals[0]).lerp(goals[1],.5)
      center.lerp(cursor.set(0,510+6*bob,191),1-blend)
      grip.copy(goals[1]).sub(goals[0]).normalize().multiplyScalar(tool.gripWidth/2)
      for(let attempt=0;attempt<10;attempt++){
        let error=0
        for(let i=0;i<2;i++){
          const side=i*2-1
          goals[i].copy(center).addScaledVector(grip,side)
          direction.set(-side*.17,-.65,.78).normalize()
          error=Math.max(error,rig.grip(i,goals[i],direction,hands[i]))
        }
        if(error<.65)break
        center.lerp(cursor.set(0,588-report.drop*.7,182+lean*126),.32)
      }
      const object=tool.group
      object.position.copy(hands[0]).lerp(hands[1],.5)
      direction.subVectors(hands[1],hands[0]).normalize()
      object.quaternion.setFromUnitVectors(tool.socketAxis,direction)
      object.quaternion.multiply(axis.setFromAxisAngle(tool.socketAxis,pose?.angle??0))
      cursor.copy(direction).multiplyScalar(tool.gripWidth/2).add(object.position)
      report.handError=cursor.distanceTo(hands[1])*scale
      cursor.toArray(report.socket)
    }else{
      for(let i=0;i<2;i++){
        rig.moveWithTorso(rig.arms[i].joints[0],cursor)
        direction.subVectors(goals[i],cursor).normalize()
        if(!form)direction.lerp(cursor.set(i===0?.07:-.07,-1,.2),.44).normalize()
        rig.grip(i,goals[i],direction,hands[i])
      }
      if(tool){
        tool.group.position.copy(hands[1])
        tool.group.rotation.x=pose?.angle??0
        tool.group.position.toArray(report.socket)
      }
    }
    for(let i=0;i<2;i++)hands[i].toArray(report.palms[i])
    hands[1].toArray(report.hand)
  }
  return {update,report,workPoint}
}

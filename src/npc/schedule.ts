import { rng } from '../masonry'
import { routines, type Activity } from './choreography'
import { destinations, type Stop } from './destinations'
import type { Footing } from './footing'
import { feetAt, makeWalk, stance, type Feet, type Resident, type Stance, type Walk } from './gait'
import { martialIds } from './martial'
import { npcPositions } from './positions'

type Pause={at:Stance,feet:Feet,action?:Activity}
type Clip={start:number,end:number,place:string} & ({walk:Walk}|Pause)
const aimedAt:Record<number,number>={8:9,9:8,20:16,22:27,24:31}
const merchants=new Set([4,10,13,14,32])

// A resident can pick a new heading and distance at every stop. Keep the
// path in their own part of the lane, with a margin for passing neighbours.
function wander(id:number,origin:Stance,from:Stance,ground:Footing,random:()=>number){
  const martial=martialIds.has(id)
  const r=merchants.has(id)?1.85:routines[id].radius-.27
  const neighbours=npcPositions.filter(n=>n.id!==id&&Math.hypot(n.worldX-origin.x,n.worldZ-origin.z)<r*2+2)
  for(let trial=0;trial<54;trial++){
    const angle=from.yaw+(random()-.5)*(trial<7?2.95:Math.PI*2)
    const length=(trial<32?.45+random()*.6:.19+random()*.39)*r
    const x=from.x+Math.sin(angle)*length,z=from.z+Math.cos(angle)*length
    if(merchants.has(id)&&(x-origin.x)*Math.sin(origin.yaw)+(z-origin.z)*Math.cos(origin.yaw)<.45)continue
    if(Math.hypot(x-origin.x,z-origin.z)>r)continue
    if(neighbours.some(n=>Math.hypot(x-n.worldX,z-n.worldZ)-Math.hypot(x-origin.x,z-origin.z)<(martial?1.22:.91)))continue
    let pass=true,y=from.y
    const count=Math.ceil(length/.17)
    for(let i=1;i<=count;i++){
      const px=from.x+(x-from.x)*i/count,pz=from.z+(z-from.z)*i/count
      const hit=ground.at(px,pz)
      if(!hit||hit.y<-.38||Math.abs(hit.y-y)>.106||Math.abs(hit.y-origin.y)>.17||
        !ground.clear(px,pz,hit.y,i===count?.36:.25)){pass=false;break}
      y=hit.y
    }
    if(!pass)continue
    const focus=npcPositions[aimedAt[id]-1]
    const yaw=focus?Math.atan2(focus.worldX-x,focus.worldZ-z):
      merchants.has(id)?origin.yaw+(random()-.5)*.67:angle+(random()-.5)*1.68
    if(martial){
      // Reject a stance if the weight transfer would cross the edge of a
      // terrace, or the extended arms would go through a post.
      for(let i=0;i<10;i++){
        const a=yaw+i*Math.PI*.2
        const h=ground.at(x+.41*Math.sin(a),z+.41*Math.cos(a))
        if(!h||Math.abs(h.y-y)>.044||!ground.clear(x+.54*Math.sin(a),z+.54*Math.cos(a),y,.28)){
          pass=false;break
        }
      }
      if(!pass&&trial<42)continue
      if(!ground.clear(x+.63*Math.sin(yaw),z+.63*Math.cos(yaw),y))continue
    }
    return stance(x,y,z,yaw)
  }
  return from
}

export function schedule(npc:Resident,id:number,home:Stance,ground:Footing,seed:number){
  const spec=routines[id], martial=martialIds.has(id)
  const path=destinations[id]
  const speed=id===9||id===29?1.24:[14,24,25,28,33].includes(id)?.84:martial?1.26:1.07
  const stop=(p:Stop)=>stance(p.x,p.floor??ground.at(p.x,p.z)!.y,p.z,p.yaw??home.yaw)
  const meeting=id===25||id===28
  const work=meeting||id===31?stop(path[0]):id===15?stop(path.at(-1)!):home
  const preview={at:work,feet:feetAt(npc,work,ground)}
  const clips:Clip[]=[]
  let time=0,round=0,current=home,place='home'
  function hold(duration:number,action?:Activity){
    if(duration<=0)return
    clips.push({start:time,end:time+duration,place,at:current,feet:feetAt(npc,current,ground),action})
    time+=duration
  }
  function travel(target:Stance,destination:string,via:Stop[]=[],pace=speed){
    if(current===target)return
    const walk=makeWalk(npc,ground,current,via,target,pace)
    clips.push({start:time,end:time+walk.duration,place:destination,walk})
    time+=walk.duration
    current=target
    place=destination
  }
  function plan(){
    const start=time
    const random=rng(seed+Math.imul(id,192803)+Math.imul(round,791979))
    const act=(extra:boolean)=>{
      const a=extra?spec.extra:spec.main
      hold(a.seconds*(.91+.18*random()),a)
    }
    if(round===0)hold(.20+random()*1.35)
    if(meeting){
      travel(work,'meet')
      hold(start+5-time)
      // Both schedules share these beats. One asks while the other listens.
      for(let i=0;i<6;i++){
        const speaker=(i+round)%2===0?25:28
        hold(3,id===speaker?spec.main:spec.extra)
      }
      hold(.5+random())
      travel(home,'home')
      hold(start+32-time)
    }else if(id===31){
      // Move along the aisle before turning to the opposite vegetable bed.
      const entry=round%path.length
      travel(stop(path[entry]),'pick')
      act(round%2===1)
      hold(.45+random()*.83)
    }else if(merchants.has(id)||id===15){
      const search=id===15
      if(!search){
        act(round%2!==0)
        hold(.7+random()*1.1)
        // Stagger the shop visits, especially for neighbouring storefronts.
        if(id!==4&&id!==13||round%2===1)act(round%2===0)
        if(id===14||id===32)hold(1+random()*2)
        hold(.7+random()*2)
      }else{
        act(true)
      }
      const through=path.slice(0,-1)
      travel(stop(path.at(-1)!),search?'search':'inside',through,speed*(.95+random()*.11))
      if(search){
        act(false)
        hold(.65+random())
        act(true)
      }else hold(1.2+random()*2)
      travel(home,'home',through.reverse())
      hold(.5+random()*1.6)
      if(!search){
        // Give the vendors time to greet people on the street before the
        // next trip in. The host stays on his narrow stair landing.
        act(round%2===0)
        if(id!==4){
          const outside=wander(id,home,home,ground,random)
          if(outside!==home){
            travel(outside,'outside')
            act(random()>.5)
            travel(home,'home')
          }
        }
      }
    }else if(id===8||id===9){
      const local=wander(id,home,home,ground,random)
      travel(local,'lane')
      act(false)
      travel(home,'home')
      hold(start+14+(id===9?1.05:0)-time)
      hold(spec.extra.seconds,spec.extra)
      hold(start+20-time)
    }else{
      // Free roaming across successive stops. No obligatory home leg.
      if(round===0&&id!==12&&id!==21&&(martial||random()<.56)){
        act(false)
        hold(.55+random()*1.15)
      }
      const next=wander(id,home,current,ground,random)
      travel(next,martial?'practice':'lane',[],speed*(.88+.23*random()))
      hold(.26+random()*.73)
      const variation=(round+(id===12||id===21?0:1))%2===1
      act(variation)
      if(martial&&random()<.45){
        hold(.36+random()*.7)
        act(!variation)
      }
      hold(.55+random()*(martial?1.6:2.15))
    }
    round++
  }
  function at(seconds:number){
    // A short seekable window keeps memory bounded in long sessions. All
    // random choices belong to a tour, independent of the render frame rate.
    if(clips.length&&seconds<clips[0].start){
      clips.length=0;time=round=0;current=home;place='home'
    }
    while(time<=seconds){
      plan()
      if(clips.length>100)clips.splice(0,40)
    }
    return clips.find(clip=>seconds<clip.end)!
  }
  return {at,preview}
}

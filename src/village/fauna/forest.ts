import { inTrainingArea, yard, yardTrees } from '../training-site'
import { mapPoint, reserved, shore, world, MAP_ANGLE } from '../coast'
import { VILLAGE_BOUNDS } from '../types'
import { VILLAGE_ROADS } from '../paths'
import { rng } from '../../masonry'

type Obstacle={x:number,z:number,r:number}
export type RegisterObstacle = (x:number,z:number,r:number)=>void
export type Species='deer'|'pig'|'cat'
const kinds:Species[]=['deer','pig','cat']
const tau=2*Math.PI
const square=(x:number)=>x*x
const clamp=(n:number)=>Math.max(0,Math.min(1,n))
const cell=(x:number)=>Math.floor(x/6)
const key=(x:number,z:number)=>x+z*128

// Only the outer forest participates. Record the actual trunks, large rocks
// and tall shrubs during landscape construction, once for all the walkers.
export class Forest {
  private cells=new Map<number,Obstacle[]>()

  add:RegisterObstacle=(x,z,r)=>{
    const obstacle={x,z,r}
    for(let a=cell(x-r);a<=cell(x+r);a++) for(let b=cell(z-r);b<=cell(z+r);b++){
      const k=key(a,b)
      const list=this.cells.get(k)??[]
      list.push(obstacle)
      this.cells.set(k,list)
    }
  }

  constructor(){
    for(const [x,z,,spread] of yardTrees)this.add(yard.x+x,yard.z+z,spread*.3)
    for(const {route,width} of VILLAGE_ROADS){
      for(let i=1;i<route.length;i++){
        const [x,z]=route[i-1],dx=route[i][0]-x,dz=route[i][1]-z
        const samples=Math.ceil(Math.hypot(dx,dz))
        for(let j=0;j<samples;j++)this.add(x+dx*j/samples,z+dz*j/samples,width*.5+.22)
      }
    }
  }

  free(x:number,z:number,pad=1.36) {
    const {xmin,xmax,zmin,zmax}=VILLAGE_BOUNDS
    if(x>xmin-5-pad&&x<xmax+5+pad&&z>zmin-5-pad&&z<zmax+5+pad)return false
    const [u,v]=mapPoint(x,z)
    if(inTrainingArea(x,z,pad+1))return false
    if(shore(u,v)<6+pad || reserved(u,v,pad+2))return false
    for(let a=cell(x-pad);a<=cell(x+pad);a++) for(let b=cell(z-pad);b<=cell(z+pad);b++){
      const list=this.cells.get(key(a,b))
      if(list)for(const q of list)if(square(q.x-x)+square(q.z-z)<square(pad+q.r))return false
    }
    return true
  }

  // Random forest opening with room for several animals and a view through
  // the trees. This is also a reproducible inspection point for ?view=forest.
  clearing(rand:()=>number){
    for(const width of [5.8,5,4.4]){
      for(let i=0;i<3000;i++){
        const u=rand()*222-122,v=rand()*186-101
        const [x,z]=world(u,v)
        if(Math.hypot(u,v)>105 || !this.free(x,z,width))continue
        const [fx,fz]=world(u,v+6)
        if(this.free(fx,fz,3))return {u,v}
      }
    }
    throw Error('No open forest clearing')
  }
}

export interface Walker {
  kind:Species
  x:number
  z:number
  homeX:number
  homeZ:number
  lastX:number
  lastZ:number
  lastHeading:number
  lastDistance:number
  heading:number
  desired:number
  size:number
  speed:number
  cruise:number
  remaining:number
  rest:number
  elapsed:number
  distance:number
  phase:number
  random:()=>number
}

const dt=1/30
export class Wildlife {
  readonly animals:Walker[]=[]
  readonly glade:{u:number,v:number}
  private step=0

  constructor(readonly forest:Forest, private seed:number){
    const rand=rng(seed)
    this.glade=forest.clearing(rand)
    this.populate()
  }

  private populate(){
    const rand=rng(this.seed+178)
    const {u,v}=this.glade
    this.animals.length=0
    const perSpecies=36
    for(let j=0;j<perSpecies*kinds.length;j++){
      const kind=kinds[j%3]
      let x=0,z=0
      for(let attempt=0;attempt<600;attempt++){
        // A small mixed group at the first glade. The others disperse over
        // both slopes and the peach islands, independently of view distance.
        const a=j<3 ? u+[-2.45,2.25,.23][j]+(rand()-.5)*.65 : rand()*301-170
        const b=j<3 ? v+[-.74,-.79,1.83][j]+(rand()-.5)*.46 : rand()*315-155
        ;[x,z]=world(a,b)
        if(this.forest.free(x,z,j<3?1.65:3.15) && this.separated(x,z,j<3?2.65:10))break
        if(attempt===599)throw Error('No suitable woodland habitat')
      }
      const heading=j<3?MAP_ANGLE+[ -.31, Math.PI+.42, .27 ][j]:rand()*tau
      const size=(j<3?1.05:.91)+rand()*.16
      this.animals.push({kind,x,z,homeX:x,homeZ:z,lastX:x,lastZ:z,lastHeading:heading,lastDistance:0,heading,desired:heading,size,
        speed:0,cruise:0,remaining:0,rest:j<3?[.73,.24,1.6][j]:rand()*2.82,
        elapsed:0,distance:0,phase:rand()*tau,random:rng(this.seed+6577*(j+1))})
    }
  }

  private separated(x:number,z:number,r:number,skip?:Walker){
    for(const b of this.animals)if(b!==skip && square(b.x-x)+square(b.z-z)<r*r)return false
    return true
  }

  private next(a:Walker) {
    const rand=a.random
    const homing=Math.hypot(a.x-a.homeX,a.z-a.homeZ)>17
    const base=homing?Math.atan2(a.z-a.homeZ,a.homeX-a.x):a.heading
    for(let attempt=0;attempt<18;attempt++){
      const angle=base+(rand()-.5)*(attempt<4?2.7:tau)
      const length=attempt>=14?1.1+rand()*1.2:2.4+rand()*(a.kind==='pig'?4.9:7.7)
      const dx=Math.cos(angle),dz=-Math.sin(angle)
      let clear=true
      for(let s=.34;s<length+.34;s+=.34){
        const x=a.x+dx*Math.min(s,length),z=a.z+dz*Math.min(s,length)
        if(!this.forest.free(x,z,1.54) || !this.separated(x,z,2.38,a)){
          clear=false
          break
        }
      }
      if(!clear)continue
      a.desired=angle
      a.remaining=length
      a.cruise=(a.kind==='pig'?.52:a.kind==='deer'?.75:.86)*(.82+rand()*.5)*a.size
      return
    }
    a.rest=1.4+rand()
  }

  private tick(a:Walker){
    if(a.rest>0){
      a.rest=Math.max(0,a.rest-dt)
      return
    }
    if(!a.remaining)this.next(a)
    if(!a.remaining)return
    const angle=a.desired-a.heading
    const diff=Math.atan2(Math.sin(angle),Math.cos(angle))
    const turn=dt*(a.kind==='pig'?1.72:2.32)
    a.heading+=Math.max(-turn,Math.min(turn,diff))
    if(Math.abs(diff)>turn)return
    // Accelerate into the path and brake before the next foraging pause.
    a.speed=Math.min(a.speed+dt*1.55,a.cruise,Math.sqrt(2.8*a.remaining))
    const path=Math.min(a.remaining,a.speed*dt)
    const x=a.x+Math.cos(a.heading)*path, z=a.z-Math.sin(a.heading)*path
    if(this.separated(x,z,2.27,a)){
      a.x=x
      a.z=z
      a.remaining-=path
      a.distance+=path
    }else a.remaining=0
    if(a.remaining<.001){
      a.remaining=a.speed=0
      a.rest=1.4+a.random()*(a.kind==='deer'?5.2:3.5)
    }
  }

  // Fixed navigation steps retain the same trails across frame rates.
  // Interpolate the last step for smooth rendering, even at 120 Hz.
  advance(seconds:number){
    const frame=Math.floor(seconds/dt)
    if(frame<this.step){this.populate();this.step=0}
    while(this.step<frame){
      for(const a of this.animals){
        a.lastX=a.x
        a.lastZ=a.z
        a.lastHeading=a.heading
        a.lastDistance=a.distance
        a.elapsed=a.rest>0?a.elapsed+dt:0
        this.tick(a)
      }
      this.step++
    }
    return clamp(seconds/dt-frame)
  }
}

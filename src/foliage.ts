import * as T from 'three/webgpu'
import { attribute, normalViewGeometry, positionLocal, sin, uniform, vec3 } from 'three/tsl'
import { at } from './space'
import { botanicalAtlas } from './botany-atlas'
import { roadEdgeDistance } from './village/paths'

const V = T.Vector3
type Point = T.Vector3
const up = new V(0,1,0)
const view = new V(.633,.475,.611)
const tau = Math.PI*2
const vector = (angle:number,length:number,height:number) =>
  new V(Math.cos(angle)*length,height,Math.sin(angle)*length)

// Emit just three static buffers for wood and rock, leafy crowns, and undergrowth.
class Batch {
  p:number[]=[]; n:number[]=[]; c:number[]=[]; uv:number[]=[]; i:number[]=[]; wind:number[]=[]
  vertex(p:Point, n:Point, color:T.Color, u=0, v=0, wind=0){
    this.p.push(p.x,p.y,p.z)
    this.n.push(n.x,n.y,n.z)
    this.c.push(color.r,color.g,color.b)
    this.uv.push(u,v)
    this.wind.push(wind)
  }
  mesh(material:T.Material, label:string) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
    geo.setAttribute('normal',new T.Float32BufferAttribute(this.n,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(this.c,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    geo.setAttribute('flutter',new T.Float32BufferAttribute(this.wind,1))
    geo.setIndex(this.i)
    const mesh = new T.Mesh(geo,material)
    mesh.name=label
    mesh.receiveShadow=mesh.castShadow=true
    return mesh
  }
}

export function foliage(scene:T.Scene) {
  let seed = 6807151
  function r(){ seed = (Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296 }
  const rng = (a:number,b:number)=>a+(b-a)*r()
  const pick = <U>(a:U[]) => a[Math.floor(r()*a.length)]
  const tone = (shades:number[],gain=1)=>new T.Color(pick(shades)).multiplyScalar(gain)
  const atlas = botanicalAtlas(r)
  const canopy=new Batch(), verge=new Batch(), timber=new Batch()
  const bark=[0x433327,0x5a4433,0x594635,0x453324,0x3e332b]
  const maple=[0xa13019,0xcd4d26,0xbc3321,0xdc6537,0xcd3023]
  const amber=[0xeb7822,0xf7ad2b,0xc14210,0xec5d10]
  const olive=[0xa1ae39,0x839334,0xadae3f,0xaab739,0x799128,0x718438]
  const deep=[0x556922,0x4f5e18,0x334711,0x485821,0x596e29]
  const gold=[0xd3bd3b,0xcab025,0xacb12e,0xba9d2b,0xa4a332]
  const grass=[0x838230,0x7c8521,0x81892c,0xa4a739,0xb99a44,0x757433]
  const stones=[0x685d52,0x918071,0x71655b,0x77695b,0x685e55]
  const scatter=(p:Point,w:number,h:number,d=w)=>p.clone().add(new V(rng(-w,w),rng(-h,h),rng(-d,d)))

  function branch(start:Point,end:Point,base:number,top:number,n=5){
    const offset=timber.p.length/3
    const dir=end.clone().sub(start).normalize()
    const axis=dir.clone().cross(Math.abs(dir.y)>.92 ? view:up).normalize()
    const other=dir.clone().cross(axis).normalize()
    for(let j=0;j<n;j++){
      const a=j*tau/n
      const normal=axis.clone().multiplyScalar(Math.cos(a)).addScaledVector(other,Math.sin(a))
      const color=tone(bark,rng(.82,1.4))
      timber.vertex(start.clone().addScaledVector(normal,base),normal,color)
      timber.vertex(end.clone().addScaledVector(normal,top),normal,color)
      const k=offset+j*2,l=offset+((j+1)%n)*2
      timber.i.push(k,l,k+1,l,l+1,k+1)
    }
  }

  function spray(batch:Batch,start:Point,axis:Point,w:number,tile:number,color:T.Color,sway:number) {
    // Use a mix of arching and upright planes. The normal field curves like
    // a tuft to avoid disconnected flat highlights between branches.
    const dir=axis.clone().normalize()
    const side=dir.clone().cross(scatter(view,.43,.39)).normalize().multiplyScalar(w/2)
    // The original image-space planting beds extend into several village
    // lanes. Keep turf near the shoulders but leave the travelled strip bare.
    if(batch===verge && tile<14 && roadEdgeDistance(start.x,start.z)<(tile<8 ? .32 : -.28))return
    if(side.clone().cross(dir).dot(view)<0) side.negate()
    const normal=dir.clone().multiplyScalar(.51).addScaledVector(up,.87).normalize()
    const k=batch.p.length/3, u=(tile%4)*.25, v=1-Math.floor(tile/4)*.25
    const low=color.clone().multiplyScalar(tile>=14?.92:.52)
    for(const sign of [-1,1]){
      const n=normal.clone().addScaledVector(side,.55*sign/w).normalize()
      const x=sign===1?u+.25:u
      batch.vertex(start.clone().addScaledVector(side,sign),n,low,x,v-.25)
      batch.vertex(start.clone().addScaledVector(side,sign).add(axis),n,color,x,v,sway)
    }
    batch.i.push(k,k+2,k+1,k+1,k+2,k+3)
  }

  function tree(u:number,v:number,h:number,spread:number,palette:number[],density=1,limb?:Point) {
    seed=7003*u+1949*v
    let p=at(u,v,-.11)
    const radius=Math.min(h*.038,spread*.068)
    for(let i=0;i<6&&!limb;i++){
      const e=p.clone().add(vector(i*tau/6,radius*rng(1.9,3.7),-.03))
      branch(p.clone().addScaledVector(up,radius*2.6),e,radius*.77,.023,6)
    }
    const side=r()*tau
    let fork=p
    for(let i=0;i<13;i++) {
      const f=i/13
      const rad=radius*Math.pow(1-f,1.42)
      const next=scatter(p,h*.012,0).addScaledVector(up,h/13)
      if(i===9)fork=p
      if(!limb)branch(p,next,rad*1.17,rad*.96,rad>.1?10:6)
      if(limb&&i>=10){
        const prev=seed
        if(i===10){
          let a=limb.clone()
          for(let k=1;k<=6;k++){
            const t=k/6
            const b=limb.clone().lerp(p,t)
            b.y+=Math.sin(t*Math.PI)*1.72+Math.sin(t*Math.PI*6)*.31
            b.z+=Math.sin(11*t+side)*Math.sin(Math.PI*t)*.59
            const w=.084-t*.043
            branch(a,b,w+.009,w,6)
            const tip=b.clone().add(vector(t*34,1.07,1.22))
            branch(b,tip,w*.55,.012,5)
            spray(canopy,tip,vector(t*29,1.37,.54),1.23,2,tone(olive),.041)
            a=b
          }
        }
        branch(p,next,rad*1.17,rad*.96,6)
        seed=prev
      }
      if(i>=(limb?10:3)) {
        const angle=side+i*2.4
        const size=spread*rng(.62,1.03)*Math.sin(.84+f*1.92)
        const dir=vector(angle,size,h*(1-f)*rng(.24,.6))
        let node=p
        for(let s=1;s<=3;s++){
          const q=scatter(p.clone().addScaledVector(dir,s/3),.07*h/3,.012*h)
          branch(node,q,rad*(4-s)*.174+.006,rad*(3.5-s)*.174+.004,6)
          node=q
          if(s===1)continue
          const family=palette===maple?4:pick([0,2])
          for(let j=0;j<5;j++) {
            const twig=node.clone().add(vector(angle+rng(-1.8,1.8),rng(.08,.39)*spread,rng(.019,.17)*h))
            branch(node,twig,rad*.21+.007,.009,4)
            const tint=tone(palette,rng(.86,2.29)*(.66+f*.64))
            const length=Math.min(1.33,spread*.19+.56)*(palette===maple?.75:!limb&&h<6?.86:1)
            const count=Math.floor(rng(2.5,6.5)*density)
            for(let l=0;l<count;l++){
              const from=twig.clone().lerp(node,r()*.5)
              const a=angle+rng(-2.41,2.41)
              const tip=from.clone().add(vector(a,length*rng(.1,.48),length*rng(.07,.44)))
              branch(from,tip,.012,.005,3)
              const d=vector(a,length*rng(.59,1.17),length*rng(-.23,.88))
              if(limb && u>430)d.multiplyScalar(.80)
              spray(canopy,tip,d,length*rng(.74,1.15),family+(r()>.52?1:0),
                tint.clone().multiplyScalar(rng(.91,1.74)),length*.048)
            }
          }
        }
      }
      p=next
    }
    return fork
  }
  // Upper wood, foreground maples, and the thinner saplings at the wall.
  tree(312,37,4.25,1.95,maple,.87)
  tree(383,101,4.8,2.1,olive)
  const oldTree=tree(616,210,8.6,4.08,olive,1.22)
  tree(762,125,6.7,2.65,deep)
  tree(873,148,5.1,2.34,maple,.9)
  tree(1285,-86,4.76,2.66,deep)
  tree(1572,-51,4.28,2.4,olive)
  tree(2008,158,3.8,2.2,gold)
  tree(1334,397,5.48,1.57,olive,.32)
  tree(1417,421,3.38,1.3,deep,.38)
  tree(1545,504,4.92,1.77,olive,.59)
  tree(1671,436,4.53,1.59,olive,.57)
  tree(1813,681,4.08,2.57,olive,.74)
  tree(1676,766,4.65,1.88,maple,.81)
  tree(416,854,4.32,2.03,deep,.94)
  tree(155,337,2.38,1.07,olive,.48)
  tree(463,497,3.04,1.04,olive,.36)
  tree(554,276,2.68,1.38,gold,.65)
  // Raised branches from trees beyond the crop continue their shadows into the frame.
  const rear=tree(1168,-44,9.5,3.66,deep,.98)
  tree(1132,22,11.74,4.12,olive,1.14,rear)
  tree(488,249,12.11,6.55,olive,1.42,oldTree)
  tree(446,291,13.8,5.29,deep,1.26,oldTree)

  const baseRock=new T.DodecahedronGeometry(1,2).getAttribute('position')
  function rock(p:Point,w:number,h:number,d:number){
    const color=tone(stones)
    const a=r()*tau
    const getPoint=(j:number) => {
      const pt=new V().fromBufferAttribute(baseRock,j)
      const amp=1+Math.sin(10*pt.x-2*pt.y+pt.z*5+a)*.12+Math.cos(19*pt.z+10*pt.y+a)*.074
      pt.y=Math.min(.76,pt.y+pt.x*.25)
      pt.x+=pt.y*.14
      return pt.multiplyScalar(amp).multiply(new V(w,h,d)).applyAxisAngle(up,a).add(p)
    }
    for(let j=0;j<baseRock.count;j+=3){
      const x=getPoint(j),y=getPoint(j+1),z=getPoint(j+2)
      const n=y.clone().sub(x).cross(z.clone().sub(x)).normalize()
      const cr=color.clone().multiplyScalar(rng(.68,1.43))
      const k=timber.p.length/3
      for(const vert of [x,y,z])timber.vertex(vert,n,cr)
      timber.i.push(k,k+1,k+2)
    }
  }
  for(const [u,v,w] of [[1005,707,.31],[1677,755,.78],[1389,955,.95],[1673,457,1.03],[1772,496,.58],[1443,446,.74],[906,174,.67],[621,224,.39],[203,458,.69],[448,490,.43],[1745,29,.47]]){
    const p=at(u,v,-.09)
    rock(p,w,w*.94,w*.78)
    for(let j=0;j<6;j++){
      const scale=w*rng(.09,.44)
      rock(p.clone().add(vector(r()*tau,w*rng(.53,1.26),0)),scale,scale*.82,scale)
    }
  }

  function bush(p:Point,height:number,leaves:number[],flowers:number) {
    const a=r()*tau
    for(let i=0;i<17;i++){
      const t=i*2.4+a,rad=Math.sqrt(r())
      const dir=vector(t,height*1.15*rad,height*(1.04-rad*.52)*rng(.91,1.67))
      const pos=p.clone().addScaledVector(dir,.33)
      const scale=Math.min(1.35,height)
      spray(verge,p,dir,scale*rng(.84,1.21),
        pick([1,3,6,7]),tone(leaves,rng(.77,2.04)),.029)
      if(i<7&&flowers) spray(verge,pos,dir.clone().multiplyScalar(.96),
        scale*.69,flowers,new T.Color(1.65,1.57,1.52),.035)
    }
  }
  // Each ellipse is a clump on the ground with its own center, density,
  // footprint and bias toward flowering, grass or shade-loving species.
  const beds=[
    [31,199,40,107,12],[144,217,37,16,4],[179,427,61,54,8],[435,482,30,45,4],
    [562,258,42,24,9],[727,162,90,25,12],[809,133,123,33,13],[970,191,59,18,7],
    [721,111,84,32,14],[1285,-86,52,22,6],[1572,-51,53,18,5],[1820,48,85,21,9],
    [2008,158,88,25,7],[1580,262,46,41,5],[1767,394,75,61,13],[1571,376,77,61,16],
    [1363,403,55,18,8],[1427,439,34,21,5],[1605,457,65,39,7],[1736,526,102,63,17],
    [1536,592,80,46,12],[1392,530,82,18,9],[1233,559,49,18,8],[1174,625,64,31,7],
    [1067,693,76,35,8],[975,691,66,28,10],[913,678,24,24,3],[1413,806,63,57,8],
    [1477,766,48,59,6],[1615,836,81,40,9],[1757,789,63,117,17],[523,931,180,35,30],
    [40,811,115,59,13],[208,756,70,27,4],[20,394,55,103,7],[1409,894,92,52,11]
  ]
  const place=(x:number,y:number,w:number,h:number,scale=1)=>{
    const angle=r()*tau,dist=Math.sqrt(r())*scale
    return at(x+w*Math.cos(angle)*dist,y+h*Math.sin(angle)*dist,-.091)
  }
  for(const [u,v,w,h,count] of beds){
    const palette=pick([olive,deep,deep,olive])
    for(let j=0;j<count;j++){
      const pos=place(u,v,w,h)
      const height=rng(.32,1.09)*(u>400&&u<1450&&v<230?.77:1)
      const flowers=r()>.65?pick([11,11,13,12]):0
      bush(pos,height,r()>.57?pick([olive,deep,gold]):palette,flowers)
    }
    for(let j=0;j<count*15;j++){
      const p=place(u,v,w,h,1.42)
      const s=rng(.16,.58)
      const c=tone(grass,rng(.81,1.83))
      const ang=r()*tau
      for(let k=0;k<3;k++){
        spray(verge,p,vector(ang+k*2.1,s*.48,s*rng(.56,1.29)),s*rng(1,1.75),pick([8,9,10]),c,.022)
      }
      if(r()<.085)spray(verge,p,vector(ang,s*.33,s*1.31),s,r()<.68?11:12,new T.Color(1.5,1.44,1.37),.024)
    }
  }

  // Fine, low grass occupies the spaces between shrub groups. Several slender
  // swathes follow the street margins and leave the packed-earth paths clear.
  const grassBeds=[
    [1690,726,126,185,114],[1642,451,213,52,116],[1486,831,197,86,103],
    [1735,536,105,125,93],[1541,611,85,84,57],[1668,391,151,69,66],
    [1531,276,88,71,42],[1491,437,41,40,31],[1336,554,154,42,53],
    [1128,607,74,37,22],[1331,849,87,56,49],[1110,863,93,53,56],
    [904,870,210,58,87],[607,890,180,38,57],[998,766,111,85,72],
    [788,666,44,27,43],[748,677,60,21,14],[64,801,182,66,83],
    [159,421,109,85,63],[50,220,58,111,52],[226,257,64,18,23],
    [557,271,44,30,22],[432,482,63,55,28],[915,165,115,27,53],
    [727,173,93,46,56],[1890,82,120,30,43],[284,643,54,46,23],
    [683,82,181,51,83],[1320,-70,69,45,59],[1801,253,95,109,48]
  ]
  for(const [u,v,w,h,count] of grassBeds) {
    for(let j=0;j<count;j++){
      const p=place(u,v,w,h)
      const color=tone(pick([olive,grass,deep]),rng(.61,2.33))
      const scale=rng(.12,.46),flower=r()>.89?pick([11,12,13]):0
      for(let k=0;k<9;k++){
        const q=scatter(p,.53,.001,.71)
        const a=r()*tau,size=scale*rng(.66,1.31)
        spray(verge,q,vector(a,size*.45,size),size*1.63,pick([8,9,9,10]),color,.016)
        if(flower&&k<3)spray(verge,q,vector(a,.18,size+.27),.54,flower,new T.Color(1.54,1.48,1.36),.02)
      }
    }
  }

  for(const [x,y,w,h,count] of [[303,334,176,85,156],[862,243,214,50,95],[472,676,364,94,256],[395,831,376,56,173],[1022,791,412,94,236],[1509,454,160,111,150],[663,471,213,108,78],[135,238,108,84,91]]){
    for(let i=0;i<count;i++){
      const p=place(x,y,w,h)
      const onStone=x===862 || x===663
      p.y=onStone?.014:-.064
      const len=rng(.048,.148)
      const axis=vector(r()*tau,len,rng(0,.024))
      const side=axis.clone().cross(up).multiplyScalar(rng(.37,.61))
      const k=verge.p.length/3
      const tint=tone(pick([gold,amber,maple,grass]),rng(.47,1.03))
      const u=r()<.5?.5:.75
      for(const sign of [-1,1]){
        const q=p.clone().addScaledVector(side,sign)
        verge.vertex(q,up,tint,u+(sign===1?.25:0),0)
        verge.vertex(q.add(axis),up,tint,u+(sign===1?.25:0),.25)
      }
      verge.i.push(k,k+2,k+1,k+1,k+2,k+3)
    }
  }

  // One high limb stretches towards the square, breaking up the afternoon light.
  tree(364,332,14.2,5.04,deep,1.58,oldTree)
  tree(350,364,15.43,3.31,olive,.62,oldTree)
  // A lower layer fills the centre of the verge where feet have worn two paths.
  for(const [u,v,w,d,n] of [[1153,861,118,15,65],[1520,749,34,80,34],[1569,550,89,90,57],[806,653,65,21,30],[188,460,20,30,28],[1085,621,63,32,37],[1247,511,76,17,36],[859,109,177,18,111],[522,834,36,59,31],[1535,310,50,26,42],[1691,310,52,19,44],[976,743,104,11,38],[1647,44,68,19,48],[243,459,43,57,18]]){
    for(let i=0;i<n;i++){
      const p=place(u,v,w,d)
      for(let j=0;j<6;j++){
        const h=rng(.11,.55)
        const a=vector(r()*tau,h*.55,h)
        spray(verge,scatter(p,.22,.007),a,h*1.4,pick([8,9,10]),tone(grass,rng(.7,2.71)),.018)
      }
    }
  }
  // Moss, gravel and flecks of ochre gather along the irregular road edges.
  for (const [x,y,w,h] of [[419,602,105,36],[704,690,102,25],[889,747,94,38],[1007,815,87,24],[287,328,134,30],[368,727,107,31],[325,535,82,35],[1436,464,52,68],[1584,140,65,56]]) {
    for(let i=0;i<73;i++){
      const p=place(x,y,w,h)
      const v=vector(r()*tau,rng(.05,.17),rng(.012,.036))
      spray(verge,p.addScaledVector(up,.017),v,rng(.045,.141),r()>.5?14:15,tone(pick([amber,gold,grass]),rng(.35,1.7)),0)
    }
  }
  const time=uniform(0)
  const flutter=attribute<'float'>('flutter','float')
  const atmosphere=(cutoff:number)=>{
    const mat=new T.MeshStandardNodeMaterial()
    // A spray represents a volume of leaves with an upward normal field.
    // Keep that field lit from either side during a full camera orbit.
    mat.normalNode = normalViewGeometry
    mat.map=atlas
    mat.roughness=.93
    mat.vertexColors=true
    mat.alphaTest=cutoff
    mat.side=T.DoubleSide
    mat.shadowSide=T.DoubleSide
    const breeze=sin(positionLocal.z.mul(.82).add(time.mul(1.9)).add(positionLocal.x.mul(.45)))
    const tremor=sin(positionLocal.x.mul(2.2).add(positionLocal.y).add(time.mul(3.73)))
    const wind=breeze.add(tremor.mul(.39)).mul(flutter)
    mat.positionNode=positionLocal.add(vec3(wind,wind.mul(.24),wind.mul(-.5)))
    return mat
  }
  const shrubs=verge.mesh(atmosphere(.31),'Grass, flowers, shrubs and leaf litter')
  const crowns=canopy.mesh(atmosphere(.27),'Broadleaf canopies')
  const barkMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:1})
  const trunks=timber.mesh(barkMaterial,'Branches and boulders')
  scene.add(trunks,crowns,shrubs)

  const particles=new T.InstancedMesh(new T.PlaneGeometry(.15,.21),
    new T.MeshStandardMaterial({map:atlas,side:T.DoubleSide,alphaTest:.34,roughness:1}),36)
  const uv=particles.geometry.getAttribute('uv')
  for(let i=0;i<4;i++)uv.setXY(i,.75+.25*uv.getX(i),.25*uv.getY(i))
  const leaves=Array.from({length:particles.count},(_,i)=>{
    particles.setColorAt(i,tone(pick([amber,maple,gold])))
    return {start:place(...pick< [number,number,number,number] >([[659,264,195,62],[83,231,116,62],[1531,512,184,82],[875,175,94,19],[1636,817,115,36]])),phase:r(),speed:rng(.048,.093)}
  })
  particles.name='Airborne leaves'
  particles.frustumCulled=false
  scene.add(particles)
  const dummy=new T.Object3D()
  return (seconds:number)=>{
    time.value=seconds
    for(let i=0;i<leaves.length;i++) {
      const {start,phase,speed}=leaves[i]
      const f=(phase+seconds*speed)%1
      const a=f*tau*3+i
      dummy.position.copy(start).add(new V(Math.sin(a)*.52+f*1.77,6*(1-f)+.13*Math.cos(a),Math.cos(a)*.37-f*.65))
      dummy.rotation.set(a*1.44,a,a*.72)
      dummy.scale.setScalar(Math.min(1,12*f,10*(1-f)))
      dummy.updateMatrix()
      particles.setMatrixAt(i,dummy.matrix)
    }
    particles.instanceMatrix.needsUpdate=true
  }
}

import * as T from 'three/webgpu'
import { attribute, mix, texture } from 'three/tsl'
import { anatomy, costumes } from './tailoring'
import { NpcRig } from './rig'

// y is distance down from the crown in thousandths of the person's height.
// Front and back share the same geometry. Mirrored UV charts meet on the sides.
type Ring = [y:number,x:number,rx:number,rz:number,z:number,u:number,v:number,du:number,
  backU?:number,backV?:number,backWidth?:number,tone?:number]
type Shape = 'torso'|'arm'|'leg'|'plain'
const lerp=T.MathUtils.lerp
const clamp=T.MathUtils.clamp
const smooth=T.MathUtils.smoothstep
const gauss=(x:number)=>Math.exp(-x*x)
const X=768,Y=768*1024/1792

export function makeBody(id:number,map:T.Texture,village=false){
  const [,build,body,arm,leg,skin]=costumes[id]
  const [head,shoulder,chest,waist,hip,muscle,thigh,calf]=anatomy[build]
  const [front,back,sy,by,hy,cw,bw,hw]=body
  const [style,ly,ky,ay,offset,shoe]=leg
  const [sleeve,upper,elbow,wrist,ey,wy]=arm
  const child=build==='child', female=build==='woman'||build==='matron'
  const bare=id===1||id===10||id===17
  const shoulderY=head+(child?45:46), beltY=child?441:female?395:425
  const straight=style==='skirt'
  const long=hy>300
  const sash=[1,11,17].includes(id)
  const endY=straight ? (id===26||id===14?981:963) : clamp((hy-sy)*2.32+shoulderY,sash?469:511,914)
  const root=new T.Group()
  const soles:T.Vector3[][]=[]
  const rig=village?new NpcRig():undefined
  const weights:((indices:Uint16Array,weights:Float32Array)=>void)[]=[]
  const pos:number[]=[],uv:number[]=[],seam:number[]=[],color:number[]=[],index:number[]=[]
  // In a few poses a prop or crossed hand occludes the shirt. Project the
  // reverse fabric into that patch without interpolating UVs across the atlas.
  const occlusions:Record<number,number[]>={3:[126,209],28:[169,193],30:[120,161],33:[191,225],35:[129,201]}
  const patch=occlusions[id]
  // Solid trim, hands and shoes use the same material, with per-vertex tint.
  const pigment=new T.Color()
  const limbSegments=village?10:16
  function surface(rows:Ring[],kind:Shape='plain',solid?:number,n=limbSegments,transform?:T.Matrix4){
    const start=pos.length/3
    const v=new T.Vector3()
    pigment.setHex(solid??0xffffff)
    for(const side of [1,-1]){
      rows.forEach(([y,x,w,d,z,u,t,r,b=u,bt=t,br=r,tone=1],j)=>{
        for(let i=0;i<=n;i++){
          const angle=Math.PI*(i/n-.5),s=Math.sin(angle),f=Math.cos(angle)
          const hidden=kind==='leg'?smooth(endY-y,0,34):0
          const tuck=1-hidden*.15
          let dx=w*s*tuck,dz=side*d*f*tuck,ao=tone
          if(kind==='torso'){
            // The loose outer robe drapes over the hips independently of the legs.
            const fold=smooth(y,beltY,endY)*Number(!bare)
            const a=side>0?angle:Math.PI-angle
            const pleat=(Math.cos(14*a+.012*y)+.6*Math.cos(21*a-.004*y))*fold
            dx+=s*pleat*2.6; dz+=f*side*pleat*3.6
            ao*=1+.047*pleat
            if(side===1){
              dz+=f*(female?12:7)*gauss((y-292)/52)*gauss((Math.abs(dx)-43)/35)
              ao*=1-.19*gauss((y-shoulderY)/33)*gauss(dx/48)
            }
            ao*=1-.12*gauss((y-beltY-18)/9)
          }
          if(kind==='arm'){
            const outer=s*Math.sign(x)
            ao*=1-.14*gauss((y-shoulderY-40)/53)*(1-outer)
            dz+=side*f*gauss((y-285)/53)*3
          }
          if(kind==='leg'){
            const cover=1-smooth(y,endY-14,endY+27)
            dx*=1-cover*.11;dz*=1-cover*.16
            ao*=1-.2*gauss((y-endY)/30)
            if(style!=='shorts'){
              const phase=(y-ky*2)*.15+s*2
              const fold=Math.sin(phase)*gauss((y-736)/57)
              dx+=s*fold*1.9;dz+=side*f*fold*2.3;ao*=1+.09*fold
            }
          }
          v.set(x+dx,1000-y,z+dz)
          if(transform)v.applyMatrix4(transform)
          const k=pos.length/3
          pos.push(v.x,v.y,v.z)
          const backFace=side<0
          const shirt=kind==='torso'
          let ft=t
          if(shirt&&id===32&&t<112)ft=lerp(t,110+.19*(t-110),(1-smooth(Math.abs(s*r),11,21))*(1-smooth(t,106,112)))
          if(shirt&&id===30&&t<93)ft=lerp(t,92+.18*(t-92),1-smooth(Math.abs(s*r),6,15))
          const fix=shirt&&patch&&!backFace
          const alpha=fix?smooth(t,patch[0]-9,patch[0])*smooth(patch[1]+9-t,0,9):0
          let bu=b+s*br
          if(shirt&&id===3&&bt>229)bu=b+s*br*.55
          // Avoid duplicating sword and scabbard from the back projection.
          if(shirt&&(id===12||id===21||id===26)&&bt<242){
            const blade=(id===21?-.61:-.44)*(bt-168)
            if(Math.abs(bu-b-blade)<10)bu+=bu>b+blade?12:-12
            bu=clamp(bu,b-Math.abs(br),b+Math.abs(br))
          }
          uv.push((backFace?bu:u+s*r)/X,1-(backFace?bt:ft)/Y)
          seam.push((fix?bu:u+s*r)/X,1-(fix?bt:ft)/Y,backFace?1-smooth(f,0,.61):alpha,solid===undefined?1:0)
          color.push(pigment.r*ao,pigment.g*ao,pigment.b*ao)
          if(i&&j){
            if(side===1)index.push(k-n-2,k-1,k,k-n-2,k,k-n-1)
            else index.push(k-n-2,k,k-1,k-n-2,k-n-1,k)
          }
        }
      })
    }
    // Duplicate UV vertices at each chart boundary; weld only their normals.
    const half=rows.length*(n+1)
    for(let j=0;j<rows.length;j++)for(const edge of [0,n]){
      const k=start+j*(n+1)+edge
      seams.push(k,k+half)
    }
  }
  const seams:number[]=[]
  const solid=(data:number[][],tint:number,n=10,matrix?:T.Matrix4)=>surface(
    data.map(([y,x,w,d,z,t=1])=>[y,x,w,d,z,1,1,0,1,1,0,t]),'plain',tint,village?Math.max(6,Math.ceil(n*.32)*2):n,matrix)
  const neck=female?29:build==='athletic'?36:32
  solid([[head-54,0,neck*.86,neck,1,.54],[head-15,0,neck*.88,neck+3,-3,.59],
    [head+2,0,neck*.95,neck,-3,.78],[head+13,0,neck+3,neck+5,-1,.87],
    [shoulderY+8,0,neck+17,neck+16,0,.92]],id===27?0x17202f:skin,20)
  const torso:Ring[]=[]
  const add=(y:number,w:number,d:number,t:number,r:number,z=0)=>{
    let backT=t
    if(id===10&&t>193)backT=193+(t-193)*.6
    if(id===12&&t>280)backT=t*.97
    if(id===32&&t>200)backT=t*.97
    if(id===35&&t>380)backT=t*.98
    if(id===3&&t>367)t=367+(t-367)*.64
    if(id===5&&t>305)t=305+(t-305)*.35
    if(id===12&&t>331)t=331+(t-331)*.21
    if(id===2&&t>325)t=325+(t-325)*.55
    if(id===35&&t>380)t=380+(t-380)*.45
    const radius=r*(t>by+9?([6,23,32].includes(id)?.85:.92):.96)
    torso.push([y,0,w,d,z,front,t,radius,back,backT,-radius*.93])
  }
  const depth=build==='broad'?84:build==='athletic'?76:female?67:71
  const mid=build==='broad'?78:build==='matron'?74:build==='elder'?71:64
  const coat=bare?0:5
  add(head+2,neck*.91,neck,sy-12,13)
  add(head+14,neck+7,neck+9,sy-9,17)
  add(shoulderY-12,shoulder*.74,depth*.74,sy-3,cw*.85)
  add(shoulderY,shoulder,depth*.86,sy,cw)
  add(shoulderY+24,shoulder+3,depth*.96,sy+10,cw)
  add(shoulderY+57,chest+coat+3,depth,sy+24,cw)
  add(shoulderY+92,chest+coat,depth+2,sy+39,cw)
  add(lerp(shoulderY+92,beltY,.36),lerp(chest,waist,.36)+coat,lerp(depth,mid,.36),lerp(sy,by,.64),lerp(cw,bw,.6))
  add(beltY-49,waist+coat+4,mid+4,by-21,bw)
  add(beltY-23,waist+coat+3,mid+3,by-10,bw)
  add(beltY-19,waist+coat+6,mid+5,by-8,bw)
  add(beltY+16,waist+coat+6,mid+5,by+7,bw)
  add(beltY+20,waist+coat+4,mid+4,by+9,bw)
  const flare=sash?hip+3:long?clamp(125+(hw-50)*1.48,125,162):hip+clamp((endY-460)*.125,12,26)
  const skirtY=long?548:Math.min(542,endY-8)
  const hipWidth=long?hip+23:flare
  const hipDepth=sash?76:long?95:Math.max(85,mid+12)
  for(const l of [.33,.66,1]){
    const y=lerp(beltY+20,skirtY,l)
    const t=lerp(by+9,hy-2,(y-beltY-20)/(endY-beltY-20))
    add(y,lerp(waist+coat+4,hipWidth,l),lerp(mid+4,hipDepth,l),t,lerp(bw,hw,(y-beltY)/(endY-beltY)),-l*5)
  }
  if(endY>skirtY+9){
    for(let j=1;j<=12;j++){
      const l=j/12,y=lerp(skirtY,endY-6,l)
      const fraction=(y-beltY-20)/(endY-beltY-20)
      add(y,lerp(hipWidth,flare,l),lerp(hipDepth,long?flare*.78:hipDepth,l),lerp(by+9,hy-3,fraction),lerp(bw,hw,fraction),-5+4*l)
    }
  }
  add(endY,flare,long?flare*.78:hipDepth,hy-2,hw)
  add(endY+1,flare-4,long?flare*.78-4:hipDepth-4,hy-3,hw)
  add(endY-3,0,0,hy-4,0)
  const fitted:Ring[]=[]
  for(const [i,row] of torso.entries()){
    const prev=torso[i-1]
    if(patch&&prev){
      const steps=Math.ceil((row[6]-prev[6])/4)
      for(let j=1;j<steps;j++)fitted.push(row.map((a,k)=>lerp(prev[k]!,a!,j/steps)) as Ring)
    }
    fitted.push(row)
  }
  const torsoStart=pos.length/3
  surface(fitted,'torso',undefined,village?24:36)
  const torsoEnd=pos.length/3
  if(rig&&(long||endY>550))weights.push((indices,blend)=>{
    for(let i=torsoStart;i<torsoEnd;i++){
      const y=pos[3*i+1],x=pos[3*i],z=pos[3*i+2]
      const upper=smooth(y,429,527)
      // The lower robe hangs from its own bone, with limited knee influence
      // where the cloth crosses the front of the moving legs.
      const knee=(1-upper)*smooth(y,62,236)*smooth(z,-30,52)*.45
      const right=smooth(x,-50,50)
      setWeights(i,[rig.torso,rig.drape,rig.legs[0].indices[0],rig.legs[1].indices[0]],
        [upper,1-upper-knee,knee*(1-right),knee*right],indices,blend)
    }
  })
  // Hidden pelvis joins the two upper legs even on characters with a short sash.
  if(!long){
    const crop=front-offset
    surface([[beltY+16,0,waist-5,mid-5,-2,crop,ly,12],[476,0,hip,73,-5,crop,ly+6,11],[501,0,hip+1,74,-4,crop,ly+8,12],
      [542,0,hip,69,-4,crop,ly+8,16],[558,0,hip*.82,44,-1,crop,ly+11,15],
      [570,0,0,0,0,crop,ly+12,0]],'plain')
  }


  function lowerBody(sign:number){
    const firstVertex=pos.length/3
    const ankle=female?62:child?69:73
    const legX=(y:number)=>sign*lerp(hip*.53,ankle,smooth(y,505,790))
    const rows:Ring[]=[]
    function section(y:number,r:number,d:number,z:number,t:number,radius:number){
      let u=offset*(.94+.06*smooth(y,550,789))
      if(t>330)radius=Math.min(radius,(roll||shorts||id===12)?4.5:style==='loose'?13:6.8)
      if(id===12){
        // Both shins use the uncovered black boot in the reference.
        rows.push([y,legX(y),r,d,z,126,clamp(t,379,397),3])
        return
      }
      if(id===15||id===16||id===23||id===34)radius=Math.min(radius,10)
      if(id===5&&t>355)radius=4.5
      if(roll&&t>355){u=31;radius=4}
      if(id===30&&t>=283){radius=5;u=30}
      if(id===24&&t>376)t=376
      if(id===2&&t<369)t=369
      if(id===27&&y<676){radius=9;t=clamp(t+32,269,297)}
      if(id===7&&t<379)t=379
      rows.push([y,legX(y),r,d,z,front+sign*u,t,radius,back-sign*u,t,-radius*.75])
    }
    const loose=style==='loose', shorts=style==='shorts', roll=style==='rolled'
    const split=style==='boots'||style==='wrap'||roll
    const ankleZ=-4
    if(!straight){
      const start=style==='plain'&&endY>900?950:Math.max(492,Math.min(722,endY-14))
      const knee=child?750:727
      const wide=loose?11:split?9:4
      const radius=clamp(offset*.49,10,17)
      const kneeR=loose?thigh-3:shorts?thigh+4:thigh-12+wide
      const cuff=shorts?675:roll?801:knee+33
      const ty=(y:number)=>lerp(ly,ky,clamp((y-start)/(cuff-start),0,1))
      if(start<900){
        for(const [y,w,d,z] of [[456,thigh*.75,59,-6],[505,thigh,72,-4],[560,thigh+4,71,0],
          [605,thigh+2,66,3],[652,thigh-1,61,5],[685,kneeR,56,7],
          [knee-8,kneeR-2,51,9],[knee+5,kneeR+2,53,7],[cuff-20,kneeR-4,50,4]]){
          if(y>=cuff-15||y<start-70)continue
          if(rows.length&&y<=rows.at(-1)![0])continue
          section(y,w,d,z,ty(y),radius)
        }
        section(cuff-10,kneeR,53,6,ky-3,radius)
        section(cuff,kneeR-2,51,5,ky,radius)
        const bottom=split?calf+2:loose?thigh-1:shorts?calf:calf+6
        section(cuff+5,bottom+1,bottom+6,4,ky+2,radius*.85)
        section(cuff+16,bottom+2,bottom+7,1,ky+6,radius*.84)
        if(roll)section(cuff+26,bottom,bottom+3,-1,ky+12,radius*.76)
        const shin=calf+(loose?16:style==='plain'?5:0)
        const sock=loose?shin+1:style==='plain'?32:style==='boots'?30:24
        for(const [y,r] of [[734,calf],[769,calf-1],[799,shin],[835,shin+1],[870,lerp(shin,sock,.4)],
          [916,sock+2],[932,sock+1],[945,sock],[954,25],[970,24]]){
          if(y<=rows.at(-1)![0])continue
          const v=lerp(ky,ay,smooth(y,cuff,942))
          section(y,r,r+5,ankleZ-4*gauss((y-815)/58),v,Math.min(r*.3,loose?17:12))
        }
        surface(rows,'leg')
      }
    }
    const shoeStart=pos.length/3
    // Distinct heel, instep, ball and toe box, including a small toe-out angle.
    const boot=shoe==='boot', sandal=shoe==='sandal', naked=shoe==='bare'
    const sole=shoe==='slipper'?0x4e4740:boot?0x211e1e:0x211d1b
    const leather:Record<number,number>={2:0xad8d58,4:0x56636a,5:0x26314a,8:0xc9ac74,9:0x243049,15:0x125362,16:0x25253b,21:0x6a4733,27:0x1e2a38}
    const upperColor=leather[id]??(boot?0x252126:0x2c2524)
    const fore=sign*ankle
    const matrix=new T.Matrix4().makeRotationY(sign*(female?.22:.3)).setPosition(fore,0,ankleZ)
    const footScale=child?1.04:female?.96:1
    matrix.scale(new T.Vector3(footScale,1,footScale))
    // Contact samples, mounted with the same toe-out angle as the feet.
    soles.push([-18,36,89].map(z=>new T.Vector3(0,naked&&z!==89?4:0,z).applyMatrix4(matrix)))
    if(straight||endY>900){
      solid([[490,0,thigh*.76,thigh,0],[582,0,thigh*.83,thigh,2],
        [728,0,calf,calf+7,5],[802,0,calf,calf+3,0],[888,0,28,30,0],
        [958,0,25,27,0],[975,0,23,25,0]],0x56473b,12,matrix)
    }
    solid([[928,0,21,23,0],[946,0,24,30,3],[958,0,27,47,14],[968,0,30,60,25],
      [976,0,32,70,33],[986,0,32,71,33],[995,0,29,67,33],[998,0,0,0,33]],
      boot?upperColor:skin,16,matrix)
    if(!naked){
      if(!sandal){
        const rim=boot?935:951
        solid([[rim,0,boot?29:25,boot?31:30,0],[rim+4,0,boot?30:27,boot?33:31,0],
          [957,0,29,40,5],[962,0,31,53,15],[966,0,32,66,28],[969,0,34,73,35],
          [975,0,35,78,39],[982,0,35,81,40],[991,0,35,80,39]],upperColor,18,matrix)
        solid([[rim-2,0,28,31,0],[rim+1,0,29,33,0],[rim+3,0,28,32,0]],sole,18,matrix)
      }
      solid([[sandal?988:985,0,34,80,39],[989,0,36,82,40],[995,0,35,81,39],[1000,0,32,75,36],[1000,0,0,0,36]],sandal?0x674b30:sole,18,matrix)
    }
    if(naked||sandal){
      for(let j=0;j<5;j++){
        const toe=sign*(-24+12*j), z=103-1.15*j*j, r=8-j*.67
        const h=sandal?991:1000
        solid([[h-21,toe,0,0,z-8],[h-16,toe,r,14,z],[h-8,toe,r,16,z+1],[h,toe,r*.7,10,z],[h,toe,0,0,z]],skin,7,matrix)
      }
      if(sandal)solid([[951,0,9,9,29],[957,0,26,17,40],[965,0,33,19,45],[990,0,37,17,49]],0x5d412c,12,matrix)
    }
    if(rig){
      const jointY=child?251:274
      const foot=new T.Vector3(fore,39,ankleZ)
      const limb=rig.limb('Leg',[
        new T.Vector3(legX(485),525,-5),new T.Vector3(legX(1000-jointY),jointY,23),foot,
      ],foot.clone(),new T.Vector3(0,-1,0))
      const end=pos.length/3
      weights.push((indices,blend)=>{
        for(let i=firstVertex;i<end;i++){
          const y=pos[3*i+1]
          const knee=smooth(y,jointY-35,jointY+35)
          const footWeight=i>=shoeStart&&y<96?1-smooth(y,45,85):0
          const hipWeight=smooth(y,494,559)
          setWeights(i,[...limb.indices,rig.torso],[
            knee*(1-hipWeight),(1-knee)*(1-footWeight),footWeight,hipWeight,
          ],indices,blend)
        }
      })
    }
  }
  lowerBody(-1)
  lowerBody(1)


  function armAndHand(sign:number){
    const left=sign<0
    const bent=[28,30,33,35].includes(id)||id===3&&!left
    const grip=village
      ? [1,5,6,12,23,27,30,33,35].includes(id)||(!left&&[3,7,10,13,29,31].includes(id))
      : left?[1,5,16,24,28,30,33,35].includes(id):[3,27,28,30,33,35].includes(id)
    const cut=id===11&&!left?'rolled':sleeve
    const bell=cut==='wide'||cut==='bell', sleeveless=cut==='bare'||cut==='guard'
    const covered=!sleeveless&&cut!=='short'&&cut!=='rolled'
    const extended=bell?17:0
    const eY=child?389:371, wY=child?523:514
    const eX=Math.max(shoulder+26,waist+53)+extended*.45
    const wX=Math.max(eX+12,hip+54)+extended*.8+(id===1&&left?18:0)
    const raisedX=id===33?25:id===30?31:id===3?90:id===28?78:85
    const raisedY=id===33?519:id===30?370:id===3?461:id===28?434:450
    const raisedZ=id===33?119:id===3?155:145
    const eZ=bent?18:-7
    const center=new T.Vector3(eX*sign,1000-eY,eZ)
    const target=new T.Vector3(sign*(bent?raisedX:wX),1000-(bent?raisedY:wY+43),bent?raisedZ:56)
    const axis=target.clone().sub(center).normalize()
    const wristPos=target.clone().addScaledVector(axis,-41)
    const rotation=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,-1,0),axis)
    const frame=new T.Matrix4().makeRotationFromQuaternion(rotation).setPosition(wristPos)
    const rows:Ring[]=[]
    const first=shoulderY-7
    const extra=sleeveless?0:cut==='short'?8:bell?10:7
    function armSection(y:number,x:number,r:number,d:number,z:number,sourceX:number,t:number,radius:number){
      // Single unobstructed sleeve supplies both sides except on the one-shoulder robe.
      const u=id===11&&!left?lerp(149,167,smooth(t,103,184)) : sourceX
      const mirror=id===11&&!left?sign:-sign
      const reach=(t-sy)/(ey-sy)
      const adjust=gauss((reach-.65)/.37)
      const loc=id===11&&!left?u:u+adjust*(sleeveless?3:2)+(id===1||id===17?1:0)
      const span=radius*(sleeveless?.72:.83)
      if(id===30){
        const cx=lerp(346,330,smooth(t,100,142))
        rows.push([y,sign*x,r,d,z,cx,clamp(t,109,201),-sign*3])
      }
      else if(id===32)rows.push([y,sign*x,r,d,z,loc-2,t,mirror*3.4])
      else if(id===16)rows.push([y,sign*x,r,d,z,loc,t,mirror*3.2])
      else if(id===34)rows.push([y,sign*x,r,d,z,t>182?lerp(41,33,smooth(t,182,220)):loc,t,mirror*3])
      else if(id===33&&t>155)rows.push([y,sign*x,r,d,z,42,Math.min(t,169),-sign*7])
      else if(id===35)rows.push([y,sign*x,r,d,z,335+(t<130?10:0),clamp(t,111,206),-sign*5])
      else rows.push([y,sign*x,r,d,z,loc,t,mirror*span])
    }
    for(const [l,x,r,d] of [[0,-12,5,7],[.046,-10,.58,.83],[.10,-5,.88,1.13],[.18,0,1.05,1.32],
      [.29,3,1.08,1.35],[.39,5,1.03,1.26],[.48,8,.97,1.2],[.58,11,1.01,1.23],
      [.68,14,1,1.19],[.79,18,.93,1.06],[.9,23,.82,.95],[1,26,.83,.92]]){
      const y=lerp(first,eY,l)
      const short=cut==='short'&&l>.68
      const coat=short?0:extra+(cut==='short'&&l===.68?5:0)
      const u=lerp(upper,elbow,smooth(l,.29,1))+3.5*(1-l)
      const t=lerp(sy+12,ey,l)
      const ruv=(sleeveless?5.25:7)+(l<.32?-3:0)
      armSection(y,lerp(shoulder+x,eX,l*l),!l?r:muscle*r+coat,!l?d:muscle*d+coat,lerp(0,eZ,l),u,t,ruv)
    }
    const pivot=rows.length-1
    for(const [l,base] of [[.07,.91],[.16,.98],[.25,1],[.39,.96],[.54,.88],[.7,.76],[.8,.7],[.87,.66],[.94,.61],[1,.62]]){
      const pt=center.clone().lerp(wristPos,l)
      const cuff=cut==='shirt'&&l>=.8
      const padding=bell?10+20*l:cut==='rolled'&&l<.39?9:cut==='guard'&&l>.25?5:covered?cuff?6:8:0
      const width=Math.max(muscle*base,18)+padding
      const u=lerp(elbow,wrist,l)
      armSection(1000-pt.y,Math.abs(pt.x),width,width+4*(1-l),pt.z,u,lerp(ey,wy-4,l),covered?8:5.7)
    }
    const end=rows.at(-1)!
    if(covered||cut==='guard')rows.push([end[0]+2,end[1],muscle*.56,muscle*.56,end[4],end[5],end[6],end[7]])
    const start=pos.length/3
    surface(rows,'arm')
    // Rotate each forearm section into the elbow-to-hand plane. This also
    // keeps sleeves open on figures holding objects in front of their chest.
    const pivotPoint=new T.Vector3(),local=new T.Vector3(),q=new T.Quaternion()
    for(let j=pivot-3;j<rows.length;j++){
      const [y,x,,,z]=rows[j]
      pivotPoint.set(x,1000-y,z)
      q.identity().slerp(rotation,smooth(j,pivot-4,pivot+3))
      for(let side=0;side<2;side++)for(let i=0;i<=limbSegments;i++){
        const k=3*(start+(side*rows.length+j)*(limbSegments+1)+i)
        local.fromArray(pos,k).sub(pivotPoint).applyQuaternion(q).add(pivotPoint).toArray(pos,k)
      }
    }
    const sz=child?.98:female?.89:1
    frame.scale(new T.Vector3(sz,sz,sz)).multiply(new T.Matrix4().makeTranslation(0,-1000,0))
    const handSkin=id===2&&left?0xaa781f:skin
    const hand=(rings:number[][])=>solid(rings,handSkin,10,frame)
    hand([[-10,0,17,16,0,.75],[0,0,19,18,0,.91],[12,0,20,21,0],[26,0,21,25,1],[41,0,18,25,2],
      [51,0,16,22,2,.9],[56,0,8,14,1,.78],[57,0,0,0,1,.73]])
    for(let finger=0;finger<4;finger++){
      const x=sign*(finger-1.5)*7.8,z=17-finger*10.5
      const length=[96,103,98,87][finger],r=[6.9,7,6.5,5.6][finger]
      const bend=sign*(grip?2:1)
      const last=grip?69:length
      hand([[39,x,r,7,z],[51,x+sign*2,r,6.8,z],[last*.58+16,x+sign*2,r*.95,6,z+1,.93],
        [last*.58+20,x-bend*2,r,6,z+2],[last-5,x-bend*8,r*.89,5.7,z+3,.93],
        [last-1,x-bend*12,r*.77,5,z+3],[last,x-bend*13,0,0,z+3,.88]].map(
          (row,j)=>grip?[ [39,49,55,61,63,58,54][j],row[1],...row.slice(2)]:row))
    }
    const reach=grip?15:29
    hand([[12,0,1,3,11],[22,-sign*9,10,11,16],[33,-sign*17,9,10,20],[44,-sign*reach,8,9,23],
      [53,-sign*(reach+3),7,8,23],[59,-sign*(reach+4),5,6,22],[61,-sign*(reach+4),0,0,21]])
    if(rig){
      const shoulderJoint=new T.Vector3(sign*(shoulder-5),1000-first-17,0)
      const limb=rig.limb('Arm',[shoulderJoint,center,wristPos],target,axis)
      const handStart=start+2*rows.length*(limbSegments+1), end=pos.length/3
      weights.push((indices,blend)=>{
        for(let i=start;i<handStart;i++){
          const row=Math.floor((i-start)/(limbSegments+1))%rows.length
          const forearm=smooth(row,pivot-1.7,pivot+1.7)
          const torso=1-smooth(row,0,3)
          setWeights(i,[limb.indices[0],limb.indices[1],rig.torso,0],
            [(1-forearm)*(1-torso),forearm,torso,0],indices,blend)
        }
        for(let i=handStart;i<end;i++)setWeights(i,[limb.indices[2],0,0,0],[1,0,0,0],indices,blend)
      })
    }
    return target
  }
  const left=armAndHand(-1), right=armAndHand(1)
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.setAttribute('chart',new T.Float32BufferAttribute(seam,4))
  geometry.setAttribute('dye',new T.Float32BufferAttribute(color,3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  const normals=geometry.getAttribute('normal')
  const one=new T.Vector3(),two=new T.Vector3()
  for(let j=0;j<seams.length;j+=2){
    const a=seams[j], b=seams[j+1]
    one.fromBufferAttribute(normals,a).add(two.fromBufferAttribute(normals,b)).normalize()
    for(const k of [a,b])normals.setXYZ(k,one.x,one.y,one.z)
  }
  const mat=new T.MeshStandardNodeMaterial({roughness:.9})
  const chart=attribute<'vec4'>('chart','vec4'), dye=attribute<'vec3'>('dye','vec3')
  const tex=mix(texture(map).rgb,texture(map,chart.xy).rgb,chart.z)
  mat.colorNode=mix(dye,tex.mul(dye),chart.w)
  if(rig){
    const count=pos.length/3
    const indices=new Uint16Array(count*4), blend=new Float32Array(count*4)
    for(let i=0;i<count;i++)blend[i*4]=1
    for(const fill of weights)fill(indices,blend)
    geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4))
    geometry.setAttribute('skinWeight',new T.Float32BufferAttribute(blend,4))
    root.add(rig.attach(geometry,mat))
  }else root.add(new T.Mesh(geometry,mat))
  return {body:root,left,right,soles,rig}
}

function setWeights(vertex:number,bones:number[],weights:number[],indices:Uint16Array,blend:Float32Array){
  indices.set(bones,vertex*4)
  blend.set(weights,vertex*4)
}

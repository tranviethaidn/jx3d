import {Batch,random,tint,type P} from './geometry'
import * as T from 'three/webgpu'

export function table(b:Batch,x:number,z:number,w:number,d:number,y=.82){
  for(const s of [-1,1])for(const t of [-1,1]){
    b.box(x+s*(w/2-.10),y/2-.035,z+t*(d/2-.09),.07,y-.07,.075,0x685037,'wood')
    b.box(x+s*(w/2-.09),.25,z,.045,.055,d-.1,0x5b4530,'wood')
    b.box(x,.25,z+t*(d/2-.08),w-.12,.045,.04,0x5e4933,'wood')
  }
  for(let j=0;j<5;j++)b.box(x,y,z+(j-2)*d/5,w,.075,d/5-.007,tint(0x92744d,.92+j*.026),'wood')
  b.box(x,y-.08,z-d/2+.06,w-.10,.125,.052,0x785936,'wood')
  b.box(x,y-.08,z+d/2-.06,w-.10,.125,.052,0x785936,'wood')
}
export function vessel(b:Batch,x:number,y:number,z:number,r:number,h:number,c=0x6c5138,mat='pottery',basket=false){
  const profile=[new T.Vector2(0,0),new T.Vector2(r*.61,0),new T.Vector2(r*.9,h*.12),
    new T.Vector2(r,h*.45),new T.Vector2(r*.93,h*.70),new T.Vector2(r*.66,h*.88),
    new T.Vector2(r*.65,h),new T.Vector2(r*.53,h),new T.Vector2(r*.52,h*.91),
    new T.Vector2(r*.76,h*.65),new T.Vector2(r*.72,h*.15),new T.Vector2(0,h*.11)]
  const geo=new T.LatheGeometry(profile,18)
  b.add(geo,[x,y,z],[1,1,1],c,mat);geo.dispose()
  if(basket){
    for(let j=0;j<11;j++){
      const hh=h*(j+.5)/11,rr=r*(.65+.34*Math.sin((hh/h)*Math.PI))
      const t=new T.TorusGeometry(rr,.008,3,24)
      b.add(t,[x,y+hh,z],[1,1,1],j%2?0x9a7548:0x654a2d,'wood',new T.Quaternion().setFromEuler(new T.Euler(Math.PI/2,0,0)))
      t.dispose()
    }
  }
}
export function shelf(b:Batch,x:number,z:number,w:number=1.72){
  for(const a of [-1,1]){
    b.box(x+a*(w/2-.04),1.12,z,.075,2.24,.55,0x54422e,'wood')
    b.box(x+a*(w/2-.04),1.12,z+.34,.065,2.24,.07,0x655036,'wood')
  }
  for(let j=0;j<5;j++){
    const y=.14+j*.45
    b.box(x,y,z+.03,w,.047,.69,0x967347,'wood')
    b.box(x,y-.07,z+.36,w,.09,.042,0x6d4f30,'wood')
    for(let k=0;k<3;k++){
      const xx=x+(k-1)*w*.29
      if(j===1&&k===1){
        for(let i=0;i<4;i++)b.box(xx,y+.05+i*.046,z+.15,.32,.043,.22,[0xa69576,0x7a6652,0xb5a37e,0x65523a][i],'cloth')
      }else vessel(b,xx,y+.027,z+.12,.07+((j+k)%3)*.025,.13+((j+k)%3)*.06,[0xa58f6d,0x64533c,0x80917d,0xb29c7d][(j+k)%4])
    }
  }
  b.box(x,1.14,z-.315,w,2.28,.05,0x403424,'wood')
}
function lantern(b:Batch,x:number,y:number,z:number){
  b.beam([x,y+.40,z],[x,y+.15,z],.011,0x3b3021,'wood',6)
  for(const s of [-1,1])b.box(x,y+s*.2,z,.25,.04,.22,0x63492d,'wood')
  b.box(x,y,z,.205,.36,.185,0xf3cf83,'glow')
  for(const s of [-1,1])for(const t of [-1,1])b.box(x+s*.105,y,z+t*.095,.012,.38,.012,0x5c4428,'wood')
}
export function furnishings(b:Batch){
  const r=random(5029)
  // Clay workshop in the main bar of the L, extending out into the forecourt.
  shelf(b,7.65,3.70,2.06)
  shelf(b,10.18,3.72,2.27)
  shelf(b,13.14,3.58,2.10)
  shelf(b,14.04,4.42,1.48)
  table(b,8.34,5.27,2.23,.94)
  table(b,10.3,7.29,2.45,1.04,.78)
  table(b,12.67,5.21,1.5,.81)
  table(b,7.28,6.02,1.36,.7,.75)
  table(b,10.39,8.47,.49,.36,.40)
  table(b,8.61,8.42,.52,.36,.42)
  for(let i=0;i<15;i++){
    const x=9.30+r()*2.03,z=6.94+r()*.76
    vessel(b,x,.822,z,.047+r()*.055,.055+r()*.081,[0xbeb29a,0x637060,0x9c8261,0x746451][i%4])
  }
  for(let i=0;i<7;i++)vessel(b,7.52+r()*1.57,.861,5.01+r()*.53,.059+r()*.051,.09+r()*.12)
  const torus=new T.TorusGeometry(.24,.025,5,32)
  b.add(torus,[7.22,.055,6.82],[1,1,1],0xaa7c3b,'wood',new T.Quaternion().setFromEuler(new T.Euler(Math.PI/2,0,0)))
  torus.dispose()
  // Timber drawers, crates and folded bundles below the shelves.
  for(const [x,z] of [[6.87,1.6],[11.83,3.58],[13.7,1.7]]){
    for(let i=0;i<6;i++)b.box(x+(i-2.5)*.115,.30,z,.108,.6,.57,tint(0x8c6d42,.85+r()*.3),'wood')
    for(const y of [.09,.48]){
      b.box(x,y,z+.30,.77,.07,.035,0x51402b,'wood')
      b.box(x,y,z-.30,.77,.07,.035,0x51402b,'wood')
    }
  }
  // Fabric rack in the outer bay, with two rails and softly folded cloth strips.
  for(const x of [13.12,14.64]){
    b.beam([x,.02,6.93],[x-.08,1.95,6.61],.031,0x796342)
    b.beam([x,.02,6.28],[x-.08,1.95,6.61],.031,0x796342)
  }
  for(const y of [1.20,1.88]){
    b.beam([12.89,y,6.61],[14.75,y,6.61],.028,0x8a7047)
    for(let i=0;i<6;i++){
      const x=13.02+i*.265,len=.61+r()*.25
      const c=[0x987065,0xc5b7a0,0x5e737d,0x9d4f47,0xc6a980,0x927888][i]
      for(let j=0;j<6;j++){
        const xx=x+j*.038,zz=6.63+Math.sin(j*1.1)*.018
        b.quad([xx,y,zz],[xx+.038,y,6.63+Math.sin((j+1)*1.1)*.018],[xx+.052,y-len,zz+.08],[xx+.005,y-len,zz+.08],c,'cloth')
      }
    }
  }
  for(const [x,z,radius,h,c] of [[6.78,7.20,.23,.58,0x80663f],[6.49,6.65,.24,.45,0x675e43],
    [14.82,7.11,.32,.42,0x8c6f44],[13.27,8.15,.26,.41,0x8c7449],[14.88,4.96,.30,.62,0x6f5940],
    [6.89,2.81,.19,.42,0x8f7655],[2.05,10.15,.22,.47,0x79684d],[2.55,10.2,.16,.34,0x665d48]]){
    vessel(b,x,.015,z,radius,h,c,'pottery',true)
  }
  for(const x of [7.22,10.05,13.61])lantern(b,x,2.05,5.70)
  lantern(b,6.50,2.0,3.77)
  // Left wing contains the living room, storage and a small cooking corner.
  const plank=0x9d835b
  for(let i=0;i<10;i++)b.box(1.7+(i-4.5)*.15,.39,5.30,.143,.14,2.05,plank,'wood')
  for(const x of [.95,2.46])for(const z of [4.39,6.21])b.box(x,.20,z,.09,.40,.09,0x56432b,'wood')
  b.box(1.71,.50,5.2,1.44,.13,1.68,0xc5b998,'cloth')
  b.box(1.71,.60,4.62,1.15,.08,.32,0xd3c9ae,'cloth')
  b.box(1.71,.59,5.78,1.44,.075,.57,0x657465,'cloth')
  b.box(3.79,.36,.75,1.55,.69,.83,0x796346,'wood')
  for(const a of [-1,1])b.box(3.79+a*.31,.36,1.184,.058,.08,.03,0x3d3323,'wood')
  table(b,4.36,7.72,1.13,.64,.69)
  shelf(b,.47,8.64,1.02)
  b.box(1.08,.43,1.19,1.11,.86,.92,0x7c776b,'stone')
  b.box(1.08,.84,1.19,1.23,.08,.98,0x464a43,'stone')
  vessel(b,1.16,.90,1.19,.25,.25,0x3f4540)
  b.box(1.08,.34,1.665,.38,.39,.035,0x252722,'dark')
  for(const x of [3.28,4.52])lantern(b,x,2.14,7.01)
  // Small objects keep the interior credible in the roof-off view.
  vessel(b,4.31,.735,7.71,.10,.16,0xb3a887)
  for(let i=0;i<5;i++)b.box(4.66,.76+i*.037,7.68,.27,.035,.23,[0x91775a,0xbbb08c,0x7c6954][i%3],'cloth')
}

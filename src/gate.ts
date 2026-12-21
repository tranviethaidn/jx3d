import type { Scene } from 'three/webgpu'
import { Masonry, rng, shade, type Point, type Tint } from './masonry'
import { blossom, drum, facade, lintelRelief } from './paifang-relief'
import { roofChannels } from './runoff'

// Centre spacings 2.4 / 3.8 / 2.4 m. The landing measures 10.4 × 3.6 m,
// excluding the two flights of steps. Heights use the same datum as the plaza.
const mid=3.025, Z=12.72, deck=.54
export const piers = [mid-4.3,mid-1.9,mid+1.9,mid+4.3]
const light=0xbdad91, ash=0x827866, recess=0x514638, limestone=0x9e9380

export function gate(scene:Scene) {
  const m=new Masonry(), random=rng(907)
  const stone=()=>shade(limestone,.79+random()*.245)
  const course=(x:number,y:number,z:number,w:number,h:number,d:number,color:Tint=stone(),e=.02)=>
    m.slab(x,y,z,w,h,d,color,Math.min(e,h*.28),e*1.42)

  // Broken traces of moss collect on the ledges and in damp stair joints.
  function moss(x:number,y:number,z:number,w:number,d:number,count:number) {
    for(let i=0;i<count;i++){
      const r=.045+random()*.126, a=random()*6.283, s=random()
      m.stone(x+w*s*Math.cos(a),y,z+d*s*Math.sin(a),r,.011+.024*random(),r*.73,
        shade(0x777c2e,.54+random()*.88),false,random()*.44)
    }
  }

  const left=mid-5.2, right=mid+5.2
  m.box(mid,.175,12.46,10.39,.594,3.594,ash)
  for(let row=0;row<6;row++){
    const count=row%2?13:12
    for(let j=0;j<count;j++){
      const w=10.4/count
      course(left+(j+.5)*w,deck-.043,10.66+(row+.5)*.6,w-.008,.086,.594,stone(),.012)
    }
  }
  const kerbs=[left+.2,piers[1],piers[2],right-.2]
  for(let i=0;i<4;i++){
    const y=deck-i*.155, rear=(i+1)*deck/4
    for(let k=0;k<8;k++)course(left+(k+.5)*1.3,rear/2-.05,9.56+(i+.5)*.275,1.296,rear+.1,.275)
    for(let bay=0;bay<3;bay++){
      const x=kerbs[bay]+.175, n=bay===1?3:2, w=(kerbs[bay+1]-x-.175)/n
      for(let j=0;j<n;j++){
        const center=x+(j+.5)*w, z=14.26+(i+.5)*.35
        course(center,y-.143,z,w-.007,.286,.353,stone(),.016)
        m.box(center,y-.042,z+.173,w-.014,.037,.035,ash)
      }
      if(random()<.63)moss(x+.05,y,14.33+i*.35,.19,.063,7)
    }
  }
  for(const x of kerbs){
    const slope=Math.atan2(.62,1.4)
    m.box(x,.184,14.96,.4,.227,1.54,limestone,slope)
    for(const sign of [-1,1])m.box(x+.165*sign,.299,14.996,.049,.046,1.536,light,slope)
  }

  for(const [i,x] of piers.entries()){
    const peak=i===0||i===3?6.38:7.72
    for(const [y,w,h,d] of [[.095,1.08,.19,2.40],[.278,.936,.176,2.25],
      [.412,1.02,.092,2.33],[.526,.87,.136,2.18],[.605,.76,.046,2.04]]){
      course(x,deck+y,Z,w*.85,h,d*.90)
    }
    course(x,(peak+.28)/2,Z,.45,peak-1.88,.45,stone(),.024)
    for(const side of [-1,1]){
      const foot=Z+side*.58
      course(x,1.226,foot,.443,.15,.625)
      // A solid sloped core carries the three projecting drum scrolls.
      m.box(x,1.723,Z+.342*side,.338,1.14,.278,ash)
      m.beam([x,1.21,Z+.704*side],[x,2.312,Z+.261*side],.335,.291,limestone)
      for(const [y,offset,r] of [[1.418,.718,.165],[1.812,.595,.246],[2.192,.408,.177]])
        drum(m,x,y,Z+side*offset,r,side)
      moss(x+.264*side,1.135,foot,.095,.36,22)
      moss(x-.17*side,.73,Z+1.032*side,.212,.054,18)
      moss(x+.432*side,deck,Z+.962*side,.15,.23,23)
    }
    // Square shaft, neck rings, cut cap and a faceted stone lotus bud.
    course(x,peak-.808,Z,.492,.092,.492,ash)
    course(x,peak-.72,Z,.422,.103,.422)
    course(x,peak-.628,Z,.535,.092,.535,light)
    course(x,peak-.427,Z,.475,.331,.475,stone(),.033)
    course(x,peak-.26,Z,.434,.073,.434)
    m.stone(x,peak-.175,Z,.312,.255,.312,light,true)
    m.stone(x,peak-.095,Z,.174,.215,.174,limestone)
  }

  function register(cx:number,y:number,w:number,h:number,dragons:boolean) {
    m.box(cx,y,Z,w,h,.394,ash)
    for(const side of [-1,1]){
      const face=facade(cx,y,Z+.206*side,side)
      m.box(...face(0,0,-.009),w-.074,h-.048,.018,0x80745e)
      for(const sign of [-1,1]){
        const u=sign*(w*.5-.067), v=sign*(h*.5-.031)
        m.box(...face(u,0,.013),.112,h,.107,limestone)
        m.box(...face(0,v,.01),w,.062,.104,light)
        m.box(...face(u-.066*sign,0,.017),.025,h-.086,.047,ash)
        m.box(...face(0,v-.052*sign,.003),w-.251,.022,.036,ash)
      }
      lintelRelief(m,face,w-.326,h-.167,dragons)
    }
  }

  function roof(cx:number,span:number,y:number,main:boolean) {
    // Tile courses follow a concave profile. The verge rises towards the eave
    // corners, where the caps continue into small turned stone finials.
    const width=span+.49, depth=main?.82:.73, rise=main?.54:.46
    const n=Math.round(width/.154), bays=main?5:3
    const p=(u:number,t:number,side:number,lift=0):Point=>[
      cx+u*(width*.5+.06*t),
      y+rise*(1-t)*(1-.36*t)+.145*Math.pow(u,6)*(.47+t)+lift,
      Z+depth*t*side]
    m.box(cx,y-.204,Z,span,.412,.52,recess)
    course(cx,y-.052,Z,span+.18,.15,.774,ash)
    for(const side of [-1,1]){
      roofChannels(scene,n,(i,t)=>{
        const u=2*i/n-1
        if(Math.abs(u*width)>span-.46)return
        return p(u,t,side,.022)
      },false,()=>deck)
      for(let j=0;j<=bays;j++){
        const x=cx+(j/bays-.5)*span
        for(let k=0;k<3;k++){
          const h=y-.403+k*.117,z=Z+side*(.341+k*.122)
          m.box(x,h,z,.155,.126,.236,ash)
          m.box(x,h+.072,z+.036*side,.256+k*.079,.079,.19,stone())
          for(const s of [-1,1])m.box(x+s*(.102+k*.034),h+.12,z+.046*side,.078,.083,.118,limestone)
        }
      }
      for(let j=0;j<n;j++){
        const u=2*j/n-1,v=2*(j+1)/n-1
        for(let i=0;i<4;i++){
          const a=i/4,b=(i+1)/4
          const c=shade(0x736d61,.53+random()*.32)
          const l=side>0?u:v,r=side>0?v:u
          m.quad(p(l,a,side),p(l,b,side),p(r,b,side),p(r,a,side),c)
          // Underside of the stone eaves is visible when orbiting the gate.
          m.quad(p(r,a,side,-.095),p(r,b,side,-.095),p(l,b,side,-.095),p(l,a,side,-.095),recess)
          if(j)m.beam(p(u,a,side,.017),p(u,b,side,.017),.066,.068,shade(0x867d6c,.74+random()*.37),1)
          if(i)m.beam(p(l,a,side,.009),p(r,a,side,.009),.022,.021,ash)
        }
        if(j){
          const [x,h,z]=p(u,1,side,.011)
          m.beam([x,h,z],[x,h,z+side*.064],.083,.083,limestone,2)
          m.beam([x,h,z+.058*side],[x,h,z+.073*side],.058,.058,ash,1)
        }
        m.beam(p(u,1,side,-.061),p(v,1,side,-.061),.11,.082,limestone)
        if(j%2)m.beam(p(u,.24,side,-.246),p(u,.94,side,-.149),.103,.11,ash)
      }
      for(const sign of [-1,1]){
        for(let i=0;i<5;i++){
          const a=i/5,b=(i+1)/5
          m.beam(p(sign,a,side),p(sign,b,side),.124,.16,limestone,2)
        }
        const [x,h,z]=p(sign,1,side,.014)
        m.beam([x,h,z],[x+sign*.118,h+.138,z+.031*side],.109,.115,light,2)
        m.stone(x+.115*sign,h+.134,z+.03*side,.106,.112,.135,limestone)
      }
    }

    const ridge=y+rise
    course(cx,ridge+.033,Z,width+.09,.144,.272,stone())
    for(const s of [-1,1]){
      const x=cx+s*(width*.5+.012)
      m.beam([x,ridge+.006,Z],[x+s*.107,ridge+.175,Z],.149,.184,light,2)
      m.stone(x+.085*s,ridge+.196,Z,.158,.164,.193,ash,true)
    }
    // Open diamond tracery between the pillars and a central lotus crest.
    const clear=span-.422, lattice=main?.214:.174, count=main?10:7
    const bottom=ridge+.106, top=bottom+lattice
    for(const h of [bottom,top])course(cx,h,Z,clear,.066,.166,limestone,.009)
    for(let i=0;i<count;i++){
      const x=cx-clear/2+i*clear/count
      for(const s of [-1,1])m.beam([x,s>0?bottom:top,Z],[x+clear/count,s>0?top:bottom,Z],.047,.08,ash)
    }
    const radius=main?.262:.128, center=top+(main?.093:-.061)
    m.beam([cx,center,Z-.108],[cx,center,Z+.108],2*radius,2*radius,ash,5)
    for(const side of [-1,1]){
      blossom(m,facade(cx,center,Z+.108*side,side),radius*.95)
      if(main){
        const x=cx+side*.423
        m.beam([cx,top+.178,Z],[x,top+.016,Z],.107,.133,limestone,2)
        m.stone(x,top+.097,Z,.148,.174,.166,light,true)
        m.stone(cx+.116*side,center+.185,Z,.162,.188,.141,limestone,true)
      }
    }
    if(main)m.stone(cx,center+.245,Z,.15,.279,.173,light,true)
  }

  for(let j=0;j<3;j++){
    const cx=(piers[j+1]+piers[j])/2, span=piers[j+1]-piers[j], w=span-.431
    const main=j===1, y=main?5.991:5.081, h=main?.594:.469
    const head=y-.533, divider=head-h-.144, sill=divider-h-.144
    for(const v of [sill,divider,head])course(cx,v,Z,w+.04,.144,.474)
    register(cx,(head+divider)/2,w,h,true)
    register(cx,(divider+sill)/2,w,h,false)
    for(const sign of [-1,1]){
      const end=cx+sign*(w/2-.084)
      m.beam([end,sill-.341,Z],[end-.356*sign,sill-.075,Z],.123,.343,ash)
      m.box(end,sill-.167,Z,.193,.31,.421,limestone)
      m.stone(end-.234*sign,sill-.166,Z,.276,.223,.412,stone(),true)
    }
    roof(cx,span,y,main)
  }
  m.build(scene,'Paifang · limestone tracery',true,.82)
}

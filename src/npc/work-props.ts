import * as T from 'three/webgpu'
import { Masonry } from '../masonry'
import type { ToolKind } from './choreography'

const wood=0x725032, oak=0x412c1f, rope=0xad8c53, linen=0xcbb99d, iron=0x414749
const green=0x46653a, clay=0x84543a
function box(m:Masonry,x:number,y:number,z:number,w:number,h:number,d:number,color:number){
  m.box(x,y,z,w,h,d,color)
}
function rod(m:Masonry,a:[number,number,number],b:[number,number,number],r:number,c:number){
  m.beam(a,b,r*2,r*2,c,3)
}
function bowl(m:Masonry,x:number,y:number,z:number,r:number,c:number){
  for(let i=0;i<14;i++){
    const a=i*Math.PI/7,b=(i+1)*Math.PI/7
    const u=(angle:number,w:number,h:number):[number,number,number]=>[x+Math.sin(angle)*w,y+h,z+Math.cos(angle)*w]
    m.quad(u(a,r*.74,0),u(a,r,r*.52),u(b,r,r*.52),u(b,r*.74,0),c)
    m.quad(u(b,r-5,r*.48),u(b,r*.71,5),u(a,r*.71,5),u(a,r-5,r*.48),0x483423)
    m.quad(u(a,r,r*.52),u(a,r-5,r*.48),u(b,r-5,r*.48),u(b,r,r*.52),0xb1976b)
  }
  m.stone(x,y+4,z,r*1.5,12,r*1.5,0x53492f,false)
}
function hoop(m:Masonry,x:number,y:number,z:number,r:number,c:number,thick=7){
  for(let i=0;i<24;i++){
    const a=i*Math.PI/12,b=(i+1)*Math.PI/12
    rod(m,[x+r*Math.sin(a),y+r*Math.cos(a),z],[x+r*Math.sin(b),y+r*Math.cos(b),z],thick,c)
  }
}
// Only items that travel with a character belong to this layer.
// In particular, no furniture is placed in the street or on the plaza.
export function makeWorkProps(kind:ToolKind|undefined){
  if(!kind)return
  const group=new T.Group(), m=new Masonry()
  group.name=kind
  let gripWidth=0
  const socketAxis=new T.Vector3(1,0,0)
  switch(kind){
    case 'hammer':
      rod(m,[0,-52,0],[0,140,0],10,wood)
      box(m,0,137,19,55,50,101,iron)
      box(m,0,137,69,61,55,14,0x656563)
      break
    case 'fan':
      rod(m,[0,-49,0],[0,167,0],6,oak)
      hoop(m,0,119,0,74,wood,4)
      for(let i=0;i<18;i++){
        const a=i*Math.PI/9,b=(i+1)*Math.PI/9
        m.quad([0,119,-2],[Math.sin(a)*73,119+Math.cos(a)*73,-2],
          [Math.sin(a)*73,119+Math.cos(a)*73,2],[0,119,2],linen)
        m.quad([0,119,0],[Math.sin(b)*72,119+Math.cos(b)*72,0],[Math.sin(a)*72,119+Math.cos(a)*72,0],[Math.sin(a)*3,119+Math.cos(a)*3,0],i%6?linen:0xc8bd9c)
      }
      break
    case 'flask':
      m.stone(0,-43,0,68,83,68,clay,false)
      rod(m,[0,-14,0],[0,37,0],14,clay)
      rod(m,[0,31,0],[0,38,0],17,rope)
      break
    case 'pouch':
      m.stone(0,-58,0,93,111,76,0x965932,false)
      rod(m,[0,-21,0],[0,10,0],14,rope)
      rod(m,[-19,-5,1],[19,-5,1],4,oak)
      break
    case 'greens':
      for(let i=-2;i<=2;i++){
        rod(m,[0,-40,0],[13*i,51,i%2*11],3,0xb3c75d)
        m.stone(13*i,51-6*Math.abs(i),i%2*11,28,59,24,i%2?green:0x72a145,false,i*.46)
      }
      break
    case 'rope':
      gripWidth=137
      for(let i=0;i<4;i++)hoop(m,0,-34+i*4,3,i*3+34,rope,3.4)
      rod(m,[-68,0,0],[68,0,0],4.4,rope)
      break
    case 'flower':
      rod(m,[0,-38,0],[3,39,0],2.8,green)
      for(let i=0;i<5;i++)m.stone(Math.cos(i*1.257)*11,39+Math.sin(i*1.257)*11,0,17,15,8,0xe2bd52,false)
      break
    case 'fish': case 'sieve':
      gripWidth=160
      bowl(m,0,-28,22,96,wood)
      for(let i=-3;i<=3;i++){
        box(m,i*19,-20,22,8,4,146-Math.abs(i)*17,rope)
        box(m,0,-19,22+i*19,146-Math.abs(i)*17,4,8,linen)
      }
      if(kind==='fish'){
        for(const x of [-33,19]){
          m.stone(x,3,10,39,27,118,0x75918d,false)
          m.stone(x,12,49,32,17,32,0x4a5653,false)
          m.stone(x+3,5,-46,43,9,31,0x798473,false)
        }
      }
      break
    case 'book':
      gripWidth=128
      box(m,0,-9,18,160,18,130,oak)
      box(m,0,2,18,147,8,118,0xd3be90)
      box(m,0,8,18,5,8,110,0x746145)
      for(let i=-3;i<=3;i++)box(m,i*16,7,24,1.7,1,70,0x75644a)
      break
  }
  const mesh=m.build(group,'NPC tool '+kind,true,.91)
  if(kind==='fan')mesh.material.side=T.DoubleSide
  mesh.layers.enable(1)
  return {group,gripWidth,socketAxis,kind}
}

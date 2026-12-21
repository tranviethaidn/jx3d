import * as T from 'three/webgpu'
import {Batch,random,tint,type P,type Palette} from './geometry'

type V=[number,number]
const EAVE=2.7,RIDGE=4.4,CENTER=3.1,OVER=.52
const slope=(RIDGE-EAVE)/CENTER
function height(distance:number){return RIDGE-slope*distance+.055*Math.pow(distance/(CENTER+OVER),8)}
function clip(poly:V[],distance:(p:V)=>number){
  const out:V[]=[]
  for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length],da=distance(a),db=distance(b)
    if(da>=-1e-7)out.push(a)
    if((da<0)!==(db<0)){const t=da/(da-db);out.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])])}
  }
  return out
}
export type RecordChannels = (owner:T.Group,count:number,sample:(col:number,t:number)=>P|undefined)=>void
export function roof(parent:T.Group,palette:Palette,record?:RecordChannels){
  const b=new Batch(parent,palette),r=random(1171)
  const tiles=[0x6c6a60,0x777468,0x555b58,0x7d7a6e,0x686d69,0x5c625f,0x838273]
  const moss=[0x8e8c48,0xa09b59,0x767e42,0xb1a266]
  // Four continuous roof planes intersect along the two diagonal valleys.
  // Individual tiles are clipped to the same half-planes, so no roofs overlap.
  function field(axis:'x'|'z',side:number,minU:number,maxU:number,maxV:number,regions:((p:V)=>number)[][]){
    const width=.183,length=.29
    const n=Math.ceil((maxU-minU)/width),rows=Math.ceil(maxV/length)
    const du=(maxU-minU)/n,dv=maxV/rows
    const position=([u,v]:V,h=0):P=>axis==='x'?[u,height(v)+h,CENTER+side*v]:[CENTER+side*v,height(v)+h,u]
    record?.(parent,n,(col,t)=>{
      const u=minU+col*du
      if(regions.some(rules=>rules.every(test=>test([u,maxV])>=0)))return position([u,t*maxV],.027)
    })
    for(let col=0;col<n;col++)for(let row=0;row<rows;row++){
      const u=minU+col*du,v=row*dv
      const tile=tint(tiles[Math.floor(r()*tiles.length)],.88+r()*.20)
      const lip=.016+r()*.014
      const corners:V[]=[[u+.003,v-.005],[u+du-.003,v-.005],[u+du-.003,v+dv+.012],[u+.003,v+dv+.012]]
      for(const rules of regions){
        const cut=(poly:V[])=>rules.reduce((p,f)=>clip(p,f),poly)
        const shape=cut(corners)
        if(shape.length<3)continue
        // Slightly concave pans and convex cover tiles remain readable at orbit scale.
        for(let k=0;k<3;k++){
          const lo=u+du*k/3,hi=u+du*(k+1)/3
          const patch=clip(clip(shape,p=>p[0]-lo),p=>hi-p[0])
          if(patch.length<3)continue
          b.polygon(patch.map(p=>position(p,lip-.016*Math.sin(Math.PI*(p[0]-u)/du))),tile,'tile')
        }
        const edge=clip(shape,p=>p[1]-(v+dv-.014))
        if(edge.length>=3)b.polygon(edge.map(p=>position(p,lip+.013)),tint(tile,.75),'tile')
        for(let j=0;j<4;j++){
          const a=j*Math.PI/4,aa=(j+1)*Math.PI/4
          const lo=u+.023*Math.cos(a),hi=u+.023*Math.cos(aa)
          const sheet:V[]=[[lo,v-.005],[lo,v+dv+.015],[hi,v+dv+.015],[hi,v-.005]]
          const cover=cut(sheet)
          if(cover.length<3)continue
          b.polygon(cover.map(p=>{
            const f=(p[0]-lo)/((hi-lo)||1)
            return position(p,lip+.023+(.025*Math.sin(a)*(1-f)+.025*Math.sin(aa)*f))
          }),tint(tile,1.17),'tile')
        }
        if(r()<.19){
          const m:V[]=[[u+.04,v+.04],[u+.07,v+.03],[u+.12,v+.06],[u+.11,v+.14],[u+.055,v+.17]]
          const patch=cut(m)
          if(patch.length>=3)b.polygon(patch.map(p=>position(p,lip+.035)),moss[Math.floor(r()*moss.length)],'tile')
        }
      }
    }
  }
  const half=CENTER+OVER
  field('x',-1,-OVER,15.2+OVER,half,[[]])
  // Main front roof survives on both sides of the projecting wing.
  field('x',1,-OVER,15.2+OVER,half,[[p=>CENTER-p[1]-p[0]],[p=>p[0]-CENTER-p[1]]])
  field('z',-1,CENTER,9.8+OVER,half,[[p=>p[0]-CENTER-p[1]]])
  field('z',1,CENTER,9.8+OVER,half,[[p=>p[0]-CENTER-p[1]]])

  // Dark tile bed and rafter feet at all exposed eaves.
  const eaveHeight=height(half)
  b.box(7.6,eaveHeight-.07,-OVER,16.24,.13,.12,0x574c3d,'wood')
  b.box(10.96,eaveHeight-.07,6.2+OVER,9.53,.13,.13,0x564b3b,'wood')
  b.box(-OVER,eaveHeight-.07,6.2, .12,.13,8.24,0x554c3e,'wood')
  b.box(6.2+OVER,eaveHeight-.07,8.27,.13,.13,4.10,0x574c3d,'wood')
  for(let x=-.35;x<15.55;x+=.205){
    b.beam([x,2.62,.28],[x,eaveHeight-.12,-.57],.035,0x8b7352)
    if(x>6.7)b.beam([x,2.62,5.91],[x,eaveHeight-.12,6.78],.035,0x8b7352)
  }
  for(let z=3.52;z<10.32;z+=.203){
    if(z>6.75)b.beam([5.87,2.62,z],[6.78,eaveHeight-.12,z],.035,0x8b7352)
    b.beam([.29,2.62,z],[-.57,eaveHeight-.12,z],.035,0x8b7352)
  }
  function ridge(a:P,c:P){
    const length=new T.Vector3(...a).distanceTo(new T.Vector3(...c))
    const n=Math.ceil(length/.29)
    for(let i=0;i<n;i++){
      const lerp=(f:number):P=>[a[0]+(c[0]-a[0])*f,a[1]+(c[1]-a[1])*f+.027*Math.pow(Math.abs(f-.5)*2,8),a[2]+(c[2]-a[2])*f]
      b.beam(lerp(i/n),lerp((i+1)/n),.089,tint(0x999487,.86+r()*.24),'tile',10)
      b.beam(lerp(i/n),lerp((i+.055)/n),.096,0xaaa08d,'tile',10)
    }
  }
  ridge([-.52,4.46,3.1],[15.72,4.46,3.1])
  ridge([3.1,4.46,3.1],[3.1,4.46,10.32])
  // Stone-grey verge tiles follow the genuine gables, with a modest tip lift.
  for(const x of [-OVER,15.2+OVER])for(const s of [-1,1]){
    for(let k=0;k<16;k++){
      const a=k/16*half,bb=(k+1)/16*half
      b.beam([x,height(a)+.04,CENTER+s*a],[x,height(bb)+.04,CENTER+s*bb],.058,0x949080,'tile',8)
    }
  }
  for(const s of [-1,1])for(let k=0;k<16;k++){
    const a=k/16*half,c=(k+1)/16*half
    b.beam([CENTER+s*a,height(a)+.04,10.32],[CENTER+s*c,height(c)+.04,10.32],.06,0x949080,'tile',8)
  }
  // Valleys collect darker mineral staining and terminate without ornamental fins.
  for(const s of [-1,1])for(let i=0;i<16;i++){
    const a=i/16*half,c=(i+1)/16*half
    b.beam([CENTER+s*a,height(a)+.04,CENTER+a],[CENTER+s*c,height(c)+.04,CENTER+c],.046,0x555d56,'tile',7)
  }
  b.finish('Intersecting clay-tile roofs')
}

import { Masonry, type Point, type Tint } from './masonry'

// A face supplies local right, up and outward axes. The same chisel strokes can
// be cut on both sides of a lintel and on the end grain of the scroll stones.
type Face = (u:number,v:number,depth:number)=>Point
type UV = [number,number]
const light=0xb7a88f, worn=0x988568, shadow=0x635543

export function facade(x:number,y:number,z:number,side:number):Face {
  return (u,v,d)=>[x+side*u,y+v,z+side*d]
}

// Two sloping facets per stroke, with a narrow tip at either end.
function chisel(m:Masonry, face:Face, points:UV[], radius:number, color:Tint, depth=0) {
  let previous:Point[]=[]
  for(let i=0;i<points.length;i++){
    const [x,y]=points[i]
    const [ax,ay]=points[Math.max(i-1,0)], [bx,by]=points[Math.min(i+1,points.length-1)]
    const r=i===0||i===points.length-1 ? radius*.48 : radius
    const scale=r/Math.max(1e-6,Math.hypot(bx-ax,by-ay))
    const u=(by-ay)*scale, v=(ax-bx)*scale
    const section=[face(x+u,y+v,depth),face(x,y,depth+r*1.22),face(x-u,y-v,depth)]
    if(i)for(let k=0;k<2;k++)m.quad(previous[k],section[k],section[k+1],previous[k+1],color)
    previous=section
  }
}

function curl(x:number,y:number,r:number,sign:number,angle:number,turns:number,steps:number):UV[] {
  return Array.from({length:steps+1},(_,i)=>{
    const t=i/steps, a=angle+t*turns*Math.PI*2, k=r*(1-.91*t)
    return [x+sign*k*Math.cos(a),y+k*Math.sin(a)]
  })
}

export function drum(m:Masonry,x:number,y:number,z:number,r:number,sign:number) {
  m.beam([x-.188,y,z],[x+.188,y,z],r*2,r*2,worn,5)
  for(const side of [-1,1]){
    const face:Face=(u,v,d)=>[x+side*(.188+d),y+v,z-side*u]
    m.beam(face(0,0,-.008),face(0,0,.011),r*1.78,r*1.78,shadow,5)
    chisel(m,face,curl(0,0,.79*r,side*sign,.76,1.58,25),.207*r,light,.01)
    m.stone(...face(0,0,.024),.065,.37*r,.37*r,worn)
  }
}

export function blossom(m:Masonry,face:Face,r:number,depth=0) {
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4, u=Math.sin(a)*r, v=Math.cos(a)*r
    chisel(m,face,[[.17*u,.17*v],[.64*u,.64*v],[u,v]],.24*r,i%2?worn:light,depth)
  }
  m.stone(...face(0,0,depth+r*.156),r*.58,r*.58,r*.4,light,true)
}

// Two long dragons face the flaming pearl. Hands, antlers and whiskers project
// above the sinuous bodies. The lower register repeats the cloud scrolls.
export function lintelRelief(m:Masonry,face:Face,w:number,h:number,dragons:boolean) {
  const sx=w/2, sy=h/2, r=Math.min(sx*.22,sy)
  m.stone(...face(0,0,.022),r*.91,r*.91,r*.47,light,true)
  for(const sign of [-1,1]){
    const line=(uv:UV[],width:number,c:Tint,d=0)=>
      chisel(m,face,uv.map(([u,v])=>[sign*u*sx,v*sy]),width*r,c,d)
    line([[.012,-.61],[.083,-.26],[.107,.04],[.058,.61],[.092,.91]],.093,worn)
    if(dragons){
      const body = (u:number)=>-.448*Math.cos((u-.394)*Math.PI/.218)
      const spine:UV[]=Array.from({length:35},(_,i)=>{
        const u=.235+i*.0218
        return [u,body(u)]
      })
      line(spine,.299,light)
      line(spine.map(([u,v])=>[u,v-.232]),.084,worn,r*.078)
      for(let i=1;i<15;i++){
        const u=.285+i*.044, v=body(u)
        line([[u-.019,v+.17],[u+.02,v+.387],[u+.004,v+.155]],.061,light,r*.078)
      }
      line([[.30,.48],[.374,.29],[.46,.77]],.101,worn,.018)
      line([[.25,.51],[.342,.46],[.41,.84]],.078,light,.023)
      m.stone(...face(.234*sx,.24*sy,.025),sx*.177,sy*.71,.115,worn,true)
      m.stone(...face(.162*sx,.094*sy,.04),sx*.144,sy*.338,.093,light)
      m.stone(...face(.215*sx,.352*sy,.082),r*.178,r*.146,.042,shadow)
      line([[.245,.095],[.15,-.29],[.11,-.45],[.15,-.75],[.21,-.64]],.09,light,.029)
      for(const [u,v] of [[.37,-.31],[.69,.32]]){
        const a=u-.06,b=v-.47
        line([[u,v],[u+.041,b+.1],[a,b]],.126,worn,.027)
        for(const tilt of [-1,0,1])line([[a,b],[a-.048,b+.12*tilt]],.065,light,.027)
      }
      for(let k=1;k<=8;k++){
        const u=.35+k*.054, v=body(u)
        line([[u-.011,v-.116],[u+.009,v],[u-.011,v+.13]],.068,worn,r*.326)
      }
    }else{
      for(const [u,v,scale] of [[.288,.11,.68],[.599,-.054,.77],[.864,.15,.564]]){
        const cloud=curl(u,v,scale,1,-2.49,1.33,18)
        line(cloud.map(([x,y])=>[u+(x-u)*.235,y]),.17,light)
      }
      line([[.12,-.666],[.26,-.77],[.436,.58],[.51,.86],[.665,.77]],.127,worn)
      line([[.635,-.684],[.72,-.78],[.85,-.55],[.994,.4]],.119,worn)
    }
  }
}

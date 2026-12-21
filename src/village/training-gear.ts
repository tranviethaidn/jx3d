import * as T from 'three/webgpu'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Masonry, rng, shade, type Point } from '../masonry'
import { jar } from './fixtures'
import { stations } from './training-site'

const {sin,cos,PI}=Math
const rope=0xad8650, iron=0x443227, cut=0xb59061, red=0x9a2e1c
const loop=new T.TorusGeometry(.5,.043,5,20).rotateX(PI/2)

function bind(m:Masonry,x:number,y:number,z:number,width:number,turns:number,c=rope){
  for(let i=0;i<turns;i++)m.solid(loop,x,y+i*width*.076,z,width,width,width,shade(c,i%2?.84:1))
  m.beam([x-width*.15,y-.013,z+width*.49],[x+width*.12,y+turns*width*.076,z+width*.49],.021,.024,shade(c,.78),1)
}

function timber(m:Masonry,x:number,z:number,h:number,w:number,c:number,r:()=>number){
  m.beam([x,-.11,z],[x,h,z],w,w,c,5)
  m.beam([x,h-.002,z],[x,h+.009,z],w*.94,w*.94,cut,5)
  for(let j=0;j<3;j++)m.solid(loop,x,h+.008,z,w*(.19+j*.26),.016,w*(.2+j*.25),shade(c,.82))
  for(let i=0;i<16;i++){
    const a=PI*i/8,u=x+cos(a)*w*.497,v=z+sin(a)*w*.497
    const y=r()*h*.78
    m.beam([u,y,v],[u,Math.min(h,y+.23+r()*.98),v],.005,.006,shade(c,.34+r()*.65),0)
  }
}

// Slightly uneven winding, rolled selvedges, and a vertical stitched join.
function padding(m:Masonry,y:number,w:number,c:number,r:()=>number){
  const n=18,phase=r()*PI
  function point(i:number,t:number,extra=0):Point{
    const a=2*PI*i/n
    const radius=w*.5+.009*sin(a*3+phase)+.006*cos(a*5+t)+extra
    return [cos(a)*radius,y+t+.021*sin(a+phase)+.009*cos(a*2+t),sin(a)*radius]
  }
  for(let k=0;k<7;k++){
    const t=k*.086
    for(let i=0;i<n;i++){
      const a=point(i,t-.004,.009),b=point(i+1,t-.004,.009)
      m.quad(a,point(i,t+.087),point(i+1,t+.087),b,shade(c,.74+r()*.31))
      m.quad(point(i,t),a,b,point(i+1,t),shade(c,.57))
      if(k===6)m.quad(point(i,t+.086),point(i,t+.082,-.07),point(i+1,t+.082,-.07),point(i+1,t+.086),c)
    }
    m.beam(point(4,t,.014),point(4.25,t+.055,.013),.009,.009,iron,0)
  }
}

function strikingPost(m:Masonry,r:()=>number){
  const h=1.95+r()*.29
  timber(m,0,0,h,.196,0x755138,r)
  padding(m,h-.886,.302,r()>.42?0xd8c39e:0xc7b69c,r)
  for(const s of [-1,1]){
    timber(m,.333*s,0,.67+r()*.16,.104,0x62472f,r)
    for(const y of [.165,.535]){
      m.beam([s*.06,y,0],[s*.34,y,0],.074,.071,0x5b3e28,2)
      bind(m,.333*s,y-.032,0,.119,4)
    }
  }
  for(const y of [.126,.494,.835])bind(m,0,y,0,.222,5,y>.8?rope:iron)
}

function woodenMan(m:Masonry,r:()=>number){
  const h=1.87+r()*.1
  timber(m,0,0,h,.342,0x764226,r)
  bind(m,0,.075,0,.365,7)
  for(const y of [.62,1.045,1.45,1.687])bind(m,0,y,0,.36,3)
  for(const [x,y,z,dy] of [[-.53,1.51,.43,.09],[.54,1.57,.4,.065],[0,1.155,.59,-.06],[-.46,.79,.17,-.045],[.44,.82,.16,-.07]]){
    const end:Point=[x,y+dy,z]
    m.beam([-x*.41,y-dy*.41,-z*.41],end,.096,.096,0x9c623c,3)
    m.beam([x*.96,y+dy*.96,z*.96],end,.097,.097,cut,3)
    m.beam([x*.23,y+dy*.23,z*.23],[x*.32,y+dy*.32,z*.32],.117,.117,iron,3)
  }
  m.beam([0,.51,-.17],[0,.44,.44],.136,.136,0x76432a,3)
  m.beam([0,.44,.41],[.12,.115,.67],.13,.13,0x955c36,3)
}

function stand(m:Masonry,r:()=>number){
  for(const s of [-1,1]){
    const x=.825*s
    timber(m,x,0,2.695,.145,0x745139,r)
    for(const sign of [-1,1])m.beam([x+s*.16,-.036,.56*sign],[x,.862,0],.119,.119,0x7e583b,3)
    bind(m,x,.76,0,.195,7)
    bind(m,x,.91,0,.166,4,iron)
    bind(m,x,2.416,0,.165,6)
    for(const sign of [-1,1])m.beam([x,2.398,.084*sign],[x+s*.173,2.704,0],.042,.042,rope,1)
  }
  m.beam([-1.06,2.605,0],[1.06,2.605,0],.172,.172,0x886347,4)
  for(const x of [-.81,0,.81])for(let i=-2;i<=2;i++)
    m.solid(loop,x+i*.032,2.605,0,.201,.36,.201,rope,new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),PI/2))
}

// In hanging coordinates with the suspension knot at the origin. The folds
// bunch near the tied neck, then stretch out around the weighted belly.
function sandbag(r:()=>number){
  const m=new Masonry(),n=32,phase=r()*6
  const cloth=r()>.42?0xae9067:0x927550
  const profile=[[.32,.115],[.4,.071],[.47,.123],[.54,.226],[.65,.278],[.81,.303],
    [.97,.302],[1.09,.291],[1.13,.307],[1.35,.31],[1.52,.319],[1.63,.286],[1.68,.184],[1.697,0]]
  const point=(k:number,i:number,extra=0):Point=>{
    const [t,b]=profile[k],a=i*PI*2/n
    const rad=b*(1+.046*cos(a*3+t*2)+(.032+.146*Math.exp(-5*(t-.32)))*sin(9*a+t*3+phase)) +extra
    return [cos(a)*rad+.023*sin(t*5),-t+.018*sin(a*3+phase)*b,sin(a)*rad]
  }
  for(let i=0;i<n;i++){
    for(let k=0;k<profile.length-1;k++){
      m.quad(point(k,i),point(k,i+1),point(k+1,i+1),point(k+1,i),
        shade(cloth,(.88+.12*r())*(k%4===2?.90:1)*(k>10?.76:1)))
    }
  }
  for(const i of [5,21])for(let k=2;k<12;k++){
    m.beam(point(k,i,.004),point(k+1,i,.004),.016,.016,0x624023,1)
    m.beam(point(k,i-.42,.006),point(k,i+.42,.006),.009,.009,0xddbb89,1)
  }
  for(const sign of [-1,1])m.beam([sign*.063,0,0],[0,-.42,sign*.04],.029,.029,0x86623b,2)
  bind(m,.019,-.428,0,.178,5,iron)
  m.beam([.058,-.41,.054],[.122,-.555,.17],.019,.019,rope,1)
  return m
}

function rest(m:Masonry){
  // Staff rack, bench and water crocks in the shade.
  for(const x of [-1.06,1.06]){
    m.beam([x,-.04,0],[x,1.56,0],.12,.12,0x51311e,3)
    m.box(x,.09,0,.21,.18,.83,0x553721)
    m.box(x+3,.19,.15,.17,.48,.38,0x68422e)
  }
  for(const y of [.25,1.28])m.box(0,y,0,2.38,.12,.095,0x68412a)
  for(let i=0;i<7;i++){
    const x=i*.272-.83
    m.box(x,1.29,.131,.042,.088,.24,0x99623b)
    const h=1.85+.22*cos(i*3.8)
    m.beam([x+.11,0,.43],[x+.1,h,.031],.058,.058,i%2?0x996738:0xc29057,2)
    m.beam([x+.10,h-.23,.084],[x+.10,h-.155,.068],.062,.062,red,2)
  }
  m.box(3,.438,.15,2.51,.106,.445,0x885b37)
  jar(m,4.94,0,.24,.77,0x514037)
  jar(m,4.58,0,.67,.44)
  jar(m,3.82,.49,.15,.227,0x575941)
}

export function buildGear(parent:T.Group){
  const rand=rng(91823)
  const fixed:T.BufferGeometry[]=[]
  const bags:T.Mesh[]=[]
  const local=new T.Group()
  function bake(m:Masonry,x:number,z:number,angle:number){
    const mesh=m.build(local,'Station')
    fixed.push(mesh.geometry.rotateY(angle).translate(x,0,z))
    mesh.material.dispose()
  }
  for(const [kind,x,z,angle] of stations){
    const m=new Masonry()
    if(kind==='bag'){
      stand(m,rand)
      const bag=sandbag(rand).build(parent,'Bao cát',true,.97)
      bag.position.set(x,2.59,z)
      bag.rotation.order='YXZ'
      bag.rotation.y=angle
      bags.push(bag)
    }else if(kind==='post')strikingPost(m,rand)
    else woodenMan(m,rand)
    bake(m,x,z,angle)
  }
  const rack=new Masonry()
  rest(rack)
  bake(rack,-6.5,-10.25,.05)
  const props=new T.Mesh(mergeGeometries(fixed),new T.MeshStandardMaterial({vertexColors:true,roughness:.86,side:T.DoubleSide}))
  props.name='Cọc gỗ · Mộc nhân · Giá treo'
  props.castShadow=props.receiveShadow=true
  parent.add(props)
  fixed.forEach(g=>g.dispose())
  return (seconds:number)=>bags.forEach((bag,i)=>{
    bag.rotation.x=.034*sin(seconds*(2.64+i*.098)+3.17*i)+.011*sin(seconds*1.15+i)
    bag.rotation.z=.016*cos(seconds*2.31+i*4.1)
  })
}

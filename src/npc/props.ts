import * as T from 'three/webgpu'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const up=vec(0,1,0)
const brass=0xb48643, bronze=0x70502b, wood=0x694128, iron=0x403e3a, ivory=0xe1cd9f

// Use the same 1000-unit foot-to-scalp coordinates as the body. The caller owns
// the atlas. Each accessory set has one coloured batch and at most one atlas mesh.
export function makeProps(id:number,map:T.Texture,left:T.Vector3,right:T.Vector3):T.Object3D{
  const group=new T.Group()
  const parts:T.BufferGeometry[]=[]
  const frame=new T.Matrix4()
  function orient(origin:T.Vector3,axis=up){
    frame.makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(up,axis.clone().normalize()))
    frame.setPosition(origin)
  }
  function paint(g:T.BufferGeometry,color:number){
    const rgb=new T.Color(color)
    const colors=new T.BufferAttribute(new Float32Array(g.getAttribute('position').count*3),3)
    for(let i=0;i<colors.count;i++)colors.setXYZ(i,rgb.r,rgb.g,rgb.b)
    g.setAttribute('color',colors)
    if(!g.index)g.setIndex(Array.from({length:colors.count},(_,i)=>i))
    parts.push(g.applyMatrix4(frame))
  }
  function sheet(g:T.BufferGeometry,cx:number,cy:number,sx:number,sy:number){
    const p=g.getAttribute('position'), uv=g.getAttribute('uv')
    for(let i=0;i<p.count;i++)uv.setXY(i,(cx+p.getX(i)*sx)/1792,1-(cy-p.getY(i)*sy)/1024)
    const mesh=new T.Mesh(g.applyMatrix4(frame),new T.MeshStandardMaterial({map,roughness:.88,side:T.DoubleSide}))
    mesh.castShadow=true
    group.add(mesh)
  }
  function rod(from:T.Vector3,to:T.Vector3,r:number,color:number,end=r){
    const axis=to.clone().sub(from), center=from.clone().lerp(to,.5)
    const rot=new T.Quaternion().setFromUnitVectors(up,axis.clone().normalize())
    paint(new T.CylinderGeometry(end,r,axis.length(),10).applyQuaternion(rot).translate(...center.toArray()),color)
  }
  function band(y:number,r:number,h:number,color:number){
    paint(new T.CylinderGeometry(r,r,h,14).translate(0,y,0),color)
  }
  function hoop(y:number,r:number,gauge:number,color:number){
    paint(new T.TorusGeometry(r,gauge,6,28).rotateX(Math.PI/2).translate(0,y,0),color)
  }
  function cord(points:T.Vector3[],r:number,color:number){
    paint(new T.TubeGeometry(new T.CatmullRomCurve3(points),12,r,6),color)
  }

  if(id===1){
    orient(left)
    // Wicker creel. The woven surface comes from the basket detail on sheet 01.
    const curve=[[0,-127],[25,-123],[44,-107],[54,-84],[55,-68],[49,-47],[41,-33]]
    const profile=curve.map(([r,h])=>new T.Vector2(r,h))
    sheet(new T.LatheGeometry(profile,36),1266,820,.79,.59)
    band(-38,41,8,0x2f1a10)
    for(const y of [-38,-32])hoop(y,42,3,wood)
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8
      cord(curve.slice(1).map(([r,y])=>vec(r*Math.sin(a),y,r*Math.cos(a))),1.55,i%2?0x734322:0x54311a)
    }
    cord([vec(0,-36,-42),vec(0,-7,-32),vec(),vec(0,-7,32),vec(0,-36,42)],5,wood)
    cord([vec(-44,-48,-11),vec(-63,-44,-11),vec(-65,-44,9),vec(-44,-48,12)],3.4,wood)
  }else if(id===3){
    // The ink blossom motif is part of the physical silk disk, on both sides.
    const center=right.clone().add(vec(-65,98,0))
    center.z=Math.max(130,right.z+8)
    const axis=center.clone().sub(right).normalize()
    rod(right.clone().addScaledVector(axis,-62),center.clone().addScaledVector(axis,-69),6.5,0x472619,4)
    rod(right.clone().addScaledVector(axis,-62),right.clone().addScaledVector(axis,-54),7.2,brass)
    orient(center)
    sheet(new T.CircleGeometry(78,48),205,382,.91,.93)
    paint(new T.TorusGeometry(78,2.5,6,48),brass)
    rod(vec(44,-66,1),vec(-44,66,1),1.6,brass)
  }else if(id===5||id===24){
    const hoe=id===24
    const foot=vec(-235,hoe?38:13,hoe?35:86)
    const axis=left.clone().sub(foot).normalize()
    rod(foot,left.clone().addScaledVector(axis,40),hoe?10:8,hoe?wood:0x333330,9)
    orient(left,axis)
    for(let y=-40;y<40;y+=7)band(y,10.5,6,hoe?0x815233:0x57341d)
    band(38,11,7,bronze)
    orient(foot,axis)
    band(18,12,55,iron)
    if(hoe){
      // A wide flared and bevelled iron hoe blade runs inward under the handle.
      const blade=new T.Shape()
      blade.moveTo(-10,-8)
      blade.quadraticCurveTo(22,-42,89,-32)
      blade.lineTo(73,29)
      blade.quadraticCurveTo(35,41,-10,8)
      blade.closePath()
      const head=new T.ExtrudeGeometry(blade,{depth:6,bevelSize:1.4,bevelThickness:1,bevelSegments:1})
      paint(head.rotateX(-Math.PI/2).rotateZ(-.085).translate(0,-3,0),iron)
    }
  }else if(id===12||id===21||id===26){
    const dao=id===21, jade=id===26
    const top=vec(dao?-167:142,dao?976:981,-96)
    const end=vec(dao?199:-119,420,-87)
    const axis=top.clone().sub(end).normalize()
    const len=end.distanceTo(top)
    const fittings=jade?0x727275:brass
    const lacquer=jade?0x412d24:dao?0x222331:0x302c26
    orient(end,axis)
    // Leather loops tie the scabbard to the upper and lower back.
    for(const t of [.36,.61]){
      const anchor=end.clone().lerp(top,t)
      orient(anchor)
      rod(vec(0,0,0),vec(0,0,48),11,0x422e21)
      hoop(0,14,2,bronze)
    }
    orient(end,axis)
    const guard=len-135
    band(guard*.5,13,guard,lacquer)
    for(const y of [11,guard*.23,guard*.58,guard-80,guard-24])band(y,14,y===11?22:9,fittings)
    band(guard-36,13.5,68,jade?bronze:0x8d672e)
    for(let y=guard-64;y<guard;y+=14)band(y,14.2,3,fittings)
    band(guard,29,10,fittings)
    band(guard+68,10.5,123,id===12?bronze:0x242323)
    for(let y=guard+11;y<len-8;y+=9)band(y,11.5,4,id===12?brass:iron)
    band(len-7,16,16,fittings)
    if(jade)paint(new T.OctahedronGeometry(12).translate(0,guard-40,-13),0x228142)
    if(dao||jade){
      const origin=dao?top:end.clone().addScaledVector(axis,guard)
      orient(origin)
      const thread=dao?0x921712:0x5b442c
      rod(vec(),vec(-7,-72,-5),2.5,thread)
      paint(new T.SphereGeometry(8,10,6).translate(-7,-72,-5),brass)
      rod(vec(-7,-78,-5),vec(-10,dao?-225:-135,-5),8,thread,dao?17:7)
    }
  }else if(id===16||id===27){
    const short=id===27, grip=short?right:left
    const h=short?37:47, length=short?114:344
    const splay=Math.min(.245,(grip.x+280)/(h+length))
    orient(grip,short?vec(.95,.43,-.55):vec(splay,1,-.46))
    band(10,8.5,2*h+22,short?wood:0x251e30)
    for(let y=-h;y<h+18;y+=8)band(y,9,3,short?0x432711:0x3d3444)
    band(h+20,11,9,iron)
    band(-h,short?17:23,8,iron)
    // The diamond cross-section gives the ridge a highlight as the model turns.
    const width=short?13:9, tip=length*.19
    paint(new T.CylinderGeometry(width,width*.7,length-tip,4).scale(1,1,.34)
      .translate(0,-h-(length-tip)/2,0),0xa8b1ba)
    paint(new T.CylinderGeometry(width*.7,0,tip,4).scale(1,1,.34)
      .translate(0,-h-length+tip/2,0),0xc6ccd1)
  }else if(id===28){
    const axis=right.clone().sub(left).normalize()
    const pivot=left.clone().addScaledVector(axis,-31)
    rod(pivot,right.clone().addScaledVector(axis,26),4.4,bronze)
    orient(pivot,axis)
    for(let i=0;i<18;i++)band(5+i*10,4.8,i%5?1.4:3,ivory)
    orient(pivot)
    for(let i=0;i<3;i++){
      const angle=i*2*Math.PI/3
      rod(vec(),vec(29*Math.sin(angle),-110,29*Math.cos(angle)),1.1,bronze)
    }
    paint(new T.CylinderGeometry(30,17,11,24).translate(0,-115,0),brass)
    hoop(-109,30,1.8,bronze)
  }else if(id===35){
    // Bound ledger with paper leaves, stitched spine and a bamboo writing brush.
    orient(left,vec(-.28,1,-.08))
    paint(new T.BoxGeometry(100,131,17).translate(-25,45,0),ivory)
    for(const z of [-10,10])paint(new T.BoxGeometry(104,136,3).translate(-25,45,z),wood)
    paint(new T.BoxGeometry(10,136,23).translate(-72,45,0),0x4a2e1f)
    for(let y=-16;y<=108;y+=19)paint(new T.BoxGeometry(14,2,25).translate(-71,y,0),brass)
    paint(new T.BoxGeometry(18,52,1).translate(7,78,12),0xc6a673)
    orient(right,vec(.28,1,-.13))
    band(15,4,121,0x965821)
    band(-47,5.5,12,iron)
    band(-39,5.6,3,brass)
    rod(vec(0,-52),vec(0,-69),5.6,ivory,4)
    rod(vec(0,-69),vec(-2,-82),4,0x211c19,0)
  }
  if(parts.length){
    const geometry=mergeGeometries(parts)
    const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:.7}))
    mesh.castShadow=true
    group.add(mesh)
  }
  return group
}

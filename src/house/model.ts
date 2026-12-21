import * as T from 'three/webgpu'
import {Batch,random,tint,type P} from './geometry'
import {materials} from './materials'
import {roof,type RecordChannels} from './roof'
import {furnishings} from './props'

export const DIMENSIONS={width:15.2,depth:9.8,eaves:2.7,ridge:4.4,wingWidth:6.2,mainDepth:6.2,area:116.56}
export function ruralHouse(options:{presentation?:boolean,recordChannels?:RecordChannels}={}){
  const root=new T.Group(), roofs=new T.Group(), frame=new T.Group(), facade=new T.Group(), interior=new T.Group(), base=new T.Group()
  root.name='Rural house study'
  root.add(base,frame,facade,interior,roofs)
  roofs.name='Removable roof';facade.name='Cutaway external walls'
  const palette=materials(),r=random(9107)
  const ground=new Batch(base,palette), walls=new Batch(facade,palette), structure=new Batch(frame,palette),inside=new Batch(interior,palette)
  const w=15.2,d=9.8,wing=6.2
  const earth=0xb1a18a,stone=0x9b9585,plaster=0xdfd7c5,wood=0x6c5338
  // The presentation island follows the L-shaped house and its working apron.
  const outline=new T.Shape()
  outline.moveTo(-1.45,-1.18);outline.lineTo(16.28,-1.18);outline.lineTo(16.48,7.45)
  outline.quadraticCurveTo(15.92,9.25,12.8,9.55);outline.lineTo(7.05,9.1)
  outline.lineTo(7.02,11.0);outline.lineTo(-1.30,11.0);outline.closePath()
  const island=new T.ExtrudeGeometry(outline,{depth:.19,bevelEnabled:true,bevelThickness:.045,bevelSize:.11,bevelSegments:2})
  island.rotateX(Math.PI/2)
  if(options.presentation!==false)ground.add(island,[0,-.018,0],[1,1,1],earth,'earth')
  island.dispose()
  ground.box(7.6,-.04,3.1,w,.08,6.2,0xb8ad95,'stone')
  ground.box(3.1,-.04,8.0,6.2,.08,3.6,0xb8ad95,'stone')
  // Individual foundation stones carry the house into the earth.
  function plinth(x:number,z:number,length:number,axis:'x'|'z',height=.30){
    for(let j=0;j<2;j++){
      let a=-length/2
      while(a<length/2-.01){
        const step=Math.min(.35+r()*.33,length/2-a),p=a+step/2
        const c=tint(stone,.73+r()*.39)
        const pos:P=axis==='x'?[x+p,height*(j+.5)/2,z]:[x,height*(j+.5)/2,z+p]
        ground.box(...pos,axis==='x'?step-.009:.29,height/2-.007,axis==='x'?.29:step-.009,c,'stone')
        a+=step
      }
    }
  }
  plinth(7.6,0,w,'x');plinth(0,4.9,d,'z')
  plinth(15.2,3.1,6.2,'z');plinth(3.1,9.8,6.2,'x')
  plinth(6.2,8,3.6,'z')
  // Stone paving stops at the open workshop edge and ages unevenly under the eaves.
  for(let x=.13;x<15.14;x+=.43)for(let z=.15;z<9.75;z+=.57){
    if(z>6.2&&x>6.2)continue
    inside.box(x+.205,.009,z+.27,.407,.035,.543,tint(0xb1a48d,.81+r()*.31),'stone')
  }
  for(let i=0;i<1700;i++){
    const x=-1.2+r()*17.5,z=-.9+r()*11.6
    if((x>0&&x<15.2&&z>0&&z<6.2)||(x>0&&x<6.2&&z>6.2&&z<9.8))continue
    const s=.012+r()**3*.065
    const color=tint(stone,.65+r()*.75)
    if(options.presentation!==false)ground.orb([x,-.012,z],[s,s*.43,s*.72],color)
  }
  // Plastered walls are subdivided around openings, so windows reveal real depth.
  function wall(x:number,z:number,len:number,axis:'x'|'z',h=2.7){
    walls.box(x,(h+.28)/2,z,axis==='x'?len:.22,h-.28,axis==='x'?.22:len,plaster)
  }
  wall(7.6,0,w,'x')
  wall(15.2,3.1,6.2,'z')
  wall(6.2,8,3.6,'z')
  // End gables and the enclosed wing front are continuous plaster, with subtle timber.
  function gable(x:number,z:number,axis:'x'|'z'){
    const a:P=axis==='x'?[x-3.1,2.7,z]:[x,2.7,z-3.1]
    const b:P=axis==='x'?[x+3.1,2.7,z]:[x,2.7,z+3.1]
    const c:P=[x,4.38,z]
    walls.polygon([a,b,c],plaster)
    if(axis==='x'){
      structure.beam([x-3.18,2.73,z+.025],[x,4.42,z+.025],.075,wood,'wood',4)
      structure.beam([x,4.42,z+.025],[x+3.18,2.73,z+.025],.075,wood,'wood',4)
      structure.box(x,2.70,z+.028,6.2,.10,.12,wood,'wood')
      structure.box(x,3.48,z+.035,.105,1.48,.12,wood,'wood')
      for(const s of [-1,1])structure.box(x+s*1.52,3.05,z+.035,.082,.66,.10,wood,'wood')
    }else{
      structure.beam([x+.025,2.73,z-3.18],[x+.025,4.42,z],.075,wood,'wood',4)
      structure.beam([x+.025,4.42,z],[x+.025,2.73,z+3.18],.075,wood,'wood',4)
      structure.box(x+.03,2.70,z,.12,.10,6.2,wood,'wood')
      structure.box(x+.03,3.48,z,.12,1.48,.105,wood,'wood')
    }
  }
  gable(3.1,9.8,'x');gable(15.2,3.1,'z')
  // Front wing opening.
  const cx=2.22,ww=1.12,wy=1.48,wh=.99
  wall(cx,9.8,ww,'x',wy-wh/2)
  walls.box(cx,(wy+wh/2+2.7)/2,9.8,ww,2.7-(wy+wh/2),.22,plaster)
  wall((cx-ww/2)/2,9.8,cx-ww/2,'x')
  wall((cx+ww/2+6.2)/2,9.8,6.2-cx-ww/2,'x')
  function windowAt(x:number,z:number,axis:'x'|'z',y=1.48){
    const pos=(u:number,v:number,offset:number):P=>axis==='x'?[x+u,v,z+offset]:[x+offset,v,z+u]
    const box=(u:number,v:number,off:number,w:number,h:number,d:number,c:number)=>
      walls.box(...pos(u,v,off),axis==='x'?w:d,h,axis==='x'?d:w,c,'wood')
    box(0,y,-.095,1.12,.99,.025,0x38352b)
    for(const s of [-1,1]){
      box(s*.60,y,.135,.095,1.21,.14,0x8b704b)
      box(0,y+s*.548,.135,1.28,.085,.14,0x95764d)
    }
    box(0,y-.59,.17,1.34,.08,.24,0x77634c)
    for(let j=-3;j<=3;j++)box(j*.145,y,.158,.027,.99,.029,0x6a5336)
    for(let j=-2;j<=2;j++)box(0,y+j*.18,.171,1.12,.025,.031,0x6a5336)
    for(const side of [-1,1])box(side*.558,y,.188,.026,.99,.025,0xb49b6b)
  }
  windowAt(cx,9.8,'x')
  // Western long wall has two inset windows and an enclosed service corner.
  wall(0,4.9,9.8,'z')
  windowAt(-.125,2.08,'z');windowAt(-.125,6.72,'z')
  // The rear windows are recessed shadow boxes, framed within the closed rear facade.
  for(const x of [2.15,7.85,11.0])windowAt(x,-.135,'x')
  // Main posts follow the supplied 3.20 + 3 + 3 + 3 + 3 structural grid.
  const grid=[0,3.2,6.2,9.2,12.2,15.2]
  const post=(x:number,z:number,h=2.7)=>{
    ground.box(x,.16,z,.33,.32,.33,0xaaa08c,'stone')
    structure.beam([x,.30,z],[x,h,z],.082,wood,'wood',12,.076)
    structure.box(x,h-.075,z,.32,.12,.30,0x72573a,'wood')
  }
  for(const x of grid){post(x,.12);if(x>=6.2)post(x,6.2)}
  for(const x of [0,6.2])for(const z of [3.1,6.2,9.8])post(x,z)
  // Restrained horizontal ties, with no ornamental upward roof tips.
  structure.box(7.6,2.63,.095,w,.13,.17,wood,'wood')
  structure.box(10.7,2.61,6.2,9.18,.15,.18,wood,'wood')
  for(const x of [0,6.2])structure.box(x,2.62,8.0,.16,.14,3.62,wood,'wood')
  structure.box(3.1,2.63,9.8,6.2,.14,.18,wood,'wood')
  for(const x of grid){
    // Full-span trusses hold the main pitched roof, visible with the roof removed.
    structure.beam([x,2.68,0],[x,4.4,3.1],.077,0x846342,'wood',4)
    structure.beam([x,4.4,3.1],[x,2.68,6.2],.077,0x846342,'wood',4)
    structure.box(x,2.69,3.1,.13,.15,6.26,0x785b3a,'wood')
    structure.box(x,3.54,3.1,.10,1.74,.10,0x866744,'wood')
    structure.beam([x,2.74,1.67],[x,3.50,3.1],.047,0x7f613e,'wood',4)
    structure.beam([x,3.50,3.1],[x,2.74,4.53],.047,0x7f613e,'wood',4)
  }
  for(const z of [6.2,9.8]){
    structure.beam([0,2.7,z],[3.1,4.4,z],.071,wood,'wood',4)
    structure.beam([3.1,4.4,z],[6.2,2.7,z],.071,wood,'wood',4)
  }
  for(const z of [0,1.55,3.1,4.65,6.2]) {
    const y=4.4-Math.abs(z-3.1)*1.7/3.1-.13
    structure.beam([-.40,y,z],[15.6,y,z],.054,0x776044)
  }
  for(const x of [0,1.55,3.1,4.65,6.2]){
    const y=4.4-Math.abs(x-3.1)*1.7/3.1-.13
    structure.beam([x,y,5.0],[x,y,10.25],.053,0x776044)
  }
  for(const x of [6.2,9.2,12.2,15.2])for(const s of [-1,1]){
    structure.beam([x+s*.04,2.11,6.2],[x+s*.48,2.59,6.2],.043,0x786040,'wood',4)
    structure.box(x,2.56,6.2,.29,.13,.27,0x8d6b42,'wood')
    structure.box(x,2.64,6.2,.43,.09,.38,0x7b5b38,'wood')
  }
  // Inset timber passage between the enclosed wing and the workshop.
  inside.box(6.13,1.38,1.90,.16,2.63,3.8,0xa79f89)
  inside.box(6.13,2.45,4.85,.16,.51,2.10,0xbfb39a)
  for(const z of [3.88,5.92])structure.box(6.17,1.19,z,.17,2.38,.14,0x5b4730,'wood')
  structure.box(6.17,2.31,4.89,.18,.13,2.17,0x735333,'wood')
  for(let i=0;i<4;i++){
    inside.box(6.23,1.16,3.65+i*.075,.10,2.17,.066,tint(0x7f6545,.83+i*.04),'wood')
    inside.box(6.23,1.16,6.01+i*.073,.10,2.17,.066,tint(0x7f6545,.83+i*.04),'wood')
  }
  // Exposed bricks and loss of plaster at the base are individually placed.
  for(const axis of ['x','z'] as const)for(let i=0;i<55;i++){
    const u=r()*(axis==='x'?6.15:9.65),y=.34+r()**3*.55,w=.08+r()*.27,h=.028+r()*.085
    const p:P=axis==='x'?[u,y,9.918]:[-.119,y,u]
    walls.box(...p,axis==='x'?w:.014,h,axis==='x'?.015:w,tint(0x948d7b,.79+r()*.42),'stone')
  }
  furnishings(inside)
  ground.finish('Foundation and working apron')
  walls.finish('Plastered walls and windows')
  structure.finish('Timber structure')
  inside.finish('Interior and workshop')
  roof(roofs,palette,options.recordChannels)
  const dimensions=new T.Group()
  const lineMat=new T.LineBasicMaterial({color:0x8f704b,transparent:true,opacity:.65,depthTest:false})
  const lines:number[]=[]
  function line(a:P,b:P){lines.push(...a,...b)}
  line([-.1,.02,11.25],[15.2,.02,11.25])
  line([16.55,.02,0],[16.55,.02,9.8])
  line([17.0,0,3.1],[17.0,4.4,3.1])
  for(const x of grid){line([x,.02,10.99],[x,.02,11.46])}
  for(const z of [0,6.2,9.8])line([16.32,.02,z],[16.77,.02,z])
  for(const y of [0,2.7,4.4])line([16.75,y,3.1],[17.24,y,3.1])
  const geo=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(lines,3))
  const lineMesh=new T.LineSegments(geo,lineMat);lineMesh.renderOrder=10;dimensions.add(lineMesh)
  root.add(dimensions)
  dimensions.visible=false
  root.traverse(o=>{if(o instanceof T.Mesh)o.userData.authoredSurface=true})
  return {root,roofs,facade,frame,interior,dimensions,dispose(){
    const geos=new Set<T.BufferGeometry>()
    root.traverse(o=>{if(o instanceof T.Mesh||o instanceof T.LineSegments)geos.add(o.geometry)})
    geos.forEach(g=>g.dispose())
    const textures=new Set<T.Texture>()
    for(const material of Object.values(palette)){
      const m=material as T.MeshStandardMaterial
      if(m.map)textures.add(m.map)
      if(m.bumpMap)textures.add(m.bumpMap)
      m.dispose()
    }
    textures.forEach(t=>t.dispose())
    lineMat.dispose();root.removeFromParent()
  }}
}

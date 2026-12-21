import * as T from 'three/webgpu'
import { Masonry, rng, shade } from '../masonry'
import { groundAt } from './coast'
import { FoliageBatch, makeBotanyHelpers, PALETTES, type SharedFoliageMaterials } from './foliage-kit'
import { buildGear } from './training-gear'
import { stations, trailX, yard, yardRadius, yardTrees } from './training-site'
import { disposeGroup, type VillageLayer } from './types'

const {cos,sin,PI}=Math
const ground=(x:number,z:number)=>groundAt(x+yard.x,z+yard.z)-yard.y

function marker(root:T.Group,m:Masonry){
  const x=-4.05,z=10.75
  const c=document.createElement('canvas')
  c.width=256;c.height=768
  const brush=c.getContext('2d')!
  brush.fillStyle='#47291c'
  brush.fillRect(0,0,256,768)
  brush.strokeStyle='#b6884b'
  brush.lineWidth=5
  brush.strokeRect(11,11,234,746)
  brush.font='bold 199px KaiTi, STKaiti, SimSun, serif'
  brush.textAlign='center'
  brush.fillStyle='#f4d397'
  Array.from('練武場').forEach((glyph,i)=>brush.fillText(glyph,128,212+i*223))
  brush.fillStyle='#b5371b'
  brush.fillRect(177,683,33,36)
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace
  const sign=new T.Mesh(new T.PlaneGeometry(.52,1.56),new T.MeshBasicMaterial({map}))
  sign.position.set(x,1.52,z+.145)
  root.add(sign)
  m.beam([x,-.06,z],[x,2.66,z],.192,.19,0x583c29,3)
  m.box(x,1.52,z+.073,.6,1.66,.135,0x633824)
  m.box(x,2.38,z,.89,.078,.37,0x322722)
  m.box(x,2.46,z,.765,.095,.305,0x724929)
  m.slab(x,.15,z,.58,.37,.54,0x706354)
  // A faded red sash at the trailhead.
  for(const s of [-1,1]){
    for(let i=0;i<12;i++){
      const pt=(t:number,w:number):[number,number,number]=>[x-.06-t*.058,2.57-t*.052+.073*sin(t*.56+s)+w,z+.145*s+.08*cos(t*.72)]
      m.quad(pt(i,0),pt(i+1,0),pt(i+1,.097),pt(i,.097),shade(0xab261c,.75+.27*sin(i)))
    }
  }
  return map
}

export function buildTraining(mats:SharedFoliageMaterials):VillageLayer{
  const root=new T.Group()
  root.name='Sân luyện võ'
  root.position.set(yard.x,yard.y,yard.z)
  const update=buildGear(root)
  const r=rng(77165),b=makeBotanyHelpers(r)
  const timber=new FoliageBatch(),crowns=new FoliageBatch(),cover=new FoliageBatch()
  const rocks=new Masonry(),grit=new Masonry()
  const plaque=marker(root,rocks)
  const {deep,olive,oak,ochre,grass,amber}=PALETTES
  for(const [x,z,h,w,leaves] of yardTrees){
    b.addTree(timber,crowns,x,z,h,w,PALETTES[leaves],1.19,ground(x,z)-.057)
  }
  function tuft(x:number,z:number,h:number){
    const p=new T.Vector3(x,ground(x,z)-.022,z)
    for(let j=0;j<6;j++){
      const angle=r()*6.28
      const height=h*(.56+r()*.72)
      b.spray(cover,b.scatter(p,.15,0),b.vector(angle,height*.49,height),height*1.64,b.pick([8,9,10]),b.tone(grass,.94+1.32*r()),.015)
    }
    if(r()<.086)b.spray(cover,p,b.vector(r()*6,.07,h+.22),.42,b.pick([11,12]),new T.Color(1.52,1.3,.86),.024)
  }
  for(let i=0;i<1750;i++){
    const x=b.range(-20,20),z=b.range(-15,15)
    const t=yardRadius(x+yard.x,z+yard.z)
    if(t<.78+.056*sin(x*1.24)+.035*cos(z*2.45)||t>1.14||(z>6&&Math.abs(x+1)<3.5))continue
    if(t>.93&&r()<.17)b.addBush(cover,new T.Vector3(x,ground(x,z),z),b.range(.36,1.16),b.pick([deep,olive,oak]),r()<.18?11:0)
    else tuft(x,z,b.range(.115,.53))
    if(t>.96&&r()<.092){
      const k=b.range(.25,1.65)
      rocks.stone(x,ground(x,z)-.068,z,k,k*.77,k*.9,b.pick(PALETTES.stones),true,r()*6.2)
    }
  }
  for(let j=0;j<230;j++){
    const z=b.range(10,25.3)
    const x=trailX(z+yard.z)-yard.x+(r()<.5?-1:1)*b.range(2,3.41)
    tuft(x,z,b.range(.12,.45))
  }
  // Thin out the litter in the walking lanes. Let grass creep in right at
  // the foot of each post where the trainees' feet cannot reach.
  for(const [kind,x,z] of stations){
    for(let j=0;j<13;j++){
      const a=r()*2*PI,d=.14+r()*.39
      if(kind!=='bag')tuft(x+d*cos(a),z+d*sin(a),.07+r()*.16)
    }
  }
  for(let j=0;j<6500;j++){
    const x=b.range(-17,17),z=b.range(-12,12)
    const edge=yardRadius(x+yard.x,z+yard.z)
    if(edge<.72&&r()<.58)continue
    const y=ground(x,z),a=r()*6.28
    if(r()<edge*.59){
      const d=b.range(.055,.18)
      b.spray(cover,new T.Vector3(x,y+.01,z),b.vector(a,d,.012),d*.84,b.pick([14,15]),b.tone(b.pick([amber,ochre,grass]),b.range(.6,1.52)),0)
    }else{
      const w=.028+r()**3*.134
      grit.stone(x,y-.002,z,w,w*.38,w*.74,b.pick([0x755338,0xc5aa80,0x8e765b,0x6c6047,0xa38c76]),false,a)
    }
  }
  // Grit accumulates in irregular seams at the edge of the trodden earth.
  for(let i=0;i<158;i++){
    const a=r()*PI*2,d=.68+.33*r()
    const u=cos(a)*d*16,v=sin(a)*d*11
    for(let j=0;j<13;j++){
      const x=u+b.range(-.84,.84),z=v+b.range(-.88,.88),y=ground(x,z)
      const w=b.range(.035,.155)
      if(j%3===0)grit.stone(x,y,z,w,w*.51,w*.72,b.pick([0xb1a28d,0x92755a,0xc3ac85]),false,a+j)
      else b.spray(cover,new T.Vector3(x,y+.017,z),b.vector(r()*6.28,.134,.023),.13,b.pick([14,15]),b.tone(b.pick([amber,ochre]),1.24),0)
    }
  }
  rocks.build(root,'Training ground · marker and boulders').material.side=T.DoubleSide
  grit.build(root,'Verge · training gravel',false,.96)
  root.add(timber.mesh(mats.bark,'Training grove timber'),crowns.mesh(mats.canopy,'Training grove leaves'),cover.mesh(mats.verge,'Ground cover · training field'))
  return {name:root.name,root,bounds:new T.Box3().setFromObject(root),update,dispose(){
    plaque.dispose()
    disposeGroup(root,new Set<T.Material>([mats.bark,mats.canopy,mats.verge]))
  }}
}

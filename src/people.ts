import * as T from 'three/webgpu'
import { at } from './space'

const vec = (x=0, y=0, z=0) => new T.Vector3(x, y, z)
type V = T.Vector3
type Ring = [elevation: number, width: number, depth: number, forward?: number, shade?: number]
const gold = 0xd19d50
const ink = 0x241b19

// Sweep the turned wood, pottery, and poultry into indexed meshes.
class YardGeometry {
  xyz: number[] = []
  rgb: number[] = []
  indices: number[] = []
  lathe(origin: V, rings: Ring[], tint: number, segments=12, axis?: V) {
    const color = new T.Color(tint)
    const up = axis ?? vec(0,1,0)
    const front = vec(Math.abs(up.x)>.97?0:1,0,Math.abs(up.x)>.97?1:0).cross(up).normalize()
    const right = vec().crossVectors(up, front)
    for (let j=0; j<rings.length; ++j) {
      const [y, w, d, z=0, shade=1] = rings[j]!
      const base = this.xyz.length / 3
      for (let i=0; i<segments; ++i) {
        const a = i / segments * Math.PI*2
        const p = origin.clone().addScaledVector(up,y)
          .addScaledVector(right, w*Math.sin(a))
          .addScaledVector(front, d*Math.cos(a)+z)
        this.xyz.push(p.x,p.y,p.z)
        this.rgb.push(color.r*shade,color.g*shade,color.b*shade)
        if (j>0) {
          const b = base+i, c=base+(i+1)%segments
          this.indices.push(b-segments,c-segments,b, c-segments,c,b)
        }
      }
    }
  }
  round(center: V, w: number, h: number, d: number, color: number, seg=9) {
    this.lathe(center, [
      [-h,0,0],[-.67*h,.75*w,.75*d],[0,w,d],[.67*h,.75*w,.75*d],[h,0,0]
    ], color, seg)
  }
  link(a: V,b: V,ra: number,rb: number,color: number,seg=7) {
    const axis = b.clone().sub(a), h = axis.length()
    this.lathe(a, [[0,0,0],[0,ra,ra],[h,rb,rb],[h,0,0]],color,seg,axis.normalize())
  }
  plank(p: V, w: number, h: number, d: number, tint: number) {
    const color = new T.Color(tint)
    // Separate vertices at the sawn edges preserve crisp normals.
    const corners = [0,1,2,3,4,5,6,7].map(i=>[
      p.x+w*((i&1)-.5),p.y+h*(((i>>1)&1)-.5),p.z+d*(((i>>2)&1)-.5)
    ])
    for (const face of [[0,2,3,1],[4,5,7,6],[0,4,6,2],[1,3,7,5],[2,6,7,3],[0,1,5,4]]) {
      const start=this.xyz.length/3
      for(const i of face) {
        this.xyz.push(...corners[i]!)
        this.rgb.push(color.r,color.g,color.b)
      }
      this.indices.push(start,start+1,start+2,start,start+2,start+3)
    }
  }
  geometry() {
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3))
    geometry.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3))
    geometry.setIndex(this.indices)
    geometry.computeVertexNormals()
    return geometry
  }
}

function marketGoods() {
  const b = new YardGeometry()
  const oak = 0x532f1d, rope = 0xb8854d
  // Two strapped trunks beside the market, each with a brass catch.
  function trunk(u:number,v:number, bowl:boolean) {
    const origin=at(u,v)
    const p=(x:number,y:number,z:number)=>origin.clone().add(vec(x,y,z))
    b.plank(p(0,.24,0),.54,.446,.46,0x8b501f)
    for(let k=0;k<4;k++){
      b.plank(p(0,.11+k*.094,0),.547,.091,.467,k%2?0xad671f:0xa76422)
    }
    for(const side of [-1,1]){
      for(const end of [-1,1]){
        b.plank(p(side*.223,.053,end*.18),.077,.102,.077,oak)
        b.round(p(side*.185,.363,end*.249),.009,.009,.009,gold,6)
      }
      b.plank(p(side*.185,.233,0),.033,.445,.486,oak)
      b.plank(p(0,.032+(.412*(side+1)/2),0),.555,.042,.48,0x60391d)
    }
    b.plank(p(0,.497,0),.576,.084,.509,0xd0892b)
    b.plank(p(0,.421,.248),.066,.089,.02,0x604217)
    b.round(p(0,.414,.267),.021,.023,.012,gold,8)
    if(bowl){
      b.lathe(origin,[[.536,.082,.082],[.628,.153,.153],[.64,.158,.158],[.64,.14,.14],[.572,.067,.067,0,.28],[.57,0,0,0,.15]],0xf1c984,18)
    }
  }
  trunk(657,225,true)
  trunk(693,246.5,false)

  // A small barrow supporting a woven hamper with the handles facing away from the square.
  const o=at(696,222)
  const cart=(x:number,y:number,z:number)=>o.clone().add(vec(x,y,z))
  for(const side of [-1,1]){
    const z=.385*side
    b.link(cart(-.366,.267,.28*side),cart(1.12,.363,.28*side),.037,.022,oak)
    b.link(cart(-.313,0,.248*side),cart(-.271,.276,.248*side),.025,.023,oak)
    const hub=cart(.062,.21,z)
    b.link(cart(.062,.21,z-.05),cart(.062,.21,z+.05),.055,.055,0x84502d)
    function rim(i:number) {
      return hub.clone().add(vec(.191*Math.cos(i*Math.PI/8),.191*Math.sin(i*Math.PI/8),0))
    }
    for(let i=0;i<16;i++){
      b.link(rim(i),rim(i+1),.022,.022,oak)
      if(i%2===0)b.link(hub,rim(i),.012,.011,0x804a2d)
    }
  }
  b.plank(cart(0,.315,0),.745,.063,.688,0x8a542e)
  b.lathe(o,[[.346,.277,.253],[.46,.315,.293],[.716,.337,.308],
    [.763,.35,.324],[.77,.32,.292],[.683,.312,.28,0,.42],[.455,.28,.24,0,.21],[.455,0,0,0,.18]],0x74482e,22)
  for (let k=0;k<7;k++){
    const y=.413+k*.05,r=.306+.0063*k
    b.lathe(o,[[y,r,r-.02],[y+.013,r+.001,r-.02]],k%3===0 ? rope : 0x542f20,22)
  }
  for(let i=0;i<14;i++){
    const a=i*Math.PI/7, x=Math.sin(a), z=Math.cos(a)
    b.link(cart(x*.307,.406,z*.287),cart(x*.347,.761,z*.32),.008,.009,0x88562f,5)
  }
  return b.geometry()
}

function chicken(rooster: boolean) {
  const b = new YardGeometry()
  const feathers = rooster ? 0xc17327 : 0x9a5928
  for (const s of [-1,1]) {
    const foot=vec(s*.045,.015,s*.025)
    b.link(foot,vec(s*.045,.17,0),.009,.013,gold)
    b.link(foot,foot.clone().add(vec(0,0,.072)),.011,.004,gold)
  }
  b.round(vec(0,.193,0),.109,.11,.17,feathers)
  for (const s of [-1,1]) b.round(vec(.069*s,.183,-.033),.052,.079,.127,0xd39343)
  b.link(vec(0,.196,.095),vec(0,.33,.154),.08,.046,0xe3a44b)
  b.round(vec(0,.332,.159),.047,.053,.055,0xd99c45)
  b.round(vec(0,.379,.164),.016,.021,.039,0xb32c17)
  b.link(vec(0,.329,.199),vec(0,.317,.257),.021,0,gold)
  for (const s of [-1,0,1]) {
    b.round(vec(s*.04,.34,.183),.006,.006,.006,ink)
    b.link(vec(0,.213,-.083),vec(s*.042,rooster?.414:.323,-.265+s*.031),.05,.009,rooster?0x392a26:0x815731)
  }
  return b.geometry()
}

export function people(scene: T.Scene): (seconds: number) => void {
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness:.86 })
  const birds: T.Mesh[] = []
  const points: number[] = [], colors: number[] = [], triangles: number[] = []
  function place(model: T.BufferGeometry, label:string, center:V, yaw:number, height:number, radius:number) {
    const m = new T.Mesh(model,material)
    m.name = label
    m.position.copy(center)
    m.rotation.set(0,T.MathUtils.degToRad(46+yaw),0,'YXZ')
    m.scale.setScalar(height)
    m.castShadow = m.receiveShadow = true
    birds.push(m)
    scene.add(m)
    const offset = points.length / 3
    points.push(center.x,center.y+.014,center.z)
    colors.push(.042,.028,.022,.65)
    for(let k=0;k<20;++k) {
      const angle = k*Math.PI*.1
      points.push(center.x+radius*Math.sin(angle),center.y+.014,center.z+radius*Math.cos(angle))
      colors.push(.042,.028,.022,0)
      triangles.push(offset,offset+k+1,offset+(k+1)%20+1)
    }
  }
  place(chicken(true),'Rooster',at(1156,811,-.08),-88,1,.171)
  place(chicken(false),'Hen',at(1210,810,-.08),-108,.935,.166)
  const cargo = new T.Mesh(marketGoods(),material)
  cargo.name='Porters’ trunks and handcart'
  cargo.castShadow = cargo.receiveShadow = true
  scene.add(cargo)
  const g = new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,4))
  g.setIndex(triangles)
  const contacts = new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}))
  contacts.name = 'Foot contact'
  scene.add(contacts)
  return (seconds) => {
    birds.forEach((m,i)=>{
      const phase = seconds*(1.94+.19*i)+2.41*i
      const peck = Math.pow(.5+.5*Math.sin(phase),7)
      m.scale.y=m.scale.x*(1+.0055*Math.sin(phase)-.075*peck)
      m.rotation.x=.005*Math.sin(phase*.69)+.23*peck
      m.rotation.z=.006*Math.sin(phase*.57)
    })
  }
}

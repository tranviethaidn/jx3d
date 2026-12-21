import * as T from 'three/webgpu'
import { at } from './space'
import { courtyardMarket } from './market'
import { roofChannels } from './runoff'

type P = [number,number,number]
const PI=Math.PI, {cos,sin}=Math
const oak=0x563524, bark=0x39251c, pine=0x91643f, honey=0xc28b56, iron=0x261b18
const lime=0xd6c5ac, stone=0x948473, ash=0x615950, light=0xc8bca8
const shale=0x5b534d, tile=0xc3814e

/** Build each compound in local metres, with its origin at the front threshold. */
export function architecture(scene:T.Scene) {
  let seed=714026
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const jitter=()=>rand()-.5
  const colors = new Map<number,T.Color>()
  function rgb(c:number) {
    if(!colors.has(c))colors.set(c,new T.Color(c))
    return colors.get(c)!
  }
  function tint(c:number,s=0.36) {return rgb(c).clone().multiplyScalar(.99+s*jitter()).getHex()}
  function dim(c:number,k:number) {return rgb(c).clone().multiplyScalar(k).getHex()}
  const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.88})
  const glow=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  const pos:number[]=[],col:number[]=[],uv:number[]=[]
  const varnish=new T.Color()
  const pools:P[]=[]
  function tri(a:P,b:P,c:P,color:number) {
    const v=rgb(color)
    for(const p of [a,b,c]) {
      pos.push(...p)
      varnish.copy(v).multiplyScalar(.65+.35*Math.min(1,Math.max(0,p[1]*1.85)))
      if(p[1]<3.59)for(const q of pools){
        const d2=(p[0]-q[0])**2+(p[1]-q[1])**2+(p[2]-q[2])**2
        const power=1/(1+d2*d2*1.13)
        varnish.r+=(.08+v.r*3.62)*power
        varnish.g+=(.028+v.g*2.1)*power
        varnish.b+=(.003+v.b*.729)*power
      }
      col.push(varnish.r,varnish.g,varnish.b)
      uv.push((p[0]+p[2]*.66)*.53,(p[1]-p[2]*.78+p[0]*.18)*.53)
    }
  }
  function face(a:P,b:P,c:P,d:P,color:number) {tri(a,b,c,color);tri(c,d,a,color)}
  let root:T.Group
  function flush(lit=false) {
    if(!pos.length)return
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('color',new T.Float32BufferAttribute(col,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.computeVertexNormals()
    const mesh=new T.Mesh(g,lit?glow:mat)
    mesh.castShadow=mesh.receiveShadow=!lit
    root.add(mesh)
    pos.length=col.length=uv.length=0
  }
  function siteWorld(name:string,x:number,z:number,angle=0) {
    flush()
    pools.length=0
    root=new T.Group()
    root.name=name
    root.position.set(x,0,z)
    root.rotation.y=angle
    scene.add(root)
  }
  function site(name:string,u:number,v:number,angle=0) {
    const p=at(u,v)
    siteWorld(name,p.x,p.z,angle)
  }
  function box(x:number,y:number,z:number,w:number,h:number,d:number,c:number) {
    const a=x-w/2,b=x+w/2,f=z+d/2,r=z-d/2,l=y-h/2,t=y+h/2
    face([a,l,f],[b,l,f],[b,t,f],[a,t,f],c)
    face([b,l,r],[a,l,r],[a,t,r],[b,t,r],c)
    face([b,l,f],[b,l,r],[b,t,r],[b,t,f],c)
    face([a,l,r],[a,l,f],[a,t,f],[a,t,r],c)
    face([a,t,f],[b,t,f],[b,t,r],[a,t,r],c)
    face([a,l,r],[b,l,r],[b,l,f],[a,l,f],c)
  }
  // Tapered lengths of bamboo, framing timbers, carving, and railings.
  function rod(a:P,b:P,r:number,c:number,n=6,q=r) {
    const u=new T.Vector3(...a),v=new T.Vector3(...b),axis=v.clone().sub(u).normalize()
    const i=new T.Vector3(0,1,0)
    if(Math.abs(axis.y)>.96)i.set(1,0,0)
    i.cross(axis).normalize()
    const j=axis.clone().cross(i)
    function end(p:T.Vector3,rad:number,e:number):P{
      return p.clone().addScaledVector(i,rad*cos(e)).addScaledVector(j,rad*sin(e)).toArray()
    }
    let p=end(u,r,0),s=end(v,q,0)
    for(let k=1;k<=n;k++){
      const e=k*2*PI/n, p1=end(u,r,e),s1=end(v,q,e)
      face(p,p1,s1,s,c)
      if(n>=6)tri(s,s1,b,c)
      p=p1;s=s1
    }
  }
  function post(x:number,y:number,z:number,h:number,r:number,c:number,n=9,q=r){
    rod([x,y,z],[x,y+h,z],r,c,n,q)
  }
  function orb(x:number,y:number,z:number,w:number,h:number,d:number,c:number,n=7) {
    const pt=(a:number,b:number):P=>[x+w*cos(a)*cos(b),y+h*sin(b),z+d*sin(a)*cos(b)]
    for(let k=0;k<n;k++)for(let i=-2;i<2;i++){
      const a=2*PI*k/n,b=2*PI*(k+1)/n,f=i*PI/4,t=f+PI/4
      face(pt(a,f),pt(a,t),pt(b,t),pt(b,f),tint(c,.14))
    }
  }

  /** Barrel tiles follow two concave slopes. Overlaps and half-round caps pick up the grazing sun. */
  function roof(w:number,d:number,y:number,h:number,c:number,wing=.15,z0=-d/2+.47,x0=0,landing?:(x:number,z:number)=>number) {
    const n=Math.ceil(w/.238), m=Math.ceil(d*2.05)
    const golden=c===tile
    const ridge=golden?0x7a6453:dim(c,1.22)
    for(const side of [-1,1]){
      const top=(i:number,t:number,dy=0):P=>{
        const x=(i/n-.5)*2
        return [x0+x*(w/2+wing*t*t),y+h*(1-t)*(1-.28*t)+wing*Math.pow(Math.abs(x),9)*(.65+.75*t)+dy,z0+side*t*d/2]
      }
      roofChannels(root,n,(i,t)=>top(i,t,.037),false,landing)
      for(let i=0;i<n;i++){
        const row=tint(dim(c,golden?.62:.70),.62)
        for(let k=0;k<m;k++){
          const t=k/m,b=(k+1)/m
          const tileColor=tint(row,.86), rise=.023+rand()*.017
          face(top(i,t),top(i,b,rise),top(i+1,b,rise),top(i+1,t),tileColor)
          face(top(i,b,rise),top(i,b,-.009),top(i+1,b,-.009),top(i+1,b,rise),dim(tileColor,.31))
          const cap=tint(golden?0xf1b67e:dim(row,1.74),.69)
          for(const s of [-1,1]) {
            face(top(i,t,.096),top(i,b,.103),top(i+.146*s,b,.089),top(i+.146*s,t,.076),cap)
            face(top(i+.146*s,t,.076),top(i+.146*s,b,.089),top(i+.279*s,b,.022),top(i+.279*s,t,.008),dim(cap,.905))
          }
          if((i===0||i===n-1)){
            const edge=i===0?0:n
            rod(top(edge,t,.042),top(edge,b,.045),.093,tint(ridge))
            face(top(edge,t),top(edge,b),top(edge,b,-.21),top(edge,t,-.21),oak)
          }
        }
        face(top(i,1),top(i+1,1),top(i+1,1,-.20),top(i,1,-.20),bark)
        rod(top(i,.965,-.025),top(i,1.019,-.025),.09,tint(ridge),7)
        rod(top(i,1.02,-.025),top(i,1.024,-.025),.045,tint(c))
        rod(top(i,.77,-.14),top(i,1.008,-.13),.054,tint(golden?pine:oak),5)
        if(side===1){
          rod(top(i,0,.05),top(i+1,0,.05),.117,tint(ridge))
          rod(top(i,0,.15),top(i+1,0,.15),.053,tint(light),5)
        }
      }
      for(const i of [0,n]){
        const p=top(i,0,.10),extra=i===0?-1:1
        rod(p,[p[0]+extra*.10,p[1]+.28,p[2]],.093,ridge,7,.036)
        if(wing>.15){
          const a=top(i,1),b:P=[a[0]+extra*.26,a[1]+.16,a[2]+.13*side]
          rod(a,b,.108,ridge,7,.064)
          orb(...b,.06,.085,.06,light)
        }
      }
      if(side===1)for(const s of [-1,1]){
        const edge=x0+s*(w/2-.47)
        for(const slope of [-1,1]){
          const p=(t:number):P=>[edge,y+h*(1-t)*(1-.28*t),z0+slope*d*t/2]
          for(let k=0;k<m;k++) face(p(k/m),p((k+1)/m),[edge,y-.44,p((k+1)/m)[2]],[edge,y-.44,p(k/m)[2]],golden?oak:lime)
        }
        box(edge,y-.24,z0,.16,.16,d-.60,oak)
        box(edge,y+h*.38,z0,.15,h+.16,.14,oak)
      }
    }
  }

  function blocks(x:number,y:number,z:number,w:number,d:number,h:number,rows:number,c:number,spread=1){
    box(x,y+h/2,z,w-.055,h,d-.055,dim(c,.21))
    for(let k=0;k<rows;k++){
      const b=y+h*(k+.5)/rows
      for(const s of [-1,1]){
        for(const which of [0,1]){
          const width=which?d-.25:w
          let left=-width/2
          while(left<width/2-.02) {
            let size=(.38+rand()*.56)*spread
            if(width/2-left<size+.3)size=width/2-left
            const u=left+size/2,thick=.15+.052*rand()
            const cc=tint(c,.97)
            if(rows>2) {
              const middle=b+.024*jitter(), hh=h/rows*.478, ww=size*.483
              const ring=[[-ww,-hh*.71],[-ww*.72,-hh],[ww*.81,-hh],[ww,-hh*.58],[ww,hh*.75],[ww*.76,hh],[-ww*.62,hh],[-ww,hh*.72]]
              const point=(a:number,t:number,l:number):P=>which?[x+s*(w/2+l),middle+t,z+u+a]:[x+u+a,middle+t,z+s*(d/2+l)]
              const inner:P[]=[],outer:P[]=[],base:P[]=[]
              for(const [a,t] of ring) {
                const dx=jitter()*.044,dy=jitter()*.052
                base.push(point(a+dx,t+dy,-.058))
                inner.push(point(a+dx,t+dy,.024+rand()*.022))
                outer.push(point(a*.785+dx,t*.765+dy,.058+rand()*.058))
              }
              const mid=point(jitter()*.121,jitter()*.065,.103+rand()*.037)
              for(let j=0;j<8;j++){
                const k=(j+1)%8
                face(base[j],base[k],inner[k],inner[j],dim(cc,.65))
                face(inner[j],inner[k],outer[k],outer[j],tint(cc,.31))
                tri(outer[j],outer[k],mid,tint(cc,.245))
              }
            }else box(x+(which?s*(w/2-.062):u),b+jitter()*.014,z+(which?u:s*(d/2-.069)),which?thick:size-.019,h/rows-.017,which?size-.019:thick,cc)
            left+=size
          }
        }
      }
    }
  }
  function lattice(x:number,y:number,z:number,w:number,h:number,c:number,lit=false){
    box(x,y,z,w,h,.070,lit?0xb37a46:iron)
    for(const s of [-1,1]){
      box(x+w*.5*s,y,z+.038,.073,h+.10,.088,c)
      box(x,y+s*h/2,z+.045,w+.17,.072,.091,c)
    }
    const n=Math.round(w/.155),m=Math.round(h/.22)
    for(let i=1;i<n;i++)box(x+w*(i/n-.5),y,z+.058,.026,h,.04,c)
    for(let i=1;i<m;i++)box(x,y+h*(i/m-.5),z+.068,w,.029,.027,c)
  }
  function ceramic(x:number,y:number,z:number,r:number,h:number,c=oak) {
    post(x,y,z,h*.54,r*.62,c,10,r)
    post(x,y+h*.54,z,h*.30,r,c,10,r*.70)
    post(x,y+h*.84,z,h*.1,r*.65,c,10,r*.59)
    post(x,y+h*.94,z,h*.06,r*.75,dim(c,1.43),10)
    post(x,y+h,z,.005,r*.581,0x1c110d,10)
  }
  function lamp(x:number,y:number,z:number,size=1){
    const r=.14*size
    post(x,y+r,z,.53,.02,iron)
    for(const s of [-1,1])post(x,y+.24*s*size-.035,z,.065,r*1.26,bark)
    for(let i=0;i<6;i++)post(x+r*cos(i*PI/3),y-size*.236,z+r*sin(i*PI/3),.45*size,.014,oak,5)
    flush()
    post(x,y-size*.22,z,.44*size,r,0xffc05a,8)
    post(x,y-size*.165,z,.30*size,r*1.016,0xffdf8e,8)
    flush(true)
  }
  function lion(x:number,z:number,s:number){
    for(const [y,w,h] of [[.08,.85,.16],[.30,.69,.30],[.48,.82,.12],[.565,.77,.05]])box(x,y,z,w,h,w+.09,tint(stone))
    orb(x,.904,z-.058,.27,.39,.32,stone)
    for(const side of [-1,1]){
      orb(x+side*.16,.78,z-.10,.16,.19,.21,stone)
      post(x+side*.134,.63,z+.172,.43,.076,light,6,.086)
      orb(x+side*.144,.66,z+.231,.096,.069,.141,light)
    }
    orb(x,1.264,z+.135,.239,.242,.214,light)
    orb(x,1.21,z+.33,.135,.097,.10,stone)
    orb(x,1.269,z+.383,.065,.052,.068,ash)
    for(const t of [-1,1]){
      orb(x+t*.093,1.333,z+.317,.026,.034,.033,ash)
      orb(x+t*.159,1.413,z+.005,.126,.079,.127,stone)
    }
    for(let i=0;i<16;i++)orb(x+.217*cos(i*PI/8),1.24+.24*sin(i*PI/8),z+.055,.063,.08,.082,tint(stone),5)
    orb(x+s*.15,.694,z+.3,.10,.104,.099,stone)
  }

  function hall(){
    site('Hall of the autumn court',1189,277,.026)
    pools.push([-1.53,1.958,-1.323],[-.183,1.659,-.543],[1.72,2.678,.429],[-1.72,2.678,.429])
    blocks(0,-.11,-1.86,8.73,5.27,.59,2,stone)
    box(0,.46,-1.9,8.86,.14,5.47,light)
    for(let k=0;k<4;k++){
      const y=.126*(4-k)
      box(0,y/2-.015,.96+k*.315,5.61,y+.024,.321,tint(stone))
      for(let i=0;i<7;i++)box((i-3)*.8,y-.005,.97+k*.315,.791,.058,.333,tint(light))
    }
    box(0,2.28,-4.11,8.25,3.64,.25,lime)
    box(0,3.91,-2.1,8.12,.22,4.32,bark)
    box(0,.58,-2.08,8.10,.10,4.31,bark)
    for(let k=0;k<21;k++) for(let j=0;j<6;j++) box(k*.38-3.8,.633,-j*.411-.128,.369,.057,.402,tint(pine,.41))
    box(0,1.95,-2.57,7.78,3.29,.1,0x472311)
    for(let i=-5;i<=5;i++){
      box(i*.65,2.16,-2.49,.071,3.37,.12,pine)
      for(let k=0;k<3;k++)box(i*.65,.76+k*.43,-2.375,.65,.07,.18,honey)
    }
    for(const s of [-1,1]){
      box(s*4.024,2.344,-2.03,.198,3.728,4.52,lime)
      box(s*3.69,2.32,-.22,.78,3.712,.23,lime)
      box(s*2.31,2.30,-.14,1.991,3.6,.17,bark)
      for(let i=0;i<2;i++){
        const x=s*(1.823+i*.881)
        box(x,2.09,-.048,.896,3.04,.112,oak)
        lattice(x,2.51,.037,.721,1.71,pine)
        box(x,1.101,.039,.733,.876,.078,pine)
        box(x,1.11,.079,.634,.702,.048,oak)
        post(x,.557,.14,3.24,.033,oak)
      }
      for(const k of [2.17,3.92]){
        const x=s*k
        post(x,.54,.343,.30,.273,tint(ash))
        post(x,.764,.343,3.391,.186,tint(oak),12,.157)
        for(let i=0;i<4;i++)box(x,3.477+i*.158,.36+i*.101,.49+i*.188,.123,.473+i*.136,i%2===0?bark:pine)
      }
      for(let k=0;k<4;k++)box(s*4.081,.741+k*1.02,-1.97,.14,.114,4.36,oak)
      box(s*4.068,2.204,.111,.189,3.64,.158,oak)
      lion(s*3.053,1.49,s)
      lamp(s*1.582,2.837,.493)
      box(s*1.328,2.073,.033,.126,2.988,.241,bark)
      box(s*1.388,2.065,.151,.047,2.869,.069,pine)
    }
    for(let i=0;i<8;i++){
      const x=-2.159+i*.26
      ceramic(x,1.368,-1.232+jitter()*.32,.068+.067*rand(),.115+rand()*.192,tint(i%2?oak:honey))
    }
    box(-1.163,1.291,-1.283,2.27,.132,.753,pine)
    for(const x of [-2.20,-.106])for(const z of [-1.572,-.987]){
      box(x,.937,z,.078,.76,.08,bark)
      box(x,.857,-1.29,.043,.089,.611,oak)
      box(-1.15,.865,z,2.038,.047,.054,bark)
    }
    for(let k=0;k<6;k++){
      const z=.135-k*.394
      box(-2.35,.908,z,.175,.661,.102,bark)
      box(-2.347,1.431,z,.734,.119,.381,pine)
      ceramic(-2.179,1.508,z,.115,.251,tint(honey))
    }
    for(let k=0;k<4;k++)box(-1.04,.741+k*.458,-1.812,2.903,.065,.232,bark)
    for(let k=0;k<6;k++)box(-2.401+k*.519,1.39,-1.95,.067,1.423,.092,oak)
    box(-.433,1.756,-1.677,.687,.067,.287,0x8f4d1f)
    lamp(-1.711,2.083,-1.211,.672)
    for(let k=0;k<3;k++)box(0,3.584+.177*k,.235,8.53,.158,.388,k===1?pine:bark)
    roof(9.072,6.465,4.046,2.004,tile,.31,-2.22,0,(x,z)=>{
      if(z<0)return -.08
      if(Math.abs(x)<=2.8)return .126*(4-Math.floor((z-.804)/.315))+.024
      if(Math.abs(Math.abs(x)-3.053)<.26)return 1.44
      return 0
    })
    // Narrow pent roof across the gable end of the main building.
    roofChannels(root,24,(i,t)=>[4.128+1.055*t,4.452-.582*t,.858-i*.23])
    for(let k=0;k<24;k++){
      const z=.858-k*.23
      face([4.128,4.421,z],[4.128,4.421,z-.23],[5.183,3.839,z-.23],[5.183,3.839,z],tint(0x835333))
      rod([4.127,4.446,z],[5.209,3.853,z],.069,tint(0xa5693a,.55))
    }
    box(5.075,3.73,-1.914,.107,.179,5.626,bark)
    ceramic(-4.763,0,.552,.412,1.02)
    ceramic(4.995,0,1.45,.317,.909,ash)
    ceramic(5.586,0,1.118,.401,.686)
  }

  function tower(u:number,v:number) {
    site('Watch pavilion',u,v)
    blocks(0,-.15,0,2.94,2.94,1.656,4,0xc9b092,.86)
    blocks(0,1.506,0,2.84,2.84,2.167,6,0xd8bea1,.87)
    box(0,3.671,0,3.046,.191,3.046,ash)
    box(0,3.825,0,2.859,.192,2.859,oak)
    for(const s of [-1,1]){
      for(const t of [-1,1]){
        box(s*1.071,5.031,t*1.071,.171,2.26,.171,bark)
        box(s*1.088,5.806,t*1.088,.385,.168,.385,oak)
      }
      for(const y of [4.00,4.385,4.676,5.953]){
        box(0,y,1.119*s,2.571,.114,.117,oak)
        box(1.119*s,y,0,.117,.114,2.571,oak)
      }
      for(const k of [-1,0,1]){
        box(.586*k,4.289,1.126*s,.062,.68,.079,pine)
        box(1.126*s,4.289,.586*k,.079,.68,.062,pine)
      }
      for(const axis of [0,1]){
        const point=(t:number,a:number):P=>[axis?s*t*1.52:a*t*1.52,7.315-1.299*t+.055*t*a*a,axis?a*t*1.52:s*t*1.52]
        roofChannels(root,13,(i,t)=>{
          const p=point(t,2*i/13-1)
          p[1]+=.028
          return p
        })
        for(let i=0;i<9;i++){
          for(let k=0;k<13;k++){
            const f=i/9,b=(i+1)/9,x=2*k/13-1,e=x+2/13
            face(point(f,x),point(f,e),point(b,e),point(b,x),tint(stone,.66))
          }
          rod(point((i+1)/9,-1),point((i+1)/9,1),.026,bark,4)
        }
        rod(point(1,-1),point(1,1),.101,oak)
        rod(point(0,-1),point(1,-1),.074,ash)
        rod(point(0,1),point(1,1),.074,ash)
      }
    }
    post(0,7.18,0,.369,.093,ash,7,.045)
  }
  function wallAt(cx:number,cz:number,w:number,angle:number,h=2.413) {
    siteWorld('Garden wall',cx,cz,angle)
    box(0,h/2-.039,0,w,h+.125,.284,lime)
    blocks(0,-.092,0,w,.384,.412,2,stone)
    box(0,h-.111,0,w,.185,.483,oak)
    for(const s of [-1,1]){
      face([-w/2,h,0],[w/2,h,0],[w/2,h-.12,s*.38],[-w/2,h-.12,s*.38],shale)
      for(let x=-w/2;x<w/2;x+=.161)rod([x,h+.085,0],[x,h-.119,s*.39],.059,tint(shale,.61),6)
    }
    rod([-w/2,h+.116,0],[w/2,h+.116,0],.091,ash)
    for(let x=-w/2;x<=w/2;x+=5.45)box(x,h/2-.048,0,.165,h,.339,stone)
  }
  function wall(u:number,v:number,b:number,f:number,h=2.413) {
    const p1=at(u,v), p2=at(b,f), d=p2.clone().sub(p1)
    wallAt((p1.x+p2.x)/2,(p1.z+p2.z)/2,d.length(),Math.atan2(-d.z,d.x),h)
  }
  function wallWorld(x1:number,z1:number,x2:number,z2:number,h=2.413) {
    const dx=x2-x1, dz=z2-z1
    wallAt((x1+x2)/2,(z1+z2)/2,Math.hypot(dx,dz),Math.atan2(-dz,dx),h)
  }

  function cask(x:number,y:number,z:number,r:number,h:number,sealed=false,c=pine){
    post(x,y,z,h,r,c,12,r*1.084)
    post(x,y+h,z,.009,r*.913,sealed?tint(c):iron,12)
    for(const a of [.11,.67,.94])post(x,y+h*a,z,.041,r*(1.035+.085*a),sealed?ash:bark,12)
    for(let k=0;k<11;k++){
      const a=2*PI*k/11,dx=r*cos(a),dz=r*sin(a)
      rod([x+dx,y,z+dz],[x+dx*1.096,y+h,z+dz*1.096],.011,dim(c,.57),3)
    }
  }
  function woodTable(x:number,z:number,w:number,d:number,h:number){
    for(const s of [-1,1])for(const t of [-1,1]) {
      const a=x+s*(w/2-.08),b=z+t*(d/2-.08)
      box(a,h/2-.049,b,.084,h+.07,.082,bark)
      if(t===1)box(a,h*.34,z,.053,.087,d-.093,oak)
      if(s===1)box(x,h*.765,b,w,.118,.083,oak)
    }
    for(let i=0;i<4;i++)box(x,h-.056,z+d*(i/4-.375),w+.057,.108,d/4-.009,tint(pine,.56))
  }
  function door(x:number,z:number,y:number,w:number,h:number,deep=false) {
    box(x,y+h/2,z,w,h,.09,iron)
    for(let k=0;k<8;k++)box(x+w*((k+.5)/8-.50),y+h/2,z+.048,w/8-.008,h,.044,tint(deep?bark:oak,.65))
    for(const s of [-1,1]){
      box(x+s*w/2,y+h*.50,z+.079,.105,h+.157,.10,bark)
      box(x,y+h/2+s*(h/2-.143),z+.081,w,.093,.069,pine)
      box(x,y+h/2+s*(h/2+.046),z+.079,w+.19,.12,.12,oak)
      orb(x+s*.081,y+h*.531,z+.155,.033,.056,.028,honey)
    }
  }
  /** Modest plaster-and-timber bays, with masonry and darker eaves at the edges of the frame. */
  function buildHouseAt(name:string,cx:number,cz:number,angle:number,w:number,d:number,h:number,rise:number,style:number,roofOverride?:number) {
    siteWorld(name,cx,cz,angle)
    const hh=style===1?1.05:.456
    blocks(0,-.16,-d/2,w+.043,d+.074,hh+.164,Math.round(hh*3),ash,.987)
    box(0,h/2+hh/2+.056,-d/2,w,h-hh+.12,d,tint(lime,.38))
    for(const s of [-1,1]){
      box(s*w/2,h/2,-d/2,.112,.125,d,dim(oak,1.16))
      box(s*(w/2-.053),h/2,-d+.041,.183,h,.157,oak)
      box(s*(w/2-.053),h/2,.03,.183,h,.131,bark)
      box(s*w/2,h-.21,-d/2,.119,.157,d+.18,oak)
      if(style===2){
        // Narrow windows on the street-facing gables of the market.
        box(s*(w/2+.031),1.338,-d*.60,.061,.747,.934,iron)
        for(let k=-3;k<=3;k++)box(s*(w/2+.078),1.338,-d*.60+k*.159,.049,.877,k%3===0?.061:.033,oak)
        for(let k=-1;k<=1;k++)box(s*(w/2+.078),1.338+k*.395,-d*.60,.067,.052,1.024,pine)
      }
    }
    for(const y of [hh,h-.257])box(0,y,.029,w,.108,.133,oak)
    for(let x=-w/2+1.865;x<w/2;x+=1.865)box(x,h*.496,.014,.115,h,.126,oak)
    if(style!==1){
      if(style===2) {
        lattice(-.86,1.56,.10,1.35,1.28,pine)
        door(.543,.085,.071,.904,2.252,true)
        for(let i=0;i<6;i++)box(-1.052,.32+i*.27,.267,1.194,.075,.24,tint(oak))
      }else{
        door(-w*.22,.06,.06,1.104,1.892)
        lattice(w*.205,1.36,.061,1.02,.738,oak)
      }
    }
    const roofColor=roofOverride??(style===1?0x5b5b5c:0x666059)
    roof(w+.942,d+.934,h+.074,rise,roofColor,.105,-d/2)
    if(style===1){
      // Small weathered rafts of moss, broken up on the slopes.
      for(let k=0;k<253;k++){
        const t=rand(),x=(w-.41)*jitter(),z=-d/2+t*(d+.934)/2
        if(Math.sin(x*2.57+z)<-.45)continue
        const y=h+.129+rise*(1-t)*(1-.28*t)
        const r=.05+rand()*.12
        face([x-r,y-r*.38,z+r*.63],[x+r*.72,y-r*.32,z+r*.55],[x+r,y+r*.47,z-r*.74],[x-r*.74,y+r*.43,z-r*.65],tint(rand()<.63?0x787637:0xa89a48,.89))
      }
    }
  }
  function house(name:string,u:number,v:number,angle:number,w:number,d:number,h:number,rise:number,style:number) {
    const p=at(u,v)
    buildHouseAt(name,p.x,p.z,angle,w,d,h,rise,style)
  }
  function market(){
    flush()
    courtyardMarket(scene)
    // Preserve the established seeded variation of all subsequent houses.
    seed=1788937878
  }

  function stackedWood(x:number,z:number,count:number,rows:number,alongWall=true){
    const span=count*.17
    for (const s of [-1,1]){
      const end=s*(span/2+.05)
      post(x+(alongWall?end:.24),-.11,z+(alongWall?.24:end),rows*.15+.18,.039,bark,6)
    }
    for(let row=0;row<rows;row++)for(let i=0;i<count-row%2;i++){
      const u=(i-(count-1-row%2)/2)*.17+.01*jitter()
      const y=.014+row*.146+.01*jitter()
      const depth=.29+jitter()*.102
      const point=(v:number):P=>[x+(alongWall?u:v),y,z+(alongWall?v:u)]
      const radius=.075+rand()*.014
      rod(point(-.265),point(depth),radius,tint(bark,.78),7)
      rod(point(depth),point(depth+.005),radius*.77,tint(honey,.72),7)
    }
  }

  // A clay-tiled pent roof above a gallery. The lower courses sit flatter
  // and the ends of the verge tiles turn up gently at the drip edge.
  function pentRoof(w:number,y:number,z:number,depth:number,rise:number){
    const columns=Math.ceil(w/.201), courses=Math.ceil(depth/.31)
    const point=(i:number,t:number,offset=0):P=>{
      const u=i/columns-.5
      return [w*u,y+rise*(1-t)*(1-.22*t)+.076*(2*u)**8+offset,z+t*depth]
    }
    roofChannels(root,columns,(i,t)=>point(i,t,.032),false,()=>y>3?2.04:-.08)
    for(let i=0;i<columns;i++){
      const tintBase=tint(0x655b4b,.59)
      for(let j=0;j<courses;j++){
        const a=j/courses,b=(j+1)/courses
        face(point(i,a),point(i+1,a),point(i+1,b,.022),point(i,b,.022),tint(tintBase,.74))
        face(point(i,b,.022),point(i+1,b,.022),point(i+1,b,-.04),point(i,b,-.04),bark)
        rod(point(i,a,.036),point(i,b,.061),.054,tint(tintBase,.86),6)
      }
      rod(point(i,.965,.04),point(i,1.019,.045),.073,tint(ash),8)
      if(i%2===0)rod(point(i,0,-.112),point(i,1,-.1),.053,oak,6)
    }
    for(const i of [0,columns]){
      rod(point(i,0,.055),point(i,.5,-.014),.092,ash)
      rod(point(i,.5,-.014),point(i,1,.093),.102,tint(ash))
    }
    box(0,y-.081,z+depth-.031,w,.144,.107,bark)
    box(0,y-.01,z+depth-.02,w,.035,.117,pine)
  }

  function gableBalcony(){
    // The projecting gallery faces the garden. The eaves of the main
    // roof run along the sides, above the single-storey flanking houses.
    const x=-16.2,z=23.62,w=5.8,d=7.1
    siteWorld('South west lane',x,z)
    blocks(0,-.145,-d/2,w+.09,d+.08,.45,2,ash)
    box(0,2.11,-d/2-.55,w,3.67,d-1.1,lime)
    for(const side of [-1,1]){
      const edge=side*w/2
      // Two side bays frame recessed doors on both levels.
      box(side*2.15,2.11,-.543,1.5,3.69,1.12,tint(lime,.16))
      box(side*1.48,2.09,-.03,.151,3.75,.16,bark)
      box(edge,1.995,-.053,.163,3.91,.194,oak)
      box(edge,1.995,-d+.055,.163,3.91,.194,oak)
      for(const height of [.41,2.29,3.81]){
        box(edge,height,-d/2,.144,.11,d+.24,oak)
        box(2.15*side,height,.036,1.48,.11,.141,oak)
      }
      for(const offset of [1.6,3.54,5.48]){
        box(edge,2.02,-offset,.107,3.69,.118,oak)
        box(edge,3.095,-offset+.57,.069,.723,.773,iron)
        for(let k=-2;k<=2;k++)box(side*2.961,3.095,-offset+.57+k*.159,.068,.747,.035,pine)
        for(const t of [-1,1])box(side*2.954,3.095+t*.366,-offset+.57,.083,.065,.865,oak)
      }
      // The white piers carry the front balcony joists over the entry.
      const px=side*1.34
      box(px,1.08,.59,.37,2.19,1.27,lime)
      blocks(px,-.11,.595,.42,1.36,.45,2,ash)
      box(px,2.09,.6,.45,.157,1.44,oak)
      box(px,3.13,1.137,.14,1.83,.14,bark)
      box(px,3.824,1.137,.33,.156,.23,oak)
      rod([px,3.46,1.137],[px-side*.361,3.793,1.137],.05,pine,6)
      box(px,3.88,.095,.137,.139,2.54,oak)
      for(const y of [2.391,2.86,2.96]){
        box(px,y,.54,.093,.062,1.24,oak)
      }
      for(let k=0;k<7;k++)box(px,2.607,k*.164,.054,.51,.051,oak)
    }
    for(let i=0;i<12;i++)box(0,2.203,-1.024+i*.20,3.08,.123,.19,tint(pine))
    box(0,2.19,1.298,3.197,.168,.101,bark)
    for(const y of [2.39,2.859,2.963])box(0,y,1.143,2.73,.067,.078,oak)
    for(let i=-8;i<=8;i++)box(i*.146,2.627,1.143,.044,.54,.053,tint(pine))
    box(0,3.792,1.132,2.761,.127,.144,bark)
    door(0,-1.06,.291,1.71,1.738,true)
    lattice(0,3.18,-1.013,2.267,1.438,pine)
    for(const s of [-1,1])box(s*.378,3.18,-.911,.057,1.51,.082,oak)
    blocks(0,-.097,.53,2.37,1.19,.367,2,stone)
    box(0,.004,1.286,2.265,.185,.345,stone)
    pentRoof(3.28,4.024,-.047,1.568,1.18)
    pentRoof(3.18,1.993,1.21,.474,.332)
    ceramic(-2.319,-.077,.46,.412,.695,0x826044)
    ceramic(-1.904,-.071,.952,.268,.47,ash)
    ceramic(1.91,-.075,.676,.27,.64,oak)
    ceramic(2.481,-.073,.48,.352,.858,ash)
    ceramic(2.741,-.074,1.071,.257,.49,pine)
    siteWorld('Garden-facing gable',x,z-d/2,PI/2)
    roof(d+.942,w+.934,3.964,2.318,0x5a5552,.126,0)
  }

  function laneHouses(){
    gableBalcony()
    // Timber infill under the low tiled link to the cottage by the road.
    siteWorld('Rear of west lane',-8.692,23.691)
    const width=8.6
    blocks(0,-.122,-1.807,width,3.68,.521,2,ash)
    box(0,1.272,-1.948,width,1.751,3.398,lime)
    for(const x of [-4.19,-2.124,0,2.124,4.19]){
      post(x,.36,-.021,1.7,.084,bark)
      box(x,1.916,.009,.28,.126,.236,oak)
    }
    for(const x of [-3.16,1.061,3.16]){
      lattice(x,1.203,-.189,1.67,.987,oak)
      box(x,.673,-.123,1.813,.11,.265,pine)
    }
    door(-1.063,-.221,.198,1.183,1.672,true)
    box(-1.06,.015,.24,1.42,.18,.478,stone)
    box(0,2.033,-.032,width,.151,.219,oak)
    roof(width+.76,4.61,2.156,1.06,0x635950,.081,-1.8)
    cask(-3.5,-.075,.411,.343,.74,true)
    cask(-2.957,-.07,.71,.227,.53,false)
    stackedWood(2.382,.296,12,3)

    // Keep the southbound path open beside the wood store.
    buildHouseAt('Moss roof',.987,25.532,PI/2,7.336,5.21,2.218,1.762,1)
    door(-1.852,.042,.17,1.074,1.776,true)
    box(-1.852,.018,.256,1.285,.18,.554,stone)
    for(const x of [.123,1.933])lattice(x,1.535,.049,1.251,.55,pine)
    stackedWood(1.064,.416,18,4)
    stackedWood(-4.062,-3.487,11,3,false)
    for(const s of [-1,1]){
      const edge=s*3.718
      box(edge,2.92,-2.605,.121,1.31,.12,bark)
      for(const t of [-1,1]){
        rod([edge,2.3,-2.605+t*1.365],[edge,2.986,-2.605],.061,oak)
      }
    }
  }

  function thatch(){
    site('Thatched farm',1317,711,.027)
    blocks(0,-.165,-1.914,6.06,3.785,.905,4,0x8c7863,.82)
    box(0,1.777,-1.904,6.002,2.157,3.736,0xc7af8c)
    box(0,2.211,.045,6.118,.14,.156,bark)
    box(0,2.407,-3.811,6.114,.145,.133,bark)
    for(const s of [-1,1]){
      tri([s*2.991,2.774,0],[s*2.991,2.774,-3.83],[s*2.991,4.485,-1.914],lime)
      box(s*3.022,2.752,-1.917,.159,.18,4.136,bark)
      post(s*3.051,2.833,-1.914,1.546,.073,oak)
      for(const t of [-1,1]){
        rod([s*3.049,2.834,-1.914+t*1.018],[s*3.049,3.494,-1.914],.062,oak)
        rod([s*3.357,2.561,-1.914+t*2.234],[s*3.357,4.345,-1.914],.091,bark)
        for(let i=0;i<7;i++){
          const y=.894+i*.243
          const count=i%2?3:2
          for(let k=0;k<count;k++){
            const z=-1.91+t*(.453+1.42*(k+.5)/count)
            box(s*3.023,y,z,.07+.046*rand(),.225,.988*1.42/count,tint(0xa89071,.77))
          }
        }
      }
      for(let i=-2;i<=2;i++)box(s*3.061,1.407,-1.889+i*.123,.074,1.112,.036,pine)
      for(const y of [.866,1.426,1.951])box(s*3.064,y,-1.889,.081,.071,.83,oak)
      box(s*2.937,1.256,.026,.13,2.672,.157,bark)
      box(s*2.277,1.233,.021,.118,2.668,.092,oak)
      box(s*3.014,1.41,-1.892,.072,1.126,.589,bark)
      for(const t of [-1,1])box(s*3.041,1.404,-1.89+t*.32,.093,1.134,.078,pine)
      box(s*3.037,1.967,-1.915,.058,.12,3.897,oak)
      box(s*3.024,.498,-1.915,.079,.091,3.886,ash)
      lattice(s*1.661,1.398,.042,.625,.808,oak)
    }
    door(-.34,.117,.147,.899,2.014)
    box(-.341,.028,.261,1.241,.271,.67,stone)
    box(-.326,.002,.666,1.494,.131,.318,light)
    const straw=0xb79a72
    for(const s of [-1,1]){
      // Broken fringes, bundles and fine combing follow the crest to the dripline.
      const surface=(x:number,t:number,offset=0):P=>[
        x*(.975+.025*t),
        4.581-1.615*t-.446*t*t-.153*t**5+.042*cos(1.414*x)+.038*cos(4*x)+offset,
        -1.911+s*(2.453*(1.16*t-.16*t*t)-.027*t*cos(1.877*x))]
      roofChannels(root,43,(i,t)=>surface(7.14*(i/43-.5),t*1.034,-.04),true)
      for(const edge of [-3.57,3.57]){
        for(let i=0;i<18;i++){
          const a=i/18,b=(i+1)/18
          face(surface(edge,a),surface(edge,b),surface(edge,b,-.212),surface(edge,a,-.212),tint(0x82643f))
          for(let k=0;k<5;k++){
            const x=edge+.058*jitter(),y=-k*.043+.018*jitter()
            rod(surface(x,a,y),surface(x,b,y),.024,tint(straw,.94),4)
          }
        }
      }
      for(let i=0;i<98;i++){
        const x=-3.57+i*.073, c=tint(straw,.53)
        const t=.991+rand()*.049
        const height=jitter()*.071
        for(let j=0;j<4;j++){
          const a=j*t*.25,b=(j+1)*t*.25
          face(surface(x,a,height),surface(x,b,height),surface(x+.084,b,height),surface(x+.084,a,height),c)
        }
        const end=surface(x,t,height)
        rod(surface(x,.86,-.138),end,.113,tint(dim(c,.682)),5,.057)
        for(let k=0;k<10;k++){
          const a=x+rand()*.08,dy=rand()*.117+height,tip=t+jitter()*.11
          let prev=surface(a,0,dy)
          const fiber=tint(c,1.5)
          for(let j=1;j<=4;j++){
            const next=surface(a+.107*jitter()+.068*sin(a*9+j),tip*j/4,dy+jitter()*.085)
            rod(prev,next,.0151,fiber,3,j===4?.003:.015)
            prev=next
          }
        }
        for(let j=0;j<5;j++){
          const x1=x+j*.021
          rod(surface(x1,.859,.066),surface(x1+.083*jitter(),t+.065*rand(),-.069),.017,tint(c,1.41),3,.003)
        }
      }
      for(let k=0;k<6;k++)for(let i=0;i<48;i++){
        const a=-3.496+i*.147
        rod(surface(a,k*.019,.156),surface(a+.15,k*.019,.154),.041,tint(straw,.92),4)
      }
      // Split bamboo binds the ridge. Dark loops pass over both slopes.
      for(let i=-4;i<=4;i++){
        const x=i*.778
        rod(surface(x,.022,.204),surface(x,.158,.184),.022,oak)
        rod(surface(x,.022,.204),surface(x,0,.229),.026,oak)
        rod(surface(x,.148,.14),surface(x+.08,.41,.123),.016,pine,4)
      }
    }
    ceramic(.802,-.077,.441,.293,.684)
    ceramic(1.412,-.077,.344,.245,.566,honey)
    cask(3.56,-.076,-1.258,.361,.864,true)
    cask(3.535,-.076,-2.188,.307,.645)
    stackedWood(3.472,-3.195,6,4,false)
    for(let k=0;k<7;k++)rod([2.5+rand()*.38,-.037,.702],[2.433+rand()*.48,1.101,.131],.048,tint(pine))
    // Bamboo rack, baskets and a woven screen leaning against the hut.
    for(let j=0;j<12;j++)rod([1.644+.059*j,-.11,.751],[1.598+.059*j,1.047,.235],.024,tint(honey),4)
    for(let j=0;j<7;j++)rod([1.641,.145*j,.713-.069*j],[2.275,.145*j,.731-.069*j],.017,oak,3)
    cask(1.244,-.076,1.019,.344,.496,false,pine)
    for(const sign of [-1,1]) {
      rod([sign*2.9,.23,.156],[sign*2.9,2.45,.156],.043,oak)
      if(sign<0)cask(-2.672,-.076,.48,.232,.787,false,bark)
    }
    // Two drying bays share a frame, with a short stretch of open slats.
    siteWorld('Drying racks',22.91,6.663,-.031)
    for(const x of [-2.074,0,2.074])for(const z of [-.641,.641]){
      const h=2.178-.386*z
      rod([x,-.16,z],[x+.049,h,z],.077,tint(oak),7,.061)
      rod([x,h-.537,z],[x+(x>0?-.51:.51),h,z],.045,pine)
      if(z>0)rod([x,1.852,.866],[x,2.472,-.77],.069,oak)
      if(x===0)rod([-2.301,h,z],[2.301,h,z],.057,oak)
      for(let i=0;i<3;i++)post(x+.035,h-.133+i*.031,z,.027,.089,tint(honey),8)
    }
    for(let i=0;i<65;i++){
      const x=-2.227+i*.0696,z=.87+rand()*.117
      const leftBay=x<-.18
      rod([x,1.856,z],[x,2.564,-.963],.034,tint(pine,.78),5)
      if(leftBay || x>.231){
        const end=z+.038+jitter()*.073
        face([x,2.62,-.941],[x+.074,2.62,-.941],[x+.074,1.905,end],[x,1.905,end],tint(straw,.67))
        for(let k=0;k<4;k++){
          const u=x+.018*k,tip=end+.145*rand()
          rod([u,2.66+jitter()*.04,-.948],[u+.065*jitter(),1.895-.44*(tip-end),tip],.015,tint(straw,.79),4,.012)
        }
      }
    }
    for(let i=-1;i<=1;i++)rod([-2.36,2.301-.226*i,.566*i],[2.352,2.301-.226*i,.566*i],.028,oak)
    woodTable(-1.037,.029,1.721,.689,.843)
    for(const x of [-1.563,-1.041,-.519]){
      post(x,.846,.035,.072,.234,pine,14,.272)
      post(x,.919,.035,.013,.235,0xb7813d,14)
      for(let j=0;j<13;j++){
        const r=.166*Math.sqrt(rand()),angle=rand()*2*PI
        orb(x+r*cos(angle),.947,.035+r*sin(angle),.043,.036,.039,tint(0xb46327,.68),5)
      }
    }
    cask(2.549,-.079,.676,.316,.824)
    cask(2.989,-.079,.067,.331,.598,true)
    ceramic(-2.732,-.079,.317,.238,.561,ash)
    ceramic(-2.533,-.079,.789,.186,.385,oak)
    for(let i=0;i<4;i++){
      const x=-2.082-i*.814
      post(x,-.125,-.64,1.189+jitter()*.242,.045,tint(oak),6,.034)
      if(i<3){
        for(const h of [.317,.903])rod([x,h,-.64],[x-.827,h+jitter()*.068,-.64],.035,pine)
        rod([x,.331,-.64],[x-.827,.898,-.64],.024,oak)
      }
    }
  }

  function rearCompound(){
    flush()
    seed=904123
    // Enclose the existing courtyard walls behind West Tower and East Lane.
    wallWorld(-8.36,-25.88,-8.36,-31.8)
    wallWorld(-8.36,-31.8,15.10,-31.8)
    wallWorld(15.10,-27.0,15.10,-31.8)
    // West orange-tile wing flush against wall4, facing +X into the rear yard.
    buildHouseAt('Rear west wing',-4.75,-21.8,-PI/2,5.6,3.5,2.52,1.52,0,tile)
    ceramic(2.767,-.076,.643,.24,.55,ash)
    // NW corner pavilion + casks.
    buildHouseAt('Rear NW pavilion',-6.4,-28.2,0,3.3,3.0,2.25,1.22,0,0x6b5c50)
    cask(2.3,-.076,.6,.26,.62)
    cask(2.8,-.076,.2,.23,.54,true,oak)
    // Rear Hall (Hau Duong) closing the north side of the inner courtyard.
    buildHouseAt('Rear main hall',2.4,-27.3,0,8.2,4.2,2.62,1.58,0,0x615a52)
    ceramic(-4.5,-.076,.5,.27,.64,honey)
    ceramic(4.4,-.076,.4,.25,.58,ash)
    // NE corner shed.
    buildHouseAt('Rear NE shed',12.6,-28.6,0,3.4,2.7,2.15,1.12,0,0x665e55)
    // Two delicate inner courtyard timber shrines/kiosks.
    for(const [label,sx,sz] of [['Rear west shrine',-2.0,-24.4],['Rear east shrine',6.8,-24.8]] as const){
      siteWorld(label,sx,sz,0)
      blocks(0,-.08,0,1.25,1.25,.24,1,ash,.95)
      for(const px of [-.48,.48])for(const pz of [-.48,.48])post(px,.16,pz,1.42,.055,oak,6)
      box(0,.88,-.48,1.08,1.06,.08,bark)
      for(const s of [-1,1])box(s*.51,.88,0,.07,1.06,1.04,pine)
      roof(1.48,1.48,1.58,.58,0x665e55,.08,0)
    }
    flush()
  }

  hall()
  tower(1468,287)
  tower(1054,112)
  wall(919,133,1083,216)
  wall(1260,319,1516,444)
  wall(1516,444,1739,338)
  wall(1091,106,1302,4)
  wall(1137,106,1381,224)
  market()
  laneHouses()
  // Continue the east lane's original roof and masonry variation.
  seed=907532465
  house('East lane',1817,306,PI/2-.037,6.526,4.552,2.693,1.851,0)
  house('Recessed gate',1352,130,.04,2.987,1.514,2.488,1.02,0)
  thatch()
  rearCompound()
  flush()
}

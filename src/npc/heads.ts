import * as T from 'three/webgpu'
import { attribute, mix, texture } from 'three/tsl'

// Measured independently on each portrait, side elevation and rear elevation.
// Portrait centre X, scalp/eye/nose/lip/chin Y, cheek radius, profile ear X/Y,
// ear-to-chin height, rear centre X, top and nape Y, skull half-width in heads.
const landmarks = [
  [1281,137,222,255,281,318,61,574,130,54,901,133,158,.335],
  [1300,114,250,291,317,363,74,577,148,58,910,80,165,.35],
  [1300,106,243,288,311,351,72,577,135,56,908,98,166,.326],
  [1301,67,195,237,263,313,73,575,112,67,914,46,134,.365],
  [1301,94,250,288,310,350,78,576,133,55,905,71,178,.335],
  [1300,82,222,269,296,344,79,577,118,65,912,43,153,.334],
  [1300,108,249,295,323,365,80,573,140,58,912,76,161,.345],
  [1299,60,193,239,267,311,77,569,117,58,910,39,179,.343],
  [1302,93,249,290,323,356,87,578,150,59,910,70,191,.392],
  [1299,87,249,299,322,357,81,570,133,63,908,55,159,.34],
  [1300,62,218,261,291,351,83,575,118,63,909,44,142,.362],
  [1285,155,233,264,275,294,40,555,138,49,904,115,143,.334],
  [1304,98,248,299,320,362,78,573,135,58,913,63,160,.327],
  [1299,99,245,293,324,367,77,578,131,60,909,62,156,.344],
  [1299,86,241,284,309,351,77,580,133,61,909,82,164,.333],
  [1298,79,231,281,303,340,77,571,119,55,905,48,167,.329],
  [1297,125,229,267,284,321,60,574,137,56,905,125,175,.346],
  [1299,57,176,218,246,290,75,579,110,60,910,37,134,.345],
  [1303,105,212,256,279,320,68,572,137,54,911,135,176,.334],
  [1299,99,249,293,313,362,68,573,146,61,905,85,163,.334],
  [1299,105,256,297,321,368,80,572,137,61,914,66,157,.349],
  [1302,107,253,293,310,354,65,577,148,53,907,84,161,.324],
  [1297,89,243,291,315,361,79,578,133,62,914,103,158,.363],
  [1294,103,243,287,308,357,77,573,141,57,902,114,166,.332],
  [1298,91,246,294,321,368,80,566,139,58,910,100,174,.344],
  [1302,91,240,285,310,347,76,576,133,56,911,65,155,.335],
  [1299,67,235,290,324,374,97,570,128,67,913,51,190,.37],
  [1301,100,251,294,321,365,78,573,140,59,907,94,161,.34],
  [1296,63,212,245,272,307,80,576,144,61,913,48,185,.393],
  [1294,185,270,312,336,370,67,571,142,58,910,111,164,.327],
  [1299,91,247,292,322,370,82,574,137,63,911,94,157,.353],
  [1298,91,249,294,323,365,84,572,133,61,912,65,179,.358],
  [1299,88,248,298,322,368,86,574,143,57,909,68,167,.357],
  [1297,76,221,263,285,326,74,577,120,56,911,44,177,.339],
  [1297,95,244,289,316,359,80,575,135,59,909,64,158,.346],
]

const bell=(value:number)=>Math.exp(-value*value)
const smooth=(x:number,a:number,b:number)=>T.MathUtils.smoothstep(x,a,b)
const lerp=T.MathUtils.lerp
const tau=Math.PI*2
const {sin,cos,abs,max,min}=Math

// From the centre of the cranium, +Z faces the portrait camera. The chin
// plane is at Y=0, with the top of the skull one head length above it.
export function makeHead(id:number,map:T.Texture,village=false):T.Object3D {
  const [cx,scalp,eye,nose,mouth,chin,radius,earX,earY,extent,backX,backTop,nape,width]=landmarks[id-1]
  const p:number[]=[], front:number[]=[], side:number[]=[], tones:number[]=[], ix:number[]=[]
  const oneOf=(...ids:number[])=>ids.includes(id)
  const child=oneOf(9,29), elder=oneOf(14,24,25,28,33,35)
  const bald=oneOf(6,18), masked=id===27
  const earsHidden=oneOf(5,8,16,27,29,34)
  const longHair=oneOf(5,8,16,32,34)
  const soft=oneOf(3,5,8,9,13,16,18,26,29,33,34)
  const eyeLevel=child?.445:.468
  const featureY=[0,.155,.284,eyeLevel,1], pixelY=[chin,mouth,nose,eye,scalp]
  function portraitY(y:number){
    const i=Math.max(1,featureY.findIndex(v=>v>=y))
    return lerp(pixelY[i-1],pixelY[i],(y-featureY[i-1])/(featureY[i]-featureY[i-1]))
  }
  function vertex(x:number,y:number,z:number,u:number,v:number,tone=1,su=u,sv=v,blend=0){
    p.push(x,y,z)
    front.push(u/1792,1-v/1024)
    side.push(su/1792,1-sv/1024,blend)
    tones.push(tone)
  }
  function surface(rows:number,cols:number,emit:(t:number,s:number,c:number,a:number)=>void){
    if(village)cols=Math.max(4,Math.ceil(cols*.64/2)*2)
    const start=p.length/3
    for(let j=0;j<=rows;j++)for(let i=0;i<cols;i++){
      const a=tau*i/cols
      emit(j/rows,sin(a),cos(a),a)
      if(j){
        const k=start+j*cols+i, l=i===cols-1?k+1-cols:k+1
        ix.push(k-cols,k,l,k-cols,l,l-cols)
      }
    }
  }

  // Y, width fraction, front radius, rear radius. The lower jaw turns
  // underneath the mouth instead of following the cranium down to the neck.
  const skull=[
    [1,0,.005,.005],[.963,.5,.23,.27],[.885,.78,.337,.395],
    [.78,.94,.398,.453],[.66,1,.423,.475],[.55,1,.417,.468],
    [eyeLevel,.981,.408,.448],[.39,.962,.409,.418],[.325,.918,.395,.37],
    [.235,.874,.399,.302],[.15,soft?.774:.84,.404,.219],
    [.085,soft?.59:.70,.389,.112],[.024,soft?.345:.462,.367,-.094],
    [0,.16,.348,-.254],[-.003,0,.30,-.30]
  ]
  surface((skull.length-1)*(village?2:4),56,(t,s,c)=>{
    const row=t*(skull.length-1), j=min(skull.length-2,Math.floor(row))
    const [y,w,f,b]=skull[j].map((v,k)=>lerp(v,skull[j+1][k],row-j))
    const x=s*w*width, d=abs(x)
    const temple=(1-c*c)*.22*max(.1,f+b)
    let z=(f-b)/2+(f+b)*c/2+temple*max(0,c)
    if(c>0){
      const noseBridge=bell(x/.048)*bell((y-.36)/.134)
      const noseTip=bell(x/.057)*bell((y-.288)/.044)
      const nostrils=bell(x/.09)*bell((y-.27)/.029)
      const brow=bell((y-eyeLevel-.058)/.039)*bell((d-.135)/.134)
      const socket=bell((d-.138)/.082)*bell((y-eyeLevel)/.051)
      const cheek=bell((d-.168)/.094)*bell((y-.356)/.06)
      const lips=bell((y-.155)/.034)*bell(d/.103)
      z+=c*((child?.65:soft?.81:1)*(.067*noseBridge+.051*noseTip+.026*nostrils)
        +.018*brow-(child?.014:.023)*socket+.025*cheek+.019*lips+.013*bell((y-.046)/.03))
    }
    const portrait=c>=0
    let u=portrait?cx+s*radius*w*(1-.104*s**8):backX-x*(child?140:108)
    let v=portrait?portraitY(y):lerp(nape,backTop,smooth(y,.17,1))
    if(portrait){
      if(id===30)v=max(v,260+6*s,v+7*s*bell((y-.412)/.16))
      if(id===12)v=max(v,249-y*2)
      // Cap the UV footprint before it reaches the paper at the temples.
      v=max(scalp+10,v)
      if(y<.14)u=lerp(cx,u,.72+.28*y/.14)
      if(y>.8)u=lerp(cx,u,.91)
    }else if(oneOf(1,12,17,30)){
      u=cx+radius*.44-x*10
      v=eye+18+max(0,.39-y)*72
    }
    let blend=1-smooth(abs(c),.19,.75)
    const sy=earY+(eyeLevel-y)*extent/eyeLevel
    let su=earX-(z-.02)*extent*1.68
    let sv=max(earY-extent*.70,min(earY+extent*.55,sy))
    if(y>.72)su=lerp(su,earX,smooth(y,.72,1))
    if(y<.25)su=min(su,earX+4)
    if(!earsHidden&&abs(y-eyeLevel)<.22&&abs(z)<.205){
      // Map the scalp behind the modeled ear rather than painting a second pinna.
      su=lerp(su,earX+extent*.259,(1-smooth(abs(z),.085,.205))*(1-smooth(abs(y-eyeLevel),.1,.22)))
    }
    if(oneOf(1,12,17,19,30)){
      su=cx+radius*.58-z*27;sv=eye+14+max(0,.44-y)*39
    }
    if(id===30&&y<.475){
      su=cx+27-z*13;sv=eye+20+(.475-y)*42
      u=lerp(u,cx+Math.sign(s)*35,smooth(abs(s),.74,1))
    }
    if(id===30&&y>.475){
      blend=max(blend,smooth(y,.475,.543));su=cx+37+s*5;sv=285
    }
    if(id===24&&y>.41){su=earX+5;sv=earY+11}
    if(id===27){
      su=earX+8-z*52
      sv=earY+(.49-y)*128
    }
    const shade=oneOf(1,12,17,19,30)?1-.895*smooth(-z+.37*y,.077,.38):1
    vertex(x,y,z,u,v,shade*(1-.18*bell((y-.04)/.11)),su,sv,blend)
  })

  if(!earsHidden)for(const sign of [-1,1]){
    const pinna=[[0,.84],[.76,.95],[1,1.10],[.86,1.145],[.76,1.09],[.64,1.005],[.50,1.07],[.28,1.018],[0,1.01]]
    surface(pinna.length-1,16,(t,s,c)=>{
      const [r,scale]=pinna[Math.round(t*(pinna.length-1))]
      const h=.102*c*r, d=-.066*s*r*sign
      const z=.072+d-.18*h
      const woven=oneOf(1,12,17,19,30)
      const wovenX=({1:1337,12:1308,17:1351,19:1356,30:1336} as Record<number,number>)[id]
      vertex(sign*(width*(scale-.049)+.074*h-.39*d),eyeLevel-.021+h,z,
        woven?wovenX-d*95:earX-d*extent*1.58,woven?eye+19-h*87:earY-h*extent*1.55,t>.54?.65:1.07)
    })
  }


  // Hat and knot profiles: elevation, horizontal and depth radii, source
  // centreline Y and source radius. Last coordinate adjusts depth per ring.
  type Ring=[number,number,number,number,number,number?]
  function lathe(rows:Ring[], sourceX=cx, x=0,z=0, tilt=0, facets=32){
    surface(rows.length-1,facets,(t,s,c)=>{
      const [y,w,d,v,r,dz=0]=rows[Math.round(t*(rows.length-1))]
      const cap=sourceX===cx&&oneOf(20,22,28)
      const backU=cap?backX-s*r*.45:sourceX+s*r
      const backV=cap?max(backTop+5,min(nape-6,lerp(nape,backTop,(y+.15)/(id===27?1.12:1.55)))):v
      vertex(x+w*s,y+tilt*s*w,z+d*c+dz,sourceX+s*r,v,1,backU,backV,cap?smooth(-c,.025,.4):0)
    })
  }
  function knot(x:number,y:number,z:number,r:number,ux:number,uy:number,rx:number,ry:number){
    surface(10,20,(t,s,c,a)=>{
      const h=cos(Math.PI*t), w=sin(Math.PI*t)
      const rad=w*r*(1+.043*sin(a*7+t*3))
      vertex(x+s*rad,y+h*r*.94,z+c*rad,ux+s*w*rx,uy-h*ry)
    })
  }
  function lock(path:number[][],r:number,ux:number,uy:number,du:number,dv:number,shade:number,tip=.015){
    const rows=village?4:8
    const curve=new T.CatmullRomCurve3(path.map(([x,y,z])=>new T.Vector3(x,y,z)))
    curve.arcLengthDivisions=rows*3
    const frame=curve.computeFrenetFrames(rows,false)
    const spine=curve.getSpacedPoints(rows)
    surface(rows,6,(t,s,c)=>{
      const j=Math.round(t*rows)
      const scale=r*(.68+.42*sin(Math.PI*t))*lerp(1,tip,smooth(t,.45,1))
      const pt=spine[j].clone().addScaledVector(frame.normals[j],scale*s)
        .addScaledVector(frame.binormals[j],scale*c*.77)
      vertex(pt.x,pt.y,pt.z,ux+du*s,uy+dv*t,shade*(1+.12*c))
    })
  }

  if(oneOf(1,12,17,19,24,30)){
    // Woven hats. The fibres continue underneath the brim, with a darker
    // return to give the broad edge a measurable thickness in profile.
    const weave:Record<number,number[]> = {
      1:[1.09,903,52,123,1.21,.789,.65],
      12:[1.02,1285,127,221,1.23,.68,.58],
      17:[1.07,904,63,126,1.24,.815,.69],
      19:[1.04,910,53,120,1.38,.727,.652],
      24:[.86,1296,98,168,1.245,.863,.713],
      30:[.87,1294,117,228,1.165,.761,.607]
    }
    const [r,u,top,bottom,peak,corner,edge]=weave[id]
    const cone=oneOf(12,19)
    const crown=id===30?.586:.505
    const shoulder=cone?r*.70:r*crown
    const profile=[
      [0,peak,0],[id===30?.328:cone?.035:.11,peak-.012,.09],
      [cone?r*.42:shoulder*.81,cone?lerp(peak,edge,.43):peak-.119,.40],
      [shoulder,cone?lerp(peak,edge,.72):corner,.69],
      [shoulder+.025,cone?lerp(peak,edge,.74):corner-.014,.73],
      [r*.964,edge+.021,.955],[r,edge,.98],[r,edge-.028,.98],
      [r*.925,edge-.025,.927],[shoulder,corner-.064,.705],[.3,.70,.59],[0,.73,.40],
    ]
    surface(profile.length-1,56,(t,s,c,a)=>{
      const j=Math.round(t*(profile.length-1))
      const [w,y,h]=profile[j]
      const q=(j>=7?.48:.95)*(1+.048*sin(39*a))
      vertex(w*s,y-w*c*(id===12?.15:id===30?.04:.042)+w*.008*sin(4*a),
        w*c-.035,u+w*s*(id===24?85:70),lerp(top,bottom,h),q)
    })
  }
  if(oneOf(1,12,17,19,30)){
    const ux=id===19?910:id===1?1279:id===17?1297:id===12?1274:1281
    const uy=id===19?159:id===1?142:id===17?146:id===12?305:266
    for(const sign of [-1,1])for(let i=0;i<8;i++){
      const t=i/7, x=sign*(width+.006*sin(i*3.714))
      lock([[x*.77,.72,-.132],[x*(1-.32*t),.551,-.09-.27*t],
        [x*(1-.34*t),.349,-.061-.32*t],[x*(.973-.29*t),.18,-.012-.204*t],
        [x*(.953-.28*t),.136+.031*cos(i*21.4),.01-.227*t]],.044,
        ux,uy,4,6,id===30?.12:id===12?.24:.55, .236)
    }
  }
  if(id===3){
    lathe([[1.29,0,0,67,0],[1.27,.149,.185,74,23],[1.16,.28,.324,96,54],
      [1.04,.333,.401,120,64],[.99,.335,.437,129,67],[.956,.36,.455,135,74],
      [.747,.37,.48,175,77],[.691,.366,.478,187,74],[.68,.314,.4,189,68]])
    for(const sign of [-1,1]){
      lathe([[.91,0,0,169,0],[.901,.119,.037,171,19],[.866,.184,.056,176,28],
        [.704,.181,.049,205,28],[.68,.149,.034,212,23],[.664,0,0,214,0]],
        cx+sign*122,sign*.524,-.22,.083*sign,16)
    }
    knot(0,1.292,0,.032,cx,58,3,9)
  }
  if(oneOf(20,22)){
    const w=id===20?.391:.467
    lathe([[1.45,0,0,67,0],[1.432,w*.82,.349,75,51],[1.379,w*.935,.393,83,66],
      [1.156,w,.46,122,73],[.963,.357,.465,163,63],[.807,.36,.458,184,66],
      [.77,.368,.472,192,65],[.677,.365,.464,204,65],[.667,.284,.373,207,57]])
    for(const s of [-1,1]){
      lathe([[.84,.115,.11,97,11],[.497,.13,.179,117,19],[.156,.155,.155,135,25],
        [.058,.119,.112,152,25],[.051,.028,.039,155,22]],backX,.274*s,-.221,-.17*s,12)
    }
  }
  if(id===23)lathe([[1.203,0,0,76,0],[1.169,.184,.233,83,37],[1.107,.324,.373,99,67],
    [.955,.438,.468,126,92],[.836,.427,.488,157,88],[.718,.393,.473,179,82],
    [.69,.405,.482,181,82],[.622,.388,.456,192,81],[.614,.318,.399,195,69]])
  if(id===28)lathe([[1.303,0,0,66,0],[1.284,.241,.324,71,51],[1.241,.333,.405,80,69],
    [1.175,.37,.447,98,78],[.837,.361,.465,164,76],[.762,.367,.47,172,75],
    [.683,.366,.459,188,74],[.67,.295,.339,191,63]])
  if(oneOf(10,11,15,25,31)){
    const dark=oneOf(15,25)
    const mid=id===11?112:id===31?152:148
    const low=id===11?159:id===25?168:id===31?195:191
    const r=dark?.419:.389
    lathe([[1.064,0,0,scalp+15,0,-.054],[1.035,.17,.23,scalp+21,32,-.046],
      [.955,.28,.372,scalp+31,55,-.038],[.858,r,.474,mid-16,73],
      [.804,r*.943,.467,mid,78],[.767,.367,.504,mid+8,77],
      [.654,.361,.455,low,77],[.647,.282,.382,low,64]],cx,0,0,id===11?.071:0)
    if(id===10)knot(.206,1.003,-.284,.163,1367,95,25,27)
    if(id===11)for(const k of [-1,1])lock([[-.214,.725,-.307],[-.421,.691,-.358],[-.492,.563+.13*k,-.383],[-.63,.467+.177*k,-.397]],.074,937,104,6,8,.97,.66)
  }
  if(id===27){
    lathe([[.97,0,0,63,0],[.833,.347,.276,77,26],[.522,.413,.382,104,46],
      [.26,.437,.397,126,45],[.024,.451,.375,157,46],[-.141,.497,.382,176,54],
      [-.24,.52,.413,184,60],[-.246,0,0,184,0]],backX,0,-.142)
  }

  if(oneOf(2,5,7,9,13,14,21,26,32,33,35)){
    const [ux,uy,r,rx,ry]:number[]=({
      2:[1300,85,.205,42,33],5:[1302,76,.101,24,14],7:[1301,90,.134,31,24],
      9:[1302,85,.134,21,15],13:[1303,86,.144,26,23],14:[1299,78,.137,35,21],
      21:[1298,80,.153,32,23],26:[1302,83,.14,32,21],32:[1304,76,.122,11,12],
      33:[1299,79,.143,29,18],35:[1296,75,.152,29,19]
    } as Record<number,number[]>)[id]
    for(const s of id===13?[-1,1]:[0])knot(s*.214,1+r*.309,-.132,r,ux+46*s,uy,rx,ry)
    if(oneOf(7,21))lock([[-.465,.986,-.099],[0,.997,-.117],[.47,id===7?.937:.99,-.145]],
      .021,id===7?1232:1208,id===7?96:101,1,1,1,1)
    if(oneOf(7,26)){
      lock([[.045,1.009,-.124],[.219,1.073,-.143],[.414,id===26?1.098:1.235,-.161]],
        id===7?.021:.041,id===7?1417:1361,id===7?50:86,2,1,1,.47)
      if(id===7)knot(.305,1.139,-.15,.047,1379,86,8,8)
    }
  }


  if(id===19){
    lock([[0,.387,-.275],[0,.228,-.47],[0,.013,-.478],[0,-.122,-.569],[0,-.123,-.704]],.14,909,154,7,22,1,.384)
  }
  if(longHair||oneOf(9,29)){
    const short=oneOf(9,29)
    const length=id===5?1.29:id===32?.8:short?.195:1.046
    const base=id===29?.431:.396
    const top=.79
    const sourceBottom=short?183:id===32?282:id===5?362:295
    const sourceTop=short?157:96
    lathe([
      [top,base*.45,.153,sourceTop,17],[top*.802,base*.809,.238,sourceTop+5,28],
      [top*.488,base,.29,sourceTop+8,31],[.119,base*1.086,.235,sourceTop+17,33,-.067],
      [-length*.16,base*1.085,.211,lerp(sourceTop,sourceBottom,.478),32,short?-.059:-.206],
      [-length*.43,base*.99,.17,lerp(sourceTop,sourceBottom,.572),32,short?-.075:-.344],
      [-length*.78,base*.75,.123,lerp(sourceTop,sourceBottom,.846),18,short?-.096:-.415],
      [-length*.966,base*.214,.044,sourceBottom-12,6,short?-.101:-.426],
      [-length,.002,.003,sourceBottom-12,0,short?-.101:-.422]
    ],backX,0,-.228)
    if(longHair)for(let i=-12;i<=12;i++){
      const t=i/12, x=t*base, shake=sin(i*36.8), offset=cos(i*58.3)
      const z=-.814+.107*t*t
      const h=-length*(.978-.638*t*t)+.076*shake
      lock([[x*.604,.682,-.359],[x*.909,.348,-.497],[x*1.084,.063,-.591],
        [x*1.115+.013*offset,-.147,-.685],[x+.044*shake,h+.125,z],
        [x*.77-.039*offset,h,z+.02],[x*.796+.05*offset,h-.069,z+.072]],
        .05+.016*shake,backX-31*t,116,4,sourceBottom-164,.94+.29*offset)
    }
    if(longHair)for(const sign of [-1,1])for(let i=0;i<8;i++){
      const t=i/7,x=sign*(width-.058*t), w=sin(31*i)
      lock([[x*.626,.814,-.133],[x,.542,-.14-.16*t],
        [x*1.174,.168,-.236-.193*t],[x*1.197,-.136,-.456-.116*t],
        [x*1.067,-.314+.105*w,-.549-.128*t],
        [x*(1+.162*w),-.469+.177*w,-.647-.117*t]],
        .051+w*.01,backX-23*sign,112,7,89,.847+.203*w)
    }
    if(longHair&&id!==32)for(const sign of [-1,1])for(let i=0;i<6;i++){
      const x=sign*(.295+.012*i), k=sin(i*11.5)
      lock([[x*.69,.807,.257],[x,.565,.221],[x,.238,.235],
        [x*1.051,-.044,.263],[x*1.084+.044*k,-.31+.034*k,.461],[x*(1+.17*k),-.574+.138*k,.551]],
        .04-.003*i,backX+sign*16,114,4,68,1+.21*k)
    }
    if(id===29)for(const sign of [-1,1]){
      // Forward braids taper down onto the shoulders of the yellow tunic.
      for(let strand=0;strand<3;strand++){
        const braid=Array.from({length:21},(_,k)=>{
          const a=strand*tau/3+k*1.59,t=k/20
          return [sign*(.328+.032*sin(a)-.049*t),.296-1.16*t,.014+.44*smooth(t,.02,.72)+.029*cos(a)]
        })
        for(let j=0;j<4;j++)lock(braid.slice(j*5,j*5+6),.039,backX+sign*12,107,5,35,1+strand*.13,1)
      }
      knot(sign*.284,-.864,.46,.062,backX+49*sign,341,3,4)
      lock([[sign*.284,-.87,.46],[sign*.269,-.976,.484],[sign*.248,-1.076,.5]],.068,backX,112,6,33,1)
    }
  }
  if(!bald&&!masked&&oneOf(5,8,9,16,34)){
    for(const sign of [-1,1])for(let k=0;k<8;k++){
      const w=sin(k*9.461), x=sign*(width+w*.008)
      const v0=elder?135:106
      const end=longHair||child?-.15:.104
      lock([[x*.72,.75,.131],[x*.948,.553,-.061],[x*.98,.384,-.094-k*.031],
        [x*1.046,end+.061+.076*w,-.216-k*.025],[x*(1.097+w*.155),end+.131*w,-.218-k*.029]],
        .023+w*.01,backX+sign*17,v0,3,19,1+.28*w)
    }
  }

  if(oneOf(14,21,24,25,28,32,35)){
    const beardLength=id===21?.321:id===32?.392:id===24?.538:id===25?.875:.612
    const beardWidth=id===21?.127:id===24?.219:id===32?.303:.239
    const uvRadius=id===21?16:id===32?49:42
    const high=id===24?327:id===21?351:id===32?358:353
    const low=id===21?388:id===32?396:420
    const reach=.477+.119*smooth(beardLength,.074,.54)
    lathe([[.084,beardWidth*.74,.046,high,uvRadius*.698],[.06,beardWidth,.094,high,uvRadius],
      [-beardLength*.22,beardWidth*.945,.11,lerp(high,low,.3),uvRadius*.922,.039],
      [-beardLength*.587,beardWidth*.671,.097,lerp(high,low,.65),uvRadius*.644,reach-.429],
      [-beardLength*.881,beardWidth*.295,.037,low,uvRadius*.343,reach-.363],
      [-beardLength,.002,.004,low,0,reach-.379]],cx,0,.346)
    for(let i=-12;i<=12;i++){
      const t=i/12, x=beardWidth*t, jitter=sin(21*i), shade=cos(38*i)
      const h=beardLength*(1-t*t*.74+.093*jitter)
      const z=reach-.066*t*t
      lock([[x*.87,.084,.379-.079*t*t],[x,.018,.467-.105*t*t],
        [x*.844-.018*jitter,-.47*h,z-.021],[x*.557+.021*shade,-h*.883,z-.028],
        [x*.408+.032*jitter,-h,z-.073]],.024+jitter*.009,cx+uvRadius*t*.85,high,5,low-high,.962+.197*shade)
    }
    if(id!==21&&id!==32)for(const sign of [-1,1]){
      for(let i=0;i<9;i++){
        const t=i/8, w=sin(16*i), q=cos(11*i)
        lock([[sign*.235,.246,.192],[sign*(.224+.033*t),.16,.253+.044*t],
          [sign*(.201+.027*t),.104,.31+.036*t],[sign*(.193+.018*w),.032,.365+.018*t],
          [sign*(.158+.041*q),-.124+.062*w,.429]],.032+.007*w,
          cx+sign*(47+t*6),high-20,4,37,.943+.226*q)
      }
      const y0=mouth-12
      for(let j=0;j<6;j++){
        const t=j/5
        lock([[.005*sign,.219,.422],[sign*.083,.227-.045*t,.462],
          [sign*.144,.193-.053*t,.421],[sign*(.206+.018*t),.13-.059*t,.343]],
          .021,cx+sign*(24+t*11),y0,3,10,.903+.213*t)
      }
    }
  }
  if(id===32)for(const sign of [-1,1])for(let i=0;i<18;i++){
    const t=i/17,w=sin(i*12.18)
    lock([[sign*(.327-.075*t),.382-.188*t,.106+.189*t],
      [sign*(.347-.085*t),.203-.09*t,.146+.157*t],
      [sign*(.327-.076*t),.041-.118*t,.19+.186*t],
      [sign*(.264+.042*w),-.047-.079*t,.224+.19*t]],
      .037+.009*w,cx+sign*(42+t*8),344,5,32,1+.285*w)
  }

  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(front,2))
  geometry.setAttribute('sideUV',new T.Float32BufferAttribute(side,3))
  geometry.setAttribute('shade',new T.Float32BufferAttribute(tones,1))
  geometry.setIndex(ix)
  geometry.computeVertexNormals()
  const material=new T.MeshStandardNodeMaterial({roughness:.89})
  const uv=attribute<'vec3'>('sideUV','vec3')
  material.colorNode=mix(texture(map).rgb,texture(map,uv.xy).rgb,uv.z).mul(attribute('shade','float'))
  const mesh=new T.Mesh(geometry,material)
  mesh.name='Head'
  mesh.castShadow=true
  return mesh
}

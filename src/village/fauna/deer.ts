import type { Point, Sculpt } from './sculpt'

const cream = 0xffefd0, ivory = 0xefd6a6, dun = 0xd49455
const umber = 0x703b24, ink = 0x30201a, hoof = 0x392821

// Shoulder, barrel, tucked flank and rump. The same cross sections locate
// the broken rows of spots on the curved coat, including over the back.
type Section = [x: number, y: number, height: number, width: number]
const body: Section[] = [
  [-.646,.871,.035,.026], [-.610,.868,.133,.117], [-.532,.861,.199,.174],
  [-.412,.857,.233,.196], [-.282,.849,.218,.184], [-.150,.839,.207,.180],
  [.044,.834,.227,.204], [.206,.831,.249,.211], [.354,.845,.241,.19],
  [.452,.855,.201,.156], [.516,.866,.137,.105], [.548,.883,.049,.034],
]

function coat(m: Sculpt, base: number) {
  m.loft(body,0xffffff,28,true)
  m.loft([
    [-.457,.717,.067,.094],[-.286,.716,.093,.122],[-.122,.704,.088,.119],
    [.055,.686,.093,.139],[.215,.674,.106,.145],[.345,.70,.102,.136],
    [.434,.748,.077,.098],
  ],ivory,14)
  m.ell([-.592,.881,0],[.094,.179,.148],0x543526,[0,0,-.38],12)
  m.ell([-.604,.852,0],[.096,.157,.135],cream,[0,0,-.38],12)

  for (const side of [-1,1]) {
    m.ell([-.408,.773,.092*side],[.155,.213,.105],base,[0,0,.24],10)
    m.ell([.344,.764,.099*side],[.119,.192,.088],base,[0,0,-.22],10)
  }
}

function rack(m: Sculpt, s: number) {
  // Rising main beam, forward brow tine and a slender fork near the tip.
  // A paler, narrower last segment keeps individual tines legible from above.
  const bone=0xbc8956
  const at=(x:number,y:number,w:number):Point=>[x,y,w*s]
  const root=at(.748,1.497,.057), brow=at(.726,1.652,.128)
  const beam=at(.577,1.817,.247), fork=at(.455,1.955,.316)
  m.tube([root,at(.744,1.59,.09),brow,at(.668,1.708,.175),beam,fork,at(.408,2.068,.304)],
    [.034,.034,.032,.029,.026,.022,.014],bone,8)
  m.ell(at(.744,1.579,.09),[.046,.022,.044],0x885a36,[s*.38,0,.14],9)
  const tine=(start:Point,bend:Point,tip:Point,r:number)=>{
    m.tube([start,bend],[r,.014],0xd0a573,7)
    m.tube([bend,tip],[.014,.002],ivory,7)
  }
  tine(brow,at(.814,1.723,.13),at(.884,1.823,.105),.021)
  tine(beam,at(.635,1.927,.258),at(.714,2.006,.225),.019)
  tine(fork,at(.486,2.081,.355),at(.556,2.172,.358),.018)
  m.tube([at(.408,2.068,.304),at(.397,2.144,.27)],[.014,.002],ivory,7)
}

function head(m:Sculpt, stag:boolean, base:number) {
  m.joint('neck',[.365,.87,0])
  // Sloped neck with a darker nape and a light throat bib under the jaw.
  m.tube([[.337,.827,0],[.436,.957,0],[.521,1.114,0],[.602,1.282,0],[.695,1.423,0]],
    [.165,.182,.148,.114,.095],stag ? 0x94502b : base,14)
  m.tube([[.274,1.023,0],[.385,1.177,0],[.503,1.338,0],[.628,1.474,0]],
    [.03,.027,.02,.017],umber,7)
  m.ell([.701,1.270,0],[.064,.149,.075],ivory,[0,0,-.532],10)

  m.joint('head',[.7,1.43,0],'neck')
  m.ell([.773,1.432,0],[.154,.126,.119],base,[0,0,-.36],14)
  // Cheeks narrow toward the velvet nose. Leave a pale ring around the lips.
  m.ell([.88,1.361,0],[.162,.082,.081],dun,[0,0,-.45],12)
  m.ell([.907,1.309,0],[.129,.045,.067],cream,[0,0,-.4],10)
  m.ell([.978,1.301,0],[.075,.062,.068],ivory,[0,0,-.4],10)
  m.ell([1.022,1.291,0],[.046,.04,.059],ink,[0,0,-.47],10)
  m.ell([.89,1.424,0],[.121,.04,.056],0x9e592c,[0,0,-.562],10)
  for (const s of [-1,1]) {
    m.ell([1.047,1.302,s*.038],[.015,.012,.011],0x130f0f,undefined,7)
    m.tube([[.951,1.269,.059*s],[.988,1.266,.055*s],[1.027,1.258,.033*s]],
      [.003,.005,.003],ink,5)
    m.ell([.835,1.437,s*.1],[.057,.041,.019],ivory,[0,s*.31,-.38],9)
    m.ell([.842,1.441,s*.112],[.037,.027,.015],ink,[0,s*.31,-.31],10)
    m.ell([.847,1.443,s*.12],[.021,.019,.012],0x201916,undefined,8)
    m.ell([.858,1.451,s*.129],[.006,.006,.005],0xfffbeb,undefined,6)
    m.tube([[.808,1.488,.097*s],[.852,1.477,.096*s],[.883,1.452,.079*s]],
      [.005,.012,.006],umber,6)
    if(stag) rack(m,s)
  }
  for (const s of [-1,1]) {
    m.joint(s>0?'earL':'earR',[.694,1.48,.074*s],'head')
    const tilt: Point=[s*.91,0,.54]
    m.ell([.637,1.544,.154*s],[.044,.142,.063],umber,tilt,10)
    m.ell([.651,1.546,.163*s],[.041,.114,.052],ivory,tilt,10)
    m.ell([.667,1.551,.17*s],[.03,.083,.037],0xbb7954,tilt,9)
  }
}

export function deer(m:Sculpt, stag:boolean):void {
  const base=stag ? 0xad6335 : 0xbc7743
  coat(m,base)
  head(m,stag,base)
  m.joint('tail',[-.607,.973,0])
  m.ell([-.686,.903,0],[.055,.117,.065],cream,[0,0,-.62],10)
  m.ell([-.703,.924,0],[.041,.111,.039],umber,[0,0,-.62],9)

  for (let i=0;i<4;i++) {
    const rear=i>=2, z=(i%2===0 ? 1 : -1)*(rear ? .119 : .129)
    const x=rear ? -.454 : .358, h=rear ? .418 : .445
    m.leg(i,[rear ? -.377 : .357,.82,z],[rear ? -.531 : .403,h,z],[x,.122,z],
      [rear ? .12 : .084,rear ? .042 : .036,.023],base,0x9a592e)
    // The pastern slopes forward to a split, dark-tipped hoof.
    m.tube([[x,.124,z],[x+.012,.077,z],[x+.03,.052,z]],[.028,.024,.031],dun,8)
    m.ell([x,.114,z],[.031,.031,.026],0x825131,undefined,8)
    for (const sign of [-1,1]) {
      m.ell([x+.042,.034,z+.016*sign],[.054,.03,.018],hoof,[0,-sign*.09,-.23],8)
    }
  }
}

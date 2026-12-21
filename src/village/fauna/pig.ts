import type { Point, Sculpt } from './sculpt'

const pearl = 0xe9e6e4, ivory = 0xf3ece5, flank = 0xe0dcdd
const cheek = 0xe6d5cf, skin = 0xeaa19a, hoof = 0x544541

function ears(m: Sculpt, side: number) {
  m.joint(side > 0 ? 'earL' : 'earR',[.619,.676,side*.123],'head')
  // Shape the cupped ear in its own oblique plane, folding both margins
  // forward over the rose interior and drawing them to a tapered point.
  const angle: Point = [side*.86,-side*.24,.46]
  const pinna = (u:number,v:number,w:number):Point => [
    .586 + .87*w - .431*v - .238*u,
    .735 + .128*w + .666*v - .736*u,
    side*(.182 + .475*w + .61*v + .633*u),
  ]
  m.ell(pinna(0,0,0),[.032,.116,.068],0xe8c4b9,angle,12)
  m.ell(pinna(0,.002,.017),[.022,.093,.053],0xd7837f,angle)
  for (const edge of [-1,1]) {
    m.tube([
      pinna(.038*edge,-.084,.004),pinna(.059*edge,-.028,.014),
      pinna(.047*edge,.046,.022),pinna(.024*edge,.097,.026),
      pinna(.004,.14,.022),
    ],[.023,.018,.016,.015,.004],edge>0?0xeab9ae:0xf2d7cb,7)
  }
  m.tube([pinna(0,.07,0),pinna(0,.098,.012),pinna(.004,.14,.022)],
    [.027,.027,.004],0xe8b6ac,8)
}

function face(m: Sculpt) {
  m.joint('neck',[.36,.57,0])
  m.loft([
    [.215,.538,.173,.183],[.352,.529,.24,.251],[.435,.519,.224,.231],
    [.508,.505,.211,.206],[.57,.497,.183,.179],[.641,.5,.119,.117],
  ],pearl,14)
  m.joint('head',[.55,.555,0],'neck')
  // Domed forehead, full jowls and a long, slightly upturned nasal bridge.
  m.loft([
    [.418,.522,.106,.123],[.52,.516,.197,.195],[.617,.504,.207,.201],
    [.68,.49,.195,.183],[.745,.47,.159,.158],[.802,.448,.126,.135],
    [.857,.434,.098,.11],[.92,.424,.083,.093],[.965,.423,.074,.083],
  ],ivory,16)
  m.ell([.759,.349,0],[.177,.059,.114],cheek,[0,0,.058],12)
  m.ell([.958,.423,0],[.045,.079,.1],0xeeb5a9,[0,0,.16],14)
  m.ell([.981,.427,0],[.028,.069,.092],skin,[0,0,.16],14)
  for (const s of [-1,1]) {
    m.ell([.674,.416,s*.108],[.139,.104,.074],0xe8ddda,[0,s*.171,0],12)
    m.tube([[.768,.351,s*.136],[.811,.345,s*.104],[.87,.349,s*.079],[.928,.362,s*.048]],
      [.002,.006,.006,.002],0x8e625d,6)
    m.ell([.999,.432,s*.042],[.011,.026,.017],0xae6660,[s*.22,0,.16],9)
    m.ell([1.003,.432,s*.042],[.009,.02,.011],0x502f32,[s*.22,0,.16],8)

    const slant: Point = [0,s*.49,-.22]
    m.ell([.743,.572,s*.122],[.05,.035,.019],0xc6a79c,slant)
    m.ell([.747,.57,s*.132],[.029,.023,.016],0x422f2a,slant)
    m.ell([.751,.573,s*.139],[.022,.018,.013],0x201a1b,slant,9)
    m.ell([.764,.581,s*.145],[.005,.006,.005],0xfff5df,undefined,6)
    m.tube([[.696,.604,s*.151],[.723,.609,s*.134],[.754,.592,s*.111],[.777,.575,s*.09]],
      [.006,.015,.012,.004],pearl,7)
  }
  for (const s of [-1,1]) ears(m,s)
}

export function pig(m: Sculpt): void {
  // The back stays almost level while the belly drops between the legs.
  m.loft([
    [-.778,.533,.036,.067],[-.745,.532,.138,.143],[-.686,.528,.211,.214],
    [-.582,.524,.257,.254],[-.468,.53,.269,.275],[-.337,.522,.275,.278],
    [-.18,.506,.288,.288],[-.041,.503,.284,.295],[.099,.509,.273,.285],
    [.211,.524,.26,.27],[.322,.535,.251,.257],[.416,.528,.227,.227],
    [.51,.508,.161,.182],[.554,.49,.116,.112],
  ],pearl,18)
  for (const s of [-1,1]) {
    m.ell([-.512,.486,s*.155],[.232,.253,.137],flank,[0,0,.114],14)
    m.ell([.297,.505,s*.16],[.178,.214,.1],0xe7e3e2,[0,0,-.174],12)
  }
  face(m)

  m.joint('tail',[-.736,.632,0])
  const curl: Point[] = [[-.727,.626,0],[-.78,.682,0]]
  const radius = [.027,.021]
  for (let j=0;j<=20;j++) {
    const t=j/20, a=t*2.51*Math.PI, r=.058-.019*t
    curl.push([-.853+r*Math.cos(a),.704+r*Math.sin(a),-.019+.048*t])
    radius.push(.017-.006*t)
  }
  curl.push([-.891,.697,.045],[-.916,.656,.052])
  m.tube(curl,[...radius,.012,.004],0xe6ac9f,7)

  for (let i=0;i<4;i++) {
    const front = i<2, side = i%2===0?1:-1
    const x = front?.384:-.527, z = side*(front?.147:.165)
    m.leg(i,[front?.321:-.45,.524,z],[front?.405:-.581,.22,z],[x,.086,z],
      [front?.127:.149,.066,.05],flank,0xd8c8c5)
    m.ell([x+.006,.075,z],[.057,.051,.05],0xd8beb9,[0,0,.16],9)
    for (const toe of [-1,1]) {
      m.ell([x+.027,.031,z+.024*toe],[.059,.031,.023],hoof,[0,-.06*toe,-.095],9)
      m.ell([x-.042,.059,z+.028*toe],[.016,.022,.013],0x79625b,[0,0,-.4],6)
    }
  }
}

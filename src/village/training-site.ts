// World-space glade beyond the north gate. All station positions are local
// metres from the centre of the earthen terrace. Positive Z faces the road.
export const yard={x:-33,z:-98,y:.38}
export const stations = [
  ['bag',-10.7,-2.9,1.10],['bag',-8.65,2.3,.78],['bag',-6.15,6.35,.64],
  ['post',-7.8,-7.3,.35],['post',-2.35,-7.88,.13],['post',3.25,-7.05,-.18],
  ['post',9.4,-5.5,-.41],['post',-.75,-1.45,.45],['post',-1.65,5.9,.33],
  ['dummy',4.15,1.9,-.36],['dummy',8.8,-.19,-.54],
  ['dummy',5.6,6.7,-.51],['dummy',11.12,4.61,-.67],
] as const

export const yardTrees=[
    [-18.8,3.1,5.8,3.4,'oak'],[-17.7,-6.8,6.7,3.8,'deep'],[-13.5,-9.3,6.1,3.4,'olive'],
    [-9.4,-11.4,8.7,4.8,'willow'],[-3.4,-13.6,6.4,3.5,'oak'],[1.8,-11.1,8.4,4.1,'olive'],
    [7,-10.5,7.8,4.4,'oak'],[12.8,-8.1,5.5,3.2,'maple'],[16.3,-5,8.6,4.3,'deep'],
    [16.9,1,6.3,3.1,'ochre'],[17.4,6.4,5.8,2.7,'oak'],[-14.2,10.2,6.3,3.6,'olive'],
    [-9.5,12.9,3.7,2.2,'maple'],[13.7,14.9,4,2.4,'willow'],[6.4,16.2,3.2,2.1,'olive'],
    [-11.3,19.8,5.3,3.6,'deep'],[2.9,21.3,4.6,3.1,'oak'],
  ] as const

export function yardRadius(x:number,z:number){
  const u=Math.abs((x-yard.x)/18),v=Math.abs((z-yard.z)/12.6)
  return Math.cbrt(u*u*u+v*v*v)
}

export function gradeYard(x:number,z:number,base:number){
  const t=Math.min(1,Math.max(0,(yardRadius(x,z)-.96)/.47))
  return yard.y+(base-yard.y)*t*t*(3-2*t)
}

// Smooth dogleg from the existing bend into the south end of the glade.
export function trailX(z:number){
  const t=Math.min(1,Math.max(0,(-z-70)/21))
  return -38.8+5.6*t*t*(3-2*t)
}

export function inTrainingArea(x:number,z:number,pad=0){
  return yardRadius(x,z)<1+pad/14 ||
    (z<-69+pad && z>-91-pad && Math.abs(x-trailX(z))<2.15+pad)
}

export function paintTrainingGround(ctx:CanvasRenderingContext2D){
  ctx.save()
  ctx.beginPath()
  for(let z=-69;z>=-92;z-=.4) ctx.lineTo(trailX(z),z)
  for(let i=12;i>=0;i--){
    ctx.lineWidth=2.7+i*.22
    ctx.strokeStyle='rgb('+(220-i*17)+',0,0)'
    ctx.stroke()
  }
  ctx.translate(yard.x,yard.z)
  function worn(x:number,z:number,w:number,d:number,power:number){
    ctx.save()
    ctx.translate(x,z)
    ctx.scale(w,d)
    const fade=ctx.createRadialGradient(0,0,.14,0,0,1)
    fade.addColorStop(0,'rgb('+power+',0,0)')
    fade.addColorStop(.62,'rgb('+Math.round(power*.82)+',0,0)')
    fade.addColorStop(1,'#000')
    ctx.fillStyle=fade
    ctx.fillRect(-1,-1,2,2)
    ctx.restore()
  }
  worn(0,0,19.1,12.8,186)
  worn(-5,-2,11.9,9.4,176)
  worn(6.8,1.8,10.4,10.4,177)
  worn(-.2,6.4,5.7,6.6,190)
  for(const [kind,x,z,angle] of stations){
    worn(x+Math.sin(angle),z+Math.cos(angle),3.45,3.13,209)
    // A broken crescent of scuffed earth on the striking side.
    const reach=kind==='dummy'?1.24:.95
    for(const direction of [-.86,-.35,.07,.64,.93]){
      const a=direction+angle
      worn(x+reach*Math.sin(a),z+reach*Math.cos(a),.73,.62,241)
    }
  }
  ctx.restore()
}

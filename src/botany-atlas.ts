import * as T from 'three/webgpu'

// Several species and growth habits share one cutout atlas. The branch or
// stem begins in the middle of its bottom edge on each of the sixteen cells.
export function botanicalAtlas(r: () => number) {
  const canvas = document.createElement('canvas')
  const size = 320
  canvas.width = canvas.height = size * 4
  const c = canvas.getContext('2d')!
  const tau = 2 * Math.PI
  const pick = (a: number, b: number) => a + (b - a) * r()
  function ellipse(x:number, y:number, rx:number, ry:number, shade:string) {
    c.fillStyle = shade
    c.beginPath()
    c.ellipse(x, y, rx, ry, 0, 0, tau)
    c.fill()
  }
  function leaf(x:number,y:number,angle:number,len:number,width:number,brightness:number,maple=false){
    c.save()
    c.translate(x,y)
    c.rotate(angle)
    c.scale(len,width)
    const b = Math.min(255,brightness)|0
    c.fillStyle = 'rgb('+b+','+b+','+Math.floor(b*pick(.78,1))+')'
    c.beginPath()
    c.moveTo(-.08,0)
    if(maple){
      c.lineTo(.12,.34)
      c.lineTo(.06,.83)
      c.lineTo(.34,.48)
      c.lineTo(.56,.94)
      c.lineTo(.55,.34)
      c.lineTo(1,0)
      c.lineTo(.55,-.34)
      c.lineTo(.56,-.94)
      c.lineTo(.34,-.48)
      c.lineTo(.06,-.83)
      c.lineTo(.12,-.34)
    }else{
      c.bezierCurveTo(.33,-.72,.52,-.86,1,0)
      c.bezierCurveTo(.58,.64,.32,.71,-.08,0)
    }
    c.fill()
    c.beginPath()
    c.moveTo(0,0)
    c.quadraticCurveTo(.5,-.19,.96,0)
    c.quadraticCurveTo(.44,.85,0,0)
    c.fillStyle = 'rgba(50,27,7,.22)'
    c.fill()
    c.restore()
  }
  for(let i=0;i<16;i++){
    c.save()
    c.translate(size*(i%4),size*Math.floor(i/4))
    c.beginPath()
    c.rect(6,6,size-12,size-12)
    c.clip()
    if(i<8){
      const maple=i>=4 && i<6, dense=i===6
      // A branched spray with alternating leaves and a lighter crown.
      const stem=(x:number,y:number,angle:number,length:number,depth:number)=>{
        let a=angle
        const n=depth===2?8:5
        for(let j=0;j<n;j++){
          a+=pick(-.18,.18)
          const nx=x+Math.cos(a)*length/n, ny=y+Math.sin(a)*length/n
          c.beginPath()
          c.strokeStyle=depth===2?'#6d5233':'#998359'
          c.moveTo(x,y)
          c.lineTo(nx,ny)
          c.lineWidth=(depth+.9)*(.65+1.1*(n-j)/n)
          c.stroke()
          const side=(j%2===0?1:-1)
          if(depth>0 && (depth!==2 || j>0)) {
            const childAngle = a+side*pick(.54,1.35)
            stem(nx,ny,childAngle,length*pick(.41,.59)*(1-.64*j/n),depth-1)
          }
          if((depth===0 && r()<(i%2?.83:.55)) || (dense && depth===1)){
            const len=pick(13,24)*(i>=6?1.08:1)
            leaf(nx,ny,a+side*pick(.3,1.12),len,len*pick(.39,.6),pick(162,283)+(158-ny)*.18,maple)
          }
          x=nx;y=ny
        }
      }
      stem(160,311,pick(-1.72,-1.42),pick(244,268),2)
      if(dense)stem(162,312,pick(-1.85,-1.22),185,2)
    }else if(i<14){
      const flowers=i>10
      for(let k=0;k<(flowers?9:i===8?53:32);k++){
        const x=160+pick(-42,42),dx=pick(-107,107),tx=x+dx
        const ty=285-pick(95,267)*(1-Math.abs(dx)*.004)
        const b=pick(125,255)|0
        const grad = c.createLinearGradient(160,312,tx,ty)
        grad.addColorStop(0,'#473d21')
        grad.addColorStop(1,'rgb('+b+','+b+','+(b*.83|0)+')')
        c.fillStyle=grad
        c.beginPath()
        c.moveTo(x,313)
        c.quadraticCurveTo(x+dx*.18,ty-.02*(305-ty),tx,ty)
        c.quadraticCurveTo(x+dx*.23+pick(3,i===10?24:9),ty+17,x+pick(4,11),313)
        c.fill()
        if(flowers){
          for(let l=0;l<6;l++){
            const a=l*tau/6
            const col=i===11?'#fff9ef':i===12?'#ffc529':'#ffcea9'
            ellipse(tx+10*Math.sin(a),ty+7*Math.cos(a),9,7,col)
          }
          ellipse(tx,ty,5,4,'#dd8426')
        }
      }
    }else{
      leaf(160,291,-Math.PI/2,264,134,pick(217,255),i===15)
    }
    c.restore()
  }
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace=T.SRGBColorSpace
  texture.anisotropy=4
  return texture
}

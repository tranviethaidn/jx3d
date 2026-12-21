import * as T from 'three/webgpu'
import {random,type Palette} from './geometry'
export function materials():Palette{
  const r=random(5121)
  function surface(type:string){
    const cv=document.createElement('canvas'),n=cv.width=cv.height=1024
    const c=cv.getContext('2d')!
    const image=c.createImageData(n,n)
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const i=(y*n+x)*4
      let v=type==='wood'?181:224
      v+=((r()-.5)*19)
      v+=Math.sin(x*.037+y*.011)*Math.cos(y*.029-x*.009)*11
      if(type==='wood'){
        const grain=Math.sin(x*.27+Math.sin(y*.009+x*.02)*3+Math.sin(y*.003)*2)
        v+=grain*18+Math.sin(x*1.77+Math.sin(y*.031)*.7)*8
        if(grain<-.9)v-=22
      }
      image.data.set([v,v,v-3,255],i)
    }
    c.putImageData(image,0,0)
    if(type==='plaster'){
      for(let j=0;j<153;j++){
        const x=r()*n,y=r()*n,w=4+r()**2*97,h=4+r()**2*82
        c.fillStyle=['#c5c0b2','#d0cabb','#d8d1c2','#eee5d3','#dcd4c4'][j%5]
        c.beginPath()
        for(let k=0;k<11;k++){
          const a=k*Math.PI*2/11, d=.58+r()*.42
          c.lineTo(x+Math.cos(a)*w*d,y+Math.sin(a)*h*d)
        }
        c.closePath();c.fill()
        c.strokeStyle='#b5ae9d55';c.lineWidth=.7;c.stroke()
      }
      for(let j=0;j<20;j++){
        const x=r()*n,y=r()*n
        c.beginPath();c.moveTo(x,y)
        c.lineTo(x+9,y+21);c.lineTo(x+4,y+38);c.lineTo(x+17,y+67)
        c.strokeStyle='#77756799';c.lineWidth=.7;c.stroke()
      }
    }
    if(type==='tile'||type==='stone'){
      for(let j=0;j<3300;j++){
        const x=r()*n,y=r()*n,w=1+r()**4*22,h=1+r()**3*18
        c.fillStyle=j%3?'#463f2f18':'#ffffef30'
        c.fillRect(x,y,w,h)
      }
    }
    const tex=new T.CanvasTexture(cv)
    tex.wrapS=tex.wrapT=T.RepeatWrapping
    tex.colorSpace=T.SRGBColorSpace
    tex.anisotropy=8
    tex.repeat.set(type==='wood'?.67:.35,type==='wood'?.27:.35)
    return tex
  }
  const wood=surface('wood'),plaster=surface('plaster'),stone=surface('stone'),tile=surface('tile')
  const material=(map:T.Texture|null,roughness=.94)=>new T.MeshStandardMaterial({map,vertexColors:true,roughness,side:T.DoubleSide})
  const p=material(plaster),w=material(wood,.85),s=material(stone),t=material(tile)
  for(const [m,tex,strength] of [[p,plaster,.012],[w,wood,.012],[s,stone,.035],[t,tile,.013]] as const){
    m.bumpMap=tex;m.bumpScale=strength
  }
  const glow=new T.MeshBasicMaterial({vertexColors:true,color:0xffd9a3})
  return {plaster:p,wood:w,stone:s,tile:t,cloth:material(plaster,.99),pottery:material(stone,.72),
    earth:material(stone),dark:material(null),glow}
}

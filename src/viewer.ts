import { yard } from './village/training-site'
import { MathUtils, OrthographicCamera, Vector2, Vector3 } from 'three/webgpu'
import { at, azimuth, elevation, focus, H, PPM, setView, VIEW_DISTANCE, W } from './space'
import { approach, crossing, groundAt, mapPoint, world as fromMap } from './village/coast'
import type { MountedVillage } from './village'
import type { NpcPlacement } from './npc/placement'

export function viewer(camera:OrthographicCamera, canvas:HTMLCanvasElement, toggle:()=>void, wildlife:MountedVillage['wildlife'], npcs:readonly NpcPlacement[], workPoints:readonly {position:Vector3,yaw:number}[]) {
  const clamp=MathUtils.clamp
  const target=focus.clone()
  const keys=new Set<string>()
  const taps=new Set<string>()
  const pointers=new Map<number,Vector2>()
  const presets=[
    [W/2,H/2,1],[602,454,1.79],[1204,190,2.13],[360,150,2.28],[1357,653,2.43],
  ]
  const villagePresets = [
    [-13, 4.5, 0.324],   // Overview
    [-41, -26, 1.34, 1.035, 0.582],   // Academy
    [-56.5, 31.5, 1.97, 0.744, 0.535],   // Western court
    [-20, 35.5, 1.02, 0.733, 0.602],   // Orchard and wagon sheds
    [22, 23, 2.42, 0.91, 0.555],   // Stone cottage
  ]
  const landmarks: Record<string,[number,number,number,number]> = {
    KeyO: [-28,38.2,2.15,azimuth-.15],
    KeyN: [...approach('north',1),1.58,azimuth-.38],
    KeyE: [...approach('east',0),1.58,azimuth+.47],
    KeyI: [...crossing(0,5),.79,azimuth+.52],
    KeyT: [yard.x,yard.z-.95,1.57,.29],
    KeyV: [...fromMap(-148,1),.62,azimuth-.25],
  }
  let yaw=azimuth, pitch=elevation, dragPan=false
  let portrait=false, dirty=true, lastTap=-1000, press=0
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  const destination=target.clone()
  let requestedYaw=yaw, requestedPitch=pitch, requestedZoom=1
  const mapPitch=()=>Math.asin(clamp(331*camera.top/(354*camera.right),.39,.76))
  const mapZoom=()=>Math.min(2*camera.right/331,2*camera.top/(354*Math.sin(mapPitch())))
  const nearestYaw=(angle:number)=>yaw+Math.atan2(Math.sin(angle-yaw),Math.cos(angle-yaw))
  let resident:NpcPlacement|undefined
  function landmark(code:string) {
    resident=undefined
    camera.near=.1
    following=-1
    const [x,z,zoom,angle]=landmarks[code] ?? [...fromMap(-16,1),mapZoom(),azimuth]
    destination.set(x,0,z)
    requestedZoom=portrait?Math.min(.47,zoom):zoom
    requestedYaw=nearestYaw(angle)
    requestedPitch=code==='KeyM'?mapPitch():code==='KeyT' ? .655 : .595
    dirty=true
  }
  let following=-1
  function track(){
    const animal=wildlife.animals[following]
    const height=animal.kind==='deer'?1.03:animal.kind==='pig'?.45:.39
    if(Math.abs(animal.x-destination.x)+Math.abs(animal.z-destination.z)>.00001)dirty=true
    destination.set(animal.x,groundAt(animal.x,animal.z)+height*animal.size,animal.z)
  }
  function follow(i:number){
    resident=undefined
    camera.near=.1
    following=i%wildlife.animals.length
    const kind=wildlife.animals[following].kind
    track()
    requestedZoom=portrait?3.5:kind==='deer'?6.2:7.7
    requestedYaw=nearestYaw(azimuth)
    requestedPitch=.518
    dirty=true
  }
  const pixelWorld=()=>2*camera.right/(canvas.clientWidth*camera.zoom)
  function world(dx:number,dy:number) {
    const s=pixelWorld(), a=Math.sin(yaw), b=Math.cos(yaw), z=dy/Math.sin(pitch)
    return new Vector3(b*dx+a*z,0,-a*dx+b*z).multiplyScalar(s)
  }
  function pan(dx:number,dy:number){
    resident=undefined
    camera.near=.1
    following=-1
    destination.sub(world(dx,dy))
    dirty=true
  }
  function zoom(x:number,y:number,factor:number) {
    const prev=requestedZoom
    requestedZoom=clamp(prev*factor, mapZoom()*.91,9)
    const delta=world(x-canvas.clientWidth/2,y-canvas.clientHeight/2)
    if(following<0)destination.addScaledVector(delta,(1/prev-1/requestedZoom)*camera.zoom)
    dirty=true
  }
  function preset(i=0){
    resident=undefined
    camera.near=.1
    following=-1
    if(i===1&&!portrait){
      // Face the stonework from a shallower angle, under the eaves.
      requestedYaw=nearestYaw(.46)
      requestedPitch=.394
      requestedZoom=2.27
      destination.set(3.025-8.36*Math.sin(.46),0,12.72-8.36*Math.cos(.46))
      dirty=true
      return
    }
    const villageView = villagePresets[i - 5]
    if(villageView){
      const [x,z,zoom, viewYaw = azimuth, viewPitch = elevation] = villageView
      requestedZoom=portrait ? Math.min(i===5 ? .24 : .66,zoom) : zoom
      destination.set(x,0,z)
      requestedPitch=viewPitch
      requestedYaw=nearestYaw(viewYaw)
      dirty=true
      return
    }
    const [x,y,z]=presets[i]!
    if(!i&&portrait)destination.set(2.45,0,2.65)
    else destination.copy(at(x,y))
    requestedZoom=portrait&&i?Math.min(z,1.12):z
    requestedPitch=!i&&portrait?.551:elevation
    requestedYaw=nearestYaw(!i&&portrait?.105:azimuth)
    dirty=true
  }

  function resize() {
    const aspect=innerWidth/innerHeight
    // In portrait, sight along the axis of the two landmarks.
    // The whole original composition is visible at desktop and reference sizes.
    const narrow=aspect<.82
    if(narrow!==portrait){
      portrait=narrow
      preset()
      yaw=requestedYaw
      pitch=requestedPitch
      target.copy(destination)
      camera.zoom=requestedZoom
    }
    const halfWidth=clamp(W/aspect,H*.85,H*1.17)*aspect/(PPM*2)
    Object.assign(camera,{left:-halfWidth,right:halfWidth,top:halfWidth/aspect,bottom:-halfWidth/aspect})
    camera.updateProjectionMatrix()
    dirty=true
  }
  resize()
  const query=new URLSearchParams(location.search)
  const view=query.get('view')
  const species=['deer','pig','cat'].indexOf(view??'')
  function focusNpc(params:URLSearchParams){
    const npc=npcs.find(entry=>entry.id===Number(params.get('npc')))
    if(!npc)return false
    // Keep nearby context while preventing distant foreground scenery from
    // hiding the selected character in the orthographic inspection view.
    camera.near=VIEW_DISTANCE-4
    following=-1
    const work=params.has('work')?workPoints[npc.id-1]:undefined
    resident=work?npc:undefined
    destination.set(work?.position.x??npc.x,(work?.position.y??npc.y)+npc.height*.49,work?.position.z??npc.z)
    requestedZoom=Math.min(9,18/npc.height)
    // View the library from its approach and the narrow north lane from the plaza.
    const inspectionAngles:Record<number,number>={4:Math.PI/2,6:1.96,12:azimuth,14:azimuth,15:1.54,25:1.32,28:1.82,31:-1.08}
    const inspectionYaw=inspectionAngles[npc.id]??(work?.yaw??npc.yaw)+.31
    requestedYaw=nearestYaw(inspectionYaw)
    requestedPitch=.26
    dirty=true
    return true
  }
  if(focusNpc(query)){
    target.copy(destination)
    yaw=requestedYaw
    pitch=requestedPitch
    camera.zoom=requestedZoom
  }else if(view==='training'||view==='map'||view==='forest'||species>=0){
    if(view==='training')landmark('KeyT')
    else if(view==='map')landmark('KeyM')
    else if(species>=0)follow(species)
    else{
      const [x,z]=wildlife.clearing
      destination.set(x,groundAt(x,z)+.77,z)
      requestedZoom=portrait?1.44:4.32
      requestedPitch=.534
    }
    target.copy(destination)
    yaw=requestedYaw
    pitch=requestedPitch
    camera.zoom=requestedZoom
  }
  window.addEventListener('resize',resize)
  window.addEventListener('popstate',()=>{
    if(!focusNpc(new URLSearchParams(location.search)))preset()
  })
  canvas.tabIndex=0
  canvas.setAttribute('aria-label','Ba Lăng Huyện. Kéo để xoay 360°, cuộn để thu phóng, dùng WASD hoặc giữ Shift và kéo để di chuyển. T đến sân luyện võ. M mở toàn bản đồ. F theo dõi thú rừng. Phím Home trở về góc ban đầu.')
  canvas.addEventListener('contextmenu',e=>e.preventDefault())
  canvas.addEventListener('wheel',e=>{
    e.preventDefault()
    zoom(e.clientX,e.clientY,Math.exp(-e.deltaY*(e.deltaMode===1?.025:.0013)))
  },{passive:false})
  canvas.addEventListener('pointerdown',e=>{
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId,new Vector2(e.clientX,e.clientY))
    dragPan=e.shiftKey||e.button!==0
    press=pointers.size===1&&!dragPan?performance.now():-1000
  })
  canvas.addEventListener('pointermove',e=>{
    const pos=pointers.get(e.pointerId)
    if (!pos)return
    const next=new Vector2(e.clientX,e.clientY)
    const dx=next.x-pos.x,dy=next.y-pos.y
    if (pointers.size===2){
      const other=Array.from(pointers.values()).find(v=>v!==pos)!
      const center=next.clone().lerp(other,.5)
      pan(dx/2,dy/2)
      zoom(center.x,center.y,next.distanceTo(other)/Math.max(1,pos.distanceTo(other)))
    }else if(dragPan)pan(dx,dy)
    else{
      requestedYaw-=dx*.0037
      requestedPitch=clamp(requestedPitch+dy*.003,elevation-.135,elevation+.59)
      dirty=true
    }
    pos.copy(next)
    if(Math.abs(dx)+Math.abs(dy)>2)press=-1000
  })
  canvas.addEventListener('pointerup',e=>{
    pointers.delete(e.pointerId)
    const now=performance.now()
    if(now-press<290){
      if(now-lastTap<350)preset()
      lastTap=now
    }
  })
  canvas.addEventListener('lostpointercapture',e=>pointers.delete(e.pointerId))
  window.addEventListener('blur',()=>{ pointers.clear(); keys.clear(); taps.clear() })
  window.addEventListener('keyup',e=>keys.delete(e.code))
  function action(code:string,repeat=false){
    switch(code){
      case 'Home': case 'Digit0': case 'KeyR': preset(); break
      case 'Digit1':case 'Digit2':case 'Digit3':case 'Digit4':case 'Digit5':
      case 'Digit6':case 'Digit7':case 'Digit8':case 'Digit9':preset(Number(code.slice(-1)));break
      case 'KeyW':case 'KeyA':case 'KeyS':case 'KeyD':
        if(!repeat)taps.add(code)
        keys.add(code)
        break
      case 'KeyF':if(!repeat)follow(following+1);break
      case 'KeyM':case 'KeyO':case 'KeyN':case 'KeyE':case 'KeyI':case 'KeyT':case 'KeyV':landmark(code);break
      case 'LeftOrbit':case 'RightOrbit':
        requestedYaw+=code==='LeftOrbit'?-.4:.4
        dirty=true
        break
      case 'Equal':case 'Minus':zoom(innerWidth/2,innerHeight/2,code==='Equal'?1.18:1/1.18);break
      case 'Space':if(!repeat)toggle();break
      default:return false
    }
    return true
  }
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||e.defaultPrevented)return
    if(e.target instanceof HTMLSelectElement || e.target instanceof HTMLInputElement)return
    if(e.target instanceof HTMLButtonElement && e.code==='Space')return
    if(action(e.code,e.repeat))e.preventDefault()
  })
  function step(dt:number){
    if(keys.size||taps.size){
      resident=undefined
      camera.near=.1
      following=-1
      // A short press can be released between two animation frames.
      const active=(code:string)=>Number(keys.has(code)||taps.has(code))
      const right=active('KeyD')-active('KeyA')
      const down=active('KeyS')-active('KeyW')
      taps.clear()
      const distance=dt*clamp(16/camera.zoom,6,80)/Math.max(1,Math.hypot(right,down))
      destination.x+=(right*Math.cos(yaw)+down*Math.sin(yaw))*distance
      destination.z+=(down*Math.cos(yaw)-right*Math.sin(yaw))*distance
      dirty=true
    }
    wildlife.focus.value=following>=0?1:0
    if(following>=0)track()
    if(resident){
      const p=workPoints[resident.id-1].position
      const y=p.y+resident.height*.49
      if(Math.abs(destination.x-p.x)+Math.abs(destination.y-y)+Math.abs(destination.z-p.z)>.0001){
        destination.set(p.x,y,p.z)
        dirty=true
      }
    }
    if(!dirty)return false
    const [u,v]=mapPoint(destination.x,destination.z)
    const [x,z]=fromMap(clamp(u,-179,149),clamp(v,-170,172))
    destination.set(x,following>=0||camera.near>.1?destination.y:0,z)
    const k=reduced?1:1-Math.exp(-Math.max(.004,dt)*18)
    target.lerp(destination,k)
    yaw+=(requestedYaw-yaw)*k
    pitch+=(requestedPitch-pitch)*k
    camera.zoom+=(requestedZoom-camera.zoom)*k
    if(target.distanceTo(destination)+Math.abs(requestedYaw-yaw)+Math.abs(requestedPitch-pitch)+Math.abs(requestedZoom-camera.zoom)<.00012){
      target.copy(destination)
      yaw=requestedYaw
      pitch=requestedPitch
      camera.zoom=requestedZoom
      dirty=false
    }
    setView(camera,target,yaw,pitch)
    return true
  }
  return {action,step}
}

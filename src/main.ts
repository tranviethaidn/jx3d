import * as T from 'three/webgpu'
import { architecture } from './architecture'
import { gate } from './gate'
import { people } from './people'
import { foliage } from './foliage'
import { finish, compositor } from './finish'
import { ground } from './ground'
import { referenceCamera, VIEW_DISTANCE } from './space'
import { createWeather } from './weather'
import { controls } from './controls'
import { viewer } from './viewer'
import { mountVillage } from './village'
import { buildVillageNpcs } from './npc/placement'
import { qualityPresets, storedQualityMode, saveQualityMode, detectTier, type QualityMode, type QualityTier } from './display'

const status = document.getElementById('status')!
const stage=document.getElementById('stage')!
const progress=document.getElementById('progress')!
const percentEl=document.getElementById('percent')
function loading(text:string,percent:number){
  stage.textContent=text
  progress.style.width=percent+'%'
  if(percentEl)percentEl.textContent=percent+'%'
  // Let the compositor paint the completed stage before the next CPU batch.
  return new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))
}

async function start() {
  const opts = new URLSearchParams(location.search)
  let qualityMode:QualityMode=storedQualityMode(opts)
  const low=qualityMode==='low' || (qualityMode==='auto' && matchMedia('(pointer: coarse)').matches && innerWidth<900)
  const renderer = new T.WebGPURenderer({
    antialias:!low, forceWebGL:opts.has('webgl')
  })
  await renderer.init()
  await loading('Đang trải đường làng…',16)
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  const gpu = 'isWebGPUBackend' in renderer.backend
  const scene=new T.Scene(), camera=referenceCamera()
  scene.fog=new T.Fog(0xb3ac8c,VIEW_DISTANCE+52,VIEW_DISTANCE+458)
  const canvas=renderer.domElement
  document.body.prepend(canvas)
  const sun=new T.DirectionalLight(0xffe9c9,4.83)
  // Follow the orbit target with a constant world-space sun angle. Zoom
  // back into the courtyard without losing stone or foliage shadow detail.
  const look=new T.Vector3()
  sun.castShadow=true
  const shadow=sun.shadow
  function placeSun() {
    camera.getWorldDirection(look)
    const center=sun.target.position.copy(camera.position).addScaledVector(look,VIEW_DISTANCE)
    const depth=camera.top/(camera.zoom*Math.max(.32,-look.y))
    const radius=T.MathUtils.clamp(Math.hypot(camera.right/camera.zoom,depth)+10,62,249)
    sun.position.copy(center).add(weather.lightOffset())
    Object.assign(shadow.camera,{left:-radius,right:radius,top:radius,bottom:-radius,near:1,far:740})
    shadow.camera.updateProjectionMatrix()
  }
  shadow.mapSize.setScalar(2048)
  shadow.bias=-.00009
  shadow.normalBias=.022
  shadow.radius=1.8
  const sky=new T.HemisphereLight(0xe5edff,0xd0b39a,1.31)
  scene.add(sun,sun.target,sky)
  ground(scene)
  await loading('Đang dựng cổng làng…',32)
  gate(scene)
  architecture(scene)
  const seed=Number(opts.get('seed')??84261)>>>0
  await loading('Đang phủ xanh núi rừng…',51)
  const idle=people(scene), wind=foliage(scene)
  await loading('Đang dựng thôn xóm và bến đò…',67)
  const village=mountVillage(scene,seed)
  await loading('Đang lên đèn…',89)
  const weather=createWeather(renderer,scene,sun,sky,low)
  weather.options.storm=opts.has('storm')
  weather.options.mode=opts.has('snow')?'snow':opts.has('rain')||weather.options.storm?'rain':'sun'
  const daylight=opts.get('time')
  if(daylight==='dawn'||daylight==='noon')weather.options.daylight=daylight
  finish(scene,weather)
  await loading('Đang đón dân làng…',93)
  const residents=await buildVillageNpcs(scene,seed)
  village.addLayer(residents)
  weather.prepare()
  village.wildlife.prepareFollow()
  // Đo máy một lần lúc loading (chế độ Tự động) rồi áp mức trong bảng cấu hình.
  let tier:QualityTier=qualityMode==='auto'?detectTier(gpu):qualityMode
  let pipeline=compositor(renderer,scene,camera,qualityPresets[tier].post&&gpu)
  renderer.info.autoReset=false
  function resize(){
    const preset=qualityPresets[tier]
    const cap=Math.min(2,Math.sqrt(preset.megaPixels*1000000/(innerWidth*innerHeight)))
    renderer.setPixelRatio(Math.max(.5,Math.min(devicePixelRatio,cap)))
    renderer.setSize(innerWidth,innerHeight,false)
  }
  function applyTier(next:QualityTier){
    tier=next
    const preset=qualityPresets[tier]
    if(shadow.mapSize.x!==preset.shadowSize){
      shadow.mapSize.setScalar(preset.shadowSize)
      shadow.map?.dispose()
      shadow.map=null
    }
    shadow.radius=preset.shadowRadius
    pipeline=compositor(renderer,scene,camera,preset.post&&gpu)
    resize()
    refresh=true
    metrics.tier=tier
    metrics.shadowSize=shadow.mapSize.x
  }
  const quality={
    get mode(){return qualityMode},
    get tier(){return tier},
    set(mode:QualityMode){
      qualityMode=mode
      saveQualityMode(mode)
      applyTier(mode==='auto'?detectTier(gpu):mode)
    }
  }
  resize()
  addEventListener('resize',resize)
  let paused=opts.has('still')||matchMedia('(prefers-reduced-motion: reduce)').matches
  let seconds=0, last=0, count=0
  let refresh=true
  let panel:ReturnType<typeof controls>|undefined
  const move=viewer(camera,canvas,()=>{
    paused=!paused
    refresh=true
    panel?.sync()
  },village.wildlife,residents.placements,residents.workPoints)
  const wildlife={seed,count:village.wildlife.animals.length,examples:village.wildlife.animals.slice(0,3)}
  const metrics={weather:weather.options,wildlife,npcs:residents.placements,npcMotion:residents.motion,backend:gpu?'WebGPU':'WebGL2',tier,shadowSize:shadow.mapSize.x}
  let inspection:(()=>void)|undefined
  if(opts.has('npc-check'))Object.assign(window,{
    inspectNpcs(time:number,id?:number,variation=false,phase=.5){
      inspection=()=>residents.inspect(time,id,variation,phase)
      refresh=true
    },
    sampleNpcMotion(time:number,id?:number,variation=false,phase=.5){
      residents.inspect(time,id,variation,phase)
      const snapshot=structuredClone(residents.motion.map(n=>({
        ...n,obstacle:residents.obstacle(n.x,n.y,n.z),
      })))
      residents.update(seconds)
      return snapshot
    },
  })
  shadow.autoUpdate=false
  applyTier(tier)
  renderer.setAnimationLoop((ms:number)=>{
    const dt=Math.min(.1,(ms-last)*.001)
    last=ms
    if(document.hidden)return
    if(!paused)seconds+=dt
    if(!paused||count===0)village.update(seconds)
    if(inspection){inspection();inspection=undefined}
    const changed=move.step(dt)||refresh
    refresh=false
    if(!changed&&paused&&count>0)return
    if(changed||!count)placeSun()
    shadow.needsUpdate=changed||count%(weather.options.rain?Math.max(1,qualityPresets[tier].shadowEvery-1):qualityPresets[tier].shadowEvery)===0
    idle(seconds)
    wind(seconds)
    renderer.info.reset()
    weather.update(camera,sun.target.position,seconds,changed||!count)
    pipeline.render()
    if(count++===0) {
      loading('Đã đến Ba Lăng Huyện',100).then(async ()=>{
        status.classList.add('done')
        await Promise.allSettled(status.getAnimations().map(anim=>anim.finished))
        panel=controls(canvas,weather.options,move.action,()=>paused,()=>{refresh=true},quality)
        status.remove()
        Object.assign(window,{metrics})
      })
    }
    Object.assign(metrics,renderer.info.render,renderer.info.memory,{
      time:seconds,paused,frame:count,zoom:camera.zoom,
      x:sun.target.position.x,z:sun.target.position.z,yaw:Math.atan2(-look.x,-look.z),width:canvas.width,height:canvas.height
    })
  })
}
start().catch(e=>{console.error(e); stage.textContent='Không thể mở cảnh 3D. '+e.message})

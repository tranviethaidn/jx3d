import * as T from 'three/webgpu'
import { uniform } from 'three/tsl'
import { VIEW_DISTANCE } from './space'
import { catchment, precipitation } from './precipitation'
import { wetGround } from './wet-ground'
import { createRunoff } from './runoff'

export type WeatherSettings = {
  mode:'sun'|'rain'|'snow'
  daylight:'dawn'|'noon'|'afternoon'
  readonly rain:boolean
  storm:boolean
  intensity:number
  reflections:boolean
  snowfall:number
  coverage:number
}

export function createWeather(renderer:T.WebGPURenderer,scene:T.Scene,sun:T.DirectionalLight,sky:T.HemisphereLight,low:boolean){
  const heights=catchment(low)
  const drops=precipitation(scene,low,heights)
  const wind=uniform(0),clock=uniform(0),cover=uniform(0)
  const leaves=scene.getObjectByName('Airborne leaves')
  let runoff:ReturnType<typeof createRunoff>
  const target=new T.RenderTarget(512,288,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
  const water=wetGround(target.texture,low)
  const viewport=new T.Vector2()
  const mirror=new T.OrthographicCamera()
  const sight=new T.Vector3()
  const clear=new T.Color(0x899eaf)
  const sunPower=sun.intensity,skyPower=sky.intensity
  const sunlight=sun.color.clone(), daylight=sky.color.clone(),soil=sky.groundColor.clone()
  const clouds=new T.Color(0xbccee3),dusk=new T.Color(0x8a9aaf)
  const fog=scene.fog as T.Fog
  const originalFog=fog.clone()
  const mist=(color:number,near:number,far:number)=>new T.Fog(color,VIEW_DISTANCE+near,VIEW_DISTANCE+far)
  const rainFog=mist(0x8292a0,-6,297),stormFog=mist(0x708696,-48,216)
  const snowFog=mist(0xb6c9db,-39,236),dawnFog=mist(0xf4ad87,-32,263)
  const offsets={
    afternoon:new T.Vector3(-100,91.25,43.5).multiplyScalar(2.85),
    dawn:new T.Vector3(342,125,-112),
    noon:new T.Vector3(-74,390,-91)
  }
  const fill=new T.HemisphereLight(0xd9ebff,0xa7a2a0,2.36)
  fill.layers.set(1)
  scene.add(fill)
  let last=-100,initialized=false
  const options:WeatherSettings={
    mode:'sun',daylight:'afternoon',get rain(){return this.mode==='rain'},
    storm:false,intensity:.72,reflections:true,snowfall:.65,coverage:.72
  }
  const lightOffset=()=>offsets[options.mode==='sun'?options.daylight:'afternoon']

  function lighting(overcast:number,storm:boolean){
    let haze=originalFog
    if(options.mode==='snow'){
      sun.color.setHex(0xddeeff)
      sun.intensity=1.93
      sky.color.setHex(0xd2e4ff)
      sky.groundColor.setHex(0xadc2d6)
      sky.intensity=1.73
      haze=snowFog
    }else if(options.rain){
      sun.color.copy(sunlight).lerp(clouds,overcast)
      sun.intensity=sunPower*(1-.81*overcast)*(storm?.64:1)
      sky.color.copy(daylight).lerp(clouds,overcast)
      sky.groundColor.copy(soil).lerp(dusk,overcast)
      sky.intensity=(skyPower+.72*overcast)*(storm?.74:1)
      haze=storm?stormFog:rainFog
    }else if(options.daylight==='dawn'){
      sun.color.setHex(0xffb169)
      sun.intensity=5.6
      sky.color.setHex(0xc9ceff)
      sky.groundColor.setHex(0xc58c82)
      sky.intensity=1.26
      haze=dawnFog
    }else if(options.daylight==='noon'){
      sun.color.setHex(0xfff9ef)
      sun.intensity=3.65
      sky.color.setHex(0xd7edff)
      sky.groundColor.setHex(0xdcc5a6)
      sky.intensity=1.48
    }else{
      sun.color.copy(sunlight)
      sun.intensity=sunPower
      sky.color.copy(daylight)
      sky.groundColor.copy(soil)
      sky.intensity=skyPower
    }
    fog.color.copy(haze.color)
    fog.near=haze.near
    fog.far=haze.far
  }

  // Render a mirrored view of the architecture and foliage only. The ground
  // cannot sample its own target. Layer 1 has a separate shadowless sky light.
  function prepare(){
    scene.traverse(obj=>{
      if(!(obj instanceof T.Mesh)||obj instanceof T.SkinnedMesh)return
      if((obj.castShadow||obj.name==='Roads'||obj.name==='Flagstones')&&!obj.geometry.hasAttribute('flutter'))obj.layers.enable(2)
      if(!obj.castShadow && !(obj.material instanceof T.MeshBasicMaterial))return
      if(/^(Roads|Flagstones|Gravel|Verge|Track|Shingle|Ground cover|Riverside|Grass,|Airborne)/.test(obj.name))return
      obj.layers.enable(1)
    })
    runoff=createRunoff(scene,low)
  }

  function update(camera:T.OrthographicCamera,center:T.Vector3,seconds:number,changed:boolean){
    const storm=options.rain&&options.storm
    const snow=options.mode==='snow'
    const amount=options.rain?options.intensity:0
    const overcast=storm?.92+.08*amount:options.rain?.58+.42*amount:0
    clock.value=seconds
    wind.value=storm?(.65+.4*amount)*(.78+.24*Math.sin(seconds*1.85)+.16*Math.sin(seconds*4.2)):0
    cover.value=snow?options.coverage:0
    if(leaves)leaves.visible=!snow
    heights.bake(renderer,scene)
    drops(renderer,camera,center,seconds,amount,snow?options.snowfall:0,wind.value)
    runoff.update(camera,seconds,amount)
    lighting(overcast,storm)
    const reflect=water.update(camera,seconds,amount,overcast,options.reflections)
    if(initialized && (!reflect || (!changed && seconds-last<.24)))return
    renderer.getDrawingBufferSize(viewport)
    const ratio=Math.min(1,(low?864:1536)/Math.max(viewport.x,viewport.y))
    target.setSize(Math.round(viewport.x*ratio),Math.round(viewport.y*ratio))
    const oldTarget=renderer.getRenderTarget(),oldSky=scene.background
    try{
      renderer.setRenderTarget(target)
      if(!reflect){
        renderer.clear()
      }else{
        mirror.copy(camera)
        mirror.layers.set(1)
        mirror.position.y*=-1
        camera.getWorldDirection(sight)
        sight.y*=-1
        mirror.lookAt(sight.add(mirror.position))
        mirror.updateMatrixWorld()
        scene.background=clear
        renderer.render(scene,mirror)
        last=seconds
      }
      initialized=true
    }finally{
      renderer.setRenderTarget(oldTarget)
      scene.background=oldSky
    }
  }

  return {prepare,update,lightOffset,wind,clock,cover,heights,surface:water.surface,wet:water.wet,options}
}

export type Weather=ReturnType<typeof createWeather>

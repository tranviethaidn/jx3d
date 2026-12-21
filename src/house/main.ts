import * as T from 'three/webgpu'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {ao} from 'three/addons/tsl/display/GTAONode.js'
import {pass,mrt,output,normalView,vec3,vec4,float} from 'three/tsl'
import {ruralHouse,DIMENSIONS} from './model'
import './style.css'

const stage=document.querySelector<HTMLElement>('#stage')!,loading=document.querySelector<HTMLElement>('#loading')!
async function start(){
  const low=new URLSearchParams(location.search).has('webgl')
  const renderer=new T.WebGPURenderer({antialias:true,forceWebGL:low})
  await renderer.init()
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.13
  const canvas=renderer.domElement
  stage.prepend(canvas)
  canvas.setAttribute('aria-label','Mô hình nhà chữ L. Kéo để xoay, cuộn để thu phóng.')
  const scene=new T.Scene()
  scene.background=new T.Color(0xeeeae0)
  const camera=new T.OrthographicCamera(-13,13,10,-10,.1,160)
  const focus=new T.Vector3(7.35,1.42,4.52)
  const controls=new OrbitControls(camera,canvas)
  controls.target.copy(focus)
  controls.enableDamping=true;controls.dampingFactor=.105
  controls.minZoom=.65;controls.maxZoom=3
  controls.maxPolarAngle=Math.PI*.49
  const house=ruralHouse()
  scene.add(house.root)
  const floor=new T.Mesh(new T.PlaneGeometry(220,220),new T.MeshStandardMaterial({color:0xeeeae0,roughness:1}))
  floor.rotation.x=-Math.PI/2;floor.position.y=-.24;floor.receiveShadow=true;scene.add(floor)
  const sun=new T.DirectionalLight(0xffedcf,3.4)
  sun.position.set(-6,16,16);sun.target.position.set(7,0,4);sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-15,right:15,top:15,bottom:-15,near:.5,far:55})
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.setScalar(low?2048:4096)
  sun.shadow.bias=-.00008;sun.shadow.normalBias=.012;sun.shadow.radius=2.6
  scene.add(sun,sun.target,new T.HemisphereLight(0xe5efff,0xb3a78c,2.2))
  // Warm practical light reaches the rear of the workshop under the low eaves.
  for(const [x,z] of [[7.6,4.9],[10.5,4.9],[13.1,4.8],[4.5,7.3]]){
    const lamp=new T.PointLight(0xffcb80,11,5.4,2)
    lamp.position.set(x,2.12,z)
    scene.add(lamp)
  }
  const fill=new T.DirectionalLight(0xe5efff,.35);fill.position.set(14,8,-15);scene.add(fill)

  const pipeline=new T.RenderPipeline(renderer)
  const beauty=pass(scene,camera)
  const high=(renderer.backend as unknown as {isWebGPUBackend?:boolean}).isWebGPUBackend
  if(high)beauty.setMRT(mrt({output,normal:normalView}))
  const color=beauty.getTextureNode('output')
  const ambient=high?ao(beauty.getTextureNode('depth'),beauty.getTextureNode('normal'),camera):null
  if(ambient){ambient.radius.value=.65;ambient.thickness.value=1.35;ambient.resolutionScale=.65;ambient.samples.value=16}
  const contact=ambient?ambient.getTextureNode().r.mul(.78).add(.22):float(1)
  pipeline.outputNode=vec4(color.rgb.mul(vec3(contact)),1)
  let dirty=true,frames=0,first=true
  renderer.info.autoReset=false
  const stats={backend:high?'WebGPU':'WebGL2',dimensions:DIMENSIONS,frames:0}
  const views:Record<string,{label:string,offset:T.Vector3}>={
    iso:{label:'PHỐI CẢNH / 01',offset:new T.Vector3(20,16,30)},
    front:{label:'MẶT TRƯỚC / 02',offset:new T.Vector3(0,2,34)},
    side:{label:'MẶT BÊN / 03',offset:new T.Vector3(34,2,0)},
    back:{label:'MẶT SAU / 04',offset:new T.Vector3(-.01,2,-34)},
    plan:{label:'MẶT BẰNG / 05',offset:new T.Vector3(0,36,.001)}
  }
  function view(name='iso'){
    const v=views[name]
    if(!v)return
    controls.target.copy(focus)
    camera.position.copy(focus).add(v.offset);camera.zoom=1
    camera.updateProjectionMatrix();controls.update()
    document.querySelector('#view-label')!.textContent=v.label
    document.querySelectorAll<HTMLButtonElement>('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===name)))
    dirty=true
  }
  document.querySelectorAll<HTMLButtonElement>('[data-view]').forEach(b=>b.onclick=()=>view(b.dataset.view))
  document.querySelector('#reset')!.addEventListener('click',()=>view())
  document.querySelector('#zoom-in')!.addEventListener('click',()=>{camera.zoom=Math.min(3,camera.zoom*1.2);camera.updateProjectionMatrix();dirty=true})
  document.querySelector('#zoom-out')!.addEventListener('click',()=>{camera.zoom=Math.max(.65,camera.zoom/1.2);camera.updateProjectionMatrix();dirty=true})
  controls.addEventListener('change',()=>dirty=true)
  function toggle(id:string,object:T.Object3D,invert:boolean){
    const b=document.querySelector<HTMLButtonElement>('#'+id)!
    b.onclick=()=>{
      const on=b.getAttribute('aria-pressed')!=='true'
      b.setAttribute('aria-pressed',String(on));object.visible=invert?!on:on
      if(id==='dimensions')document.querySelector<HTMLElement>('#dimension-label')!.style.display=on?'block':'none'
      dirty=true
    }
  }
  toggle('roof',house.roofs,true);toggle('cutaway',house.facade,true);toggle('dimensions',house.dimensions,false)
  const dialog=document.querySelector<HTMLDialogElement>('#sheet')!
  document.querySelector('#reference')!.addEventListener('click',()=>dialog.showModal())
  document.querySelector('#close-reference')!.addEventListener('click',()=>dialog.close())
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()})
  addEventListener('keydown',e=>{if(e.key==='Home'&&!dialog.open){e.preventDefault();view()}})
  function resize(){
    const w=stage.clientWidth,h=stage.clientHeight,aspect=w/h
    const half=Math.max(9.7,13.3/aspect)
    camera.left=-half*aspect;camera.right=half*aspect;camera.top=half;camera.bottom=-half
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.5))
    renderer.setSize(w,h,false)
    dirty=true
  }
  new ResizeObserver(resize).observe(stage)
  resize();view()
  renderer.setAnimationLoop(()=>{
    controls.update()
    if(!dirty&&!first)return
    renderer.info.reset();pipeline.render();dirty=false
    if(first){loading.textContent='';Object.assign(window,{houseMetrics:stats});first=false}
    Object.assign(stats,renderer.info.render,renderer.info.memory,{
      frames:++frames,roof:house.roofs.visible,walls:house.facade.visible,zoom:camera.zoom
    })
  })
  window.addEventListener('pagehide',()=>{controls.dispose();house.dispose();pipeline.dispose();renderer.dispose()},{once:true})
}
start().catch(e=>{console.error(e);loading.textContent='Không mở được mô hình. '+e.message})

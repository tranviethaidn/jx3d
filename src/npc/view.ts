import * as T from 'three/webgpu'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import catalog from './character-sheets/manifest.json'
import {createNpc} from './model'

const params=new URLSearchParams(location.search)
const select=document.querySelector<HTMLSelectElement>('#npc')!
const status=document.querySelector<HTMLElement>('#status')!
const scale=document.querySelector<HTMLButtonElement>('#scale')!
const views=[...document.querySelectorAll<HTMLButtonElement>('[data-view]')]
const angles={front:0,quarter:Math.PI/4,side:Math.PI/2,rear:Math.PI,portrait:.35}
type View=keyof typeof angles
const initialView=params.get('view')
let view:View=initialView && Object.hasOwn(angles,initialView)?initialView as View:'front'
let commonScale=true
let current:Awaited<ReturnType<typeof createNpc>>|undefined
let currentId=0, request=0

for(const {id,name} of catalog){
  select.add(new Option(String(id).padStart(2,'0')+' · '+name,String(id)))
}
document.querySelector('#total')!.textContent=String(catalog.length)

const renderer=new T.WebGPURenderer({antialias:true,alpha:true,forceWebGL:params.has('webgl')})
await renderer.init()
const backend=(renderer.backend as {isWebGPUBackend?:boolean}).isWebGPUBackend?'WebGPU':'WebGL2'
const canvas=renderer.domElement
canvas.setAttribute('aria-label','Mô hình 3D. Kéo để xoay, chụm hoặc cuộn để thu phóng.')
document.body.append(canvas)
const scene=new T.Scene()
const camera=new T.OrthographicCamera(-1,1,1,-1,.01,30)
const controls=new OrbitControls(camera,canvas)
controls.minZoom=.5
controls.maxZoom=10
controls.zoomToCursor=true
controls.maxPolarAngle=Math.PI*.67

// Soft camera-relative key keeps both elevations legible under the same light.
const key=new T.DirectionalLight(0xfff3df,1.7)
const rim=new T.DirectionalLight(0xe9efff,.65)
scene.add(key,rim,new T.HemisphereLight(0xfffbfa,0xf7e2c8,1.9))

function contactShadow(){
  const pad=document.createElement('canvas')
  pad.width=pad.height=256
  const ctx=pad.getContext('2d')!
  const fade=ctx.createRadialGradient(128,128,0,128,128,128)
  fade.addColorStop(0,'#392718ba')
  fade.addColorStop(1,'#39271800')
  ctx.fillStyle=fade
  ctx.fillRect(0,0,256,256)
  const material=new T.MeshBasicMaterial({map:new T.CanvasTexture(pad),transparent:true,depthWrite:false})
  const plane=new T.PlaneGeometry(1,1)
  const group=new T.Group()
  for(const [x,width,length] of [[0,.6,.33],[-.071,.17,.24],[.071,.17,.24]]){
    const shadow=new T.Mesh(plane,material)
    shadow.rotation.x=-Math.PI/2
    shadow.scale.set(width,length,1)
    shadow.position.set(x,-.001,.028)
    group.add(shadow)
  }
  return group
}
const shadow=contactShadow()
scene.add(shadow)

// No animation loop. The still pose is identical with and without ?still.
function draw(){
  if(!current)return
  key.position.set(4,6,5).applyQuaternion(camera.quaternion)
  rim.position.set(-4,4,-6).applyQuaternion(camera.quaternion)
  renderer.render(scene,camera)
  Object.assign(window,{metrics:{backend,id:currentId,height:current.height,stature:current.stature,commonScale,view,triangles:renderer.info.render.triangles}})
}

const narrow=matchMedia('(max-aspect-ratio:11/10)')
const header=document.querySelector('header')!
const toolbar=document.querySelector<HTMLElement>('.views')!
const frameHeight=()=>commonScale && view!=='portrait'?2.1:current!.height
function frame(){
  if(!current)return
  const aspect=innerWidth/innerHeight
  const top=narrow.matches?header.getBoundingClientRect().bottom+12:0
  const bottom=narrow.matches?innerHeight-toolbar.getBoundingClientRect().top+12:0
  const fit=narrow.matches?Math.max(.2,1-(top+bottom)/innerHeight):.82
  const half=frameHeight()*.5/Math.min(fit,aspect*1.22)
  const offset=(top-bottom)/innerHeight*half
  Object.assign(camera,{left:-half*aspect,right:half*aspect,top:half+offset,bottom:-half+offset})
  camera.updateProjectionMatrix()
  draw()
}

function setView(next:View){
  view=next

  scale.setAttribute('aria-pressed',String(commonScale))
  for(const button of views)button.setAttribute('aria-pressed',String(button.dataset.view===view))
  if(!current)return
  const portrait=view==='portrait', angle=angles[view]
  controls.target.set(0,frameHeight()*(portrait?.855:.5),0)
  camera.position.set(4*Math.sin(angle),controls.target.y+.26,4*Math.cos(angle))
  camera.zoom=portrait?3.25:1
  controls.update()
  frame()
}

async function show(id:number){
  const entry=catalog.find(item=>item.id===id)??catalog[0]
  const token=++request
  select.value=String(entry.id)
  status.textContent='Đang tải nhân vật…'
  try{
    // A rapid sequence of arrow presses can finish loading out of order.
    const npc=await createNpc(entry.id)
    if(token!==request){npc.dispose();return}
    current?.root.removeFromParent()
    current?.dispose()
    current=npc
    currentId=entry.id
    scene.add(npc.root)
    shadow.scale.setScalar(npc.stature)
    document.title=entry.name+' · Ba Lăng huyện'
    document.querySelector('h1')!.textContent=entry.name
    document.querySelector('#number')!.textContent=String(entry.id).padStart(2,'0')
    document.querySelector('#height')!.textContent='Cao khoảng '+npc.stature.toFixed(2).replace('.',',')+' m'
    status.textContent=''
    setView(view)
  }catch(error){
    if(token!==request)return
    select.value=String(currentId)
    status.textContent='Không thể tải '+entry.name+'. Hãy chọn lại nhân vật.'
    console.error(error)
  }
}

function step(delta:number){
  const index=(select.selectedIndex+delta+catalog.length)%catalog.length
  void show(catalog[index].id)
}
select.onchange=()=>void show(Number(select.value))
document.querySelector<HTMLButtonElement>('#previous')!.onclick=()=>step(-1)
document.querySelector<HTMLButtonElement>('#next')!.onclick=()=>step(1)
scale.onclick=()=>{
  commonScale=!commonScale
  setView(view==='portrait'?'front':view)
}
for(const button of views)button.onclick=()=>setView(button.dataset.view as View)
window.addEventListener('keydown',event=>{
  if(event.target===select||event.altKey||event.ctrlKey||event.metaKey)return
  if(event.key==='ArrowLeft')step(-1)
  else if(event.key==='ArrowRight')step(1)
  else if(event.key==='Home')setView('front')
  else views.find(button=>button.dataset.key===event.key)?.click()
})
function resize(){
  renderer.setPixelRatio(params.has('low')?1:Math.min(devicePixelRatio,2))
  renderer.setSize(innerWidth,innerHeight)
  frame()
}
controls.addEventListener('start',()=>{
  for(const button of views)button.setAttribute('aria-pressed','false')
})
controls.addEventListener('change',draw)
window.addEventListener('resize',resize)
resize()
await show(Number(params.get('id')))

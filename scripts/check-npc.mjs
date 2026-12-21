// npm run build:npc && node scripts/check-npc.mjs
// For a quick review, pass one or more views, e.g. node scripts/check-npc.mjs front quarter
import assert from 'node:assert/strict'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
import {PNG} from 'pngjs'

const allViews=['front','quarter','side','rear']
const requested=[...new Set(process.argv.slice(2))]
const views=requested.length?requested:allViews
assert(views.every(v=>allViews.includes(v)),'Choose from '+allViews.join(', '))
const catalog=JSON.parse(await readFile('src/npc/character-sheets/manifest.json','utf8'))
assert.deepEqual(catalog.map(n=>n.id),Array.from({length:35},(_,i)=>i+1))
const dir='artifacts/npc-qa'
await mkdir(dir,{recursive:true})
const report={started:new Date().toISOString(),views,captures:[],errors:[]}
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu']})
let current,stage='Opening offline viewer'

async function open(mobile=false){
  const page=await browser.newPage({
    offline:true,isMobile:mobile,hasTouch:mobile,
    viewport:mobile?{width:390,height:844}:{width:900,height:560}
  })
  current=page
  page.setDefaultTimeout(12000)
  const error=message=>report.errors.push(stage+' — '+message.slice(0,600))
  page.on('pageerror',e=>error(e.message))
  page.on('console',m=>{
    if(m.type()==='error'||/invalid shader|error while parsing|invalid renderpipeline/i.test(m.text()))error(m.text())
  })
  page.on('requestfailed',r=>error((r.failure()?.errorText||'Failed')+' '+r.url()))
  const url=pathToFileURL('artifacts/npc.html')
  url.search=mobile?'?webgl&low&still&id=35':'?still'
  await page.goto(url.href)
  return page
}

async function ready(page,id,view,backend='WebGPU'){
  await page.waitForFunction(([id,view])=>window.metrics?.id===id&&window.metrics.view===view,[id,view])
  const metrics=await page.evaluate(()=>window.metrics)
  assert.equal(metrics.backend,backend)
  assert(metrics.triangles>0 && Number.isFinite(metrics.height) && metrics.height>0,'Missing geometry or height')
  assert.equal(await page.locator('#npc').inputValue(),String(id))
  return metrics
}

// Ignore the number, caption and outer studio margins when detecting empty or stale frames.
function pixels(image){
  const {width,height}=image
  const center=new PNG({width:Math.floor(width*.6),height:Math.floor(height*.76)})
  PNG.bitblt(image,center,Math.floor(width*.2),Math.floor(height*.12),center.width,center.height,0,0)
  let sum=0,squares=0
  for(let i=0;i<center.data.length;i+=4){
    const v=(center.data[i]+2*center.data[i+1]+center.data[i+2])/4
    sum+=v
    squares+=v*v
  }
  const n=center.width*center.height
  assert(Math.sqrt(squares/n-(sum/n)**2)>12,'Blank or low contrast render')
  return center.data
}

async function desktop(){
  const page=await open()
  await ready(page,1,'front')
  const select=page.locator('#npc')
  assert.equal(await select.locator('option').count(),catalog.length)
  await page.screenshot({path:dir+'/viewer.png'})
  await page.addStyleTag({content:`
    #ui{opacity:0!important}
    body::before,body::after{position:fixed;z-index:999;pointer-events:none;color:#5b4638}
    body::before{content:attr(data-id);left:calc(50% - 145px);top:14px;
      font:600 16px Georgia,serif;letter-spacing:1px;color:#843b24}
    body::after{content:attr(data-character);left:50%;transform:translateX(-50%);bottom:12px;
      font:600 14px "Segoe UI",sans-serif;white-space:nowrap}`})

  const clip={x:290,y:0,width:320,height:560}
  const compare=[32,9,29,34,10]
  const lineup=new PNG({width:compare.length*clip.width,height:clip.height})
  const grids=new Map(views.map(view=>[view,new PNG({width:7*clip.width,height:5*clip.height})]))
  const previous=new Map()
  let active='front'
  for(const {id,name} of catalog){
    stage='NPC '+id+' '+name
    if(id!==1){
      await select.selectOption(String(id))
      await ready(page,id,active)
    }
    await page.evaluate(({id,name})=>{
      document.body.dataset.id=String(id).padStart(2,'0')
      document.body.dataset.character=name+'  ·  '+window.metrics.stature.toFixed(2).replace('.',',')+' m'
    },{id,name})
    let last
    for(const view of views){
      stage='NPC '+id+' '+name+' / '+view
      if(view!==active)await page.locator('[data-view="'+view+'"]').click()
      const metrics=await ready(page,id,view)
      active=view
      const image=PNG.sync.read(await page.screenshot({clip}))
      assert.equal(metrics.commonScale,true)
      assert(metrics.height>=metrics.stature-.001 && metrics.height<2.1)
      if(id===9||id===29)assert.equal(metrics.stature,id===9?1.24:1.20)
      else assert(metrics.stature>1.45)
      if(view==='front'&&compare.includes(id)){
        PNG.bitblt(image,lineup,0,0,clip.width,clip.height,compare.indexOf(id)*clip.width,0)
      }
      const data=pixels(image)
      assert(!last?.equals(data),'Camera preset did not change the image')
      assert(!previous.get(view)?.equals(data),'Selecting next character did not change the image')
      previous.set(view,data)
      last=data
      PNG.bitblt(image,grids.get(view),0,0,clip.width,clip.height,
        ((id-1)%7)*clip.width,Math.floor((id-1)/7)*clip.height)
      report.captures.push({name,...metrics})
    }
    if(id%7===0)console.log(id+'/'+catalog.length,views.join(', '))
  }
  if(views.includes('front'))await writeFile(dir+'/scale.png',PNG.sync.write(lineup))
  for(const [view,grid] of grids){
    stage='Writing '+view
    await writeFile(dir+'/'+view+'.png',PNG.sync.write(grid,{deflateLevel:3}))
  }
  await page.close()
}

async function mobile(){
  stage='Mobile WebGL2 fallback'
  const page=await open(true)
  report.mobile=[await ready(page,35,'front','WebGL2')]
  await page.screenshot({path:dir+'/mobile.png'})
  await page.locator('#npc').selectOption('9')
  await ready(page,9,'front','WebGL2')
  await page.locator('[data-view="quarter"]').click()
  report.mobile.push(await ready(page,9,'quarter','WebGL2'))
  await page.addStyleTag({content:'#ui{opacity:0!important}'})
  pixels(PNG.sync.read(await page.screenshot({path:dir+'/mobile-model.png'})))
}

try{
  await desktop()
  if(!requested.length)await mobile()
}catch(e){
  report.errors.push(stage+' — '+(e.stack||e))
  if(current&&!current.isClosed())await current.screenshot({path:dir+'/failure.png',timeout:3000}).catch(()=>{})
}finally{
  await browser.close()
  report.finished=new Date().toISOString()
  report.passed=report.errors.length===0
  const summary=dir+(requested.length?'/quick.json':'/report.json')
  await writeFile(summary,JSON.stringify(report,null,2))
  console.log(report.passed?'PASS':'FAIL',summary,report.captures.length+' desktop captures')
  if(!report.passed){console.error(report.errors);process.exitCode=1}
}

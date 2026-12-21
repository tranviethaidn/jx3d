import {chromium} from 'playwright'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {PNG} from 'pngjs'

const dir='artifacts/house-review'
await mkdir(dir,{recursive:true})
const report={started:new Date().toISOString(),errors:[],checks:{},warnings:[]}
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu']})
const base=process.argv[2]||'http://127.0.0.1:4188/'
function assert(value,message){if(!value)report.errors.push(message)}
async function ready(page,url,backend='WebGPU'){
  page.on('pageerror',e=>report.errors.push(e.message))
  page.on('console',m=>{
    if(m.type()==='error'||/invalid shader|error while parsing|invalid renderpipeline/i.test(m.text()))report.errors.push(m.text().slice(0,700))
  })
  page.on('response',r=>{if(r.status()>=400)report.errors.push(r.status()+' '+r.url())})
  await page.goto(url)
  await page.waitForFunction(()=>window.houseMetrics?.frames>0)
  assert((await page.evaluate(()=>window.houseMetrics.backend))===backend,'Unexpected backend at '+url)
}
async function capture(page,name){
  const img=await page.locator('canvas').screenshot({path:dir+'/'+name+'.png'})
  const {data}=PNG.sync.read(img)
  let sum=0,squares=0
  for(let i=0;i<data.length;i+=4){
    const y=data[i]*.2126+data[i+1]*.7152+data[i+2]*.0722
    sum+=y;squares+=y*y
  }
  const n=data.length/4,mean=sum/n,std=Math.sqrt(squares/n-mean*mean)
  assert(std>12&&mean>8&&mean<249,'Blank image '+name)
  return{mean,std}
}
try{
  const p=await browser.newPage({viewport:{width:1600,height:1000}})
  await ready(p,base+'house.html')
  report.checks.hero=await capture(p,'hero')
  await p.screenshot({path:dir+'/viewer.png'})
  report.checks.metrics=await p.evaluate(()=>window.houseMetrics)
  await p.locator('#roof').click()
  await p.waitForFunction(()=>window.houseMetrics.roof===false)
  await p.locator('#cutaway').click()
  await p.waitForFunction(()=>window.houseMetrics.walls===false)
  report.checks.cutaway=await capture(p,'cutaway')
  await p.locator('#dimensions').click()
  assert(await p.locator('#dimension-label').isVisible(),'Dimension annotation hidden')
  for(const name of ['front','side','back','plan']){
    await p.locator('[data-view='+name+']').click()
    await p.waitForTimeout(200)
    report.checks[name]=await capture(p,name)
  }
  await p.locator('#roof').click()
  await p.locator('#cutaway').click()
  await p.locator('#dimensions').click()
  await p.locator('[data-view=iso]').click()
  await p.waitForTimeout(300)
  await p.locator('#zoom-in').click()
  await p.waitForFunction(()=>window.houseMetrics.zoom>1.15)
  const before=await p.locator('canvas').screenshot()
  const box=await p.locator('canvas').boundingBox()
  await p.mouse.move(box.x+box.width*.5,box.y+box.height*.5)
  await p.mouse.down();await p.mouse.move(box.x+box.width*.5+160,box.y+box.height*.5+30,{steps:15});await p.mouse.up()
  await p.waitForTimeout(600)
  const after=await p.locator('canvas').screenshot()
  assert(!before.equals(after),'Orbit did not change rendering')
  report.checks.orbit=true
  await p.keyboard.press('Home')
  await p.waitForTimeout(400)
  assert(Math.abs((await p.evaluate(()=>window.houseMetrics.zoom))-1)<.001,'Home reset failed')
  await p.locator('#reference').click()
  assert(await p.locator('#sheet').isVisible(),'Reference dialog did not open')
  assert(await p.locator('#sheet img').evaluate(i=>i.naturalWidth>0),'Reference image did not load')
  await p.locator('#close-reference').click()
  await p.close()

  const mobile=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  await ready(mobile,base+'house.html?webgl','WebGL2')
  report.checks.mobile=await capture(mobile,'mobile-model')
  await mobile.screenshot({path:dir+'/mobile.png'})
  report.checks.fallback=await mobile.evaluate(()=>window.houseMetrics.backend)
  await mobile.close()

  const offline=await browser.newPage({viewport:{width:1600,height:1000},offline:true})
  await ready(offline,pathToFileURL('artifacts/house-preview.html').href)
  report.checks.offline=await capture(offline,'offline')
  await offline.locator('#reference').click()
  assert(await offline.locator('#sheet img').evaluate(i=>i.naturalWidth>0),'Embedded reference did not load offline')
  await offline.close()

  // Installing the new house was approved. Confirm the market region
  // differs from the historical baseline rather than expecting the old model.
  const original=await browser.newPage({viewport:{width:1793,height:877}})
  await original.goto(base+'?still')
  await original.waitForFunction(()=>window.metrics?.drawCalls>0)
  const image=PNG.sync.read(await original.screenshot()),ref=PNG.sync.read(await readFile('artifacts/qa/hero.png'))
  let sum=0
  for(let i=0;i<image.data.length;i++)sum+=Math.abs(image.data[i]-ref.data[i])
  const delta=sum/image.data.length
  report.checks.courtyardMeanPixelDelta=delta
  assert(delta>.1,'Expected the courtyard market replacement to change the baseline')
  await original.close()
}catch(e){report.errors.push(e.stack||String(e))}
finally{
  await browser.close()
  report.passed=report.errors.length===0
  report.finished=new Date().toISOString()
  await writeFile(dir+'/report.json',JSON.stringify(report,null,2))
  console.log(report.passed?'PASS':'FAIL',dir+'/report.json')
  if(!report.passed){console.error(report.errors);process.exitCode=1}
}

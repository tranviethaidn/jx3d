import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { PNG } from 'pngjs'

const base=new URL(process.argv[2]??'http://127.0.0.1:4188/')
const out='artifacts/npc-village'
const positions=await readFile('src/npc/positions.ts','utf8')
const tailoring=await readFile('src/npc/tailoring.ts','utf8')
const expected=[...positions.matchAll(/id: (\d+),.*worldX: (-?[\d.]+), worldZ: (-?[\d.]+)/g)]
const heights=new Map([...tailoring.matchAll(/^\s*(\d+):\[([\d.]+),/gm)].map(([,id,height])=>[+id,+height]))
assert.equal(expected.length,35)
assert.equal(heights.size,35)
await mkdir(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist']})
const errors=[]
const report={errors}
try{
  const page=await browser.newPage({viewport:{width:920,height:620},reducedMotion:'reduce'})
  page.on('pageerror',error=>errors.push(error.message))
  page.on('console',message=>{if(message.type()==='error')errors.push(message.text())})
  const options='?still&low&npc=1'
  await page.goto(new URL(options,base).href)
  await page.waitForFunction(()=>window.metrics?.npcs?.length===35,null,{timeout:60000})
  const {npcs,backend}=await page.evaluate(()=>window.metrics)
  Object.assign(report,{backend,npcs})
  assert.equal(backend,'WebGPU')
  assert.equal(new Set(npcs.map(npc=>npc.id)).size,35)
  const cell={width:240,height:390,x:340,y:115}
  const sheet=new PNG({width:7*cell.width,height:5*cell.height})
  await page.addStyleTag({content:'#hud{visibility:hidden}'})
  for(const [,id,x,z] of expected){
    const entry=npcs.find(npc=>npc.id===+id)
    assert.equal(entry.x,+x)
    assert.equal(entry.z,+z)
    assert.equal(entry.stature,heights.get(+id))
    assert.equal(entry.contacts.length,2)
    for(const foot of entry.contacts){
      assert.equal(foot.length,3)
      for(const contact of foot)if(Math.abs(contact.gap)>=.005)errors.push(
        'NPC '+id+' contact gap '+contact.gap.toFixed(3)+' m at '+contact.surface)
    }
    await page.evaluate(id=>{
      const url=new URL(location.href)
      url.searchParams.set('npc',id)
      history.replaceState(null,'',url)
      dispatchEvent(new PopStateEvent('popstate'))
    },id)
    await page.waitForFunction(({x,z})=>Math.abs(window.metrics.x-x)<.001&&Math.abs(window.metrics.z-z)<.001,entry)
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
    const bytes=await page.screenshot({clip:cell})
    PNG.bitblt(PNG.sync.read(bytes),sheet,0,0,cell.width,cell.height,((id-1)%7)*cell.width,Math.floor((id-1)/7)*cell.height)
    if([1,2,3,4,9,12,16,23,29,32,35].includes(+id)){
      await page.screenshot({path:out+'/npc-'+id+'.png'})
    }
  }
  await writeFile(out+'/all.png',PNG.sync.write(sheet))
  const mobile=await browser.newPage({viewport:{width:390,height:840},isMobile:true,hasTouch:true})
  mobile.on('pageerror',error=>errors.push(error.message))
  await mobile.goto(new URL('?still&low&webgl&npc=29',base).href)
  await mobile.waitForFunction(()=>window.metrics?.npcs?.length===35,null,{timeout:60000})
  report.mobileBackend=await mobile.evaluate(()=>window.metrics.backend)
  assert.equal(report.mobileBackend,'WebGL2')
  await mobile.screenshot({path:out+'/mobile-npc-29.png'})
}catch(error){
  errors.push(error.stack)
}finally{
  await browser.close()
  report.passed=errors.length===0
  await writeFile(out+'/report.json',JSON.stringify(report,null,2))
}
if(errors.length)throw Error(errors.join('\n'))
console.log('PASS 35 NPCs, 70 feet and 210 contact samples in '+out)

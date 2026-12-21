import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {chromium} from 'playwright'
import {PNG} from 'pngjs'

const base=new URL(process.argv[2]??'http://127.0.0.1:4188/')
const out='artifacts/npc-village/routines'
await mkdir(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist']})
const page=await browser.newPage({viewport:{width:920,height:620},reducedMotion:'reduce'})
const errors=[]
page.on('pageerror',error=>errors.push(error.message))
page.on('console',message=>{if(message.type()==='error'||/invalid shader|device lost/i.test(message.text()))errors.push(message.text())})
try{
  await page.goto(new URL('?low&still&npc-check&npc=10&work',base).href)
  await page.waitForFunction(()=>window.metrics?.npcMotion?.length===35,null,{timeout:90000})
  const result=await page.evaluate(()=>{
    const snapshots=window.metrics.npcMotion.map(n=>({
      id:n.id,radius:n.radius,phases:new Set(),activities:new Set(),places:new Set(),
      foot:0,slide:0,ground:0,hand:0,distance:0,stops:[],twist:0,lift:0,drop:0,
      backstep:0, travel:0, hit:[], blocked:[], inside:false,exited:false,
    }))
    let before=window.sampleNpcMotion(0)
    let closest=Infinity, pair=[],talk=0,question=0,answer=0
    const seconds=96
    for(let tick=1;tick<=seconds*24;tick++){
      const t=tick/24
      const now=window.sampleNpcMotion(t)
      for(const [i,n] of now.entries()){
        const r=snapshots[i],home=window.metrics.npcs[i],prev=before[i]
        r.phases.add(n.phase)
        if(n.obstacle&&r.blocked.length<5&&(!r.blocked.length||r.blocked.at(-1)[0]+.4<t))
          r.blocked.push([t,n.x,n.y,n.z,n.obstacle])
        if(n.phase!=='walk'){
          r.places.add(n.place)
          if(n.place==='inside'||n.place==='search')r.inside=true
          if(n.place==='home'&&r.inside)r.exited=true
        }
        if(n.phase==='work'){
          r.activities.add(n.label)
          if(!r.stops.some(p=>Math.hypot(p[0]-n.x,p[1]-n.z)<.30))r.stops.push([+n.x.toFixed(3),+n.z.toFixed(3)])
          r.twist=Math.max(r.twist,Math.abs(n.twist))
          r.lift=Math.max(r.lift,Math.abs(n.planted[0][1]-n.planted[1][1]))
          r.drop=Math.max(r.drop,n.drop)
        }
        const dx=n.x-prev.x,dz=n.z-prev.z
        r.backstep=Math.max(r.backstep,-(dx*Math.sin(n.yaw)+dz*Math.cos(n.yaw))*24)
        r.travel+=Math.hypot(dx,dz)
        r.distance=Math.max(r.distance,Math.hypot(n.x-home.x,n.z-home.z))
        r.foot=Math.max(r.foot,n.footError)
        r.ground=Math.max(r.ground,n.contactError)
        r.hand=Math.max(r.hand,n.handError)
        for(let j=0;j<i;j++){
          const d=Math.hypot(now[j].x-n.x,now[j].z-n.z)
          if(d<closest){closest=d;pair=[i+1,j+1,t]}
        }
        for(let side=0;side<2;side++){
          if(side===n.movingFoot||side===prev.movingFoot)continue
          const p=prev.planted[side],q=n.planted[side]
          const slide=Math.hypot(...q.map((v,k)=>v-p[k]))
          if(slide>r.slide){r.slide=slide;r.hit=[t,n.phase,n.place]}
        }
      }
      const a=now[24],b=now[27]
      if(a.place==='meet'&&b.place==='meet'&&a.phase==='work'&&b.phase==='work'&&
        Math.hypot(a.x-b.x,a.z-b.z)<1.65&&Math.cos(a.yaw-b.yaw)<-.99){
        talk++
        if(a.gesture==='speak'&&b.gesture==='listen')question++
        if(b.gesture==='speak'&&a.gesture==='listen')answer++
      }
      before=now
    }
    const poses=snapshots.map(r=>({...r,phases:[...r.phases],places:[...r.places],activities:[...r.activities]}))
    return {backend:window.metrics.backend,poses,closest,pair,talk,question,answer,seconds}
  })
  await writeFile(out+'/motion-report.json',JSON.stringify(result,null,2))
  assert.equal(result.backend,'WebGPU')
  for(const n of result.poses){
    assert(n.distance<=n.radius+.005,'Exceeded movement zone for NPC '+n.id)
    assert.equal(n.activities.length,2,'Missing activity for NPC '+n.id)
    assert(n.phases.includes('walk')&&n.travel>1,'Missing walking for NPC '+n.id)
    assert(n.backstep<.05,'Walking backwards for NPC '+n.id)
    assert.equal(n.blocked.length,0,'Obstacle on route for NPC '+n.id+' '+JSON.stringify(n.blocked[0]))
    assert(n.ground<.009,'Planted sole height for NPC '+n.id+' is '+n.ground)
    if([2,5,6,12,16,18,21,23,26,27].includes(n.id)){
      assert(n.stops.length>=3,'No roaming practice for NPC '+n.id)
      assert(n.twist>.32&&n.lift>.038&&n.drop>54,'Missing full body form for '+n.id)
    }
    if([4,10,13,14,15,32].includes(n.id))assert(n.exited,'No entry and exit for NPC '+n.id)
    if(n.id===31)assert(n.stops.length===4&&n.places.includes('pick'),'Missing harvest')

    assert(n.foot<.009,'Foot reached '+n.foot.toFixed(3)+' m beyond IK limit for NPC '+n.id)
    assert(n.slide<.009,'Planted foot slipped '+n.slide.toFixed(3)+' m for NPC '+n.id)
    assert(n.hand<.013,'Hand socket error '+n.hand.toFixed(3)+' m for NPC '+n.id)
  }
  assert(result.closest>.80,'Residents crossed paths '+result.pair)
  assert(result.talk===result.question+result.answer&&result.question>200&&result.answer>200,'Conversation out of sync')
  if(process.argv.includes('--quick')){
    console.log('PASS sampled motions for all 35 NPCs')
  }else{
  const cells={width:250,height:375,x:335,y:122}
  const sheets=[new PNG({width:7*cells.width,height:5*cells.height}),new PNG({width:7*cells.width,height:5*cells.height})]
  await page.addStyleTag({content:'#hud{visibility:hidden}'})
  for(const [i,n] of result.poses.entries()){
    for(const variant of [false,true]){
      const [wx,wz,frame]=await page.evaluate(({id,variant})=>{
        const url=new URL(location.href)
        url.searchParams.set('npc',id)
        history.replaceState(null,'',url)
        dispatchEvent(new PopStateEvent('popstate'))
        const frame=window.metrics.frame
        const phase=({2:.74,5:.36,6:.59,10:.48,12:.36,15:.44,16:.42,18:.42,21:.68,23:.49,26:.41,27:variant?.53:.4,31:.62})[id]??.54
        const {x,z}=window.sampleNpcMotion(0,id,variant,phase)[id-1]
        window.inspectNpcs(0,id,variant,phase)
        return [x,z,frame]
      },{id:n.id,variant})
      await page.waitForFunction(([x,z,frame])=>window.metrics.frame>frame&&
        Math.hypot(window.metrics.x-x,window.metrics.z-z)<.002,[wx,wz,frame])
      const image=PNG.sync.read(await page.screenshot({clip:cells}))
      PNG.bitblt(image,sheets[+variant],0,0,cells.width,cells.height,(i%7)*cells.width,Math.floor(i/7)*cells.height)
    }
  }
  for(const [i,sheet] of sheets.entries())await writeFile(out+'/'+(i?'variations':'main')+'.png',PNG.sync.write(sheet))
  const mobile=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  mobile.on('pageerror',error=>errors.push(error.message))
  await mobile.goto(new URL('?webgl&low&npc=29&work',base).href)
  await mobile.waitForFunction(()=>window.metrics?.time>1,null,{timeout:90000})
  const mobileBackend=await mobile.evaluate(()=>window.metrics.backend)
  assert.equal(mobileBackend,'WebGL2')
  await mobile.screenshot({path:out+'/webgl2.png'})
  assert.deepEqual(errors,[])
  await writeFile(out+'/motion-report.json',JSON.stringify({...result,mobileBackend,passed:true},null,2))
  console.log('PASS 35 routines, limits, planted feet and prop sockets')
  }
}finally{
  await browser.close()
}

import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu']})
try {
  const page=await browser.newPage({viewport:{width:1920,height:940},reducedMotion:'no-preference'})
  page.on('pageerror',e=>console.error(e))
  await page.goto(process.argv[2] || 'http://127.0.0.1:4188/')
  await page.waitForFunction(()=>window.metrics?.frame>=35)
  await page.mouse.move(960,470)
  await page.mouse.down()
  const bytes=await page.evaluate(async()=>{
    const canvas=document.querySelector('canvas')
    const stream=canvas.captureStream(30)
    const recorder=new MediaRecorder(stream,{mimeType:'video/mp4;codecs=avc1.640028',videoBitsPerSecond:18500000})
    const chunks=[]
    const ready=new Promise((ok,fail)=>{
      recorder.addEventListener('dataavailable',e=>chunks.push(e.data))
      recorder.addEventListener('error',e=>fail(e.error))
      recorder.addEventListener('stop',ok)
    })
    const next=()=>new Promise(resolve=>requestAnimationFrame(resolve))
    const begin=await next()
    let logZoom=0
    recorder.start()
    // Feed the real camera controls and record the renderer canvas, including wind and shadows.
    for(;;){
      const t=Math.min(1,Math.max(0,((await next())-begin-550)/11200))
      const f=Math.sin(t*Math.PI)**2
      const x=960+f*118, y=470+f*32
      canvas.dispatchEvent(new PointerEvent('pointermove',{pointerId:1,clientX:x,clientY:y,buttons:1}))
      canvas.dispatchEvent(new WheelEvent('wheel',{clientX:682,clientY:445,deltaY:(logZoom-f*.475)/.0013}))
      logZoom=f*.475
      if(t===1) break
    }
    await new Promise(resolve=>setTimeout(resolve,650))
    recorder.stop()
    await ready
    stream.getTracks().forEach(track=>track.stop())
    const clip=new Blob(chunks,{type:'video/mp4'})
    return await new Promise(resolve=>{
      const reader=new FileReader()
      reader.onload=()=>resolve(reader.result.split(',')[1])
      reader.readAsDataURL(clip)
    })
  })
  await page.mouse.up()
  await mkdir('artifacts',{recursive:true})
  await writeFile('artifacts/courtyard.mp4',Buffer.from(bytes,'base64'))
  console.log('Saved artifacts/courtyard.mp4')
} finally { await browser.close() }

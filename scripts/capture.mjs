import { chromium } from 'playwright'
const browser = await chromium.launch({channel:'chrome',headless:true, args:['--enable-gpu','--ignore-gpu-blocklist']})
try {
  const page=await browser.newPage({viewport:{width:1793,height:877}})
  page.on('console',msg=>{if(msg.type()!=='debug')console.log(msg.text().slice(0,1100))})
  page.on('pageerror',e=>console.error(e))
  await page.goto(process.argv[2] || 'http://127.0.0.1:5188/?still')
  await page.waitForFunction(()=>window.metrics,{},{timeout:30000})
  console.log(await page.evaluate(()=>window.metrics))
  await page.screenshot({path:process.argv[3]||'artifacts/preview.png'})
} finally {await browser.close()}

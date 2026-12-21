import { mkdir, stat, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
import { chromium } from 'playwright'
import { PNG } from 'pngjs'

const base = new URL(process.argv[2] || 'http://127.0.0.1:4188/')
const out = process.argv[3] ? resolve(process.argv[3]) + '/' : fileURLToPath(new URL('../artifacts/qa/', import.meta.url))
await mkdir(out, { recursive: true })
const report = { started: new Date().toISOString(), base: base.href, checks: {}, errors: [], warnings: [] }
const browser = await chromium.launch({
  channel: 'chrome', headless: true, args: ['--enable-gpu', '--ignore-gpu-blocklist']
})
report.chrome = browser.version()

function check(condition, message) {
  if (!condition) report.errors.push(message)
}

const round = n => Math.round(1000 * n) / 1000

// Read the composited canvas, including WebGPU post-processing and the final color transform.
async function capture(page, row, name) {
  const bytes = await page.screenshot({ type: 'png', path: out + name + '.png' })
  const { width, height, data } = PNG.sync.read(bytes)
  let sum = 0, squares = 0
  const luma = new Uint8Array(width * height)
  for (let i = 0; i < luma.length; ++i) {
    const v = Math.round(data[4*i] * .2126 + data[4*i+1] * .7152 + data[4*i+2] * .0722)
    luma[i] = v
    sum += v
    squares += v * v
  }
  const mean = sum / luma.length
  const sigma = Math.sqrt(Math.max(0, squares / luma.length - mean * mean))
  row.captures[name] = { width, height, meanLuma: round(mean), lumaStdDev: round(sigma) }
  check(width === row.width && height === row.height, name + ' size mismatch')
  check(mean > 8 && mean < 245 && sigma > 12, name + ' blank or low-variance image')
  return luma
}

function difference(a, b) {
  if (a.length !== b.length) throw new Error('Image dimensions changed')
  let sum = 0, changed = 0
  for (let i = 0; i < a.length; i++) {
    const d = Math.abs(a[i] - b[i])
    sum += d
    if (d > 5) ++changed
  }
  return { meanLumaDelta: round(sum / a.length), changedPercent: round(changed * 100 / a.length) }
}

async function run(name, width, height, query, action, record = false) {
  const row = report.checks[name] = { width, height, captures: {} }
  const target = new URL(base)
  for (const key of query) target.searchParams.set(key, '')
  row.url = target.href
  const mobile = name === 'mobile'
  const context = await browser.newContext({
    viewport: { width, height }, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile,
    recordVideo: record ? { dir: out, size: { width, height } } : undefined
  })
  const page = await context.newPage()
  page.setDefaultTimeout(60000)
  const error = text => {
    const msg = name + ' — ' + text.slice(0, 1800)
    if (!report.errors.includes(msg)) report.errors.push(msg)
  }
  page.on('pageerror', e => error(e.stack || e.message))
  page.on('requestfailed', r => error(r.url() + ' ' + r.failure()?.errorText))
  page.on('response', r => { if (r.status() >= 400) error(r.status() + ' ' + r.url()) })
  page.on('console', m => {
    const text = m.text()
    if (m.type() === 'error' || /invalid (shader|command|render)|error while parsing|validation error|device (was )?lost|shader error/i.test(text)) error(text)
    else if (m.type() === 'warning' && report.warnings.length < 20) report.warnings.push(name + ' — ' + text.slice(0, 500))
  })
  const video = page.video()
  try {
    await page.goto(target.href, { waitUntil: 'commit' })
    if(name==='reference'||mobile){
      await page.waitForFunction(()=>document.querySelector('#landscape')?.naturalWidth && document.fonts.status==='loaded')
      check((await page.locator('#status h1').textContent()).trim()==='Ba Lăng Huyện','Loading title missing')
      await capture(page,row,mobile?'loading-mobile':'loading')
    }
    await page.waitForFunction(() => window.metrics?.drawCalls > 0 && !document.querySelector('#status')?.textContent)
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))))
    row.metrics = await page.evaluate(() => window.metrics)
    check(row.metrics.wildlife.count===108, name+' incorrect wildlife count')
    const expected = query.includes('webgl') ? 'WebGL2' : 'WebGPU'
    check(row.metrics.backend === expected, name + ' expected ' + expected + ', got ' + row.metrics.backend)
    await action(page, row)
  } catch (e) {
    error(e.stack || String(e))
  } finally {
    await context.close()
    if (video) {
      row.video = 'motion.webm'
      await video.saveAs(out + row.video)
      await video.delete()
      row.videoBytes = (await stat(out + row.video)).size
      check(row.videoBytes > 10000, 'Empty motion clip')
    }
    console.log(name, row.metrics?.backend, row.metrics?.drawCalls, 'draws', row.timing || '')
  }
}

try {
  await run('reference', 1793, 877, ['still'], async (page, row) => {
    const waitForHome = () => page.waitForFunction(({x,z,yaw,zoom}) => {
      const pose = window.metrics
      const turn = pose.yaw-yaw
      return Math.hypot(pose.x-x,pose.z-z,pose.zoom-zoom,Math.atan2(Math.sin(turn),Math.cos(turn)))<.0002
    }, row.metrics)
    const hero = await capture(page, row, 'hero')
    await page.mouse.move(896, 438)
    await page.mouse.wheel(0, -470)
    await page.waitForTimeout(550)
    const zoom = await capture(page, row, 'zoom')
    row.wheel = difference(hero, zoom)
    check(row.wheel.changedPercent > 10, 'Wheel did not change framing')
    await page.mouse.down()
    await page.mouse.move(668, 516, { steps: 16 })
    await page.mouse.up()
    await page.waitForTimeout(550)
    const orbit = await capture(page, row, 'orbit')
    row.drag = difference(zoom, orbit)
    check(row.drag.changedPercent > 10, 'Drag did not change viewpoint')
    await page.keyboard.press('Home')
    await waitForHome()
    row.reset = difference(hero, await capture(page, row, 'reset'))
    check(row.reset.meanLumaDelta < 2, 'Home did not restore the reference camera')
    // Cross both sides of the ±π boundary and measure each quarter turn.
    // A single drag could be clamped and still appear to move the camera.
    row.turns = []
    let yaw = row.metrics.yaw
    for (let turn = 0; turn < 4; turn++) {
      await page.mouse.move(1100,438)
      await page.mouse.down()
      await page.mouse.move(675,438,{steps:8})
      await page.mouse.up()
      await page.waitForFunction(previous => {
        const angle = window.metrics.yaw-previous
        return Math.abs(Math.atan2(Math.sin(angle),Math.cos(angle))-Math.PI/2)<.015
      }, yaw)
      const next = await page.evaluate(() => window.metrics.yaw)
      const angle = Math.atan2(Math.sin(next-yaw),Math.cos(next-yaw))
      row.turns.push(round(angle))
      check(Math.abs(angle - Math.PI/2)<.015, 'Orbit stopped at quarter ' + (turn+1))
      yaw = next
      if (turn===1) await capture(page,row,'courtyard-reverse')
    }
    await page.keyboard.press('Home')
    await waitForHome()
    row.keys = {}
    for (const [key,right,down] of [['W',0,-1],['A',-1,0],['S',0,1],['D',1,0]]) {
      const before = await page.evaluate(() => window.metrics)
      await page.keyboard.down('Key'+key)
      await page.waitForFunction(({x,z})=>Math.hypot(window.metrics.x-x,window.metrics.z-z)>.55,before)
      await page.keyboard.up('Key'+key)
      await page.waitForTimeout(750)
      const after = await page.evaluate(() => window.metrics)
      const a=Math.cos(before.yaw), b=Math.sin(before.yaw)
      const dx=after.x-before.x, dz=after.z-before.z
      const forward=right*(dx*a-dz*b) + down*(dx*b+dz*a)
      row.keys[key] = round(forward)
      check(forward>0.5 && Math.abs(Math.hypot(dx,dz)-forward)<.03, key+' failed camera-relative translation')
    }
    for (const [code,view] of [['Digit1','paifang'],['KeyT','training'],['KeyO','orchard'],['KeyM','map'],['KeyN','north-pier'],
      ['KeyE','east-pier'],['KeyI','south-island'],['KeyV','west-road']]) {
      await page.keyboard.press(code)
      await page.waitForTimeout(1050)
      await capture(page,row,view)
      const pose = await page.evaluate(() => window.metrics)
      row.captures[view].pose = [round(pose.x),round(pose.z),round(pose.zoom)]
      if (code==='KeyT') check(Math.hypot(pose.x+33,pose.z+98)<2 && pose.zoom>1.3,'Training yard framing incorrect')
      if (code==='KeyM') check(pose.zoom<.18,'Map did not zoom out')
      if (['KeyN','KeyE','KeyI','KeyV'].includes(code)) check(Math.hypot(pose.x,pose.z)>100, view+' still inside village')
    }
    let lastView = hero
    const views = ['village-overview', 'academy', 'west-lane', 'orchard-and-sheds', 'stone-cottage']
    for (const [index, view] of views.entries()) {
      await page.keyboard.press('Digit' + (index + 5))
      await page.waitForTimeout(950)
      const current = await capture(page, row, view)
      row.captures[view].fromPrevious = difference(lastView, current)
      check(row.captures[view].fromPrevious.changedPercent > 10, view + ' preset did not change framing')
      lastView = current
    }
    await page.keyboard.press('Home')
    await waitForHome()
    row.fromVillage = difference(hero, await capture(page, row, 'return-from-village'))
    check(row.fromVillage.meanLumaDelta < 2, 'Home did not restore courtyard from the village')
    await page.click('#options')
    await page.click('#rain')
    await page.waitForTimeout(800)
    await capture(page,row,'rain-ui')
    await page.keyboard.press('KeyH')
    check(await page.isHidden('#hud'),'H did not hide the controls')
    const rain=await capture(page,row,'rain')
    row.weather=difference(hero,rain)
    check(row.weather.changedPercent>40,'Rain did not change the courtyard')
    await page.keyboard.press('KeyH')
    await page.click('#reflections')
    await page.keyboard.press('KeyH')
    await page.waitForTimeout(500)
    row.reflections=difference(rain,await capture(page,row,'rain-no-reflections'))
    check(row.reflections.changedPercent>.1,'No visible puddle reflections')
    await page.keyboard.press('KeyH')
    await page.locator('#intensity').press('End')
    check(await page.evaluate(()=>window.metrics.weather.intensity===1),'Rain slider did not reach 100%')
    await page.click('#sun')
    await page.keyboard.press('Escape')
    await page.waitForTimeout(500)
    row.sunReset=difference(hero,await capture(page,row,'sun-reset'))
    check(row.sunReset.meanLumaDelta<2,'Sun did not restore the original lighting')
    await page.click('#options')
    // Hold time and camera fixed. Hide the panel so changes in the buttons
    // cannot count as lighting, snow or storm effects.
    const weatherFrame=async name=>{
      await page.keyboard.press('KeyH')
      await page.waitForTimeout(400)
      const frame=await capture(page,row,name)
      await page.keyboard.press('KeyH')
      return frame
    }
    await page.click('#dawn')
    const dawn=await weatherFrame('dawn')
    await page.click('#noon')
    const noon=await weatherFrame('noon')
    row.daylight=[difference(hero,dawn),difference(hero,noon),difference(noon,dawn)]
    check(row.daylight.every(delta=>delta.changedPercent>25),'Daylight presets too similar')
    await page.click('#rain')
    const regular=await weatherFrame('regular')
    await page.click('#storm')
    row.storm=difference(regular,await weatherFrame('storm'))
    check(row.storm.changedPercent>25,'Storm did not change rain lighting')
    await page.click('#snow')
    await page.locator('#coverage').press('Home')
    await page.locator('#snowfall').press('Home')
    const bare=await weatherFrame('bare')
    await page.locator('#snowfall').press('End')
    row.flakes=difference(bare,await weatherFrame('flakes'))
    check(row.flakes.changedPercent>.02,'Snowfall missing with bare ground')
    await page.locator('#snowfall').press('Home')
    await page.locator('#coverage').press('End')
    row.snow=difference(bare,await weatherFrame('snow'))
    check(row.snow.changedPercent>30,'Snow coverage missing without snowfall')
    await page.click('#sun')
    check(await page.locator('#noon').getAttribute('aria-pressed')==='true','Sun selection lost')
    await page.click('#afternoon')
    row.afterWinter=difference(hero,await weatherFrame('afternoon'))
    check(row.afterWinter.meanLumaDelta<2,'Winter did not reset')
    await page.selectOption('#settings select','Digit1')
    await page.waitForTimeout(1000)
    check(await page.evaluate(()=>window.metrics.zoom>2),'Location menu did not frame gate')
    await page.click('[data-action="Home"]')
    await page.click('[data-action="Space"]')
    await page.waitForFunction(()=>window.metrics.time>0&&!window.metrics.paused)
    await page.keyboard.press('Space')
    await page.waitForFunction(()=>window.metrics.paused)
    check(await page.evaluate(()=>window.metrics.time>0 && window.metrics.paused),'Pause shortcut out of sync')
  })

  // Measure the unrecorded desktop session. These are animation-frame intervals, not GPU timestamps.
  await run('desktop', 1920, 1080, [], async (page, row) => {
    await page.waitForTimeout(650)
    const sample = async () => {
      const dt = await page.evaluate(async () => {
        const tick = () => new Promise(resolve => requestAnimationFrame(resolve))
        const first = await tick()
        let last = first
        const intervals = []
        while (last - first < 3000) {
          const t = await tick()
          intervals.push(t - last)
          last = t
        }
        return intervals
      })
      const sorted = [...dt].sort((a,b) => a-b)
      const ms = dt.reduce((a,b) => a+b, 0)
      return {
        frames: dt.length, elapsedMs: round(ms), rafFps: round(dt.length * 1000 / ms),
        medianMs: round(sorted[Math.floor(dt.length * .5)]), p95Ms: round(sorted[Math.floor(dt.length * .95)])
      }
    }
    row.timing=await sample()
    row.metrics = await page.evaluate(() => window.metrics)
    await capture(page, row, 'desktop')
    await page.click('#options')
    await page.click('#rain')
    await page.waitForTimeout(1100)
    row.rainTiming=await sample()
    await page.click('#reflections')
    await page.waitForTimeout(450)
    row.noReflectionTiming=await sample()
  })

  await run('mobile', 390, 844, ['webgl', 'low'], async (page, row) => {
    await capture(page, row, 'mobile')
    await page.keyboard.press('Digit8')
    await page.waitForTimeout(950)
    await capture(page, row, 'mobile-orchard')
    await page.keyboard.press('KeyM')
    await page.waitForTimeout(1200)
    await capture(page,row,'mobile-map')
    await page.keyboard.press('Home')
    await page.waitForTimeout(1200)
    await page.tap('#options')
    await page.selectOption('#settings select','KeyT')
    await page.waitForTimeout(1100)
    await capture(page,row,'mobile-training')
    check(await page.evaluate(()=>window.metrics.z<-90 && document.querySelector('#settings').hidden),'Mobile training menu failed')
    await page.keyboard.press('Home')
    await page.waitForTimeout(1100)
    await page.tap('#options')
    await page.tap('#rain')
    await page.waitForTimeout(700)
    await capture(page,row,'mobile-rain-ui')
    await page.tap('#hide-touch')
    check(await page.isHidden('#hud'),'Touch action did not hide UI')
    await page.touchscreen.tap(185,435)
    await page.tap('#collapse')
    await capture(page,row,'mobile-rain')
    check(await page.evaluate(()=>window.metrics.weather.rain && document.querySelector('#settings').hidden),'Touch controls failed')
    await page.tap('#options')
    await page.tap('#storm')
    await page.waitForTimeout(550)
    await capture(page,row,'mobile-storm')
    await page.tap('#snow')
    await page.waitForTimeout(550)
    await capture(page,row,'mobile-snow')
    check(await page.evaluate(()=>window.metrics.weather.mode==='snow' && !window.metrics.weather.rain),'Touch snow controls failed')
  })

  await run('forest', 1440, 810, ['still'], async (page,row)=>{
    const forest = new URL(page.url())
    forest.searchParams.set('view','forest')
    await page.goto(forest.href)
    await page.waitForFunction(()=>window.metrics?.wildlife?.count===108 && !document.querySelector('#status'))
    await capture(page,row,'forest')
    for(const kind of ['deer','pig','cat']){
      await page.keyboard.press('KeyF')
      await page.waitForTimeout(850)
      await capture(page,row,kind)
    }
    await page.keyboard.press('Space')
    // Simulation steps are capped at 100 ms on a busy GPU.
    await page.waitForFunction(()=>window.metrics.time>=4.9)
    const distances=await page.evaluate(()=>window.metrics.wildlife.examples.map(a=>a.distance))
    row.distances=distances
    check(distances.every(d=>d>.1),'Animal did not walk')
    await capture(page,row,'walking')
  })
  await run('animation', 1280, 720, [], async (page, row) => {
    const start = await capture(page, row, 'motion-start')
    await page.waitForTimeout(3500)
    row.motion = difference(start, await capture(page, row, 'motion-end'))
    check(row.motion.changedPercent > .005, 'Animation appears static')
  }, true)
} finally {
  await browser.close()
  report.finished = new Date().toISOString()
  report.passed = report.errors.length === 0 && Object.keys(report.checks).length === 5
  await writeFile(out + 'report.json', JSON.stringify(report, null, 2) + '\n')
  console.log(report.passed ? 'PASS' : 'FAIL', out + 'report.json')
  if (!report.passed) {
    console.error(report.errors)
    process.exitCode = 1
  }
}

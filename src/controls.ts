import css from './controls.css?inline'
import type { WeatherSettings } from './weather'
import type { QualityMode, QualityTier } from './display'

const symbols={
  settings:'M3 6h5m4 0h9M3 12h11m4 0h3M3 18h3m4 0h11M8 4h4v4H8zM14 10h4v4h-4zM6 16h4v4H6z',
  close:'M6 6l12 12M6 18 18 6',
  sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
  rain:'M6 14a4 4 0 0 1 0-8 6 6 0 0 1 11.5 1A3.5 3.5 0 0 1 18 14H6M8 17l-1 3m6-3-1.5 5M18 17l-1 3',
  snow:'M12 2v20M3.34 7l17.32 10M3.34 17 20.66 7M9 4l3 3 3-3M9 20l3-3 3 3M4 10l4-.9L7 5M17 19l-1-4.1 4-.9M4 14l4 .9L7 19M17 5l-1 4.1 4 .9',
  map:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16',
  paw:'M8 14q4-7 8 0c6 6 2 8-4 6-6 2-10 0-4-6zM6 9a1.6 2 0 1 1-3 1 1.6 2 0 1 1 3-1M18 9a1.6 2 0 1 0 3 1 1.6 2 0 1 0-3-1M10 5a1.6 2 0 1 0-3 0 1.6 2 0 1 0 3 0M17 5a1.6 2 0 1 0-3 0 1.6 2 0 1 0 3 0',
  left:'M3 4v6h6M3 10a9 9 0 1 1 2 8',
  right:'M21 4v6h-6M21 10a9 9 0 1 0-2 8',
  home:'M3 11 12 3l9 8m-16 0v9h5v-6h4v6h5v-9',
  minus:'M5 12h14',plus:'M5 12h14M12 5v14',
  pause:'M8 5v14M16 5v14',play:'M6 4v16l13-8z'
}
function icon(name:keyof typeof symbols){
  return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${symbols[name]}"/></svg>`
}
const places=[
  ['KeyT','Sân luyện võ'],['Digit0','Sân chính'],['Digit1','Cổng đá'],['Digit2','Chính điện'],['Digit3','Chợ làng'],
  ['Digit4','Nhà tranh'],['Digit5','Toàn cảnh làng'],['Digit6','Thư viện'],['Digit7','Phế tích phía tây'],
  ['Digit8','Vườn và nhà kho'],['Digit9','Nhà đá'],['KeyO','Vườn cây'],['KeyN','Bến bắc'],
  ['KeyE','Bến đông'],['KeyI','Đảo phía nam'],['KeyV','Đường phía tây']
]
function command(code:string,symbol:keyof typeof symbols,label:string,text=''){
  return `<button data-action="${code}" aria-label="${label}" title="${label}">${icon(symbol)}${text}</button>`
}

export function controls(canvas:HTMLCanvasElement,weather:WeatherSettings,action:(code:string)=>void,
  paused:()=>boolean,redraw:()=>void,
  quality:{mode:QualityMode,tier:QualityTier,set:(mode:QualityMode)=>void}){
  const hud=document.createElement('aside')
  hud.id='hud'
  hud.setAttribute('aria-label','Tùy chọn cảnh')
  hud.innerHTML=`
    <style>${css}</style>
    <button id="options" aria-controls="settings">${icon('settings')} Tùy chọn</button>
    <section id="settings" hidden>
      <header><h2>Ba Lăng Huyện</h2>
      <button id="collapse" aria-label="Thu gọn" title="Thu gọn (Esc)">${icon('close')}</button></header>
      <h3>Thời tiết</h3>
      <div class="row weather-modes">
        <button id="sun">${icon('sun')}Nắng</button>
        <button id="rain">${icon('rain')}Mưa</button>
        <button id="snow">${icon('snow')}Tuyết</button>
      </div>
      <div id="sun-settings" class="row variants" role="group" aria-label="Thời điểm">
        <button id="dawn">Bình minh</button>
        <button id="noon">Trưa</button>
        <button id="afternoon">Chiều</button>
      </div>
      <div id="rain-settings">
        <div class="row variants" role="group" aria-label="Kiểu mưa">
          <button id="regular">Mưa thường</button>
          <button id="storm">Giông bão</button>
        </div>
        <label for="intensity">Cường độ mưa <output for="intensity"></output></label>
        <input type="range" id="intensity" min="15" max="100" step="1">
        <button id="reflections" role="switch">Phản chiếu vũng nước<i></i></button>
      </div>
      <div id="snow-settings">
        <label for="snowfall">Tuyết rơi <output for="snowfall"></output></label>
        <input type="range" id="snowfall" min="0" max="100">
        <label for="coverage">Độ phủ tuyết <output for="coverage"></output></label>
        <input type="range" id="coverage" min="0" max="100">
      </div>
      <h3>Góc nhìn</h3>
      <select aria-label="Đến địa điểm">
        <option value="" disabled selected>Đến địa điểm…</option>
        ${places.map(([key,name])=>`<option value="${key}">${name} (${key.slice(-1)})</option>`).join('')}
      </select>
      <div class="row">
        ${command('KeyM','map','Bản đồ (M)','Bản đồ')}
        ${command('KeyF','paw','Theo dõi thú tiếp theo (F)','Theo thú')}
      </div>
      <div class="row">
        ${command('Minus','minus','Thu nhỏ')}${command('Equal','plus','Phóng to')}
        ${command('LeftOrbit','left','Xoay trái')}${command('RightOrbit','right','Xoay phải')}
        ${command('Home','home','Về sân chính (Home)')}
      </div>
      <button data-action="Space" title="Phím cách"></button>
      <button id="hide-touch">Ẩn giao diện · Chạm để hiện</button>
      <h3>Chế độ hiển thị</h3>
      <div class="row variants" role="group" aria-label="Chế độ hiển thị">
        <button id="q-auto">Tự động</button>
        <button id="q-high">Cao</button>
        <button id="q-medium">Trung</button>
        <button id="q-low">Thấp</button>
      </div>
      <footer><span><kbd>WASD</kbd> Di chuyển</span><span><kbd>H</kbd> Ẩn / hiện</span></footer>
    </section>`
  const landscape=document.querySelector('#landscape')
  if(landscape){
    landscape.removeAttribute('id')
    hud.querySelector('header')!.prepend(landscape)
  }
  document.body.append(hud)
  const find=(id:string)=>hud.querySelector<HTMLButtonElement>('#'+id)!
  const open=find('options'),close=find('collapse'),panel=hud.querySelector('section')!
  const select=hud.querySelector('select')!
  const modes=['sun','rain','snow'] as const
  const daylight=['dawn','noon','afternoon'] as const
  const sliders=(['intensity','snowfall','coverage'] as const).map(key=>({
    key,
    input:hud.querySelector<HTMLInputElement>('#'+key)!,
    output:hud.querySelector<HTMLOutputElement>(`output[for="${key}"]`)!
  }))
  const pause=hud.querySelector<HTMLButtonElement>('[data-action="Space"]')!
  const focusScene=()=>canvas.focus({preventScroll:true})
  function expand(value:boolean){
    panel.hidden=!value
    open.hidden=value
    open.setAttribute('aria-expanded',String(value))
    if(value)close.focus({preventScroll:true})
    else focusScene()
  }
  function sync(){
    for(const mode of modes){
      find(mode).setAttribute('aria-pressed',String(weather.mode===mode))
      hud.querySelector<HTMLElement>('#'+mode+'-settings')!.hidden=weather.mode!==mode
    }
    for(const preset of daylight)find(preset).setAttribute('aria-pressed',String(weather.daylight===preset))
    find('regular').setAttribute('aria-pressed',String(!weather.storm))
    find('storm').setAttribute('aria-pressed',String(weather.storm))
    for(const {key,input,output} of sliders){
      input.value=String(Math.round(weather[key]*100))
      output.value=input.value+'%'
    }
    find('reflections').setAttribute('aria-checked',String(weather.reflections))
    for(const mode of ['auto','high','medium','low'] as const)
      find('q-'+mode).setAttribute('aria-pressed',String(quality.mode===mode))
    pause.innerHTML=paused()?icon('play')+'Tiếp tục chuyển động':icon('pause')+'Tạm dừng chuyển động'
  }
  open.onclick=()=>expand(true)
  close.onclick=()=>expand(false)
  find('hide-touch').onclick=()=>{
    hud.hidden=true
    focusScene()
  }
  canvas.addEventListener('click',e=>{
    if(hud.hidden && e.pointerType==='touch')hud.hidden=false
  })
  hud.querySelectorAll<HTMLButtonElement>('[data-action]').forEach(button=>{
    button.onclick=e=>{
      action(button.dataset.action!)
      if(e.detail)focusScene()
    }
  })
  select.onchange=()=>{
    action(select.value)
    select.value=''
    if(innerWidth<620)expand(false)
    else focusScene()
  }
  function bindSetting(id:string,change:()=>void){
    find(id).onclick=e=>{
      change()
      sync()
      redraw()
      if(e.detail)focusScene()
    }
  }
  for(const mode of ['auto','high','medium','low'] as const)
    bindSetting('q-'+mode,()=>quality.set(mode))
  for(const mode of modes)bindSetting(mode,()=>{weather.mode=mode})
  for(const preset of daylight)bindSetting(preset,()=>{weather.daylight=preset})
  bindSetting('regular',()=>{weather.storm=false})
  bindSetting('storm',()=>{weather.storm=true})
  bindSetting('reflections',()=>{weather.reflections=!weather.reflections})
  for(const {key,input,output} of sliders){
    input.oninput=()=>{
      weather[key]=input.valueAsNumber/100
      output.value=input.value+'%'
      redraw()
    }
    input.onpointerup=focusScene
  }
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||e.repeat||e.defaultPrevented)return
    if(e.code==='KeyH'){
      hud.hidden=!hud.hidden
      focusScene()
    }else if(e.code==='Escape'&&!hud.hidden&&!panel.hidden)expand(false)
  })
  const ui=new URLSearchParams(location.search).get('ui')
  hud.hidden=ui==='0'
  if(ui==='open')expand(true)
  sync()
  return {sync}
}

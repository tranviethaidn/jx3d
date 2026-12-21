import {mkdir,readFile,writeFile} from 'node:fs/promises'

const dist = new URL('../dist/',import.meta.url)
const output = new URL('../artifacts/',import.meta.url)
let html=await readFile(new URL('index.html',dist),'utf8')
// Embed the loading artwork and the Vietnamese script font for file:// use.
for(const link of html.matchAll(/(?:\.\/)?(?:ba-lang-(?:dawn|title)\.webp|dancing-script\/files\/[a-z0-9-]+\.woff2)/g)){
  const data=await readFile(new URL(link[0],dist))
  const type=link[0].endsWith('webp')?'image/webp':'font/woff2'
  html=html.replace(link[0],()=>`data:${type};base64,${data.toString('base64')}`)
}
const ofl=await readFile(new URL('dancing-script/LICENSE',dist),'utf8')
html=html.replace('</head>',()=>'<!-- '+ofl+' -->\n</head>')
const entry=html.match(/<script type="module"[^>]* src="([^"]+)"[^>]*><\/script>/)
if (!entry) throw new Error('Vite entry not found')
const source=await readFile(new URL(entry[1],dist),'utf8')
const license=await readFile(new URL('../node_modules/three/LICENSE',import.meta.url),'utf8')
const packed=html.replace(entry[0],()=>'<script type="module">\n/*! Three.js\n'+license+'*/\n'+source.replace(/<\/script/gi,'<\\/script')+'\n</script>')
await mkdir(output,{recursive:true})
await writeFile(new URL('san-thu.html',output),packed)
await writeFile(new URL('three-LICENSE.txt',dist),license)
console.log('Saved','san-thu.html',Buffer.byteLength(packed),'bytes')

// The house is an independent entry, exported with its own CSS and reference.
let house=await readFile(new URL('house.html',dist),'utf8')
const houseEntry=house.match(/<script type="module"[^>]* src="([^"]+)"[^>]*><\/script>/)
if(!houseEntry)throw new Error('House entry not found')
const houseSource=await readFile(new URL(houseEntry[1],dist),'utf8')
house=house.replace(houseEntry[0],()=>'<script type="module">\n/*! Three.js\n'+license+'*/\n'+houseSource.replace(/<\/script/gi,'<\\/script')+'\n</script>')
for(const link of [...house.matchAll(/<link rel="stylesheet"[^>]* href="([^"]+)"[^>]*>/g)]){
  const css=await readFile(new URL(link[1],dist),'utf8')
  house=house.replace(link[0],()=>'<style>'+css+'</style>')
}
const reference=await readFile(new URL('references/rural-house-analysis.png',dist))
house=house.replace('./references/rural-house-analysis.png','data:image/png;base64,'+reference.toString('base64'))
house=house.replace('href="./house.html"','href="#"')
await writeFile(new URL('house-preview.html',output),house)
console.log('Saved house-preview.html',Buffer.byteLength(house),'bytes')

import {build} from 'vite'
import {readFile,writeFile} from 'node:fs/promises'
await build({configFile:false,base:'./',publicDir:false,build:{emptyOutDir:false,rollupOptions:{input:'npc.html'}}})
const html=await readFile('dist/npc.html','utf8')
const entry=html.match(/<script type="module"[^>]* src="([^"]+)"[^>]*><\/script>/)
const source=await readFile('dist/'+entry[1],'utf8')
const license=await readFile('node_modules/three/LICENSE','utf8')
await writeFile('artifacts/npc.html',html.replace(entry[0],()=>'<script type="module">/*! '+license+' */\n'+source.replace(/<\/script/gi,'<\\/script')+'</script>'))

import {defineConfig} from 'vite'

export default defineConfig({
  base: './',
  server: {watch:{ignored:['**/artifacts/**','**/threejs-game-skills/**']}},
})

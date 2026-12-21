import {defineConfig} from 'vite'

// Build the isolated viewer separately, keeping the courtyard's self-contained
// entry bundle unchanged for the existing offline export.
export default defineConfig({
  base:'./',
  build:{emptyOutDir:false,rollupOptions:{input:'house.html'}},
})

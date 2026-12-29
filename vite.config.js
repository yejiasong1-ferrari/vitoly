import { defineConfig } from 'vite'
export default defineConfig({base:'./',build:{chunkSizeWarningLimit:1400},optimizeDeps:{exclude:['onnxruntime-web']}})

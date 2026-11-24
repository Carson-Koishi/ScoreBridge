import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  // Stable dependency chunks can stay cached when application code changes.
  // Keep static loading: importing a first score must still work after going offline.
  build: { rolldownOptions: { output: { codeSplitting: { groups: [
    { name: 'osmd',test: /node_modules[\\/]opensheetmusicdisplay[\\/]/ },
    { name: 'pdf',test: /node_modules[\\/](pdf-lib|@pdf-lib)[\\/]/ },
    { name: 'react',test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
  ] } } } },
})

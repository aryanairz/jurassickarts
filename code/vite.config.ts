import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
import { cms } from './cms/server.ts'
export default defineConfig({
  base: './',
  plugins: [cms(), react(), tailwind()],
  server: { fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.cms/**'] }, watch: { ignored: ['**/.cms/**', '**/public/uploads/**', '**/public/data/content.json'] } },
  build: { chunkSizeWarningLimit: 4000, assetsInlineLimit: 0, rollupOptions: { input: { index: 'index.html', admin: 'admin.html' } } },
})

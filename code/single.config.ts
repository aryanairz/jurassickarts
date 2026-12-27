import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
// builds everything into one script and one stylesheet, for the version that opens with a double click
export default defineConfig({ base: './', plugins: [react(), tailwind()], build: { outDir: 'single', assetsInlineLimit: 1e9, cssCodeSplit: false, modulePreload: false, chunkSizeWarningLimit: 9000, rollupOptions: { output: { codeSplitting: false } as object } } })

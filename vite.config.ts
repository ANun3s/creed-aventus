import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig(({ isSsrBuild }) => ({
  base: './',
  plugins: [react()],
  build: { target: 'es2022', chunkSizeWarningLimit: 1200, emptyOutDir: true, copyPublicDir: !isSsrBuild },
  ssr: { noExternal: true },
}))

import { defineConfig, externalizeDepsPlugin } from 'electron-vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  main: { plugins: [externalizeDepsPlugin({ exclude: ['@rumbo/db'] })] },
  preload: { plugins: [externalizeDepsPlugin()] },
  renderer: { root: 'src/renderer', plugins: [react()] }
})

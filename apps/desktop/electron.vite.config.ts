import { defineConfig, externalizeDepsPlugin } from 'electron-vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  main: { plugins: [externalizeDepsPlugin({ exclude: ['@rumbo/db', '@rumbo/agents', '@rumbo/sources'] })] },
  preload: { plugins: [externalizeDepsPlugin()] },
  renderer: { root: 'src/renderer', plugins: [react()] }
})

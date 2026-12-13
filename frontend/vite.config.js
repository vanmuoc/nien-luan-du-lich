import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Cổng frontend cố định 5173 (AGENTS §6); bận cổng thì báo lỗi, không tự nhảy cổng.
  server: { port: 5173, strictPort: true },
  preview: { port: 5173, strictPort: true },
})

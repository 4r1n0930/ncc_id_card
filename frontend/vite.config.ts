import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const apiTarget = env.API_PROXY_TARGET?.trim() || 'http://127.0.0.1:8787'
  const port = Number(env.PORT ?? 5173)
  const host = env.HOST?.trim() || 'localhost'
  const proxy = {
    '/api': {
      target: apiTarget,
      changeOrigin: true,
    },
  }
  const server = { host, port, strictPort: true, proxy }

  return {
    plugins: [react()],
    server,
    preview: server,
  }
})

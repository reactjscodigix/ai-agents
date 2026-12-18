import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// The NVIDIA API does not send CORS headers, so browsers cannot call it directly.
// In dev, Vite proxies /nvidia-api -> VITE_NVIDIA_BASE_URL (dev-server config only, not a backend).
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const target = new URL(env.VITE_NVIDIA_BASE_URL || 'https://integrate.api.nvidia.com/v1')
  return {
    plugins: [react(), tailwindcss()],
    server: {
      port: 5173,
      proxy: {
        '/nvidia-genai': {
          target: 'https://ai.api.nvidia.com',
          changeOrigin: true,
          rewrite: (p) => p.replace(/^\/nvidia-genai/, '/v1/genai'),
        },
        '/nvidia-api': {
          target: target.origin,
          changeOrigin: true,
          rewrite: (p) => p.replace(/^\/nvidia-api/, target.pathname.replace(/\/$/, '')),
        },
      },
    },
    build: { chunkSizeWarningLimit: 2500 },
  }
})

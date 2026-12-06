import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react()],
    server: {
      proxy: {
        '/api/deepseek': {
          target: 'https://api.deepseek.com',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api\/deepseek/, ''),
          headers: {
            Authorization: `Bearer ${env.DEEPSEEK_API_KEY}`,
            Accept: 'application/json',
          },
        },
        '/api': 'http://127.0.0.1:8000',
      }
    }
  }
})

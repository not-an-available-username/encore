import fs from 'node:fs'
import path from 'node:path'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/**
 * Dev-server only: lets assets-studio.html save the 3D renders it makes
 * into public/assets/3d/. Not part of the production build or server.
 */
function assetSaver(): Plugin {
  const dir = path.resolve('public/assets/3d')
  return {
    name: 'encore-asset-saver',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__save-asset', (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405
          return res.end()
        }
        let body = ''
        req.on('data', (c) => (body += c))
        req.on('end', () => {
          try {
            const { name, data } = JSON.parse(body) as { name: string; data: string }
            if (!/^[a-z0-9-]+\.webp$/.test(name) || !data.startsWith('data:image/webp;base64,')) throw new Error('bad input')
            fs.mkdirSync(dir, { recursive: true })
            fs.writeFileSync(path.join(dir, name), Buffer.from(data.split(',')[1], 'base64'))
            res.end('ok')
          } catch {
            res.statusCode = 400
            res.end('bad request')
          }
        })
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  // Read API_PORT from .env too (only VITE_* vars reach the browser bundle).
  const env = loadEnv(mode, process.cwd(), '')
  const apiPort = Number(env.API_PORT || 8787)
  return {
    plugins: [react(), tailwindcss(), assetSaver()],
    // The lazily loaded 3D hero (three.js) is one ~1 MB chunk by design.
    build: { chunkSizeWarningLimit: 1100 },
    server: {
      port: 5173,
      strictPort: true,
      proxy: { '/api': `http://localhost:${apiPort}` },
    },
  }
})

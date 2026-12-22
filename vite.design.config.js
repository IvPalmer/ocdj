// `npm run design`: the real frontend on invented data, with no backend.
// See design/plugin.js. Nothing here is used by `npm run dev` or `npm run build`.
import { defineConfig } from 'vite'
import base from './vite.config.js'
import designData from './design/plugin.js'

const { proxy: _proxy, ...server } = base.server

export default defineConfig({
  ...base,
  plugins: [designData(), ...base.plugins],
  // Its own dependency cache, so it can run beside `npm run dev`.
  cacheDir: 'node_modules/.vite-design',
  // Never read the repo's .env, and pin the API to this server even if the
  // shell exports VITE_API_BASE_URL.
  envDir: 'design',
  define: { 'import.meta.env.VITE_API_BASE_URL': JSON.stringify('/api') },
  server: { ...server, host: '127.0.0.1', port: 5274, strictPort: false },
})

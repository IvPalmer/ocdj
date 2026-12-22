// Dev-only Vite plugin behind `npm run design`. It answers every /api and
// /sidecar route from the invented data in data.js, so the whole UI opens
// without Docker. State lives in memory and resets when the server restarts.
import { readFileSync } from 'node:fs'
import { createRoutes } from './routes.js'

const read = (name) => readFileSync(new URL(name, import.meta.url))

// The players load their SDKs from these hosts. Point them at embeds.js.
const EMBEDS = {
  'https://www.youtube.com/iframe_api': '/design-embeds/sdk.js?youtube',
  'https://w.soundcloud.com/player/api.js': '/design-embeds/sdk.js?soundcloud',
  'https://open.spotify.com/embed/iframe-api/v1': '/design-embeds/sdk.js?spotify',
  'https://w.soundcloud.com/player/': '/design-embeds/soundcloud.html',
}
// Crate-Mate never clears its "unmounted" flag, so StrictMode's double mount
// (dev only) leaves every uploaded cover on "Queued…". Clear it on mount.
const CRATEMATE = {
  'useEffect(() => () => { unmountedRef.current = true }, [])':
    'useEffect(() => { unmountedRef.current = false; return () => { unmountedRef.current = true } }, [])',
}
// Applied to the served code only; the files in src/ are not touched.
const REWRITES = { '/Player/EmbedSource.jsx': EMBEDS, '/CratemateSection/CratematePanel.jsx': CRATEMATE }

// Links out of the app (catalogs, the local slskd and Django consoles, the
// ocdj-reveal: Finder scheme) and file downloads do nothing here.
const STAY_HERE = `
addEventListener('click', (event) => {
  const link = event.target.closest?.('a[href]')
  if (!link || (link.origin === location.origin && !link.hasAttribute('download'))) return
  event.preventDefault()
  console.info('[design] link not opened:', link.href)
}, true)`

// Fixture timestamps are relative to server start. Moving them forward with the
// clock keeps "2m ago" at 2m however long the server has been running.
const STAMP = /"(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z)"/g
function toJson(body, elapsed) {
  return JSON.stringify(body).replace(STAMP, (_, iso) => `"${new Date(Date.parse(iso) + elapsed).toISOString()}"`)
}

async function readBody(req) {
  const chunks = []
  for await (const chunk of req) chunks.push(chunk)
  const raw = Buffer.concat(chunks)
  if (/multipart/.test(req.headers['content-type'] || '')) {
    // Only the names are used. Uploaded bytes are dropped here.
    return { files: [...raw.toString('latin1').matchAll(/filename="([^"]+)"/g)]
      .map(m => Buffer.from(m[1], 'latin1').toString('utf8')) }
  }
  try { return JSON.parse(raw.toString() || '{}') } catch { return {} }
}

// Safari only plays media from servers that honour Range.
function sendMedia(req, res, { type, data }) {
  res.setHeader('Content-Type', type)
  res.setHeader('Accept-Ranges', 'bytes')
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '')
  if (!range || (!range[1] && !range[2])) return res.end(data)
  const start = range[1] ? Number(range[1]) : Math.max(0, data.length - Number(range[2]))
  const end = range[1] && range[2] ? Math.min(Number(range[2]), data.length - 1) : data.length - 1
  if (start > end) {
    res.statusCode = 416
    res.setHeader('Content-Range', `bytes */${data.length}`)
    return res.end()
  }
  res.statusCode = 206
  res.setHeader('Content-Range', `bytes ${start}-${end}/${data.length}`)
  res.end(data.subarray(start, end + 1))
}

async function sendEvents(res, events) {
  res.setHeader('Content-Type', 'text/event-stream')
  res.setHeader('Cache-Control', 'no-cache')
  res.flushHeaders()
  for (const event of events) {
    await new Promise(resolve => setTimeout(resolve, 350))
    if (res.destroyed) return
    res.write(`data: ${JSON.stringify(event)}\n\n`)
  }
  res.end()
}

export default function designData() {
  const started = Date.now()
  const routes = createRoutes({ clip: read('clip.webm') })
  const reported = new Set()

  async function answer(req, res) {
    const url = new URL(req.url, 'http://design')
    const path = url.pathname
    const body = req.method === 'GET' ? {} : await readBody(req)
    for (const [method, pattern, handler] of routes) {
      const match = method === req.method && pattern.exec(path)
      if (!match) continue
      const result = handler({ id: Number(match[1]), params: match.slice(1), query: url.searchParams, body })
      if (result?.media) return sendMedia(req, res, result.media)
      if (result?.events) return sendEvents(res, result.events)
      if (result === undefined) break // no such record
      res.setHeader('Content-Type', 'application/json')
      return res.end(toJson(result, Date.now() - started))
    }
    const route = `${req.method} ${path}`
    if (!reported.has(route)) console.warn(`[design] no example data for ${route}`)
    reported.add(route)
    res.statusCode = 404
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify({ error: `No example data for ${route}` }))
  }

  return {
    name: 'ocdj-design-data',
    apply: 'serve',
    enforce: 'pre',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = req.url.split('?')[0]
        if (path === '/design-embeds/sdk.js') {
          res.setHeader('Content-Type', 'text/javascript')
          return res.end(read('embeds.js'))
        }
        if (path === '/design-embeds/soundcloud.html') {
          res.setHeader('Content-Type', 'text/html')
          return res.end(read('soundcloud.html'))
        }
        if (!/^\/(api|sidecar)(\/|$)/.test(path)) return next()
        answer(req, res).catch(next)
      })
    },
    transform(code, id) {
      const file = Object.keys(REWRITES).find(name => id.split('?')[0].endsWith(name))
      if (!file) return
      for (const [from, to] of Object.entries(REWRITES[file])) {
        if (!code.includes(from)) this.warn(`${file} no longer contains "${from}"; update design/plugin.js`)
        code = code.replaceAll(from, to)
      }
      return { code, map: null }
    },
    transformIndexHtml: () => [{ tag: 'script', children: STAY_HERE, injectTo: 'head-prepend' }],
  }
}

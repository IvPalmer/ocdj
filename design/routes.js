// The routes src/ calls, answered from data.js. Handlers return the JSON body,
// { media } or { events }; undefined means "no such record" and becomes a 404.
// Writes only change the arrays imported below.
import * as data from './data.js'

const { wanted, queue, downloads, pipeline, library, recognizeJobs, ytJobs, folders, traxdbOps, instagram, automation } = data

let lastId = 9000
const newId = () => ++lastId
const find = (rows, id) => rows.find(row => row.id === id)
const remove = (rows, keep) => { const before = rows.length; rows.splice(0, before, ...rows.filter(keep)); return before - rows.length }
const count = (rows, key) => rows.reduce((all, row) => ({ ...all, [row[key]]: (all[row[key]] || 0) + 1 }), {})
const touch = (row, fields) => Object.assign(row, fields, { updated: data.now() })
// Work a real worker would do: show the busy state, then settle.
const later = (ms, run) => { setTimeout(run, ms).unref() }

function page(rows, query) {
  const number = Number(query.get('page') || 1)
  return { count: rows.length, next: number * 50 < rows.length ? `?page=${number + 1}` : null, previous: number > 1 ? `?page=${number - 1}` : null, results: rows.slice((number - 1) * 50, number * 50) }
}
const contains = (row, keys, text) => keys.some(key => (row[key] || '').toLowerCase().includes(text.toLowerCase()))

function matchOf(rows, missing) {
  return {
    status: rows.length > 1 ? 'multiple_matches' : rows.length ? 'matched' : missing ? 'indexed_missing' : 'no_indexed_match', coverage: 'indexed_only',
    matches: rows.slice(0, 3).map(({ id, format, bitrate, sample_rate, playback_id }) => ({
      id, format, bitrate, sample_rate, ...(playback_id && rows.length === 1 && { playback_id, reveal_url: data.revealUrl(id) }) })),
  }
}
function libraryMatch(artist, title) {
  const key = value => (value || '').trim().toLowerCase()
  const rows = library.filter(t => key(t.artist) === key(artist) && key(t.title) === key(title))
  const present = rows.filter(t => !t.missing)
  return matchOf(present, rows.length > 0)
}
const pipelineRow = ({ archive_library_match: id, ...item }) => ({ ...item, archive_library_match: id ? matchOf([find(library, id)]) : null })
const downloadRow = (dl) => {
  const item = find(pipeline, dl.artifact)
  return { ...dl, artifact: item && pipelineRow(item) }
}
const wantedRow = (item) => ({ ...item, source_name: find(data.sources, Number(item.source))?.name ?? null })
const addWanted = (fields) => {
  const item = data.wantedItem({ id: newId(), ...fields })
  wanted.unshift(item)
  return item
}

function startSearch(item) {
  touch(item, { status: 'searching', last_searched: data.now(), search_count: item.search_count + 1, error_message: '' })
  later(4000, () => { if (item.status === 'searching') touch(item, { status: 'found', best_match_score: 93, search_results_count: 9 }) })
}
function process(item) {
  touch(item, { stage: 'tagging', error_message: '', retry_after: null })
  later(5000, () => {
    if (item.stage === 'tagging') touch(item, { stage: 'ready', metadata_source: 'discogs', final_filename: item.artist && item.title ? `${item.artist} - ${item.title}.aiff` : item.original_filename })
  })
}
const nextStage = { downloaded: 'tagged', tagged: 'renamed', renamed: 'converted', converted: 'ready' }
const editable = ['artist', 'title', 'album', 'label', 'catalog_number', 'genre', 'year', 'track_number']
const pick = (body, keys) => Object.fromEntries(keys.filter(key => key in body).map(key => [key, body[key]]))

function runJob(job) {
  touch(job, { status: 'recognizing', segments_total: 180, segments_done: 40, error_message: '' })
  later(6000, () => {
    if (job.status !== 'recognizing') return
    const example = recognizeJobs.find(j => j.status === 'completed' && j.tracklist.length)
    const tracklist = job.tracklist.length ? job.tracklist : example?.tracklist.slice(0, 7) ?? []
    touch(job, { status: 'completed', title: job.title || 'New example mix', segments_done: 180, duration_seconds: 3600, tracklist, tracks_found: tracklist.length })
  })
}
function startOp(op_type, summary) {
  const op = { id: newId(), op_type, status: 'running', report_path: '', progress_path: '', error_message: '', summary: {}, created: data.now(), updated: data.now() }
  traxdbOps.unshift(op)
  later(4000, () => touch(op, { status: 'completed', summary }))
  return op
}
const listOp = ({ summary, ...op }) => op

const media = (id) => instagram.posts.flatMap(post => post.media).find(m => m.id === id)
function editMedia(m, fields) {
  Object.assign(m, fields)
  if ('artist' in fields || 'title' in fields) Object.assign(m, { queued: false, wanted_matches_current: false, status: m.artist && m.title ? 'identified' : 'pending' })
  return m
}

// A quiet hum, so every player has something real to load, seek and pause.
const tone = (() => {
  const rate = 8000, samples = rate * 30
  const wav = Buffer.alloc(44 + samples, 128)
  wav.write('RIFF', 0); wav.writeUInt32LE(36 + samples, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16)
  wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22); wav.writeUInt32LE(rate, 24); wav.writeUInt32LE(rate, 28)
  wav.writeUInt16LE(1, 32); wav.writeUInt16LE(8, 34); wav.write('data', 36); wav.writeUInt32LE(samples, 40)
  for (let i = 0; i < samples; i++) wav[44 + i] = 128 + Math.round(3 * Math.sin(i * 2 * Math.PI * 110 / rate))
  return { media: { type: 'audio/wav', data: wav } }
})()
function cover(seed) {
  const hue = seed * 67 % 360
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><rect width="400" height="400" fill="hsl(${hue} 38% 24%)"/>` +
    `<circle cx="${110 + seed * 53 % 180}" cy="${120 + seed * 37 % 160}" r="${70 + seed * 29 % 70}" fill="hsl(${hue + 40} 62% 56%)"/>` +
    `<path d="M0 ${250 + seed * 17 % 90}L400 ${190 + seed * 31 % 120}V400H0Z" fill="hsl(${hue + 200} 34% 38%)"/></svg>`
  return { media: { type: 'image/svg+xml', data: Buffer.from(svg) } }
}

const ANSWERS = [
  [/duplicate/i, ['find_duplicates_wanted'], 'Two likely duplicates in Wanted:\n\n• Marel Osk — Low Tide Signal and Low Tide Signal (Original Mix)\n• Sable & Rook — Night Bus Theory and Night Bus Theory (Dub)\n\nI would keep both dubs and drop the plain "Original Mix" rows. Want me to remove them?'],
  [/stuck|recognize/i, ['find_stuck_jobs', 'list_recognize_jobs'], 'Nothing is stuck. Long Quay Radio 048 is at 62% and one YouTube mix is still downloading. One job failed three days ago because the mix went private.'],
  [/orphan|pipeline/i, ['list_pipeline_items', 'audit_music_root'], 'No orphan files. Two pipeline items need attention: one failed to convert and one is waiting for its next retry.'],
  [/album|library/i, ['list_library'], '5 library tracks have no album. All of them are Kessel Run Audio white labels, so there may be nothing to find.'],
  [/./, ['get_stats', 'list_wanted', 'list_pipeline_items'], 'Three things need attention:\n\n1. One transfer to the Mac failed five times with a checksum mismatch.\n2. Two TraxDB lists failed; one Pixeldrain link is dead.\n3. Several wanted items came back Not Found. A wider search on the catalog number may help.\n\nEverything else is moving.'],
]
let identified = 0

const TABLE = {
  // core
  'GET /api/core/health/': () => ({ status: 'ok', slskd_url: data.config.SLSKD_BASE_URL.value, music_root: data.config.MUSIC_ROOT.value, soulseek_root: data.config.SOULSEEK_DOWNLOAD_ROOT.value, traxdb_root: data.config.TRAXDB_ROOT.value }),
  'GET /api/core/stats/': () => ({ wanted: { total: wanted.length, ...count(wanted, 'status') }, pipeline: { total: pipeline.length, ...count(pipeline, 'stage') } }),
  'GET /api/core/config/': () => data.config,
  'GET /api/core/config/schema/': () => data.schema,
  'POST /api/core/config/update/': ({ body }) => {
    const updated = Object.keys(body).filter(key => data.config[key])
    updated.forEach(key => Object.assign(data.config[key], { set: true, source: 'db', value: data.config[key].is_secret ? 'exam************mple' : String(body[key]) }))
    return { updated }
  },
  'GET /api/core/automation/config/': () => automation,
  'POST /api/core/automation/config/': ({ body }) => { const changes = pick(body, Object.keys(automation)); Object.assign(automation, changes); return { updated: Object.keys(changes), config: automation } },
  'GET /api/core/automation/status/': () => {
    const [w, q, d, p] = [count(wanted, 'status'), count(queue, 'status'), count(downloads, 'status'), count(pipeline, 'stage')]
    const sum = (counts, ...keys) => keys.reduce((total, key) => total + (counts[key] || 0), 0)
    return { config: automation, pipeline: {
      wanted_pending: sum(w, 'pending'), searching: sum(q, 'pending', 'searching'), found: sum(q, 'found'), downloading: sum(d, 'queued', 'downloading'), downloaded: sum(d, 'completed'),
      organizing: sum(p, 'downloaded', 'tagging', 'tagged', 'renaming', 'renamed'), ready: sum(p, 'ready'), failed: sum(w, 'failed') + sum(q, 'failed') + sum(d, 'failed') + sum(p, 'failed') } }
  },
  'POST /api/core/automation/run/': ({ body }) => ({ dry_run: !!body.dry_run, steps: {
    search: automation.AUTOMATION_AUTO_SEARCH ? { queued: 6, already_queued: 2 } : { skipped: true, reason: 'disabled' },
    download: automation.AUTOMATION_AUTO_DOWNLOAD ? { downloaded: 2, below_threshold: 3, threshold: automation.AUTOMATION_CONFIDENCE_THRESHOLD } : { skipped: true, reason: 'disabled' },
    organize: automation.AUTOMATION_AUTO_ORGANIZE ? { ingested: 1, failed: 0 } : { skipped: true, reason: 'disabled' } } }),

  // wanted
  'GET /api/wanted/sources/': ({ query }) => page(data.sources.map(s => ({ ...s, item_count: wanted.filter(w => Number(w.source) === s.id).length })), query),
  'POST /api/wanted/sources/': ({ body }) => { const source = { id: newId(), source_type: 'manual', url: '', active: true, last_checked: null, created: data.now(), ...body }; data.sources.push(source); return source },
  'GET /api/wanted/items/': ({ query }) => page(wanted.filter(item =>
    (!query.get('status') || item.status === query.get('status')) && (!query.get('source') || Number(item.source) === Number(query.get('source'))) &&
    (!query.get('identified_via') || item.identified_via === query.get('identified_via')) &&
    (!query.get('search') || contains(item, ['artist', 'title', 'release_name', 'label', 'catalog_number'], query.get('search')))).map(wantedRow), query),
  'POST /api/wanted/items/': ({ body }) => wantedRow(addWanted(body)),
  'POST /api/wanted/items/bulk_add/': ({ body }) => ({ created: (body.items || []).map(item => addWanted({ ...item, source: body.source_id ?? null })).length }),
  'POST /api/wanted/items/bulk_update_status/': ({ body }) => { const rows = wanted.filter(w => body.ids?.includes(w.id)); rows.forEach(row => touch(row, { status: body.status })); return { updated: rows.length } },
  'DELETE /api/wanted/items/bulk_delete/': ({ body }) => ({ deleted: remove(wanted, w => !body.ids?.includes(w.id)) }),
  'PATCH /api/wanted/items/:id/': ({ id, body }) => { const item = find(wanted, id); return item && wantedRow(touch(item, body)) },
  'DELETE /api/wanted/items/:id/': ({ id }) => { remove(wanted, w => w.id !== id); return null },
  'POST /api/wanted/items/:id/preview/': ({ id }) => (id % 2 ? { url: '/api/design/tone.wav', provider: 'deezer' } : { url: '', provider: '' }),
  'GET /api/wanted/items/:id/online-source/': () => ({ url: 'https://www.youtube.com/watch?v=designonl01' }),
  'GET /api/wanted/import/operations/': ({ query }) => page(data.imports.map(({ preview_data, summary, ...op }) => op), query),
  'GET /api/wanted/import/operations/:id/': ({ id }) => find(data.imports, id),
  'POST /api/wanted/import/trigger/': ({ body }) => {
    const op = { ...data.imports.at(-1), id: newId(), import_type: body.import_type, url: body.url, status: 'fetching', playlist_name: body.import_type === 'discogs' ? 'Discogs wantlist' : 'Basement radio rips', items_imported: 0, created: data.now(), updated: data.now(),
      preview_data: data.importTracks, total_found: data.importTracks.length, duplicates_found: data.importTracks.filter(t => t.is_duplicate).length }
    data.imports.unshift(op)
    later(1500, () => touch(op, { status: 'previewing' }))
    return op
  },
  'POST /api/wanted/import/operations/:id/confirm/': ({ id, body }) => {
    const op = find(data.imports, id)
    if (!op) return
    const rows = (body.items || []).map(i => op.preview_data[i]).filter(Boolean)
    rows.forEach(({ artist, title, raw_title, release_name }) => addWanted({ artist, title: title || raw_title, release_name, source: 3 }))
    return touch(op, { status: 'completed', items_imported: rows.length })
  },
  'GET /api/wanted/import/config-status/': () => ({ youtube: { available: true, api_configured: true }, soundcloud: { available: true, api_configured: true }, spotify: { available: true, connected: true }, discogs: { available: true }, bandcamp: { available: true } }),
  'GET /api/wanted/import/spotify/status/': () => ({ configured: true, connected: true }),
  'GET /api/wanted/import/spotify/auth/': () => ({ url: '' }), // empty, so no sign-in window opens
  'GET /api/wanted/shazam/status/': () => {
    const rows = wanted.filter(w => w.identified_via === 'shazam')
    return { spotify_connected: true, seeded: true, last_checked: data.ago(4 * 60_000), overdue: false, total: rows.length, by_status: count(rows, 'status') }
  },
  'POST /api/wanted/shazam/sync/': () => ({ created: 0, skipped: 0 }),

  // soulseek
  'GET /api/soulseek/health/': () => ({ status: 'connected', info: { server: { state: 'Connected, LoggedIn', isConnected: true, isLoggedIn: true } } }),
  'POST /api/soulseek/connect/': () => ({ ok: true, message: 'connected' }),
  'GET /api/soulseek/queue/': ({ query }) => page(queue.filter(q => !query.get('status') || q.status === query.get('status')), query),
  'POST /api/soulseek/queue/add/': ({ body }) => {
    const items = body.query ? [data.queueItem({ id: newId(), raw_query: body.query })] : (body.wanted_item_ids || []).map(id => {
      const w = find(wanted, id)
      return queue.find(q => q.wanted_item === id) || (w && data.queueItem({ id: newId(), wanted_item: id, ...pick(w, ['artist', 'title', 'release_name', 'catalog_number', 'label']) }))
    }).filter(Boolean)
    queue.unshift(...items.filter(item => !queue.includes(item)))
    return items
  },
  'POST /api/soulseek/queue/clear/': ({ body }) => ({ cleared: remove(queue, q => q.status !== (body.mode || 'downloaded')) }),
  'POST /api/soulseek/queue/:id/cancel-search/': ({ id }) => { const item = find(queue, id); return item && { status: touch(item, { status: item.search_results_count ? 'found' : 'pending' }).status } },
  'DELETE /api/soulseek/queue/:id/': ({ id }) => { remove(queue, q => q.id !== id); return null },
  'POST /api/soulseek/search/': ({ body }) => { const item = find(queue, body.queue_item_id); if (!item) return; startSearch(item); return { status: 'searching', queue_item_id: item.id } },
  'GET /api/soulseek/search/results/': ({ query }) => { const item = find(queue, Number(query.get('queue_item_id'))); return item ? data.searchResults(item) : [] },
  'GET /api/soulseek/search/recent/': () => queue.filter(q => q.last_searched),
  'GET /api/soulseek/downloads/': () => {
    const rank = { completed: 1, queued: 2, downloading: 3 }
    const download_indicators = {}
    for (const { filename, status } of downloads) {
      const key = filename.toLowerCase()
      if (rank[status] > (rank[download_indicators[key]] || 0)) download_indicators[key] = status
    }
    return { downloads: downloads.map(downloadRow), download_indicators, slskd_unreachable: false, slskd_error: '' }
  },
  'POST /api/soulseek/download/': ({ body }) => { // adds a queued row; nothing is fetched
    const row = data.download({ id: newId(), username: body.username, filename: body.filename, queue_item: body.queue_item_id ?? null, wanted_item: body.wanted_item_id ?? null })
    downloads.unshift(row)
    return row
  },
  'POST /api/soulseek/downloads/cancel/': ({ body }) => { const row = find(downloads, body.download_id); return row && { id: Object.assign(row, { status: 'cancelled', slskd_state: 'Completed, Cancelled' }).id, status: 'cancelled' } },
  'POST /api/soulseek/downloads/clear/': ({ body }) => ({ cleared: remove(downloads, d => !(body.mode === 'failed' ? ['failed', 'cancelled'] : ['completed']).includes(d.status)) }),
  'DELETE /api/soulseek/downloads/remove/': ({ body }) => { remove(downloads, d => d.id !== body.download_id); return null },
  'DELETE /api/soulseek/downloads/:id/': ({ id }) => { remove(downloads, d => d.id !== id); return null },
  'GET /api/soulseek/browse/': ({ query }) => {
    const all = data.browseFolders(query.get('username') || '', query.get('directory'))
    const text = (query.get('dir_prefix') || '').replaceAll('/', '\\').toLowerCase()
    const matched = all.filter(d => d.name.toLowerCase().includes(text)).map(d => ({ ...d, file_count: d.files.length }))
    const locked_dirs = all.filter(d => d.locked).length
    return { username: query.get('username'), directories: matched, returned_dirs: matched.length, matched_dirs: matched.length, total_dirs: all.length - locked_dirs, locked_dirs, total_files: matched.reduce((n, d) => n + d.files.length, 0), truncated: false }
  },

  // organize
  'GET /api/organize/pipeline/': ({ query }) => {
    const rows = pipeline.filter(item => !query.get('stage') || item.stage === query.get('stage'))
    const shown = query.get('include_archived') ? rows : rows.filter(item => item.archive_state !== 'archived')
    return { ...page(shown.map(pipelineRow), query), archived_count: rows.filter(item => item.archive_state === 'archived').length, page_size: 50 }
  },
  'GET /api/organize/pipeline/stats/': () => ({ ...count(pipeline, 'stage'), total: pipeline.length, archived: pipeline.filter(i => i.archive_state === 'archived').length }),
  'POST /api/organize/pipeline/process/': () => { const rows = pipeline.filter(i => i.stage === 'downloaded'); rows.forEach(process); return { message: rows.length ? `Processing ${rows.length} items` : 'No items to process', count: rows.length } },
  'POST /api/organize/pipeline/scan/': () => ({ message: 'Nothing new', created: 0, error_count: 0, missing_files: 0, errors: [] }),
  'POST /api/organize/pipeline/upload/': ({ body }) => { // names only; plugin.js drops the bytes
    const created = (body.files || []).map(original_filename => {
      const id = newId()
      const item = data.pipelineItem({ id, original_filename, playback_url: `/api/organize/pipeline/${id}/audio/`, playback_unavailable: '' })
      pipeline.unshift(item)
      process(item)
      return { id: item.id, filename: original_filename }
    })
    return { created, skipped: [] }
  },
  'PATCH /api/organize/pipeline/:id/': ({ id, body }) => { const item = find(pipeline, id); return item && pipelineRow(touch(item, { ...pick(body, editable), metadata_source: 'manual' })) },
  'DELETE /api/organize/pipeline/:id/': ({ id }) => { remove(pipeline, i => i.id !== id); return { message: `Removed item ${id}`, files_removed: 0 } },
  'POST /api/organize/pipeline/:id/process/': ({ id }) => { const item = find(pipeline, id); if (!item) return; process(item); return { message: `Processing item ${id}` } },
  'POST /api/organize/pipeline/:id/retry/': ({ id }) => { const item = find(pipeline, id); if (!item) return; process(item); return { message: `Retrying item ${id}` } },
  'POST /api/organize/pipeline/:id/skip/': ({ id }) => { const item = find(pipeline, id); if (!item) return; touch(item, { stage: nextStage[item.stage] || item.stage }); return { message: `Skipped to ${item.stage}`, stage: item.stage } },
  'POST /api/organize/pipeline/:id/retag/': ({ id }) => { const item = find(pipeline, id); return item && pipelineRow(item) },
  'POST /api/organize/pipeline/:id/refresh/': ({ id, body }) => { const item = find(pipeline, id); return item && pipelineRow(touch(item, { ...pick(body, editable), archive_state: 'publishable', metadata_source: 'manual', error_message: '' })) },
  'POST /api/organize/pipeline/:id/retry-drain/': ({ id }) => { const item = find(pipeline, id); return item && pipelineRow(touch(item, { archive_state: 'publishable', drain_attempts: 0, error_message: '' })) },
  'POST /api/organize/pipeline/:id/send-home/': ({ id }) => { const item = find(pipeline, id); return item && pipelineRow(touch(item, { stage: 'published', archive_state: 'publishable', published_at: data.now() })) },
  'POST /api/organize/pipeline/:id/download-url/': () => ({ url: '#', filename: '' }), // plugin.js ignores the click, so no file is saved
  'GET /api/organize/pipeline/:id/audio/': () => tone,
  'GET /api/organize/release-candidates/': ({ query }) => ({ releases: data.releases(query.get('artist'), query.get('title')) }),
  'GET /api/organize/conversion-rules/': () => ({ rules: data.config.ORGANIZE_CONVERSION_RULES.value }),
  'POST /api/organize/conversion-rules/': ({ body }) => ({ rules: data.config.ORGANIZE_CONVERSION_RULES.value = body.rules }),

  // library
  'GET /api/library/match/': ({ query }) => libraryMatch(query.get('artist'), query.get('title')),
  'GET /api/library/tracks/': ({ query }) => page(library.filter(t => !t.missing && (!query.get('format') || t.format === query.get('format')) &&
    (!query.get('genre') || contains(t, ['genre'], query.get('genre'))) && (!query.get('search') || contains(t, ['artist', 'title', 'album', 'label', 'catalog_number'], query.get('search')))), query),
  'GET /api/library/stats/': () => {
    const rows = library.filter(t => !t.missing)
    return { total_tracks: rows.length, by_format: count(rows, 'format'), top_genres: Object.entries(count(rows, 'genre')).map(([genre, n]) => ({ genre, count: n })), total_size_bytes: rows.reduce((n, t) => n + t.file_size_bytes, 0) }
  },
  'POST /api/library/scan/sync/': () => ({ created: 0, updated: 0, missing: 0 }),
  'PATCH /api/library/tracks/:id/update/': ({ id, body }) => { const row = find(library, id); return row && Object.assign(row, pick(body, editable), { updated_at: data.now() }) },
  'POST /api/library/tracks/:id/promote/': ({ id }) => ({ ok: true, source_path: '', review_path: `/music/Electronic/_Review/${id}`, skipped: [], errors: [] }),
  'POST /api/library/tracks/:id/playback/': ({ id }) => ({ status: 'ready', url: `/api/library/tracks/${id}/audio/` }),
  'GET /api/library/tracks/:id/playback/': ({ id }) => ({ status: 'ready', url: `/api/library/tracks/${id}/audio/` }),
  'GET /api/library/tracks/:id/audio/': () => tone,

  // recognize
  'GET /api/recognize/jobs/': ({ query }) => page(recognizeJobs.map(({ tracklist, raw_results, description_tracks, cleanup, ...job }) => job), query),
  'GET /api/recognize/jobs/:id/': ({ id }) => find(recognizeJobs, id),
  'POST /api/recognize/jobs/create/': ({ body }) => { const job = data.recognizeJob({ id: newId(), url: body.url }); recognizeJobs.unshift(job); runJob(job); return job },
  'POST /api/recognize/jobs/:id/resume/': ({ id }) => { const job = find(recognizeJobs, id); return job && touch(job, {}) },
  'POST /api/recognize/jobs/:id/rerun/': ({ id }) => { const job = find(recognizeJobs, id); if (!job) return; runJob(job); return job },
  'POST /api/recognize/jobs/:id/recluster/': ({ id }) => find(recognizeJobs, id),
  'DELETE /api/recognize/jobs/:id/delete/': ({ id }) => { remove(recognizeJobs, job => job.id !== id); return null },
  'POST /api/recognize/jobs/:id/add-to-wanted/': ({ id, body }) => {
    const job = find(recognizeJobs, id)
    if (!job) return
    const rows = (body.track_indices || []).map(i => job.tracklist[i]).filter(Boolean)
    rows.forEach(t => addWanted({ artist: t.artist, title: t.title, release_name: t.album, label: t.label, source: 1 }))
    return { created: rows.length }
  },
  'GET /api/recognize/acrcloud-usage/': () => data.acrcloud,

  // youtube
  'GET /api/ytfetch/jobs/': ({ query }) => page(ytJobs, query),
  'POST /api/ytfetch/fetch/': ({ body }) => { const job = data.ytJob({ id: newId(), url: body.url }); ytJobs.unshift(job); return job }, // stays queued
  'POST /api/ytfetch/jobs/:id/retry/': ({ id }) => { const job = find(ytJobs, id); return job && touch(job, { status: 'queued', error_message: '' }) },
  'DELETE /api/ytfetch/jobs/:id/': ({ id }) => { remove(ytJobs, job => job.id !== id); return null },

  // traxdb
  'GET /api/traxdb/inventory/': () => data.traxdbInventory(),
  'GET /api/traxdb/operations/': ({ query }) => page(traxdbOps.filter(op => !query.get('op_type') || op.op_type === query.get('op_type')).map(listOp), query),
  'GET /api/traxdb/operations/:id/': ({ id }) => find(traxdbOps, id),
  'POST /api/traxdb/sync/': () => startOp('sync', { links_found_count: folders.length, links_new_count: 0 }),
  'POST /api/traxdb/download/': () => startOp('download', {}),
  'POST /api/traxdb/audit/': () => startOp('audit', { files_total: 1067, files_ok: 1067, files_missing: 0 }),
  'GET /api/traxdb/download/:id/progress/': ({ id }) => ({ id, status: find(traxdbOps, id)?.status, progress: { lists_total: 4, lists_completed: 1, files_total: 96, files_completed: 38, bytes_total: 1.4e9, bytes_downloaded: 5.6e8, current_list: folders[0].folder_id } }),
  'POST /api/traxdb/download/:id/cancel/': ({ id }) => { const op = find(traxdbOps, id); return op && touch(op, { status: 'failed', error_message: 'Cancelled' }) },
  'GET /api/traxdb/folders/': ({ query }) => {
    const statuses = query.get('download_status')?.split(',')
    const rows = folders.filter(f => (!statuses || statuses.includes(f.download_status)) && (!query.get('search') || contains(f, ['folder_id', 'title', 'inferred_date'], query.get('search'))))
    const offset = Number(query.get('offset') || 0)
    return { total: rows.length, results: rows.slice(offset, offset + Number(query.get('limit') || 50)) }
  },
  'POST /api/traxdb/folders/retry-failed/': () => { const rows = folders.filter(f => f.download_status === 'failed'); rows.forEach(f => Object.assign(f, { download_status: 'pending', queue_state: 'waiting', last_error: '' })); return { requeued: rows.length } },
  'GET /api/traxdb/folders/:id/': ({ id }) => { const folder = find(folders, id); return folder && { ...folder, tracks: data.folderTracks(folder), pixeldrain_links: [folder.pixeldrain_url] } },
  'GET /api/traxdb/folders/:id/tracks/': ({ id }) => { const folder = find(folders, id); return folder && data.folderTracks(folder) },

  // instagram
  'GET /api/instagram/': () => instagram,
  'GET /api/instagram/posts/:id/thumbnail/': ({ id }) => cover(id),
  'PATCH /api/instagram/media/:id/': ({ id, body }) => { const m = media(id); return m && editMedia(m, pick(body, ['artist', 'title', 'reviewed'])) },
  'POST /api/instagram/media/:id/recognize/': ({ id }) => { const m = media(id); return m && Object.assign(m, { status: 'pending', queued: true }) },
  'POST /api/instagram/media/:id/playback/': ({ id }) => { const m = media(id); return m && Object.assign(m, { playback_requested: false, playback_error: false, playback_version: 'v1', playback_url: `/api/instagram/media/${id}/stream/` }) },
  'POST /api/instagram/media/:id/wishlist/': ({ id }) => { const m = media(id); if (!m) return; const item = addWanted({ artist: m.artist, title: m.title, status: 'identified' }); return Object.assign(m, { wanted_id: item.id, wanted_matches_current: true }) },
  'POST /api/instagram/media/:id/candidate-preview/': () => ({ url: '/api/design/tone.wav', provider: 'itunes', track_url: 'https://music.apple.com/design-example' }),

  // crate-mate
  'GET /api/cratemate/status/': () => ({ status: 'operational', recognition_backend: 'claude_agent_sdk', features: { claude_vision: true, discogs: true, spotify: true, youtube: true }, description: '' }),
  'POST /api/cratemate/identify/': () => data.covers[identified++ % data.covers.length],
  'POST /api/cratemate/lookup/': ({ body }) => data.coverFor(body.artist, body.album),

  // agent sidecar
  'GET /sidecar/health': () => ({ ok: true }),
  'POST /sidecar/reset': () => ({ ok: true }),
  'POST /sidecar/chat': ({ body }) => {
    const [, tools, content] = ANSWERS.find(([topic]) => topic.test(body.message || '?'))
    return { events: [...tools.map(tool => ({ tool })), { content }, { done: true }] }
  },

  // placeholders the fixtures point at
  'GET /api/design/tone.wav': () => tone,
  'GET /api/design/cover/:id.svg': ({ id }) => cover(id),
}

export function createRoutes({ clip }) {
  const video = { media: { type: 'video/webm', data: clip } }
  const table = {
    ...TABLE,
    'GET /api/instagram/media/:id/stream/': ({ id }) => (media(id)?.kind === 'image' ? cover(id) : video),
  }
  return Object.entries(table).map(([route, handler]) => {
    const [method, path] = route.split(' ')
    return [method, new RegExp(`^${path.replaceAll('.', '\\.').replace(':id', '(\\d+)')}$`), handler]
  })
}

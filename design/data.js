// Invented records for `npm run design`. Every artist, label, user, path and id
// here is made up; field names follow the backend serializers.

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR
const boot = Date.now()

export const ago = (ms) => new Date(boot - ms).toISOString()
export const now = () => ago(0) // plugin.js moves timestamps forward with the clock
const day = (daysAgo) => {
  const d = new Date(boot - daysAgo * DAY)
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-')
}
const hex = (n, length) => (n * 2654435761 % 2 ** 32).toString(16).padStart(8, '0').repeat(8).slice(0, length)

const TRACKS = [
  // artist, title, release, label, catalog, genre, year
  ['Marel Osk', 'Low Tide Signal', 'Harbour Lights EP', 'Quarto Escuro', 'QE014', 'Deep House', '2019'],
  ['Tunde Ferro', 'Kinetic Prayer (Extended Dub)', 'Kinetic Prayer', 'Ninth Street Tape', 'NST-007', 'Dub Techno', '2021'],
  ['Ilse Varga', 'Paper Lantern', 'Night Postcards', 'Vidro Records', 'VDR 031', 'Ambient', '2016'],
  ['DJ Cobalto & Neia Prado', 'Subida da Serra', 'Estrada Velha', 'Selo Garoa', 'GAROA12', 'Broken Beat', '2022'],
  ['The Halden Ensemble featuring Oriel Baptiste and the Lower Quay Choir', 'We Were Told the River Would Be Quieter by Morning (Tomas Reel’s Nine Minute Warehouse Reconstruction)', 'Songs for an Unfinished Ferry Terminal, Volume Two: The Remixes', 'Long Quay Recordings', 'LQ-2X12-088', 'Leftfield House', '2018'],
  ['Pavo Lind', 'Acid For Gardeners', 'Greenhouse Tools', 'Compost Heap', 'CMP303', 'Acid', '1996'],
  ['Sable & Rook', 'Night Bus Theory', 'Night Bus Theory', 'Ninth Street Tape', 'NST-011', 'UK Garage', '2003'],
  ['Yuna Castellan', 'Glass Elevator', 'Floors', 'Vidro Records', 'VDR 044', 'Electro', '2020'],
  ['Orfeu Negrini', 'Cafézinho às Seis', 'Manhã de Fita', 'Selo Garoa', 'GAROA07', 'Brazilian Boogie', '1983'],
  ['Kessel Run Audio', 'Untitled B2', '', 'White label', '', 'Techno', ''],
  ['Mirko Dahl', 'Slow Magnet', 'Polarity', 'Fjordlys', 'FJL-22', 'Minimal', '2009'],
  ['Amara Voss', 'Velvet Static', 'Velvet Static / Hum', 'Quarto Escuro', 'QE021', 'Deep House', '2023'],
  ['Lote 9', 'Concreto', 'Lote 9 EP', 'Quarto Escuro', 'QE003', 'Techno', '2014'],
  ['Nils Arrow', 'Third Rail', 'Transit', 'Fjordlys', 'FJL-09', 'Detroit Techno', '1998'],
  ['Cleo Marsh', 'Honey Trap Door', 'Honey', 'Compost Heap', 'CMP118', 'Disco', '1979'],
  ['Rui Calado', 'Saudade Machine', 'Máquinas', 'Selo Garoa', 'GAROA19', 'Electro', '2024'],
  ['Beatrix Olm', 'Fold', 'Origami Dub', 'Long Quay Recordings', 'LQ-041', 'Dub', '2011'],
  ['Phase Orchard', 'Everything Blooms at 128', 'Orchard Trax', 'Compost Heap', 'CMP220', 'House', '1994'],
  ['Hanno Reyes', 'Dust Choir', 'Dust Choir', 'Vidro Records', 'VDR 052', 'Downtempo', '2017'],
  ['Selma Quist', 'Aurora (Live at Kornhaus)', 'Kornhaus Tapes', 'Fjordlys', 'FJL-31', 'Ambient', '2015'],
  ['Tenor Grid', 'Copper Wire', 'Conductors', 'Ninth Street Tape', 'NST-002', 'Techno', '2001'],
  ['Joss Imani', 'Sunday Pressure', 'Sunday Pressure', 'Long Quay Recordings', 'LQ-067', 'Soulful House', '2005'],
  ['Vera Tollund', 'Parallel Kitchens', 'Domestic Science', 'Quarto Escuro', 'QE009', 'Microhouse', '2007'],
  ['Mestre Ondina', 'Roda de Fumaça', 'Terreiro Elétrico', 'Selo Garoa', 'GAROA03', 'Afro House', '1988'],
].map(([artist, title, album, label, catalog_number, genre, year]) => ({ artist, title, album, label, catalog_number, genre, year }))

const MIXES = ['Original Mix', 'Dub', 'Late Version', 'Club Mix', 'Instrumental', 'Beatless']
const track = (i) => {
  const t = TRACKS[i % TRACKS.length]
  const round = Math.floor(i / TRACKS.length)
  return round ? { ...t, title: `${t.title.replace(/ \(.*\)$/, '')} (${MIXES[(round - 1) % MIXES.length]})` } : { ...t }
}
const name = (t) => `${t.artist} - ${t.title}`

// ── Library ────────────────────────────────────────────────

const FORMATS = [
  { format: 'aiff', bitrate: 1411, sample_rate: 44100, perSecond: 176400 },
  { format: 'mp3', bitrate: 320, sample_rate: 44100, perSecond: 40000 },
  { format: 'flac', bitrate: 962, sample_rate: 48000, perSecond: 120000 },
  { format: 'wav', bitrate: 2116, sample_rate: 44100, perSecond: 264600 },
  { format: 'm4a', bitrate: 256, sample_rate: 44100, perSecond: 32000 },
]
export const library = Array.from({ length: 132 }, (_, i) => {
  const t = track(i)
  const { perSecond, ...audio } = FORMATS[[0, 1, 0, 2, 1, 0, 3, 1, 4][i % 9]]
  const duration_seconds = 214 + (i * 47) % 390
  const onMac = i % 3 !== 0 // rows from the Mac index carry no path, only a playback id
  const filename = onMac ? '' : `${name(t)}.${audio.format}`
  return {
    id: 4000 + i, ...t, ...audio, duration_seconds, filename,
    file_path: onMac ? '' : `/music/Electronic/ID3/soulseek/05_ready/${filename}`,
    playback_id: onMac ? 4000 + i : null,
    file_size_bytes: duration_seconds * perSecond, has_artwork: i % 4 !== 3,
    source: onMac ? 'mac_snapshot' : 'organize_pipeline',
    // The first tracks double as "wanted", so leave most of those out of the index.
    missing: i === 6 || (i < 24 && ![1, 4, 5, 8, 12, 16, 20].includes(i)),
    added_at: ago((i + 1) * 9 * HOUR), updated_at: ago((i + 1) * 9 * HOUR),
  }
})
library.push({ ...library[16], id: 4900, format: 'mp3', bitrate: 192, added_at: ago(200 * DAY) }) // two versions

export const revealUrl = (id) =>
  `ocdj-reveal://track/${hex(id, 8)}-0000-4000-8000-${hex(id, 12)}/${hex(id, 64)}`

// ── Wanted ─────────────────────────────────────────────────

export const sources = [
  { id: 1, name: 'Manual', source_type: 'manual', url: '' },
  { id: 2, name: 'Warm-up finds', source_type: 'spotify', url: 'https://open.spotify.com/playlist/designexample000000001' },
  { id: 3, name: 'Basement radio rips', source_type: 'youtube', url: 'https://www.youtube.com/playlist?list=PLdesignexample' },
  { id: 4, name: 'Discogs wantlist', source_type: 'discogs', url: '' },
  { id: 5, name: 'Shazam', source_type: 'shazam', url: '' },
].map(s => ({ ...s, active: true, last_checked: ago(4 * MINUTE), created: ago(210 * DAY) }))

const WANTED_STATUS = ['searching', 'pending', 'found', 'downloading', 'identified', 'downloaded', 'not_found',
  'pending', 'organized', 'failed', 'pending', 'tagged', 'pending', 'found', 'pending', 'downloaded', 'pending', 'not_found']
export function wantedItem(fields) {
  return {
    artist: '', title: '', release_name: '', catalog_number: '', label: '', source: null, notes: '',
    status: 'pending', identified_via: 'manual', acoustid_fingerprint: '', file_path: '', error_message: '',
    search_count: 0, search_results_count: 0, preview_url: '', preview_provider: '', preview_checked: false,
    last_searched: null, best_match_score: null, added: now(), updated: now(), ...fields,
  }
}
export const wanted = Array.from({ length: 63 }, (_, i) => {
  const { artist, title, album, label, catalog_number } = track(i)
  const status = WANTED_STATUS[i % WANTED_STATUS.length]
  const source = [2, 5, 1, 3, 5, 4, 2, 5][i % 8]
  const searched = !['pending', 'identified'].includes(status)
  const added = (i * 7 + 1) * HOUR
  const shazam = source === 5
  return wantedItem({
    id: 900 - i, artist, title, release_name: album, label, catalog_number, source, status,
    identified_via: shazam ? 'shazam' : 'manual',
    notes: shazam
      ? `shazamed ${day(added / DAY)} · on ${i % 3 ? 'iPhone' : 'Apple Watch'}` + (i % 2 ? `\nhttps://open.spotify.com/track/${hex(i + 1, 22)}` : '')
      : i === 5 ? 'https://www.youtube.com/watch?v=designvid05' : i % 6 === 2 ? 'Check for the 2011 repress' : '',
    error_message: status === 'failed' ? 'Search timed out after 45s' : '',
    search_count: searched ? 1 + i % 3 : 0, search_results_count: searched && status !== 'not_found' ? 3 + i % 9 : 0,
    preview_url: i % 4 === 0 ? '/api/design/tone.wav' : '', preview_provider: i % 4 === 0 ? 'deezer' : '', preview_checked: i % 3 !== 2,
    last_searched: searched ? ago(added / 2) : null,
    best_match_score: searched && !['not_found', 'searching', 'failed'].includes(status) ? 97 - (i * 5) % 34 : null,
    added: ago(added), updated: ago(added / 2),
  })
})
// Rows with gaps, as the browser extensions produce them.
Object.assign(wanted[9], { release_name: '', catalog_number: '' })
Object.assign(wanted[12], { artist: '', title: '', status: 'pending', best_match_score: null })

export const importTracks = [0, 4, 7, 9, 10, 13, 15, 18, 21, 23].map((i, n) => {
  const t = track(i + 24)
  return {
    artist: n === 3 ? '' : t.artist, title: n === 3 ? '' : t.title, raw_title: `${name(t)} [HQ vinyl rip]`,
    release_name: n % 2 ? t.album : '', catalog_number: '', label: '', is_duplicate: n % 4 === 1, fuzzy_score: n % 4 === 1 ? 96 - n : 0,
    ...(n % 3 === 0 && { preview_url: '/api/design/tone.wav' }),
  }
})
export const imports = [
  { id: 31, import_type: 'spotify', status: 'completed', url: sources[1].url, playlist_name: 'Warm-up finds', source: 2, source_name: 'Warm-up finds',
    total_found: 18, duplicates_found: 4, items_imported: 14, error_message: '', created: ago(2 * DAY), updated: ago(2 * DAY), preview_data: [], summary: {} },
]

// ── Soulseek ───────────────────────────────────────────────

const PEERS = ['vinyl_moth', 'attic.archive', 'tapehead_77', 'low_shelf', 'xX_crate_goblin_Xx', 'bassbin-librarian', 'quietstorm', 'the_long_quay_collection_backup']
const folderOf = (t) => `@@share\\Music\\${t.label}\\${t.catalog_number || 'misc'} ${t.album || t.title}`

export function queueItem(fields) {
  const item = {
    wanted_item: null, artist: '', title: '', release_name: '', catalog_number: '', label: '', raw_query: '',
    status: 'pending', search_count: 0, last_searched: null, best_match_score: null, error_message: '',
    search_results_count: 0, created: now(), updated: now(), ...fields,
  }
  return { ...item, display_label: item.raw_query || [item.artist, item.title].filter(Boolean).join(' - ') }
}
export const queue = [
  ['searching', 0, 20_000], ['downloading', 3, 6 * MINUTE], ['downloading', 4, 11 * MINUTE], ['found', 2, 38 * MINUTE], ['found', 13, 3 * HOUR],
  ['pending', 1], ['pending', 7], ['not_found', 6, 5 * HOUR], ['not_found', 9, 2 * DAY], ['failed', 11, 26 * HOUR],
  ['downloaded', 5, 3 * HOUR], ['downloaded', 15, 30 * HOUR],
].map(([status, i, searched], n) => {
  const w = wanted[i]
  const hits = { searching: 0, pending: 0, not_found: 0, failed: 0 }[status] ?? 14 - n
  return queueItem({
    id: 700 + n, wanted_item: w.id, artist: w.artist, title: w.title, release_name: w.release_name, catalog_number: w.catalog_number, label: w.label,
    status, search_count: searched ? 1 + n % 2 : 0, last_searched: searched ? ago(searched) : null,
    best_match_score: hits ? 98 - n * 4 : null, search_results_count: hits, created: ago((n + 2) * HOUR), updated: ago((n + 1) * HOUR),
    error_message: status === 'failed' ? 'slskd did not answer within 45s' : '',
  })
})
queue.push(queueItem({ id: 720, raw_query: 'selo garoa compilation flac', status: 'found', search_count: 1, last_searched: ago(52 * MINUTE), best_match_score: 71, search_results_count: 8 }))

export function searchResults(item) {
  const t = item.raw_query ? track(27) : { ...TRACKS[0], artist: item.artist || 'Unknown', title: item.title || item.raw_query || 'Untitled', album: item.release_name, label: item.label || 'Vidro Records', catalog_number: item.catalog_number }
  return Array.from({ length: item.search_results_count }, (_, i) => {
    const { perSecond, ...audio } = FORMATS[[2, 1, 0, 1, 3, 1, 4][i % 7]]
    const lossless = !['mp3', 'm4a'].includes(audio.format)
    const file = `${i % 3 === 1 ? '01 ' : i % 5 === 4 ? 'A1. ' : ''}${name(t)}${i > 5 ? ` (${MIXES[i % 6]})` : ''}.${audio.format}`
    return {
      id: item.id * 100 + i, queue_item: item.id, wanted_item: item.wanted_item, username: PEERS[i % PEERS.length],
      filename: `${folderOf(t)}\\${file}`, file_size: 372 * perSecond + i * 40961, file_extension: audio.format,
      bitrate: lossless ? null : i === 5 ? 160 : audio.bitrate, bit_depth: lossless ? 16 : null, sample_rate: audio.sample_rate, length_seconds: 372,
      match_score: Math.max(41, (item.best_match_score || 90) - i * 4), artist_score: 100, title_score: 94 - i,
      upload_speed: 2_400_000 - i * 190_000, queue_length: i * 3, free_upload_slots: i % 3 === 0, is_locked: i === 4, created: item.last_searched,
    }
  })
}

export function browseFolders(username, directory) {
  const seed = username.length
  const dirs = Array.from({ length: 14 }, (_, d) => {
    const t = track(seed + d * 5)
    const locked = d % 6 === 5
    const dir = folderOf(t)
    return { name: dir, locked, files: Array.from({ length: 2 + d % 4 }, (_, i) => {
      const { perSecond, ...audio } = FORMATS[(d + i) % 3]
      const f = i ? track(seed + d * 5 + i * 24) : t
      return { filename: `${dir}\\0${i + 1} ${name(f)}.${audio.format}`, size: (240 + i * 61) * perSecond, extension: audio.format, bitrate: audio.format === 'mp3' ? 320 : null, length: 240 + i * 61, locked }
    }) }
  })
  if (!directory) return dirs
  const hit = queue.flatMap(searchResults).filter(r => r.username === username && r.filename.startsWith(directory + '\\'))
  const files = [...new Map(hit.map(r => [r.filename, { filename: r.filename, size: r.file_size, extension: r.file_extension, bitrate: r.bitrate, length: r.length_seconds, locked: r.is_locked }])).values()]
  return files.length ? [{ name: directory, locked: false, files }] : dirs.filter(d => d.name === directory)
}

export function download(fields) {
  return {
    queue_item: null, wanted_item: null, search_result: null, local_path: '', status: 'queued', progress: 0, percent: 0, error_message: '',
    completed_size: 0, hidden_at: null, slskd_id: '', slskd_transfer_id: '', slskd_state: 'Queued, Remotely', speed: 0, bytes_transferred: 0,
    bytes_remaining: 0, elapsed: '', remaining: '', started: now(), completed_at: null, ...fields,
  }
}
export const downloads = [
  { t: 3, status: 'downloading', percent: 64.2, speed: 1_842_000, remaining: '00:00:21', slskd_state: 'InProgress' },
  { t: 4, status: 'downloading', percent: 12.8, speed: 312_000, remaining: '00:06:48', slskd_state: 'InProgress' },
  { t: 7, status: 'queued' },
  { t: 27, status: 'queued', slskd_state: 'Requested' },
  { t: 5, status: 'completed', artifact: 301 },
  { t: 15, status: 'completed', artifact: 311 },
  { t: 29, status: 'completed', artifact: 306 },
  { t: 31, status: 'completed', untracked: true },
  { t: 11, status: 'failed', slskd_state: 'Completed, Rejected', error_message: 'Completed, Rejected' },
  { t: 33, status: 'failed', slskd_state: 'Completed, TimedOut', error_message: 'Completed, TimedOut' },
  { t: 34, status: 'failed', slskd_state: 'Completed, Errored', error_message: 'Remote peer closed the connection' },
  { t: 36, status: 'cancelled', slskd_state: 'Completed, Cancelled' },
].map(({ t: index, artifact, untracked, ...fields }, n) => {
  const t = track(index)
  const queued = queue.find(q => q.wanted_item === wanted[index].id)
  const username = PEERS[(n * 3) % PEERS.length]
  return download({
    id: untracked ? `slskd:${username}:a1b2` : 520 + n, username, queue_item: queued?.id ?? null, wanted_item: untracked ? null : wanted[index].id,
    filename: `${folderOf(t)}\\${name(t)}.${n % 2 ? 'mp3' : 'flac'}`,
    percent: fields.status === 'completed' ? 100 : 0, progress: fields.percent ?? 0, started: ago((n + 1) * 14 * MINUTE),
    artifact, ...(untracked && { untracked }), ...fields,
  })
})

// ── Organize ───────────────────────────────────────────────

const FOLDER = { downloaded: '01_downloaded', tagging: '01_downloaded', tagged: '02_tagged', renaming: '02_tagged', renamed: '03_renamed', converting: '03_renamed', converted: '04_converted' }
export function pipelineItem(fields) {
  return {
    download: null, wanted_item: null, current_path: '', final_filename: '', artist: '', title: '', album: '', label: '', catalog_number: '',
    genre: '', year: '', track_number: '', has_artwork: false, stage: 'downloaded', error_message: '', metadata_source: '', retry_after: null,
    archive_state: 'on_workbench', sha256: '', work_path: '', music_persistent_id: '', published_at: null, archived_at: null, drain_attempts: 0,
    created: now(), updated: now(), ...fields,
  }
}
export const pipeline = [
  // stage, archive state, extra fields
  ['downloaded', 'on_workbench'], ['downloaded', 'on_workbench', { artist: '', title: '', original_filename: '03_untitled_master_FINAL(2) [320].mp3' }],
  ['tagging', 'on_workbench'], ['tagged', 'on_workbench'], ['renaming', 'on_workbench'], ['renamed', 'on_workbench'],
  ['converting', 'on_workbench'], ['converted', 'on_workbench'], ['ready', 'on_workbench'], ['ready', 'on_workbench'],
  ['published', 'publishable'], ['published', 'archived'], ['published', 'draining'],
  ['published', 'failed', { drain_attempts: 5, error_message: 'Checksum mismatch after transfer (5 attempts)' }],
  ['failed', 'on_workbench', { error_message: 'Converting failed: invalid data found when processing input', playback: 'File unavailable on server' }],
  ['failed', 'on_workbench', { error_message: 'Tagging failed: Discogs rate limit reached', retry: 4 * MINUTE }],
  ['held', 'on_workbench', { error_message: 'mp3 at 160 kbps is below the 320 kbps rule' }],
  ...Array.from({ length: 41 }, () => ['published', 'archived']),
].map(([stage, archive_state, extra = {}], n) => {
  const { playback, retry, ...fields } = extra
  const t = track([5, 9, 29, 0, 4, 28, 12, 21, 18, 7, 25, 15, 31, 33, 10, 22, 14][n] ?? n + 30)
  const ext = n % 3 === 1 ? 'mp3' : 'flac'
  const final = ['published', 'ready', 'converted'].includes(stage) ? `${name(t)}.${ext === 'flac' ? 'aiff' : 'mp3'}` : ''
  const original_filename = fields.original_filename || `0${n % 9 + 1}_${name(t).replaceAll(' ', '_')}.${ext}`
  const archived = archive_state === 'archived'
  const unavailable = playback || (archived ? 'File archived on Mac' : '')
  return pipelineItem({
    id: 300 + n, ...t, wanted_item: null, stage, archive_state, original_filename, final_filename: final,
    current_path: archived ? '' : `/music/Electronic/ID3/soulseek/${FOLDER[stage] || '05_ready'}/${final || original_filename}`,
    metadata_source: ['downloaded', 'tagging'].includes(stage) ? '' : ['discogs', 'musicbrainz', 'file', 'manual'][n % 4],
    retry_after: retry ? ago(-retry) : null, has_artwork: n % 4 !== 1, track_number: String(n % 6 + 1),
    playback_unavailable: unavailable, playback_url: unavailable ? null : `/api/organize/pipeline/${300 + n}/audio/`,
    archive_library_match: archived && n % 5 ? 4030 + n : null, // resolved in routes.js
    published_at: stage === 'published' ? ago(n * 5 * HOUR) : null, archived_at: archived ? ago(n * 5 * HOUR - HOUR) : null,
    created: ago((n + 1) * 5 * HOUR), updated: ago(n * 5 * HOUR), ...fields,
  })
})
export const conversionRules = 'wav -> aiff\nflac -> aiff\nmp3>=320k -> keep\nmp3<320k -> skip'
export const releases = (artist, title) => [
  { album: track(0).album, label: 'Quarto Escuro', catalog_number: 'QE014', year: '2019', track_number: '2', provider: 'Discogs', url: 'https://www.discogs.com/release/1' },
  { album: `${title || 'Untitled'} (2023 Repress)`, label: 'Quarto Escuro', catalog_number: 'QE014RP', year: '2023', track_number: '1', provider: 'Discogs', url: 'https://www.discogs.com/release/2' },
  { album: `${artist}: Collected Singles`, label: '', catalog_number: '', year: '2021', track_number: '', provider: 'MusicBrainz', url: 'https://musicbrainz.org/release/00000000-0000-4000-8000-000000000001' },
]

// ── Recognize ──────────────────────────────────────────────

const CONFIDENCE = ['verified', 'high', 'high', 'medium', 'verified', 'low', 'high', 'uncertain', 'medium', 'high']
const tracklist = Array.from({ length: 14 }, (_, i) => {
  const t = track(i + 2)
  const timestamp_start = i * 342 + (i * 53) % 90
  return {
    artist: t.artist, title: t.title, album: i % 4 === 3 ? '' : t.album, label: i % 4 === 3 ? '' : t.label, timestamp_start,
    timestamp_end: timestamp_start + 240 + (i * 31) % 70, confidence: CONFIDENCE[i % CONFIDENCE.length],
    engines: [['acrcloud', 'shazam'], ['trackid'], ['shazam'], ['acrcloud']][i % 4],
    ...(i % 5 === 0 && { preview_url: '/api/design/tone.wav' }),
  }
})
export function recognizeJob(fields) {
  return {
    url: '', title: '', status: 'pending', segments_total: 0, segments_done: 0, tracks_found: 0, tracklist: [], raw_results: [], description_tracks: [],
    cleanup: [], duration_seconds: 0, engine: 'hybrid', acrcloud_calls: 0, error_message: '', created: now(), updated: now(), ...fields,
  }
}
export const recognizeJobs = [
  { url: 'https://soundcloud.com/design-example/long-quay-radio-48', title: 'Long Quay Radio 048: Yuna Castellan', status: 'recognizing', segments_total: 372, segments_done: 231, tracks_found: 11, duration_seconds: 7440, acrcloud_calls: 231, created: ago(9 * MINUTE), updated: ago(5_000) },
  { url: 'https://www.youtube.com/watch?v=designmix02', title: '', status: 'downloading', created: ago(MINUTE), updated: ago(3_000) },
  { url: 'https://www.youtube.com/watch?v=designmix03', title: 'Marel Osk b2b Amara Voss, all night at the old ferry terminal (closing set, tape recording from the booth, side A and side B)', status: 'completed', segments_total: 264, segments_done: 264, tracks_found: tracklist.length, tracklist, description_tracks: tracklist.slice(0, 5).map(t => ({ artist: t.artist, title: t.title, timestamp: t.timestamp_start })), duration_seconds: 5280, acrcloud_calls: 264, created: ago(5 * HOUR), updated: ago(4 * HOUR) },
  { url: 'https://www.mixcloud.com/design-example/garoa-session/', title: 'Garoa Session 12 (vinyl only)', status: 'completed', segments_total: 190, segments_done: 190, tracks_found: 9, tracklist: tracklist.slice(3, 12), duration_seconds: 3790, engine: 'trackid', created: ago(2 * DAY), updated: ago(2 * DAY) },
  { url: 'https://soundcloud.com/design-example/private-promo', title: '', status: 'failed', error_message: 'yt-dlp: HTTP 404. The mix is private or was removed.', created: ago(3 * DAY), updated: ago(3 * DAY) },
  { url: 'https://design-example.bandcamp.com/track/kornhaus-tapes', title: 'Kornhaus Tapes, continuous mix', status: 'completed', segments_total: 96, segments_done: 96, tracks_found: 6, tracklist: tracklist.slice(6, 12), duration_seconds: 2210, engine: 'acrcloud', acrcloud_calls: 96, created: ago(9 * DAY), updated: ago(9 * DAY) },
].map((job, i) => recognizeJob({ id: 88 - i, ...job }))
export const acrcloud = {
  configured: true, has_console_api: true, local_calls_total: 6120, local_calls_today: 231, local_calls_month: 2984,
  plan: { name: 'design-example', day_limit: 1000, calls_today: 231, calls_month: 2984, valid_today: 198, valid_month: 2610.5, remaining_today: 769, is_trial: false, rate_per_1000: 5.4, est_cost_month: 14.1 },
}

// ── YouTube ────────────────────────────────────────────────

export function ytJob(fields) {
  return { url: '', video_id: '', title: '', uploader: '', abr: null, duration: null, ext: '', status: 'queued', error_message: '', downloaded_path: '', pipeline_item: null, created: now(), updated: now(), ...fields }
}
export const ytJobs = [
  { status: 'fetching', t: 23, uploader: 'Selo Garoa', abr: 131.4, duration: 402, ext: 'opus' },
  { status: 'queued' },
  { status: 'needs_local', t: 20, uploader: 'Ninth Street Tape', abr: 129.8, duration: 377, ext: 'opus' },
  { status: 'downloaded', t: 4, uploader: 'Long Quay Recordings', abr: 135.1, duration: 548, ext: 'opus', pipeline_item: 304 },
  { status: 'downloaded', t: 8, uploader: 'fita cassete', abr: 128, duration: 214, ext: 'm4a', pipeline_item: 308 },
  { status: 'failed', t: 14, uploader: 'Compost Heap', error_message: 'Sign in to confirm: bot-check on the production server' },
  { status: 'failed', error_message: 'Video unavailable. This video has been removed by the uploader.' },
].map(({ t, ...job }, i) => {
  const video_id = `designyt${String(i).padStart(3, '0')}`
  return ytJob({ id: 60 - i, video_id, url: `https://www.youtube.com/watch?v=${video_id}`, title: t === undefined ? '' : name(track(t)), created: ago(i * 3 * HOUR), updated: ago(i * 3 * HOUR), ...job })
})

// ── TraxDB ─────────────────────────────────────────────────

const LISTS = [
  ['downloading', 'claimed', 2, 34], ['downloading', 'stalled', 10, 27],
  ['failed', 'failed', 12, 41, 'Pixeldrain 404: list no longer exists'], ['failed', 'failed', 15, 18, 'Pixeldrain 403: download limit reached for this key'],
  ['pending', 'blocked', 13, 22], ['pending', 'waiting', 1, 29], ['pending', 'waiting', 3, 36], ['pending', 'waiting', 4, 12], ['pending', 'waiting', 6, 1],
  ...Array.from({ length: 38 }, (_, i) => ['downloaded', 'downloaded', 5 + i * 4, 14 + (i * 11) % 37]),
  ['skipped', 'skipped', 190, 0],
]
export const folders = LISTS.map(([download_status, queue_state, daysAgo, tracks_count, last_error = ''], i) => {
  const folder_id = `Dsgn${hex(i + 3, 4)}`
  return {
    id: 1200 - i, folder_id, title: `List ${day(daysAgo)}`, url: 'https://blog.example/design-list', pixeldrain_url: `https://pixeldrain.com/l/${folder_id}`,
    inferred_date: day(daysAgo), scraped_at: ago(daysAgo * DAY), download_status, queue_state, tracks_count,
    tracks_downloaded: download_status === 'downloaded' ? tracks_count : 0, claimed_at: download_status === 'downloading' ? ago(3 * MINUTE) : null,
    last_error, last_error_at: last_error ? ago(7 * HOUR) : null,
  }
})
export const folderTracks = (folder) => Array.from({ length: folder.tracks_count }, (_, i) => ({
  id: folder.id * 100 + i, filename: `${name(track(i))}.mp3`, pixeldrain_file_id: `f${i}`, pixeldrain_url: `https://pixeldrain.com/u/f${i}`,
  local_path: '', file_size_bytes: 14_800_000 + i * 91_000, downloaded: folder.download_status === 'downloaded', download_status: folder.download_status,
}))
export const traxdbOps = [
  { id: 412, op_type: 'sync', status: 'completed', created: ago(2 * HOUR), summary: { links_found_count: folders.length, links_new_count: 4 } },
  { id: 405, op_type: 'audit', status: 'completed', created: ago(4 * DAY), summary: { files_total: 1067, files_ok: 1064, files_missing: 3 } },
  { id: 398, op_type: 'download', status: 'completed', created: ago(11 * DAY), summary: {} },
  { id: 391, op_type: 'sync', status: 'failed', created: ago(12 * DAY), summary: {}, error_message: 'Blogger API: 503 backend error' },
].map(op => ({ report_path: '', progress_path: '', error_message: '', updated: op.created, ...op }))
export function traxdbInventory() {
  const held = folders.filter(f => f.download_status === 'downloaded')
  const queueCounts = { claimed: 0, stalled: 0, waiting: 0, blocked: 0, failed: 0, downloaded: 0, skipped: 0 }
  folders.forEach(f => { queueCounts[f.queue_state] += 1 })
  const file_count = held.reduce((sum, f) => sum + f.tracks_count, 0)
  return {
    date_dirs_count: held.length, latest_date: held[0].inferred_date, oldest_date: held.at(-1).inferred_date, known_lists_count: folders.length,
    file_count, total_bytes: file_count * 15_400_000, db_folders_total: folders.length, db_folders_downloaded: held.length,
    archive_location: 'mac', reported_at: ago(4 * MINUTE), queue: queueCounts,
    latest_known_list_date: folders.map(f => f.inferred_date).sort().at(-1),
    daemon: { last_seen: ago(4 * MINUTE), overdue: false, interval_seconds: 900 },
  }
}

// ── Instagram ──────────────────────────────────────────────

// Each post: author, caption, and its media as kind/status pairs.
const POSTS = [
  ['crate.corner', 'Five from the back room this week. Which one goes in the bag first?', ['v identified', 'v pending', 'v no-match', 'v error', 'i pending'], 1],
  ['garoa.discos', 'Chegou reposição! Lado B inteiro no áudio.', ['v identified reviewed', 'v identified reviewed wishlist']],
  ['nightshift_selects', 'Slide 3 is the one everybody asks about. Full list in the comments, and yes, the second track is the unreleased dub that only ever existed as six acetates pressed for the opening of the old ferry terminal.', ['v identified reviewed', 'v pending', 'i pending', 'v identified']],
  ['tapehiss.club', '', ['v pending queued']],
  ['long.quay', 'Test pressing day.', ['i pending', 'v identified']],
  ['vidro_records', 'VDR 052 teaser', ['v identified reviewed wishlist']],
  ['acid.gardener', '303 day in the greenhouse', ['v no-match', 'v pending']],
  ['old.booth.tapes', 'Closing set, somewhere around 6am', ['v identified', 'v running', 'v pending']],
]
let mediaId = 500
export const instagram = {
  name: 'Track Downloads', fixture: false, synced_at: ago(26 * MINUTE), connector_status: 'ready',
  posts: POSTS.map(([author, caption, media], p) => ({
    id: 80 + p, author, caption, permalink: `https://www.instagram.com/p/design${p}/`,
    thumbnail_url: p === 3 ? null : `/api/instagram/posts/${80 + p}/thumbnail/`, // one saved post has no cover
    media: media.map((spec, position) => {
      const [kind, status, ...flags] = spec.split(' ')
      const id = mediaId++
      const t = track(p * 3 + position)
      const other = track(p * 3 + position + 11)
      const identified = status === 'identified'
      return {
        id, instagram_id: String(id), position, kind: kind === 'v' ? 'video' : 'image', status, artist: identified ? t.artist : '', title: identified ? t.title : '',
        candidates: identified ? [t, ...(position === 0 ? [other] : [])].map(({ artist, title }) => ({ artist, title })) : [],
        recognition: identified ? { source: position % 2 ? 'caption' : 'shazam', certainty: position % 2 ? 'explicit' : 'high', comments: 'read', outcome: 'identified',
          records: [{ source: 'comment', comment_id: `17${id}`, text: `ID? sounds like ${name(t)}` }] } : {},
        playback_requested: false, playback_error: false, reviewed: flags.includes('reviewed'), queued: flags.includes('queued'),
        wanted_id: flags.includes('wishlist') ? 1 : null, wanted_matches_current: flags.includes('wishlist'),
        playback_version: position < 2 ? 'v1' : null, playback_url: position < 2 ? `/api/instagram/media/${id}/stream/` : null,
      }
    }),
  })),
}

// ── Crate-Mate: identify() walks through these in turn ─────

const album = (i, tracks) => {
  const t = track(i)
  return {
    artist_name: t.artist, album_name: t.album, album_image: `/api/design/cover/${i}.svg`, confidence: 0.96,
    album: { name: t.album, artist: t.artist, image: `/api/design/cover/${i}.svg`, release_date: t.year, label: t.label, country: 'Brazil' },
    discogs_url: `https://www.discogs.com/release/${i}`, spotify_url: `https://open.spotify.com/album/design${i}`, youtube_url: `https://www.youtube.com/watch?v=designalb${i}0`, bandcamp_url: 'https://design-example.bandcamp.com/',
    num_for_sale: 12, lowest_price: 18.5, median_price: 27, price_currency: 'EUR',
    tracks: { youtube_tracks: Array.from({ length: tracks }, (_, n) => ({
      position: `${'AB'[Math.floor(n / 2) % 2]}${n % 2 + 1}`, artist: t.artist, title: n ? track(i + n * 5).title : t.title, duration: `${5 + n % 4}:${String(12 + n * 9).padStart(2, '0')}`,
      youtube: n % 3 === 2 ? { url: 'https://www.youtube.com/results?search_query=design', is_search: true } : { url: `https://www.youtube.com/watch?v=designtrk0${n}`, is_search: false },
    })) },
  }
}
export const covers = [
  album(3, 4),
  { ...album(4, 6), confidence: 0.71, cover_mismatch_warning: true, num_for_sale: 0, lowest_price: null },
  { artist_name: 'Lote 9', album_name: 'Lote 9 EP', confidence: 0.48, vision_only: true, warning: 'No Discogs match. Verify before adding to the wantlist.' },
  { vision_visible_text: 'TERREIRO | STEREO | LADO B', vision_evidence: 'Hand-stamped white sleeve, blue ink, no catalogue number visible.' },
]
export const coverFor = (artist, name) => {
  const base = album(0, 4)
  return { ...base, artist_name: artist, album_name: name, album: { ...base.album, artist, name } }
}

// ── Settings ───────────────────────────────────────────────

// key, type, default, example value (secrets show as masked), description
const secret = (key, set = true, description = '') => ({ key, type: 'str', is_secret: true, default: '', value: set ? 'exam************mple' : '', description })
const field = (key, type, def, value = '', description = '') => ({ key, type, is_secret: false, default: def, value, description })
const SCHEMA = {
  paths: [
    field('MUSIC_ROOT', 'path', '/music', '', 'Top-level music folder (mounted into the backend container).'),
    field('SOULSEEK_DOWNLOAD_ROOT', 'path', '/music/Electronic/ID3/soulseek', '', 'Where slskd drops downloads (pipeline stages live under this).'),
    field('TRAXDB_ROOT', 'path', '/music/Electronic/ID3/traxdb', '', 'Where TraxDB blog downloads are archived by date.'),
    field('REVIEW_FOLDER', 'path', '/music/Electronic/_Review', '', 'Review staging folder.'),
  ],
  slskd: [field('SLSKD_BASE_URL', 'url', 'http://slskd:5030', '', 'slskd HTTP API base URL.'), secret('SLSKD_API_KEY', true, 'slskd API key (set in slskd config).')],
  spotify: [
    secret('SPOTIFY_CLIENT_ID'), secret('SPOTIFY_CLIENT_SECRET'), field('SPOTIFY_REDIRECT_URI', 'url', 'http://localhost:8002/api/wanted/import/spotify/callback/'),
    secret('SPOTIFY_TOKEN_CACHE'), field('SPOTIFY_DEFAULT_PLAYLIST', 'url', '', sources[1].url), field('SPOTIFY_DEFAULT_PLAYLIST_NAME', 'str', '', 'Warm-up finds'),
  ],
  youtube: [
    secret('YOUTUBE_API_KEY'), field('YOUTUBE_DEFAULT_PLAYLIST', 'url', ''), field('YOUTUBE_DEFAULT_PLAYLIST_NAME', 'str', ''),
    field('YOUTUBE_COOKIES', 'path', '', '', 'Path to a Netscape-format cookies.txt for yt-dlp.'),
    field('YOUTUBE_COOKIES_FROM_BROWSER', 'str', '', '', 'Optional yt-dlp browser cookie source, e.g. chrome or safari.'),
  ],
  soundcloud: [secret('SC_CLIENT_ID'), secret('SC_CLIENT_SECRET', false), field('SC_DEFAULT_PLAYLIST', 'url', ''), field('SC_DEFAULT_PLAYLIST_NAME', 'str', '')],
  discogs: [secret('DISCOGS_PERSONAL_TOKEN'), field('DISCOGS_USERNAME', 'str', '', 'example-digger')],
  acrcloud: [
    secret('ACRCLOUD_ACCESS_KEY'), secret('ACRCLOUD_ACCESS_SECRET'),
    field('ACRCLOUD_HOST', 'str', 'identify-eu-west-1.acrcloud.com', '', 'Regional host.'), secret('ACRCLOUD_BEARER_TOKEN', true, 'Bearer token for the ACRCloud usage API.'),
  ],
  trackid: [secret('TRACKID_TOKEN', false), secret('TRACKID_CF_CLEARANCE', false, 'Cloudflare clearance cookie. Stale values cause silent zero-results.')],
  acoustid: [secret('ACOUSTID_API_KEY', false, 'Currently unused; reserved for future download verification.')],
  recognize: [
    ['RECOGNIZE_SEGMENT_DURATION', 12, 'Seconds per audio segment for fingerprinting.'], ['RECOGNIZE_SEGMENT_STEP', 10, 'Seconds between segment starts (Shazam-only fallback mode).'],
    ['RECOGNIZE_ACRCLOUD_STEP', 20, 'Seconds between ACRCloud segments.'], ['RECOGNIZE_GAP_THRESHOLD', 20, 'Minimum unidentified gap (s) before Shazam gap fill.'],
    ['RECOGNIZE_GAP_SEGMENT_DURATION', 15], ['RECOGNIZE_GAP_SEGMENT_STEP', 8], ['RECOGNIZE_MAX_GAP_SEGMENTS', 500, 'Cap on Shazam gap-fill segments.'],
    ['RECOGNIZE_PROXIMITY_WINDOW', 120, 'Max gap (s) between segments of the same track to merge them.'],
    ['RECOGNIZE_CONFLICT_WINDOW', 30, 'Window (s) in which only the best of competing matches is kept.'], ['RECOGNIZE_ACR_LOW_SCORE_MIN_SEGMENTS', 3],
  ].map(([key, def, description]) => field(key, 'int', def, '', description)),
  organize: [
    field('ORGANIZE_RENAME_TEMPLATE', 'str', '{artist} - {title}', '', 'Filename template. Placeholders: {artist}, {title}, {label}, {catalog}, {year}.'),
    field('ORGANIZE_CONVERSION_RULES', 'text', 'wav -> aiff\nflac -> aiff\nmp3>=320k -> keep', conversionRules, 'DSL rules, one per line.'),
  ],
  traxdb: [
    field('TRAXDB_START_URL', 'url', '', 'https://blog.example/', 'URL the scraper starts from when looking for new lists.'), secret('PIXELDRAIN_API_KEY'),
    field('TRAXDB_COOKIES', 'str', ''), field('TRAXDB_DOWNLOAD_TARGET', 'str', 'mac', '', 'Where TraxDB files land.'), field('TRAXDB_FETCH_MODE', 'str', 'api', '', 'How to fetch blog links.'),
    secret('BLOGGER_CLIENT_ID'), secret('BLOGGER_CLIENT_SECRET'), secret('BLOGGER_REFRESH_TOKEN', false),
  ],
}
export const schema = {
  categories: Object.keys(SCHEMA),
  schema: Object.fromEntries(Object.entries(SCHEMA).map(([category, fields]) => [category, fields.map(({ value, ...spec }) => spec)])),
}
export const config = Object.fromEntries(Object.entries(SCHEMA).flatMap(([category, fields]) => fields.map(({ key, value, ...spec }) => [key, {
  ...spec, category, value: String(value || spec.default), set: Boolean(value || spec.default), source: value ? 'db' : spec.default ? 'default' : 'unset',
}])))
export const automation = {
  AUTOMATION_ENABLED: true, AUTOMATION_AUTO_SEARCH: true, AUTOMATION_AUTO_DOWNLOAD: false, AUTOMATION_AUTO_ORGANIZE: true,
  AUTOMATION_CONFIDENCE_THRESHOLD: 85, AUTOMATION_POLL_INTERVAL_MINUTES: 30,
}

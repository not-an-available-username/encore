import 'dotenv/config'
import express, { type Request, type Response } from 'express'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import type { ApiError, LyricsLookupResponse, LyricsRecord, Song } from '../shared/types.ts'
import { RateLimiter, TTLCache } from './cache.ts'
import { VideoLookupError, videoInfo } from './youtube.ts'
import { findLyrics, getLyricsById, searchLyrics } from './lyrics.ts'

const app = express()
app.disable('x-powered-by')
app.set('trust proxy', 'loopback')

const HOUR = 3600_000
const videoCache = new TTLCache<Song>(24 * HOUR, 5000)
const lyricsCache = new TTLCache<LyricsLookupResponse>(24 * HOUR, 2000)
const lyricsSearchCache = new TTLCache<LyricsRecord[]>(6 * HOUR)
const videoLimiter = new RateLimiter(120, 60_000)
const lyricsLimiter = new RateLimiter(60, 60_000)

const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/

function fail(res: Response, status: number, body: ApiError) {
  res.status(status).json(body)
}

function clientKey(req: Request) {
  return req.ip ?? 'unknown'
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true })
})

/** Metadata for a pasted YouTube link. */
app.get('/api/video/:id', async (req, res) => {
  const id = req.params.id
  if (!VIDEO_ID.test(id)) return fail(res, 400, { error: 'That isn’t a valid YouTube video link.', code: 'BAD_REQUEST' })
  const cached = videoCache.get(id)
  if (cached) return res.json(cached)
  if (!videoLimiter.allow(clientKey(req))) {
    return fail(res, 429, { error: 'Too many links at once. Wait a moment.', code: 'RATE_LIMIT' })
  }
  try {
    const info = await videoInfo(id)
    videoCache.set(id, info)
    res.json(info)
  } catch (err) {
    if (err instanceof VideoLookupError) return fail(res, err.status, { error: err.message, code: err.code })
    console.error(err)
    fail(res, 502, { error: 'Couldn’t reach YouTube. Try again.', code: 'UPSTREAM' })
  }
})

/** Best lyrics match for a video title (+ optional duration). */
app.get('/api/lyrics', async (req, res) => {
  const title = String(req.query.title ?? '').trim().slice(0, 300)
  const channel = String(req.query.channel ?? '').trim().slice(0, 200)
  const artist = String(req.query.artist ?? '').trim().slice(0, 200)
  const track = String(req.query.track ?? '').trim().slice(0, 200)
  const duration = Number(req.query.duration) || undefined
  if (!title && !track) return fail(res, 400, { error: 'Missing title', code: 'BAD_REQUEST' })
  const key = JSON.stringify([title, channel, artist, track, duration && Math.round(duration)])
  const cached = lyricsCache.get(key)
  if (cached) return res.json(cached)
  if (!lyricsLimiter.allow(clientKey(req))) {
    return fail(res, 429, { error: 'Too many lyrics lookups. Wait a moment.', code: 'RATE_LIMIT' })
  }
  try {
    const result = await findLyrics({
      title: title || track,
      channel: channel || undefined,
      duration,
      artist: artist || undefined,
      track: track || undefined,
    })
    lyricsCache.set(key, result)
    res.json(result satisfies LyricsLookupResponse)
  } catch (err) {
    console.error(err)
    fail(res, 502, { error: 'The lyrics service is unavailable right now.', code: 'UPSTREAM' })
  }
})

/** Manual lyrics search, for when the automatic match is wrong. */
app.get('/api/lyrics/search', async (req, res) => {
  const q = String(req.query.q ?? '').trim().slice(0, 200)
  if (!q) return fail(res, 400, { error: 'Missing query', code: 'BAD_REQUEST' })
  const cached = lyricsSearchCache.get(q.toLowerCase())
  if (cached) return res.json({ items: cached })
  if (!lyricsLimiter.allow(clientKey(req))) {
    return fail(res, 429, { error: 'Too many lyrics lookups. Wait a moment.', code: 'RATE_LIMIT' })
  }
  try {
    const items = await searchLyrics(q)
    lyricsSearchCache.set(q.toLowerCase(), items)
    res.json({ items })
  } catch (err) {
    console.error(err)
    fail(res, 502, { error: 'The lyrics service is unavailable right now.', code: 'UPSTREAM' })
  }
})

app.get('/api/lyrics/:id', async (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id <= 0) return fail(res, 400, { error: 'Invalid id', code: 'BAD_REQUEST' })
  try {
    const record = await getLyricsById(id)
    if (!record) return fail(res, 404, { error: 'Lyrics not found', code: 'NOT_FOUND' })
    res.json(record)
  } catch (err) {
    console.error(err)
    fail(res, 502, { error: 'The lyrics service is unavailable right now.', code: 'UPSTREAM' })
  }
})

app.use('/api', (_req, res) => fail(res, 404, { error: 'Not found', code: 'NOT_FOUND' }))

// In production, serve the built web app from the same origin.
if (process.env.NODE_ENV === 'production') {
  const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist')
  app.use(express.static(dist, { index: false, maxAge: '7d' }))
  app.get(/.*/, (_req, res) => res.sendFile(path.join(dist, 'index.html')))
}

const port = Number(process.env.API_PORT ?? 8787)
app.listen(port, () => {
  console.log(`Encore API listening on http://localhost:${port}`)
})

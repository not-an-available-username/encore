import { useCallback, useEffect, useRef, useState } from 'react'
import { loadYouTubeApi } from '../lib/youtubeIframe.ts'

export type PlayerError = 'not-embeddable' | 'not-found' | 'playback' | 'load-failed'

export interface PlayerStatus {
  ready: boolean
  /** YT.PlayerState, or -2 before the first video is loaded */
  state: number
  playing: boolean
  duration: number
  volume: number
  muted: boolean
  rate: number
  rates: number[]
  error: PlayerError | null
  /** Browser blocked autoplay: the user has to press play once */
  needsGesture: boolean
}

const INITIAL: PlayerStatus = {
  ready: false,
  state: -2,
  playing: false,
  duration: 0,
  volume: 100,
  muted: false,
  rate: 1,
  rates: [0.75, 1, 1.25],
  error: null,
  needsGesture: false,
}

function mapError(code: number): PlayerError {
  if (code === 101 || code === 150 || code === 153) return 'not-embeddable'
  if (code === 100 || code === 2) return 'not-found'
  return 'playback'
}

/**
 * Wraps the official YouTube IFrame Player API.
 *
 * `getTime()` is a smoothed playback clock: YouTube only reports the
 * current time a few times per second, so between reports we extrapolate
 * from the last report using wall-clock time and the playback rate. The
 * clock re-anchors on every new report, pause, seek and rate change, so it
 * never drifts for long.
 */
export function useYouTubePlayer(videoId: string | null, opts: { onEnded?: () => void } = {}) {
  const hostRef = useRef<HTMLDivElement | null>(null)
  const playerRef = useRef<YT.Player | null>(null)
  const [status, setStatus] = useState<PlayerStatus>(INITIAL)
  const onEndedRef = useRef(opts.onEnded)
  onEndedRef.current = opts.onEnded

  const clock = useRef({ raw: -1, anchor: 0, at: 0, playing: false, rate: 1 })

  const patch = useCallback((p: Partial<PlayerStatus>) => setStatus((s) => ({ ...s, ...p })), [])

  const syncMeta = useCallback(() => {
    const p = playerRef.current
    if (!p?.getDuration) return
    patch({
      duration: p.getDuration() || 0,
      volume: p.getVolume?.() ?? 100,
      muted: p.isMuted?.() ?? false,
      rate: p.getPlaybackRate?.() ?? 1,
      rates: p.getAvailablePlaybackRates?.()?.length ? p.getAvailablePlaybackRates() : INITIAL.rates,
    })
  }, [patch])

  const getTime = useCallback((): number => {
    const p = playerRef.current
    const c = clock.current
    if (!p?.getCurrentTime) return 0
    const raw = p.getCurrentTime() || 0
    const now = performance.now()
    if (raw !== c.raw) {
      c.raw = raw
      c.anchor = raw
      c.at = now
    }
    if (!c.playing) return c.anchor
    // Extrapolate, but never run more than ~0.4 s ahead of the last
    // report (protects against buffering stalls).
    const ahead = Math.min(((now - c.at) / 1000) * c.rate, 0.4 * c.rate)
    return c.anchor + ahead
  }, [])

  // Create the player once.
  useEffect(() => {
    let cancelled = false
    let gestureTimer: number | undefined
    const host = hostRef.current
    if (!host) return
    const mount = document.createElement('div')
    host.appendChild(mount)
    setStatus(INITIAL)

    loadYouTubeApi()
      .then((YTApi) => {
        if (cancelled) return
        playerRef.current = new YTApi.Player(mount, {
          width: '100%',
          height: '100%',
          host: 'https://www.youtube-nocookie.com',
          playerVars: {
            autoplay: 1,
            controls: 0,
            disablekb: 1,
            fs: 0,
            playsinline: 1,
            rel: 0,
            iv_load_policy: 3,
            origin: window.location.origin,
          },
          events: {
            onReady: () => {
              if (cancelled) return
              patch({ ready: true })
              syncMeta()
            },
            onStateChange: (e) => {
              const c = clock.current
              const p = playerRef.current
              const raw = p?.getCurrentTime?.() ?? 0
              c.raw = raw
              c.anchor = raw
              c.at = performance.now()
              c.playing = e.data === YTApi.PlayerState.PLAYING
              c.rate = p?.getPlaybackRate?.() ?? 1
              const changes: Partial<PlayerStatus> = { state: e.data, playing: c.playing }
              if (e.data === YTApi.PlayerState.PLAYING || e.data === YTApi.PlayerState.BUFFERING) {
                changes.needsGesture = false
                changes.error = null
                window.clearTimeout(gestureTimer)
              }
              if (e.data === YTApi.PlayerState.UNSTARTED || e.data === YTApi.PlayerState.CUED) {
                window.clearTimeout(gestureTimer)
                gestureTimer = window.setTimeout(() => {
                  const st = playerRef.current?.getPlayerState?.()
                  if (st === YTApi.PlayerState.UNSTARTED || st === YTApi.PlayerState.CUED) patch({ needsGesture: true })
                }, 2500)
              }
              patch(changes)
              syncMeta()
              if (e.data === YTApi.PlayerState.ENDED) onEndedRef.current?.()
            },
            onPlaybackRateChange: (e) => {
              const c = clock.current
              c.anchor = playerRef.current?.getCurrentTime?.() ?? c.anchor
              c.at = performance.now()
              c.rate = e.data
              patch({ rate: e.data })
            },
            onError: (e) => {
              window.clearTimeout(gestureTimer)
              patch({ error: mapError(e.data as number), playing: false, needsGesture: false })
            },
          },
        })
      })
      .catch(() => !cancelled && patch({ error: 'load-failed' }))

    // Clicking the iframe moves keyboard focus into it, which would
    // swallow our keyboard shortcuts. Hand focus back to the page.
    const onBlur = () =>
      window.setTimeout(() => {
        const el = document.activeElement
        if (el instanceof HTMLIFrameElement && host.contains(el)) el.blur()
      }, 0)
    window.addEventListener('blur', onBlur)

    return () => {
      cancelled = true
      window.clearTimeout(gestureTimer)
      window.removeEventListener('blur', onBlur)
      playerRef.current?.destroy?.()
      playerRef.current = null
      host.innerHTML = ''
      setStatus(INITIAL)
    }
  }, [patch, syncMeta])

  // Load a new video whenever the id changes (reusing the same player).
  useEffect(() => {
    const p = playerRef.current
    if (!videoId || !status.ready || typeof p?.loadVideoById !== 'function') return
    const current = (p.getVideoData?.() as { video_id?: string } | undefined)?.video_id
    clock.current = { raw: -1, anchor: 0, at: performance.now(), playing: false, rate: clock.current.rate }
    patch({ error: null, needsGesture: false, duration: 0, playing: false })
    if (current !== videoId) p.loadVideoById(videoId)
    else p.playVideo()
  }, [videoId, status.ready, patch])

  const controls = {
    play: () => playerRef.current?.playVideo(),
    pause: () => playerRef.current?.pauseVideo(),
    toggle: () => {
      const p = playerRef.current
      if (!p) return
      if (clock.current.playing) p.pauseVideo()
      else p.playVideo()
    },
    seek: (seconds: number) => {
      const p = playerRef.current
      if (!p) return
      const dur = p.getDuration?.() || Infinity
      const t = Math.max(0, Math.min(seconds, dur - 0.5))
      p.seekTo(t, true)
      const c = clock.current
      c.anchor = t
      c.at = performance.now()
      c.raw = p.getCurrentTime?.() ?? c.raw
    },
    seekBy: (delta: number) => controls.seek(getTime() + delta),
    setVolume: (v: number) => {
      const p = playerRef.current
      if (!p) return
      const vol = Math.max(0, Math.min(100, Math.round(v)))
      p.setVolume(vol)
      if (vol > 0 && p.isMuted()) p.unMute()
      setStatus((s) => ({ ...s, volume: vol, muted: vol > 0 ? false : s.muted }))
    },
    toggleMute: () => {
      const p = playerRef.current
      if (!p) return
      const wasMuted = p.isMuted()
      if (wasMuted) {
        p.unMute()
        if (p.getVolume() === 0) p.setVolume(50)
      } else p.mute()
      patch({ muted: !wasMuted, volume: p.getVolume() || (wasMuted ? 50 : 0) })
    },
    setRate: (r: number) => playerRef.current?.setPlaybackRate(r),
  }

  return { hostRef, status, getTime, controls }
}

export type PlayerControls = ReturnType<typeof useYouTubePlayer>['controls']

export function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) sec = 0
  const s = Math.floor(sec)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const ss = String(s % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`
}

export function formatOffset(sec: number): string {
  if (Math.abs(sec) < 0.05) return '0.0s'
  return `${sec > 0 ? '+' : '−'}${Math.abs(sec).toFixed(1)}s`
}

const ID_IN_URL =
  /(?:youtube\.com\/(?:watch\?(?:[^\s#]*?&)?v=|embed\/|shorts\/|live\/|v\/)|youtu\.be\/|music\.youtube\.com\/watch\?(?:[^\s#]*?&)?v=)([A-Za-z0-9_-]{11})/g

/** Every YouTube video id found in a blob of pasted text, in order, without duplicates. */
export function extractYouTubeIds(text: string): string[] {
  const ids: string[] = []
  for (const m of text.matchAll(ID_IN_URL)) if (!ids.includes(m[1])) ids.push(m[1])
  return ids
}

/** True when the text holds a YouTube playlist link without any video id. */
export function hasPlaylistOnlyLink(text: string): boolean {
  return /youtube\.com\/playlist\?list=/.test(text)
}

export function formatTotal(sec: number): string {
  if (!sec) return ''
  const m = Math.round(sec / 60)
  if (m < 60) return `${m} min`
  return `${Math.floor(m / 60)} hr ${m % 60} min`
}

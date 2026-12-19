import type {
  ApiError,
  LyricsLookupResponse,
  LyricsRecord,
  LyricsSearchResponse,
  Song,
} from '../../shared/types.ts'

export class ApiRequestError extends Error {
  constructor(
    message: string,
    public status: number,
    public code?: ApiError['code'],
  ) {
    super(message)
  }
}

async function get<T>(url: string, signal?: AbortSignal): Promise<T> {
  let res: Response
  try {
    res = await fetch(url, { signal })
  } catch (err) {
    if ((err as Error).name === 'AbortError') throw err
    throw new ApiRequestError('Could not reach the server. Check your connection.', 0)
  }
  if (!res.ok) {
    let body: Partial<ApiError> = {}
    try {
      body = await res.json()
    } catch {
      /* not JSON */
    }
    throw new ApiRequestError(body.error ?? `Request failed (${res.status})`, res.status, body.code)
  }
  return res.json() as Promise<T>
}

export const api = {
  video: (id: string, signal?: AbortSignal) => get<Song>(`/api/video/${encodeURIComponent(id)}`, signal),
  lyrics: (
    p: { title: string; channel?: string; duration?: number; artist?: string; track?: string },
    signal?: AbortSignal,
  ) => {
    const qs = new URLSearchParams()
    for (const [k, v] of Object.entries(p)) if (v !== undefined && v !== '') qs.set(k, String(v))
    return get<LyricsLookupResponse>(`/api/lyrics?${qs}`, signal)
  },
  lyricsById: (id: number, signal?: AbortSignal) => get<LyricsRecord>(`/api/lyrics/${id}`, signal),
  lyricsSearch: (q: string, signal?: AbortSignal) =>
    get<LyricsSearchResponse>(`/api/lyrics/search?q=${encodeURIComponent(q)}`, signal),
}

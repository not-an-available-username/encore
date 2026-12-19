/** Loads the official YouTube IFrame Player API exactly once. */
let loading: Promise<typeof YT> | null = null

export function loadYouTubeApi(): Promise<typeof YT> {
  if (window.YT?.Player) return Promise.resolve(window.YT)
  if (loading) return loading
  loading = new Promise((resolve, reject) => {
    const prev = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => {
      prev?.()
      resolve(window.YT)
    }
    const script = document.createElement('script')
    script.src = 'https://www.youtube.com/iframe_api'
    script.async = true
    script.onerror = () => {
      loading = null
      reject(new Error('Could not load the YouTube player. Check your connection or ad blocker.'))
    }
    document.head.appendChild(script)
  })
  return loading
}

declare global {
  interface Window {
    onYouTubeIframeAPIReady?: () => void
  }
}

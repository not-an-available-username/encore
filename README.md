# Encore ♡ — free online karaoke

Paste YouTube links, collect them into playlists, and sing along with lyrics that scroll in time with the music.

- **Music** plays in the official YouTube IFrame player. Nothing is downloaded or re-streamed.
- **Songs** are added by pasting YouTube links (one or many at once: `youtube.com/watch?v=…`, `youtu.be/…`, Shorts, `music.youtube.com`). Titles and thumbnails come from YouTube's public oEmbed endpoint. **No API key or account is needed.**
- **Lyrics** come from [LRCLIB](https://lrclib.net), a free, open, community-run database of time-synced lyrics.
- **Playlists, liked songs, queue, history and timing tweaks** are stored in the browser (`localStorage`).
- **Look:** a Spotify-style layout with a kawaii pink & white theme and a pink & black dark mode (toggle in the sidebar, the top bar on phones, or the player's settings).

## Quick start

```bash
npm install
npm run dev                 # web on http://localhost:5173, API on :8787
```

Production:

```bash
npm run build
npm start                   # serves the built app and the API from one port (API_PORT, default 8787)
```

Node 18.17 or newer is required. The only optional setting is `API_PORT` in `.env` (see `.env.example`).

## Using it

1. **Home:** paste links into the box (paste a whole list at once). Each link is looked up and shown; remove any you don't want. Then choose **Sing all**, **Add to queue** or **Save to playlist**.
2. **Playlists:** create them from the sidebar **+**, the home page, or *Save to playlist → New playlist*. On a playlist page you can click the name to rename it, paste more links at the bottom, drag rows to reorder, shuffle-play, or remove songs from the **⋯** menu.
3. **Playing a list** works like a music app: the song you pick plays, and the rest of the list becomes the queue.
4. **Liked songs** (♡ on any row) and **Recently sung** appear in the library.

Durations show up after a song has been played once, because the keyless lookup doesn't include them and the player reports them.

## How lyrics sync works

1. **Matching.** The server cleans up the video title, removing things like "(Official Video)", "[Lyrics]", "| 4K" and "feat. …", and splits it into artist and track. It then asks LRCLIB for an exact match, which includes the duration. If that fails, it runs fuzzy searches, including swapped artist and track for "Song – Artist" karaoke titles. Candidates are scored on name similarity, whether they have timestamps, and how close their length is to the video's. A weak match is rejected rather than shown.
2. **Timing.** LRC timestamps are parsed (line level, plus enhanced word-level `<mm:ss.xx>` tags and `[offset:]` when present). The YouTube player only reports its position a few times a second, so a smoothed clock extrapolates between reports. It re-anchors on every report, pause, seek and speed change, so pausing, seeking and resuming stay in sync.
3. **Display.** The current line is centered and highlighted. Upcoming lines sit below it and earlier lines fade. Dots count down intros and instrumental breaks. Click any line to jump there.
4. **Manual adjustment.** Use the −0.5s / +0.5s buttons, or `[` and `]`. This helps with music videos that have an extra intro. The offset is saved for each video.
5. **Wrong or missing lyrics.** Open *Settings → Wrong lyrics? Choose others* and search LRCLIB yourself. Your choice is saved for that video.
6. **Lyrics without timestamps.** The app clearly marks them as **Not synchronized** and never auto-scrolls them. You can **Tap to sync**: play the song and tap (or press Enter) at the start of each line. Your timing is saved in the browser and labelled "your timing".

**Why there's no automatic audio alignment.** Aligning plain lyrics automatically would need the raw audio. The YouTube player is a cross-origin iframe, so its audio can't be read, and extracting it would break YouTube's terms. So when a song has no timestamps, the app says so and offers the tap-to-sync tool instead.

## Keyboard shortcuts (player)

| Key            | Action                       |
| -------------- | ---------------------------- |
| Space / K      | Play / pause                 |
| ← / →          | Seek 5 s (Shift: 10 s)       |
| ↑ / ↓          | Volume                       |
| M              | Mute                         |
| F / Esc        | Full screen / exit           |
| N              | Next song in queue           |
| [ / ]          | Lyrics timing −/+ 0.5 s      |
| V              | Large / mini video           |

## Limitations and fallbacks

- **Videos that can't be embedded** are flagged as soon as you paste them (oEmbed refuses them). If one still fails, for example because of a region block, the player says so and offers *Find another version on YouTube* or *Skip to next*.
- **YouTube playlist links** (`/playlist?list=…`) can't be imported without an API key. Paste the individual video links instead.
- **Autoplay blocked by the browser:** a "Tap to start" button appears.
- **Hiding the video:** YouTube's player policies require the player to stay visible and at least 200×200 px. So "hide" means a **mini player** in the corner (356×200).
- **Volume on iOS** is controlled by the hardware buttons. Safari ignores `setVolume`.
- **Lyrics coverage** depends on LRCLIB. When nothing matches, the app says so plainly and never makes lyrics up.

## Project layout

```
server/            Express API
  index.ts         routes, caching, rate limiting, static hosting in production
  youtube.ts       keyless video lookup via oEmbed
  lyrics.ts        LRCLIB lookup and match scoring
shared/            code shared by server and client (types, title parsing)
src/
  pages/           Home, Playlist, Liked/Recent (CollectionPage), Queue, Library, Player
  components/      AppShell (sidebar + tabs), PasteLinks, TrackList, PlaylistCover, Menu, …
  components/player/  SyncedLyrics, PlainLyrics, TapSync, ControlsBar, SettingsDrawer, LyricsPicker
  hooks/           useYouTubePlayer (IFrame API + smoothed clock), useLyrics, useResolveLinks, useTheme, …
  lib/lrc.ts       LRC parser
  three/           the 3D toy line: models, materials, studio lighting, the live hero scene
  store.ts         zustand store persisted to localStorage (playlists, queue, likes, settings)
  index.css        theme tokens + the "toy" design system (tray, key, screen, lcd, well, seg, …)
public/assets/3d/  pre-rendered 3D objects (WebP), generated from src/three/models.tsx
```

## Look & 3D

The visual style is a pastel collectible music-gadget toy line. One set of
procedural 3D models (`src/three/models.tsx`) and materials
(`src/three/materials.ts`) is used in two ways:

- **Live:** the home page hero is a real-time Three.js scene (React Three Fiber).
  The chibi MP3 player floats, follows the cursor, and its click wheel and centre
  button press in and drive the little screen. It's lazy-loaded; a still render
  of the same scene shows instantly and cross-fades in. Without WebGL the still
  stays. With *reduce motion* on, the scene doesn't animate.
- **Pre-rendered:** the accessories (heart, cassette, CD, headphones, mic,
  speaker, star, notes, logo) are rendered once to transparent WebP and used as
  ordinary images across the app.

To change a model and re-render the images: run `npm run dev`, open
http://localhost:5173/assets-studio.html and click **Render all**. The files are
written to `public/assets/3d/` (the save endpoint exists only on the dev server).

## API

| Endpoint                                       | Description                                   |
| ---------------------------------------------- | --------------------------------------------- |
| `GET /api/video/:id`                           | Title, channel and thumbnail for a video (oEmbed) |
| `GET /api/lyrics?title=&channel=&duration=`    | Best LRCLIB match for a video                 |
| `GET /api/lyrics/search?q=`                    | Manual LRCLIB search                          |
| `GET /api/lyrics/:id`                          | A specific LRCLIB record                      |

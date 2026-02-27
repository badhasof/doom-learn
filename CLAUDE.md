# Doom Learn

Replace doom scrolling with doom learning. Users paste YouTube video URLs (long-form educational content, 5+ minutes) and the app chops them into short scrollable segments (30s-2min) presented in a YouTube Shorts-style vertical feed.

## Stack

- **Framework**: Next.js 16.1.6 (App Router)
- **React**: 19.2.3
- **Styling**: Tailwind CSS v4 (inline theme via `@theme inline` in globals.css)
- **Language**: TypeScript 5 (strict mode)
- **Package manager**: Bun (`bun.lock`)
- **External API**: YouTube IFrame Player API (client-side, no API key), YouTube oEmbed (proxied through `/api/oembed`)
- **Persistence**: localStorage (no database)
- **Path alias**: `@/*` maps to project root

## Architecture

### Data Flow
```
User pastes URLs → parseVideoUrls() → fetch /api/oembed per URL
→ addVideos() to queue → generateFeed() creates round-robin segments
→ Feed renders scroll-snap cards → IntersectionObserver detects active card
→ VideoSegment mounts YT player → plays for segmentDuration seconds
→ onSegmentEnd saves position → auto-scroll to next segment
→ State throttle-saved to localStorage every 2s
```

### Key Design Decisions

- **Time updates are LOCAL during playback**. Only saved to queue state on segment end or scroll-away. This prevents re-render loops (updating queue state → feed regeneration → player remount → restart loop).
- **Feed segments use stable keys** (`segmentIndex`) — never derived from `startTime` which changes during playback.
- **Feed generation is decoupled from state changes**. The `useEffect` that generates feed watches `videoIds` string (video add/remove), not the `generateFeed` callback reference.
- **Lazy segment generation** — segments computed on-demand via round-robin, not pre-computed. Don't need video duration upfront.
- **Letterbox layout** — 16:9 video centered in portrait frame with blurred thumbnail background. Educational content often has on-screen text; cropping would hide it.
- **Videos play unmuted by default** — this is a learning app, audio matters.
- **Desktop layout** — portrait phone-width column (~420px) centered on screen, engagement sidebar floats outside to the right (matches YouTube Shorts desktop).

## File Structure

```
app/
├── page.tsx                     # Main page — feed or empty state, wires everything
├── layout.tsx                   # Root layout, metadata, viewport config
├── globals.css                  # Tailwind imports, scroll-snap, animations
├── api/oembed/route.ts          # Server-side proxy for YouTube oEmbed (avoids CORS)
├── components/
│   ├── Feed.tsx                 # Vertical scroll-snap container + IntersectionObserver
│   ├── VideoSegment.tsx         # Full-viewport segment card with YT player + sidebar
│   ├── SegmentOverlay.tsx       # Custom controls, progress bars, video info overlay
│   └── AddVideosSheet.tsx       # Bottom sheet for pasting YouTube URLs
├── hooks/
│   ├── useYouTubePlayer.ts      # YouTube IFrame API wrapper (global script loader + per-instance)
│   └── useVideoQueue.ts         # Central state: queue, feed generation, localStorage persistence
└── lib/
    ├── types.ts                 # QueuedVideo, AppState, FeedSegment, OEmbedResponse
    ├── youtube.ts               # extractVideoId(), parseVideoUrls(), getThumbnailUrl()
    ├── youtube-types.d.ts       # TypeScript declarations for YT.Player, YT.PlayerState
    └── storage.ts               # loadState(), saveState(), clearState() via localStorage
```

## Critical Patterns to Preserve

1. **Never call `queue.updateVideoTime()` from the 250ms time polling loop.** Time updates during playback must stay local in `VideoSegment` state + ref. Only propagate to queue on segment end. Breaking this causes the restart loop bug.

2. **Feed generation effect depends on `videoIds` string, not `queue.generateFeed`.** The `generateFeed` function is accessed via ref (`generateFeedRef.current`) to avoid stale closures without triggering re-runs.

3. **`ActivePlayer` is a separate component** from `VideoSegment` to work around React's "no conditional hooks" rule. The `useYouTubePlayer` hook always runs inside `ActivePlayer`, which is conditionally rendered.

4. **YouTube IFrame API script loads once globally** via module-level singleton in `useYouTubePlayer.ts`. Multiple player instances share the same loaded API.

## Commands

```bash
bun dev          # Start dev server (port 3000)
bun run build    # Production build
bun run lint     # ESLint
```

## Future Enhancements

- AI-powered natural breakpoints using video transcript analysis (cut at natural pauses instead of fixed duration)
- Configurable segment duration (30s-120s slider)
- Cross-device sync (database instead of localStorage)
- Notes/bookmarks per segment
- Video queue management UI (reorder, remove, mark watched)
- Random vs sequential ordering toggle

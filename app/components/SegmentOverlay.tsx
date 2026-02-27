"use client";

import type { QueuedVideo } from "@/app/lib/types";

interface SegmentOverlayProps {
  video: QueuedVideo;
  segmentStartTime: number;
  segmentEndTime: number | null;
  currentTime: number;
  isPlaying: boolean;
  isMuted: boolean;
  onPlayPause: () => void;
  onToggleMute: () => void;
  onAddMore: () => void;
  segmentDuration: number;
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function SegmentOverlay({
  video,
  segmentStartTime,
  segmentEndTime,
  currentTime,
  isPlaying,
  isMuted,
  onPlayPause,
  onToggleMute,
  onAddMore,
  segmentDuration,
}: SegmentOverlayProps) {
  const elapsed = Math.max(0, currentTime - segmentStartTime);
  const duration = segmentEndTime
    ? segmentEndTime - segmentStartTime
    : segmentDuration;
  const progress = Math.min(elapsed / duration, 1);

  const overallProgress =
    video.duration && video.duration > 0
      ? Math.min(currentTime / video.duration, 1)
      : null;

  return (
    <div className="absolute inset-0 z-20 flex flex-col pointer-events-none">
      {/* ── TOP CONTROLS BAR ── */}
      <div className="flex items-center justify-between px-4 pt-3 pb-2">
        <div className="flex items-center gap-5 pointer-events-auto">
          {/* Play/Pause */}
          <button onClick={onPlayPause} className="opacity-90">
            {isPlaying ? (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="white">
                <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
              </svg>
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="white">
                <path d="M8 5v14l11-7z" />
              </svg>
            )}
          </button>
          {/* Volume */}
          <button onClick={onToggleMute} className="opacity-90">
            {isMuted ? (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="white">
                <path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z" />
              </svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="white">
                <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02z" />
                <path
                  d="M18.5 12c0 2.57-1.48 4.78-3.62 5.85l.75 1.52C18.31 18.09 20.5 15.32 20.5 12s-2.19-6.09-4.87-7.37l-.75 1.52C17.02 7.22 18.5 9.43 18.5 12z"
                  fillOpacity="0.6"
                />
              </svg>
            )}
          </button>
        </div>
        <div className="flex items-center gap-5 pointer-events-auto">
          {/* Segment time */}
          <span className="text-white/70 text-[11px] tabular-nums font-medium">
            {formatTime(elapsed)} / {formatTime(duration)}
          </span>
          {/* More options */}
          <button onClick={onAddMore}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="white" opacity={0.9}>
              <circle cx="12" cy="5" r="1.8" />
              <circle cx="12" cy="12" r="1.8" />
              <circle cx="12" cy="19" r="1.8" />
            </svg>
          </button>
        </div>
      </div>

      {/* ── MIDDLE: tap target ── */}
      <div
        className="flex-1 flex items-center justify-center pointer-events-auto cursor-pointer"
        onClick={onPlayPause}
      >
        {!isPlaying && (
          <div className="w-16 h-16 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center animate-fadeIn">
            <svg
              width="32"
              height="32"
              viewBox="0 0 24 24"
              fill="white"
              className="ml-1"
            >
              <path d="M8 5v14l11-7z" />
            </svg>
          </div>
        )}
      </div>

      {/* ── BOTTOM: video info + progress ── */}
      <div className="px-4 pb-3 bg-gradient-to-t from-black/70 via-black/30 to-transparent pt-16">
        {/* Overall video progress */}
        {overallProgress !== null && (
          <div className="flex items-center gap-2 mb-2.5">
            <div className="flex-1 h-[3px] bg-white/15 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-400/80 rounded-full transition-all duration-500"
                style={{ width: `${overallProgress * 100}%` }}
              />
            </div>
            <span className="text-emerald-400/80 text-[10px] tabular-nums font-medium">
              {Math.round(overallProgress * 100)}%
            </span>
          </div>
        )}

        {/* Channel + title */}
        <div className="flex items-center gap-2.5 mb-2">
          <div className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center flex-shrink-0">
            <span className="text-white text-xs font-bold">
              {video.channelName.charAt(0).toUpperCase()}
            </span>
          </div>
          <span className="text-white text-[13px] font-semibold truncate">
            {video.channelName}
          </span>
        </div>
        <p className="text-white/80 text-[13px] leading-snug line-clamp-2 mb-3">
          {video.title}
        </p>
      </div>

      {/* ── PROGRESS BAR (YouTube-style, very bottom) ── */}
      <div className="h-[3px] bg-white/15 w-full">
        <div
          className="h-full bg-red-500 transition-[width] duration-200"
          style={{ width: `${progress * 100}%` }}
        />
      </div>
    </div>
  );
}

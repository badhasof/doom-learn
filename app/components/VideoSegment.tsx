"use client";

import { useState, useEffect, useCallback, useId, useRef } from "react";
import type { FeedSegment } from "@/app/lib/types";
import { getThumbnailUrl } from "@/app/lib/youtube";
import { useYouTubePlayer } from "@/app/hooks/useYouTubePlayer";
import { SegmentOverlay } from "./SegmentOverlay";

interface VideoSegmentProps {
  segment: FeedSegment;
  isActive: boolean;
  segmentDuration: number;
  onSegmentEnd: (lastTime: number) => void;
  onVideoDuration: (videoId: string, duration: number) => void;
  onVideoComplete: (videoId: string) => void;
  onAddMore: () => void;
}

export function VideoSegment({
  segment,
  isActive,
  segmentDuration,
  onSegmentEnd,
  onVideoDuration,
  onVideoComplete,
  onAddMore,
}: VideoSegmentProps) {
  const uniqueId = useId().replace(/:/g, "");
  const containerId = `yt-player-${uniqueId}`;
  const [currentTime, setCurrentTime] = useState(segment.startTime);
  const [showPlayer, setShowPlayer] = useState(false);
  const lastTimeRef = useRef(segment.startTime);

  useEffect(() => {
    if (isActive) {
      const t = setTimeout(() => setShowPlayer(true), 150);
      return () => clearTimeout(t);
    } else {
      setShowPlayer(false);
    }
  }, [isActive]);

  const handleTimeUpdate = useCallback((time: number) => {
    setCurrentTime(time);
    lastTimeRef.current = time;
  }, []);

  const handleSegmentEnd = useCallback(() => {
    const endedAt = lastTimeRef.current;
    if (
      segment.video.duration !== null &&
      endedAt >= segment.video.duration - 1
    ) {
      onVideoComplete(segment.video.id);
    }
    onSegmentEnd(endedAt);
  }, [segment.video.id, segment.video.duration, onSegmentEnd, onVideoComplete]);

  const handleReady = useCallback(
    (duration: number) => {
      onVideoDuration(segment.video.id, duration);
    },
    [onVideoDuration, segment.video.id],
  );

  const thumbnailUrl = getThumbnailUrl(segment.video.id);

  return (
    <div className="segment-card h-dvh w-full bg-black flex items-center justify-center">
      {/* Centered Shorts layout: portrait frame + sidebar */}
      <div className="relative flex items-end h-full py-2 gap-3">

        {/* ── PORTRAIT VIDEO FRAME ── */}
        <div className="relative h-full w-[min(100vw-64px,420px)] sm:w-[420px] rounded-xl overflow-hidden flex-shrink-0">
          {/* Blurred thumbnail background (fills the portrait frame) */}
          <div
            className="absolute inset-0 bg-cover bg-center blur-2xl scale-125 opacity-50"
            style={{ backgroundImage: `url(${thumbnailUrl})` }}
          />
          <div className="absolute inset-0 bg-black/30" />

          {/* Video player — scaled to cover the portrait frame */}
          <div className="absolute inset-0 flex items-center justify-center overflow-hidden">
            <div className="relative w-full aspect-video">
              {showPlayer && isActive ? (
                <ActivePlayer
                  containerId={containerId}
                  segment={segment}
                  segmentDuration={segmentDuration}
                  currentTime={currentTime}
                  onTimeUpdate={handleTimeUpdate}
                  onSegmentEnd={handleSegmentEnd}
                  onReady={handleReady}
                  onAddMore={onAddMore}
                />
              ) : (
                <div className="w-full h-full relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={thumbnailUrl}
                    alt={segment.video.title}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                    <div className="w-16 h-16 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center">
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
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── RIGHT ENGAGEMENT SIDEBAR (outside the portrait frame) ── */}
        <div className="flex flex-col items-center justify-end pb-6 gap-5 flex-shrink-0">
          <SideButton
            icon={
              <svg width="24" height="24" viewBox="0 0 24 24" fill="white">
                <path d="M1 21h4V9H1v12zm22-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2z" />
              </svg>
            }
            label="Like"
          />
          <SideButton
            icon={
              <svg width="24" height="24" viewBox="0 0 24 24" fill="white">
                <path d="M15 3H6c-.83 0-1.54.5-1.84 1.22l-3.02 7.05c-.09.23-.14.47-.14.73v2c0 1.1.9 2 2 2h6.31l-.95 4.57-.03.32c0 .41.17.79.44 1.06L9.83 23l6.59-6.59c.36-.36.58-.86.58-1.41V5c0-1.1-.9-2-2-2zm4 0v12h4V3h-4z" />
              </svg>
            }
            label="Dislike"
          />
          <SideButton
            icon={
              <svg width="24" height="24" viewBox="0 0 24 24" fill="white">
                <path d="M21.99 4c0-1.1-.89-2-1.99-2H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h14l4 4-.01-18z" />
              </svg>
            }
            label="Notes"
          />
          <SideButton
            icon={
              <svg width="24" height="24" viewBox="0 0 24 24" fill="white">
                <path d="M14 9V3L22 12l-8 9v-6c-6 0-10 2-13 7 1-7 4-14 13-15z" />
              </svg>
            }
            label="Share"
          />
          <button
            onClick={onAddMore}
            className="pointer-events-auto flex flex-col items-center gap-[3px]"
          >
            <div className="w-[46px] h-[46px] rounded-full bg-white/[0.08] flex items-center justify-center">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="white">
                <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" />
              </svg>
            </div>
            <span className="text-white text-[11px]">Add</span>
          </button>

          {/* Channel avatar */}
          <div className="w-[38px] h-[38px] rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center mt-1 border border-white/10">
            <span className="text-white text-[15px] font-bold">
              {segment.video.channelName.charAt(0).toUpperCase()}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function SideButton({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <div className="flex flex-col items-center gap-[3px]">
      <div className="w-[46px] h-[46px] rounded-full bg-white/[0.08] flex items-center justify-center">
        {icon}
      </div>
      <span className="text-white text-[11px]">{label}</span>
    </div>
  );
}

function ActivePlayer({
  containerId,
  segment,
  segmentDuration,
  currentTime,
  onTimeUpdate,
  onSegmentEnd,
  onReady,
  onAddMore,
}: {
  containerId: string;
  segment: FeedSegment;
  segmentDuration: number;
  currentTime: number;
  onTimeUpdate: (time: number) => void;
  onSegmentEnd: () => void;
  onReady: (duration: number) => void;
  onAddMore: () => void;
}) {
  const player = useYouTubePlayer({
    containerId,
    videoId: segment.video.id,
    startSeconds: segment.startTime,
    endSeconds: segment.endTime,
    autoplay: true,
    muted: false,
    onTimeUpdate,
    onSegmentEnd,
    onReady,
  });

  const handlePlayPause = useCallback(() => {
    if (player.isPlaying) {
      player.pause();
    } else {
      player.play();
    }
  }, [player]);

  return (
    <div className="relative w-full h-full">
      <div id={containerId} className="w-full h-full" />

      <SegmentOverlay
        video={segment.video}
        segmentStartTime={segment.startTime}
        segmentEndTime={segment.endTime}
        currentTime={currentTime}
        isPlaying={player.isPlaying}
        isMuted={player.isMuted}
        onPlayPause={handlePlayPause}
        onToggleMute={player.toggleMute}
        onAddMore={onAddMore}
        segmentDuration={segmentDuration}
      />
    </div>
  );
}

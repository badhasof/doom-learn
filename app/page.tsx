"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Feed } from "@/app/components/Feed";
import { AddVideosSheet } from "@/app/components/AddVideosSheet";
import { useVideoQueue } from "@/app/hooks/useVideoQueue";
import type { FeedSegment } from "@/app/lib/types";

const FEED_BATCH_SIZE = 10;

export default function Home() {
  const queue = useVideoQueue();
  const [showAddSheet, setShowAddSheet] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);
  const [feedSegments, setFeedSegments] = useState<FeedSegment[]>([]);
  const feedGenRef = useRef(0);

  // Keep a ref to generateFeed so the effect doesn't re-run on every state change
  const generateFeedRef = useRef(queue.generateFeed);
  generateFeedRef.current = queue.generateFeed;

  useEffect(() => setIsHydrated(true), []);

  // Only regenerate feed when the VIDEO LIST changes (add/remove), not on time updates
  const videoIds = queue.activeVideos.map((v) => v.id).join(",");
  useEffect(() => {
    if (queue.activeVideos.length > 0) {
      feedGenRef.current = 0;
      const segments = generateFeedRef.current(0, FEED_BATCH_SIZE);
      setFeedSegments(segments);
    } else {
      setFeedSegments([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoIds]);

  const handleNeedMoreSegments = useCallback(() => {
    feedGenRef.current += FEED_BATCH_SIZE;
    const more = generateFeedRef.current(feedGenRef.current, FEED_BATCH_SIZE);
    if (more.length > 0) {
      setFeedSegments((prev) => [...prev, ...more]);
    }
  }, []);

  const handleActiveIndexChange = useCallback(
    (index: number) => {
      queue.setCurrentFeedIndex(index);
    },
    [queue.setCurrentFeedIndex],
  );

  // Only save time to queue when a segment ENDS (not during playback)
  const handleSegmentEnd = useCallback(
    (segmentIndex: number, lastTime: number) => {
      const segment = feedSegments[segmentIndex];
      if (!segment) return;
      queue.updateVideoTime(segment.video.id, lastTime);
    },
    [feedSegments, queue.updateVideoTime],
  );

  if (!isHydrated) {
    return <div className="h-dvh w-full bg-black" />;
  }

  const hasVideos = queue.activeVideos.length > 0;

  return (
    <main className="h-dvh w-full bg-black overflow-hidden">
      {hasVideos && feedSegments.length > 0 ? (
        <Feed
          segments={feedSegments}
          segmentDuration={queue.state.segmentDuration}
          onActiveIndexChange={handleActiveIndexChange}
          onSegmentEnd={handleSegmentEnd}
          onVideoDuration={queue.setVideoDuration}
          onVideoComplete={queue.markVideoComplete}
          onAddMore={() => setShowAddSheet(true)}
          onNeedMoreSegments={handleNeedMoreSegments}
        />
      ) : (
        <EmptyState onAddVideos={() => setShowAddSheet(true)} />
      )}

      <AddVideosSheet
        isOpen={showAddSheet}
        onClose={() => setShowAddSheet(false)}
        onAddVideos={queue.addVideos}
        existingVideoIds={queue.state.videos.map((v) => v.id)}
      />
    </main>
  );
}

function EmptyState({ onAddVideos }: { onAddVideos: () => void }) {
  return (
    <div className="h-dvh w-full flex flex-col items-center justify-center px-8">
      <div className="mb-8">
        <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center mb-4 mx-auto">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="white">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 14.5v-9l6 4.5-6 4.5z" />
          </svg>
        </div>
        <h1 className="text-white text-2xl font-bold text-center">
          Doom Learn
        </h1>
        <p className="text-white/50 text-sm text-center mt-2 max-w-xs">
          Turn long YouTube videos into bite-sized learning segments you can
          scroll through
        </p>
      </div>

      <button
        onClick={onAddVideos}
        className="w-full max-w-xs h-14 bg-white text-black rounded-2xl font-semibold text-base hover:bg-white/90 transition-colors flex items-center justify-center gap-2"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
          <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" />
        </svg>
        Add YouTube Videos
      </button>

      <div className="mt-10 space-y-3 max-w-xs">
        {[
          ["1", "Paste YouTube video URLs"],
          ["2", "Videos get split into short segments"],
          ["3", "Scroll through like Shorts / Reels"],
        ].map(([num, text]) => (
          <div key={num} className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center flex-shrink-0">
              <span className="text-white/60 text-xs font-bold">{num}</span>
            </div>
            <p className="text-white/40 text-sm">{text}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

"use client";

import { useRef, useEffect, useState, useCallback } from "react";
import type { FeedSegment } from "@/app/lib/types";
import { VideoSegment } from "./VideoSegment";

interface FeedProps {
  segments: FeedSegment[];
  segmentDuration: number;
  onActiveIndexChange: (index: number) => void;
  onSegmentEnd: (segmentIndex: number, lastTime: number) => void;
  onVideoDuration: (videoId: string, duration: number) => void;
  onVideoComplete: (videoId: string) => void;
  onAddMore: () => void;
  onNeedMoreSegments: () => void;
}

export function Feed({
  segments,
  segmentDuration,
  onActiveIndexChange,
  onSegmentEnd,
  onVideoDuration,
  onVideoComplete,
  onAddMore,
  onNeedMoreSegments,
}: FeedProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const activeIndexRef = useRef(0);

  // Stable refs for callbacks to avoid re-running the observer effect
  const onActiveIndexChangeRef = useRef(onActiveIndexChange);
  onActiveIndexChangeRef.current = onActiveIndexChange;
  const onNeedMoreRef = useRef(onNeedMoreSegments);
  onNeedMoreRef.current = onNeedMoreSegments;
  const segmentCountRef = useRef(segments.length);
  segmentCountRef.current = segments.length;

  // IntersectionObserver to detect which segment is visible
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const idx = Number(entry.target.getAttribute("data-index"));
            if (!isNaN(idx) && idx !== activeIndexRef.current) {
              activeIndexRef.current = idx;
              setActiveIndex(idx);
              onActiveIndexChangeRef.current(idx);

              if (idx >= segmentCountRef.current - 3) {
                onNeedMoreRef.current();
              }
            }
          }
        }
      },
      {
        root: container,
        threshold: 0.6,
      },
    );

    const cards = container.querySelectorAll("[data-index]");
    cards.forEach((card) => observer.observe(card));

    return () => observer.disconnect();
  }, [segments.length]);

  const handleSegmentEnd = useCallback(
    (segmentIndex: number, lastTime: number) => {
      onSegmentEnd(segmentIndex, lastTime);

      // Auto-scroll to next segment
      const container = containerRef.current;
      if (!container) return;
      const nextCard = container.querySelector(
        `[data-index="${segmentIndex + 1}"]`,
      );
      if (nextCard) {
        nextCard.scrollIntoView({ behavior: "smooth" });
      }
    },
    [onSegmentEnd],
  );

  return (
    <div
      ref={containerRef}
      className="feed-container h-dvh w-full overflow-y-auto"
    >
      {segments.map((segment, i) => (
        <div key={segment.segmentIndex} data-index={i}>
          <VideoSegment
            segment={segment}
            isActive={i === activeIndex}
            segmentDuration={segmentDuration}
            onSegmentEnd={(lastTime) => handleSegmentEnd(i, lastTime)}
            onVideoDuration={onVideoDuration}
            onVideoComplete={onVideoComplete}
            onAddMore={onAddMore}
          />
        </div>
      ))}
    </div>
  );
}

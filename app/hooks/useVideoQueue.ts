"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import type { AppState, QueuedVideo, FeedSegment } from "@/app/lib/types";
import { loadState, saveState } from "@/app/lib/storage";

const DEFAULT_STATE: AppState = {
  videos: [],
  segmentDuration: 60,
  currentFeedIndex: 0,
};

export function useVideoQueue() {
  const [state, setState] = useState<AppState>(
    () => loadState() ?? DEFAULT_STATE,
  );
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Throttled persistence ──
  useEffect(() => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => saveState(state), 2000);

    const flush = () => saveState(state);
    window.addEventListener("beforeunload", flush);

    return () => {
      window.removeEventListener("beforeunload", flush);
      if (saveTimer.current) {
        clearTimeout(saveTimer.current);
        saveState(state);
      }
    };
  }, [state]);

  // ── Computed ──
  const activeVideos = state.videos.filter((v) => !v.isComplete);

  // ── Feed generation ──
  // Generates `count` feed segments starting from a given index.
  // Round-robin through active videos. Each video plays from its currentTime.
  const generateFeed = useCallback(
    (startIndex: number, count: number): FeedSegment[] => {
      if (activeVideos.length === 0) return [];

      const segments: FeedSegment[] = [];
      for (let i = 0; i < count; i++) {
        const idx = startIndex + i;
        const video = activeVideos[idx % activeVideos.length];
        const round = Math.floor(idx / activeVideos.length);
        const startTime = video.currentTime + round * state.segmentDuration;

        // If we know the duration and we've passed it, skip
        if (video.duration !== null && startTime >= video.duration) continue;

        segments.push({
          video,
          startTime,
          endTime:
            video.duration !== null
              ? Math.min(startTime + state.segmentDuration, video.duration)
              : startTime + state.segmentDuration,
          segmentIndex: idx,
        });
      }
      return segments;
    },
    [activeVideos, state.segmentDuration],
  );

  // ── Mutations ──

  const addVideos = useCallback(
    (
      newVideos: Omit<QueuedVideo, "currentTime" | "isComplete" | "duration">[],
    ) => {
      setState((prev) => ({
        ...prev,
        videos: [
          ...prev.videos,
          ...newVideos
            .filter((nv) => !prev.videos.some((ev) => ev.id === nv.id))
            .map((v) => ({
              ...v,
              currentTime: 0,
              isComplete: false,
              duration: null,
            })),
        ],
      }));
    },
    [],
  );

  const updateVideoTime = useCallback((videoId: string, time: number) => {
    setState((prev) => ({
      ...prev,
      videos: prev.videos.map((v) =>
        v.id === videoId ? { ...v, currentTime: time } : v,
      ),
    }));
  }, []);

  const markVideoComplete = useCallback((videoId: string) => {
    setState((prev) => ({
      ...prev,
      videos: prev.videos.map((v) =>
        v.id === videoId ? { ...v, isComplete: true } : v,
      ),
    }));
  }, []);

  const setVideoDuration = useCallback((videoId: string, duration: number) => {
    setState((prev) => ({
      ...prev,
      videos: prev.videos.map((v) =>
        v.id === videoId && v.duration === null ? { ...v, duration } : v,
      ),
    }));
  }, []);

  const setCurrentFeedIndex = useCallback((index: number) => {
    setState((prev) => ({ ...prev, currentFeedIndex: index }));
  }, []);

  const removeVideo = useCallback((videoId: string) => {
    setState((prev) => ({
      ...prev,
      videos: prev.videos.filter((v) => v.id !== videoId),
    }));
  }, []);

  const resetQueue = useCallback(() => {
    setState(DEFAULT_STATE);
  }, []);

  return {
    state,
    activeVideos,
    generateFeed,
    addVideos,
    updateVideoTime,
    markVideoComplete,
    setVideoDuration,
    setCurrentFeedIndex,
    removeVideo,
    resetQueue,
  };
}

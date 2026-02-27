"use client";

import { useRef, useEffect, useCallback, useState } from "react";

// ── Global YT API loader (runs once across all instances) ──

let apiReady = false;
let apiLoading = false;
const readyCallbacks: (() => void)[] = [];

function loadYouTubeAPI(): Promise<void> {
  if (apiReady && window.YT) return Promise.resolve();
  return new Promise((resolve) => {
    readyCallbacks.push(resolve);
    if (apiLoading) return;
    apiLoading = true;

    const tag = document.createElement("script");
    tag.src = "https://www.youtube.com/iframe_api";
    document.head.appendChild(tag);

    window.onYouTubeIframeAPIReady = () => {
      apiReady = true;
      readyCallbacks.forEach((cb) => cb());
      readyCallbacks.length = 0;
    };
  });
}

// ── Hook ──

interface UseYouTubePlayerOptions {
  containerId: string;
  videoId: string;
  startSeconds: number;
  endSeconds: number | null;
  autoplay: boolean;
  muted?: boolean;
  onTimeUpdate?: (time: number) => void;
  onSegmentEnd?: () => void;
  onReady?: (duration: number) => void;
}

export function useYouTubePlayer(options: UseYouTubePlayerOptions) {
  const playerRef = useRef<YT.Player | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const optionsRef = useRef(options);
  optionsRef.current = options;

  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(options.muted ?? false);

  // Time polling — checks current time every 250ms
  const startPolling = useCallback(() => {
    if (timerRef.current) return;
    timerRef.current = setInterval(() => {
      const player = playerRef.current;
      if (!player) return;
      try {
        const t = player.getCurrentTime();
        optionsRef.current.onTimeUpdate?.(t);

        const end = optionsRef.current.endSeconds;
        if (end !== null && t >= end) {
          player.pauseVideo();
          stopPolling();
          optionsRef.current.onSegmentEnd?.();
        }
      } catch {
        // Player might be destroyed
      }
    }, 250);
  }, []);

  const stopPolling = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  // Create / destroy player
  useEffect(() => {
    let destroyed = false;

    loadYouTubeAPI().then(() => {
      if (destroyed) return;

      const container = document.getElementById(options.containerId);
      if (!container) return;

      playerRef.current = new YT.Player(options.containerId, {
        videoId: options.videoId,
        width: "100%",
        height: "100%",
        playerVars: {
          autoplay: options.autoplay ? 1 : 0,
          controls: 0,
          modestbranding: 1,
          rel: 0,
          playsinline: 1,
          start: Math.floor(options.startSeconds),
          iv_load_policy: 3,
          fs: 0,
          mute: (options.muted ?? false) ? 1 : 0,
          origin: window.location.origin,
        },
        events: {
          onReady: (event) => {
            if (destroyed) return;
            const duration = event.target.getDuration();
            optionsRef.current.onReady?.(duration);

            // Seek to fractional start if needed
            if (options.startSeconds % 1 !== 0) {
              event.target.seekTo(options.startSeconds, true);
            }

            setIsMuted(event.target.isMuted());
          },
          onStateChange: (event) => {
            if (destroyed) return;
            const state = event.data;
            const playing = state === 1; // YT.PlayerState.PLAYING
            setIsPlaying(playing);

            if (playing) {
              startPolling();
            } else {
              stopPolling();
            }

            // Video ended naturally
            if (state === 0) {
              optionsRef.current.onSegmentEnd?.();
            }
          },
          onError: (event) => {
            console.error("YT Player Error:", event.data);
          },
        },
      });
    });

    return () => {
      destroyed = true;
      stopPolling();
      try {
        playerRef.current?.destroy();
      } catch {
        // Already destroyed
      }
      playerRef.current = null;
    };
    // Only recreate player when containerId or videoId changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [options.containerId, options.videoId]);

  // ── Imperative API ──

  const play = useCallback(() => {
    playerRef.current?.playVideo();
  }, []);

  const pause = useCallback(() => {
    playerRef.current?.pauseVideo();
  }, []);

  const seekTo = useCallback((seconds: number) => {
    playerRef.current?.seekTo(seconds, true);
  }, []);

  const getCurrentTime = useCallback(() => {
    try {
      return playerRef.current?.getCurrentTime() ?? 0;
    } catch {
      return 0;
    }
  }, []);

  const toggleMute = useCallback(() => {
    const player = playerRef.current;
    if (!player) return;
    if (player.isMuted()) {
      player.unMute();
      setIsMuted(false);
    } else {
      player.mute();
      setIsMuted(true);
    }
  }, []);

  return {
    play,
    pause,
    seekTo,
    getCurrentTime,
    toggleMute,
    isPlaying,
    isMuted,
    playerRef,
  };
}

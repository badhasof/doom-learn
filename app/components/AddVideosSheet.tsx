"use client";

import { useState, useCallback } from "react";
import type { QueuedVideo, OEmbedResponse } from "@/app/lib/types";
import { parseVideoUrls, getThumbnailUrl } from "@/app/lib/youtube";

interface AddVideosSheetProps {
  isOpen: boolean;
  onClose: () => void;
  onAddVideos: (
    videos: Omit<QueuedVideo, "currentTime" | "isComplete" | "duration">[],
  ) => void;
  existingVideoIds: string[];
}

interface ParsedVideo {
  id: string;
  url: string;
  title: string;
  channelName: string;
  thumbnailUrl: string;
  status: "loading" | "success" | "error" | "duplicate";
}

export function AddVideosSheet({
  isOpen,
  onClose,
  onAddVideos,
  existingVideoIds,
}: AddVideosSheetProps) {
  const [input, setInput] = useState("");
  const [parsed, setParsed] = useState<ParsedVideo[]>([]);
  const [invalidUrls, setInvalidUrls] = useState<string[]>([]);
  const [isParsing, setIsParsing] = useState(false);

  const handleParse = useCallback(async () => {
    if (!input.trim()) return;
    setIsParsing(true);

    const { valid, invalid } = parseVideoUrls(input);
    setInvalidUrls(invalid);

    // Initialize parsed list with loading states
    const initial: ParsedVideo[] = valid.map((v) => ({
      id: v.videoId,
      url: v.url,
      title: "",
      channelName: "",
      thumbnailUrl: getThumbnailUrl(v.videoId),
      status: existingVideoIds.includes(v.videoId) ? "duplicate" : "loading",
    }));
    setParsed(initial);

    // Fetch oEmbed for non-duplicate videos in parallel
    const promises = initial.map(async (video, i) => {
      if (video.status === "duplicate") return;

      try {
        const res = await fetch(
          `/api/oembed?url=${encodeURIComponent(video.url)}`,
        );
        if (!res.ok) throw new Error("Not found");
        const data: OEmbedResponse = await res.json();

        setParsed((prev) =>
          prev.map((p, j) =>
            j === i
              ? {
                  ...p,
                  title: data.title,
                  channelName: data.author_name,
                  thumbnailUrl: data.thumbnail_url || p.thumbnailUrl,
                  status: "success" as const,
                }
              : p,
          ),
        );
      } catch {
        setParsed((prev) =>
          prev.map((p, j) =>
            j === i ? { ...p, status: "error" as const } : p,
          ),
        );
      }
    });

    await Promise.allSettled(promises);
    setIsParsing(false);
  }, [input, existingVideoIds]);

  const handleAdd = useCallback(() => {
    const toAdd = parsed
      .filter((v) => v.status === "success")
      .map((v) => ({
        id: v.id,
        url: v.url,
        title: v.title,
        channelName: v.channelName,
        thumbnailUrl: v.thumbnailUrl,
      }));

    if (toAdd.length > 0) {
      onAddVideos(toAdd);
      setInput("");
      setParsed([]);
      setInvalidUrls([]);
      onClose();
    }
  }, [parsed, onAddVideos, onClose]);

  const successCount = parsed.filter((v) => v.status === "success").length;

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Sheet */}
      <div className="relative w-full max-w-lg bg-[#1a1a1a] rounded-t-2xl max-h-[85vh] flex flex-col animate-slideUp">
        {/* Handle */}
        <div className="flex justify-center pt-3 pb-2">
          <div className="w-10 h-1 bg-white/20 rounded-full" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 pb-3">
          <h2 className="text-white text-lg font-semibold">Add Videos</h2>
          <button
            onClick={onClose}
            className="text-white/50 hover:text-white/80 text-sm"
          >
            Cancel
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-5 pb-5">
          {/* URL Input */}
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={"Paste YouTube URLs here\n(one per line or comma-separated)"}
            className="w-full h-28 bg-[#2a2a2a] text-white text-sm rounded-xl p-3 resize-none placeholder:text-white/30 focus:outline-none focus:ring-1 focus:ring-white/20"
            autoFocus
          />

          {/* Parse button */}
          <button
            onClick={handleParse}
            disabled={!input.trim() || isParsing}
            className="w-full mt-3 h-11 bg-white text-black rounded-xl font-semibold text-sm disabled:opacity-40 disabled:cursor-not-allowed hover:bg-white/90 transition-colors"
          >
            {isParsing ? "Loading..." : "Load Videos"}
          </button>

          {/* Invalid URLs */}
          {invalidUrls.length > 0 && (
            <div className="mt-4">
              <p className="text-red-400 text-xs mb-1">
                {invalidUrls.length} invalid URL
                {invalidUrls.length !== 1 ? "s" : ""}:
              </p>
              {invalidUrls.map((url, i) => (
                <p key={i} className="text-red-400/60 text-xs truncate">
                  {url}
                </p>
              ))}
            </div>
          )}

          {/* Parsed videos */}
          {parsed.length > 0 && (
            <div className="mt-4 space-y-3">
              {parsed.map((video) => (
                <div
                  key={video.id}
                  className="flex items-center gap-3 bg-[#2a2a2a] rounded-lg p-2.5"
                >
                  {/* Thumbnail */}
                  <div className="w-20 h-12 rounded-md overflow-hidden flex-shrink-0 bg-black">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={video.thumbnailUrl}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    {video.status === "loading" && (
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        <span className="text-white/40 text-xs">
                          Loading...
                        </span>
                      </div>
                    )}
                    {video.status === "success" && (
                      <>
                        <p className="text-white text-xs font-medium truncate">
                          {video.title}
                        </p>
                        <p className="text-white/50 text-[11px] truncate">
                          {video.channelName}
                        </p>
                      </>
                    )}
                    {video.status === "error" && (
                      <p className="text-red-400 text-xs">
                        Video unavailable
                      </p>
                    )}
                    {video.status === "duplicate" && (
                      <p className="text-yellow-400/80 text-xs">
                        Already in queue
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Add button (fixed at bottom when videos are parsed) */}
        {successCount > 0 && (
          <div className="px-5 pb-5 pt-2 border-t border-white/5">
            <button
              onClick={handleAdd}
              className="w-full h-12 bg-emerald-500 text-white rounded-xl font-semibold text-sm hover:bg-emerald-400 transition-colors"
            >
              Add {successCount} Video{successCount !== 1 ? "s" : ""} to Queue
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

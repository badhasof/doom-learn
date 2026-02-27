export interface QueuedVideo {
  id: string;
  url: string;
  title: string;
  channelName: string;
  thumbnailUrl: string;
  currentTime: number;
  isComplete: boolean;
  duration: number | null;
}

export interface AppState {
  videos: QueuedVideo[];
  segmentDuration: number;
  currentFeedIndex: number;
}

export interface FeedSegment {
  video: QueuedVideo;
  startTime: number;
  endTime: number | null;
  segmentIndex: number;
}

export interface OEmbedResponse {
  title: string;
  author_name: string;
  thumbnail_url: string;
}

const YT_REGEX =
  /(?:youtube\.com\/(?:watch\?.*v=|embed\/|shorts\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/;

export function extractVideoId(url: string): string | null {
  const match = url.match(YT_REGEX);
  return match?.[1] ?? null;
}

export function getThumbnailUrl(videoId: string): string {
  return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
}

export function parseVideoUrls(input: string): {
  valid: { url: string; videoId: string }[];
  invalid: string[];
} {
  const lines = input
    .split(/[\n,]+/)
    .map((l) => l.trim())
    .filter(Boolean);

  const valid: { url: string; videoId: string }[] = [];
  const invalid: string[] = [];

  for (const line of lines) {
    const id = extractVideoId(line);
    if (id) {
      valid.push({ url: line, videoId: id });
    } else {
      invalid.push(line);
    }
  }

  return { valid, invalid };
}


import type { YouTubeSearchResult } from "../types/watchPartyQueue";

export type WatchPartyCurrentVideo = YouTubeSearchResult & {
  selectedAt: string;
  selectedBy: string;
};

function getCurrentVideoStorageKey(partyId: string): string {
  return `kizunaWatchPartyCurrentVideo_${partyId}`;
}

export function getCurrentPartyVideo(
  partyId: string
): WatchPartyCurrentVideo | null {
  try {
    const savedVideo = localStorage.getItem(
      getCurrentVideoStorageKey(partyId)
    );

    if (!savedVideo) {
      return null;
    }

    const parsedVideo: unknown = JSON.parse(savedVideo);

    if (
      typeof parsedVideo !== "object" ||
      parsedVideo === null
    ) {
      return null;
    }

    const video = parsedVideo as Partial<WatchPartyCurrentVideo>;

    if (
      typeof video.videoId !== "string" ||
      typeof video.title !== "string" ||
      typeof video.channelTitle !== "string" ||
      typeof video.thumbnailUrl !== "string" ||
      typeof video.selectedAt !== "string" ||
      typeof video.selectedBy !== "string"
    ) {
      return null;
    }

    return video as WatchPartyCurrentVideo;
  } catch {
    return null;
  }
}

export function saveCurrentPartyVideo(
  partyId: string,
  video: YouTubeSearchResult,
  selectedBy: string
): WatchPartyCurrentVideo {
  const currentVideo: WatchPartyCurrentVideo = {
    ...video,
    selectedAt: new Date().toISOString(),
    selectedBy,
  };

  localStorage.setItem(
    getCurrentVideoStorageKey(partyId),
    JSON.stringify(currentVideo)
  );

  return currentVideo;
}

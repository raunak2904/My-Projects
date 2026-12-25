
import type { WatchPartyCurrentVideo } from "./watchPartyCurrentVideoService";

export type WatchPartyHistoryState = {
  back: (WatchPartyCurrentVideo | null)[];
  forward: (WatchPartyCurrentVideo | null)[];
};

export type WatchPartyHistoryNavigation = {
  video: WatchPartyCurrentVideo | null;
  history: WatchPartyHistoryState;
};

function getHistoryStorageKey(partyId: string): string {
  return `kizunaWatchPartyHistory_${partyId}`;
}

function isValidVideo(
  value: unknown
): value is WatchPartyCurrentVideo {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const video = value as Partial<WatchPartyCurrentVideo>;

  return (
    typeof video.videoId === "string" &&
    typeof video.title === "string" &&
    typeof video.channelTitle === "string" &&
    typeof video.thumbnailUrl === "string" &&
    typeof video.selectedAt === "string" &&
    typeof video.selectedBy === "string"
  );
}

function isValidHistoryStack(
  value: unknown
): value is (WatchPartyCurrentVideo | null)[] {
  return (
    Array.isArray(value) &&
    value.every(
      (item) => item === null || isValidVideo(item)
    )
  );
}

export function getWatchPartyHistory(
  partyId: string
): WatchPartyHistoryState {
  try {
    const savedHistory = localStorage.getItem(
      getHistoryStorageKey(partyId)
    );

    if (!savedHistory) {
      return { back: [], forward: [] };
    }

    const parsedHistory: unknown = JSON.parse(savedHistory);

    if (
      typeof parsedHistory !== "object" ||
      parsedHistory === null
    ) {
      return { back: [], forward: [] };
    }

    const history = parsedHistory as Partial<WatchPartyHistoryState>;

    if (
      !isValidHistoryStack(history.back) ||
      !isValidHistoryStack(history.forward)
    ) {
      return { back: [], forward: [] };
    }

    return {
      back: history.back,
      forward: history.forward,
    };
  } catch {
    return { back: [], forward: [] };
  }
}

function saveWatchPartyHistory(
  partyId: string,
  history: WatchPartyHistoryState
): void {
  localStorage.setItem(
    getHistoryStorageKey(partyId),
    JSON.stringify(history)
  );
}

export function recordNewVideoInHistory(
  partyId: string,
  currentVideo: WatchPartyCurrentVideo | null
): WatchPartyHistoryState {
  const history = getWatchPartyHistory(partyId);

  const lastVideo = history.back[history.back.length - 1];

  const isDuplicate =
    history.back.length > 0 &&
    JSON.stringify(lastVideo) === JSON.stringify(currentVideo);

  const updatedHistory: WatchPartyHistoryState = {
    back: isDuplicate
      ? history.back
      : [...history.back, currentVideo],
    forward: [],
  };

  saveWatchPartyHistory(partyId, updatedHistory);

  return updatedHistory;
}

export function goToPreviousVideo(
  partyId: string,
  currentVideo: WatchPartyCurrentVideo | null
): WatchPartyHistoryNavigation | null {
  const history = getWatchPartyHistory(partyId);

  if (history.back.length === 0) {
    return null;
  }

  const previousVideo = history.back[history.back.length - 1];

  if (previousVideo === undefined) {
    return null;
  }

  const updatedHistory: WatchPartyHistoryState = {
    back: history.back.slice(0, -1),
    forward: [...history.forward, currentVideo],
  };

  saveWatchPartyHistory(partyId, updatedHistory);

  return {
    video: previousVideo,
    history: updatedHistory,
  };
}

export function goToNextVideo(
  partyId: string,
  currentVideo: WatchPartyCurrentVideo | null
): WatchPartyHistoryNavigation | null {
  const history = getWatchPartyHistory(partyId);

  if (history.forward.length === 0) {
    return null;
  }

  const nextVideo = history.forward[history.forward.length - 1];

  if (nextVideo === undefined) {
    return null;
  }

  const updatedHistory: WatchPartyHistoryState = {
    back: [...history.back, currentVideo],
    forward: history.forward.slice(0, -1),
  };

  saveWatchPartyHistory(partyId, updatedHistory);

  return {
    video: nextVideo,
    history: updatedHistory,
  };
}

export function clearWatchPartyHistory(
  partyId: string
): void {
  localStorage.removeItem(getHistoryStorageKey(partyId));
}

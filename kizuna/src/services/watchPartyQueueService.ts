
import type { YouTubeQueueItem } from "../types/watchPartyQueue";

function getQueueStorageKey(partyId: string): string {
  return `kizunaWatchPartyQueue_${partyId}`;
}

export function getWatchPartyQueue(
  partyId: string
): YouTubeQueueItem[] {
  try {
    const savedQueue = localStorage.getItem(
      getQueueStorageKey(partyId)
    );

    if (!savedQueue) {
      return [];
    }

    const parsedQueue: unknown = JSON.parse(savedQueue);

    if (!Array.isArray(parsedQueue)) {
      return [];
    }

    return parsedQueue as YouTubeQueueItem[];
  } catch {
    return [];
  }
}

function saveWatchPartyQueue(
  partyId: string,
  queue: YouTubeQueueItem[]
): void {
  localStorage.setItem(
    getQueueStorageKey(partyId),
    JSON.stringify(queue)
  );
}

export function addVideoToQueue(
  partyId: string,
  videoData: Omit<
    YouTubeQueueItem,
    "id" | "status" | "reviewedBy" | "reviewedAt"
  >
): YouTubeQueueItem {
  const queue = getWatchPartyQueue(partyId);

  const newItem: YouTubeQueueItem = {
    ...videoData,
    id: crypto.randomUUID(),
    status: "pending",
    reviewedBy: null,
    reviewedAt: null,
  };

  saveWatchPartyQueue(partyId, [...queue, newItem]);

  return newItem;
}

export function approveQueueVideo(
  partyId: string,
  videoId: string,
  hostUsername: string
): YouTubeQueueItem[] {
  const queue = getWatchPartyQueue(partyId);

  const updatedQueue = queue.map((item) =>
    item.id === videoId
      ? {
          ...item,
          status: "approved" as const,
          reviewedBy: hostUsername,
          reviewedAt: new Date().toISOString(),
        }
      : item
  );

  saveWatchPartyQueue(partyId, updatedQueue);

  return updatedQueue;
}

export function rejectQueueVideo(
  partyId: string,
  videoId: string,
  hostUsername: string
): YouTubeQueueItem[] {
  const queue = getWatchPartyQueue(partyId);

  const updatedQueue = queue.map((item) =>
    item.id === videoId
      ? {
          ...item,
          status: "rejected" as const,
          reviewedBy: hostUsername,
          reviewedAt: new Date().toISOString(),
        }
      : item
  );

  saveWatchPartyQueue(partyId, updatedQueue);

  return updatedQueue;
}

export function removeVideoFromQueue(
  partyId: string,
  videoId: string
): YouTubeQueueItem[] {
  const queue = getWatchPartyQueue(partyId);

  const updatedQueue = queue.filter(
    (item) => item.id !== videoId
  );

  saveWatchPartyQueue(partyId, updatedQueue);

  return updatedQueue;
}

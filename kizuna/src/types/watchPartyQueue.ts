
export type YouTubeQueueStatus =
  | "pending"
  | "approved"
  | "rejected";

export type YouTubeSearchResult = {
  videoId: string;
  title: string;
  channelTitle: string;
  thumbnailUrl: string;
};

export type YouTubeQueueItem = {
  id: string;
  videoId: string;
  title: string;
  channelTitle: string;
  thumbnailUrl: string;

  addedByUsername: string;
  addedByName: string;

  addedAt: string;

  status: YouTubeQueueStatus;

  reviewedBy: string | null;
  reviewedAt: string | null;
};

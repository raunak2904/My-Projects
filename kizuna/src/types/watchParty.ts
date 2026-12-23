
export type WatchPartyVideoSource =
  | "youtube"
  | "google-drive"
  | "website";

export type WatchPartyStatus =
  | "waiting"
  | "live"
  | "ended";

export type WatchParty = {
  id: string;
  inviteCode: string;

  hostUsername: string;
  hostName: string;

  videoSource: WatchPartyVideoSource;
  videoUrl: string;

  status: WatchPartyStatus;

  createdAt: string;
};

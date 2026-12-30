
export type StoryAudience =
  | "everyone"
  | "followers"
  | "close-friends";

export type StoryMediaType = "image" | "video";

export type StorySlide = {
  id: string;

  // Reference to the media file stored in IndexedDB.
  mediaId: string;

  type: StoryMediaType;

  name: string;

  // Optional text displayed over the media.
  text?: string;

  // Optional location attached to this slide.
  location?: string;
};

export type StoryReaction = {
  id: string;

  username: string;

  emoji: string;

  createdAt: string;
};

export type Story = {
  id: string;

  author: {
    fullName: string;
    username: string;
    profileImage?: string;
  };

  slides: StorySlide[];

  audience: StoryAudience;

  // Usernames who cannot see this story.
  hiddenFrom: string[];

  createdAt: string;

  expiresAt: string;

  // Usernames who have viewed this story.
  viewedBy: string[];

  reactions: StoryReaction[];
};


import type {
  Story,
  StoryAudience,
  StoryReaction,
} from "../types/story";

import {
  deleteMediaFile,
} from "./mediaStorage";

import {
  isFollowing,
} from "./followService";

const STORAGE_KEY = "kizunaStories";
const CLOSE_FRIENDS_STORAGE_KEY = "kizunaCloseFriends";

const STORY_DURATION = 24 * 60 * 60 * 1000;

function getAllStories(): Story[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);

    if (!stored) return [];

    const parsed: unknown = JSON.parse(stored);

    return Array.isArray(parsed) ? (parsed as Story[]) : [];
  } catch {
    return [];
  }
}

function saveAllStories(stories: Story[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(stories));

  window.dispatchEvent(
    new CustomEvent("kizunaStoriesUpdated")
  );
}

function normalizeUsername(username: string): string {
  return username.trim().toLowerCase();
}

function getCurrentUsername(): string {
  try {
    const stored = sessionStorage.getItem("kizunaUser");

    if (!stored) return "";

    const user = JSON.parse(stored);

    return normalizeUsername(user.username ?? "");
  } catch {
    return "";
  }
}

function isExpired(story: Story): boolean {
  return new Date(story.expiresAt).getTime() <= Date.now();
}

function isCloseFriend(
  ownerUsername: string,
  viewerUsername: string
): boolean {
  try {
    const stored = localStorage.getItem(
      CLOSE_FRIENDS_STORAGE_KEY
    );

    if (!stored) return false;

    const saved: unknown = JSON.parse(stored);

    if (
      !saved ||
      typeof saved !== "object" ||
      Array.isArray(saved)
    ) {
      return false;
    }

    const closeFriends = (
      saved as Record<string, unknown>
    )[normalizeUsername(ownerUsername)];

    if (!Array.isArray(closeFriends)) return false;

    return closeFriends.some(
      (username) =>
        typeof username === "string" &&
        normalizeUsername(username) ===
          normalizeUsername(viewerUsername)
    );
  } catch {
    return false;
  }
}

function canViewStory(
  story: Story,
  viewerUsername: string
): boolean {
  const owner = normalizeUsername(story.author.username);
  const viewer = normalizeUsername(viewerUsername);

  if (!viewer) return false;

  // Authors can always view their own stories.
  if (owner === viewer) return true;

  // Respect the author's hidden-user list.
  if (
    story.hiddenFrom?.some(
      (username) => normalizeUsername(username) === viewer
    )
  ) {
    return false;
  }

  switch (story.audience) {
    case "everyone":
      return true;

    case "followers":
      return isFollowing(viewer, owner);

    case "close-friends":
      return isCloseFriend(owner, viewer);

    default:
      return false;
  }
}

export function getStories(): Story[] {
  return getAllStories().filter(
    (story) => !isExpired(story)
  );
}

export function getMyStories(username?: string): Story[] {
  const target = normalizeUsername(
    username || getCurrentUsername()
  );

  if (!target) return [];

  return getStories().filter(
    (story) =>
      normalizeUsername(story.author.username) === target
  );
}

export function getVisibleStories(
  viewerUsername?: string
): Story[] {
  const viewer = normalizeUsername(
    viewerUsername || getCurrentUsername()
  );

  if (!viewer) return [];

  return getStories().filter((story) =>
    canViewStory(story, viewer)
  );
}

export function createStory(
  data: Omit<
    Story,
    "createdAt" | "expiresAt" | "viewedBy" | "reactions"
  >
): Story {
  const username = getCurrentUsername();

  if (!username) {
    throw new Error("You must be logged in to create a story.");
  }

  if (
    normalizeUsername(data.author.username) !== username
  ) {
    throw new Error(
      "You can only create stories for your own account."
    );
  }

  if (!data.slides.length) {
    throw new Error(
      "A story must contain at least one slide."
    );
  }

  const now = new Date();

  const story: Story = {
    ...data,
    author: {
      ...data.author,
      username,
    },
    createdAt: now.toISOString(),
    expiresAt: new Date(
      now.getTime() + STORY_DURATION
    ).toISOString(),
    viewedBy: [],
    reactions: [],
  };

  const stories = getAllStories();

  stories.push(story);

  saveAllStories(stories);

  return story;
}

export function recordStoryView(
  storyId: string,
  viewerUsername?: string
): void {
  const viewer = normalizeUsername(
    viewerUsername || getCurrentUsername()
  );

  if (!viewer) return;

  const stories = getAllStories();

  const story = stories.find(
    (item) => item.id === storyId && !isExpired(item)
  );

  if (!story) return;

  if (!canViewStory(story, viewer)) return;

  if (
    normalizeUsername(story.author.username) === viewer ||
    story.viewedBy.some(
      (username) => normalizeUsername(username) === viewer
    )
  ) {
    return;
  }

  story.viewedBy.push(viewer);

  saveAllStories(stories);
}

export function addStoryReaction(
  storyId: string,
  emoji: string,
  viewerUsername?: string
): StoryReaction | null {
  const viewer = normalizeUsername(
    viewerUsername || getCurrentUsername()
  );

  if (!viewer || !emoji.trim()) return null;

  const stories = getAllStories();

  const story = stories.find(
    (item) => item.id === storyId && !isExpired(item)
  );

  if (!story || !canViewStory(story, viewer)) return null;

  const existing = story.reactions.find(
    (reaction) =>
      normalizeUsername(reaction.username) === viewer
  );

  if (existing) {
    existing.emoji = emoji;
    existing.createdAt = new Date().toISOString();

    saveAllStories(stories);

    return existing;
  }

  const reaction: StoryReaction = {
    id: crypto.randomUUID(),
    username: viewer,
    emoji,
    createdAt: new Date().toISOString(),
  };

  story.reactions.push(reaction);

  saveAllStories(stories);

  return reaction;
}

export function deleteStory(storyId: string): void {
  const username = getCurrentUsername();

  if (!username) return;

  const stories = getAllStories();

  const story = stories.find(
    (item) => item.id === storyId
  );

  if (!story) return;

  if (
    normalizeUsername(story.author.username) !== username
  ) {
    throw new Error(
      "You can only delete your own stories."
    );
  }

  const remaining = stories.filter(
    (item) => item.id !== storyId
  );

  saveAllStories(remaining);

  void Promise.all(
    story.slides.map((slide) =>
      deleteMediaFile(slide.mediaId).catch((error) => {
        console.error(
          "Unable to delete story media:",
          error
        );
      })
    )
  );
}

export function updateStoryAudience(
  storyId: string,
  audience: StoryAudience,
  hiddenFrom: string[] = []
): void {
  const username = getCurrentUsername();

  if (!username) return;

  const stories = getAllStories();

  const story = stories.find(
    (item) => item.id === storyId
  );

  if (!story) return;

  if (
    normalizeUsername(story.author.username) !== username
  ) {
    throw new Error(
      "You can only edit your own stories."
    );
  }

  story.audience = audience;
  story.hiddenFrom = hiddenFrom.map(normalizeUsername);

  saveAllStories(stories);
}

export async function cleanupExpiredStories(): Promise<void> {
  const stories = getAllStories();

  const expiredStories = stories.filter(isExpired);

  if (!expiredStories.length) return;

  const activeStories = stories.filter(
    (story) => !isExpired(story)
  );

  saveAllStories(activeStories);

  await Promise.all(
    expiredStories.flatMap((story) =>
      story.slides.map((slide) =>
        deleteMediaFile(slide.mediaId).catch((error) => {
          console.error(
            "Unable to clean expired story media:",
            error
          );
        })
      )
    )
  );
}


import { getRegisteredUsers } from "./authService";

const FOLLOW_KEY = "kizunaFollows";

export type Follow = {
  followerUsername: string;
  followingUsername: string;
  createdAt: string;
};

function normalizeUsername(username: string): string {
  return username.trim().toLowerCase();
}

function getAllFollows(): Follow[] {
  try {
    const stored = JSON.parse(
      localStorage.getItem(FOLLOW_KEY) || "[]"
    );

    if (!Array.isArray(stored)) return [];

    return stored
      .filter(
        (follow): follow is Follow =>
          typeof follow?.followerUsername === "string" &&
          typeof follow?.followingUsername === "string"
      )
      .map((follow) => ({
        ...follow,
        followerUsername: normalizeUsername(follow.followerUsername),
        followingUsername: normalizeUsername(follow.followingUsername),
      }));
  } catch {
    return [];
  }
}

function saveFollows(follows: Follow[]): void {
  localStorage.setItem(FOLLOW_KEY, JSON.stringify(follows));

  window.dispatchEvent(new Event("kizunaFollowsUpdated"));
}

export function getFollowers(username: string): string[] {
  const target = normalizeUsername(username);

  if (!target) return [];

  return getAllFollows()
    .filter(
      (follow) => follow.followingUsername === target
    )
    .map((follow) => follow.followerUsername);
}

export function getFollowing(username: string): string[] {
  const target = normalizeUsername(username);

  if (!target) return [];

  return getAllFollows()
    .filter(
      (follow) => follow.followerUsername === target
    )
    .map((follow) => follow.followingUsername);
}

export function getFollowerCount(username: string): number {
  return getFollowers(username).length;
}

export function getFollowingCount(username: string): number {
  return getFollowing(username).length;
}

export function isFollowing(
  followerUsername: string,
  followingUsername: string
): boolean {
  const follower = normalizeUsername(followerUsername);
  const following = normalizeUsername(followingUsername);

  if (!follower || !following) return false;

  return getAllFollows().some(
    (follow) =>
      follow.followerUsername === follower &&
      follow.followingUsername === following
  );
}

export function followUser(
  followerUsername: string,
  followingUsername: string
): boolean {
  const follower = normalizeUsername(followerUsername);
  const following = normalizeUsername(followingUsername);

  if (!follower || !following || follower === following) {
    return false;
  }

  const users = getRegisteredUsers();

  const followerExists = users.some(
    (user) => normalizeUsername(user.username) === follower
  );

  const followingExists = users.some(
    (user) => normalizeUsername(user.username) === following
  );

  if (!followerExists || !followingExists) {
    return false;
  }

  const follows = getAllFollows();

  const alreadyFollowing = follows.some(
    (follow) =>
      follow.followerUsername === follower &&
      follow.followingUsername === following
  );

  if (alreadyFollowing) return false;

  follows.push({
    followerUsername: follower,
    followingUsername: following,
    createdAt: new Date().toISOString(),
  });

  saveFollows(follows);

  return true;
}

export function unfollowUser(
  followerUsername: string,
  followingUsername: string
): boolean {
  const follower = normalizeUsername(followerUsername);
  const following = normalizeUsername(followingUsername);

  const follows = getAllFollows();

  const updatedFollows = follows.filter(
    (follow) =>
      !(
        follow.followerUsername === follower &&
        follow.followingUsername === following
      )
  );

  if (updatedFollows.length === follows.length) {
    return false;
  }

  saveFollows(updatedFollows);

  return true;
}

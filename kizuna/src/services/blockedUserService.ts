
import { getRegisteredUsers } from "./authService";
import {
  getFollowers,
  getFollowing,
  unfollowUser,
} from "./followService";

const BLOCKED_KEY = "kizunaBlockedUsers";

function normalizeUsername(username: string): string {
  return username.trim().toLowerCase().replace(/^@/, "");
}

function getAllBlockedUsers(): Record<string, string[]> {
  try {
    const stored = JSON.parse(
      localStorage.getItem(BLOCKED_KEY) || "{}"
    );

    if (!stored || typeof stored !== "object" || Array.isArray(stored)) {
      return {};
    }

    const result: Record<string, string[]> = {};

    Object.entries(stored).forEach(([username, blocked]) => {
      if (!Array.isArray(blocked)) return;

      result[normalizeUsername(username)] = [
        ...new Set(
          blocked
            .filter((name): name is string => typeof name === "string")
            .map(normalizeUsername)
            .filter(Boolean)
        ),
      ];
    });

    return result;
  } catch {
    return {};
  }
}

function saveAllBlockedUsers(
  blockedUsers: Record<string, string[]>
): void {
  localStorage.setItem(BLOCKED_KEY, JSON.stringify(blockedUsers));

  window.dispatchEvent(new Event("kizunaBlockedUsersUpdated"));
}

export function getBlockedUsers(username: string): string[] {
  const currentUser = normalizeUsername(username);

  if (!currentUser) return [];

  return getAllBlockedUsers()[currentUser] || [];
}

export function isUserBlocked(
  blockerUsername: string,
  blockedUsername: string
): boolean {
  const blocker = normalizeUsername(blockerUsername);
  const blocked = normalizeUsername(blockedUsername);

  if (!blocker || !blocked) return false;

  return getBlockedUsers(blocker).includes(blocked);
}

export function hasBlockingRelationship(
  firstUsername: string,
  secondUsername: string
): boolean {
  return (
    isUserBlocked(firstUsername, secondUsername) ||
    isUserBlocked(secondUsername, firstUsername)
  );
}

export function blockUser(
  blockerUsername: string,
  blockedUsername: string
): boolean {
  const blocker = normalizeUsername(blockerUsername);
  const blocked = normalizeUsername(blockedUsername);

  if (!blocker || !blocked || blocker === blocked) {
    return false;
  }

  const users = getRegisteredUsers();

  const blockerExists = users.some(
    (user) => normalizeUsername(user.username) === blocker
  );

  const blockedExists = users.some(
    (user) => normalizeUsername(user.username) === blocked
  );

  if (!blockerExists || !blockedExists) {
    return false;
  }

  const allBlockedUsers = getAllBlockedUsers();
  const currentList = allBlockedUsers[blocker] || [];

  if (currentList.includes(blocked)) {
    return false;
  }

  allBlockedUsers[blocker] = [...currentList, blocked];

  saveAllBlockedUsers(allBlockedUsers);

  // Remove the follow relationship in both directions.
  if (getFollowing(blocker).includes(blocked)) {
    unfollowUser(blocker, blocked);
  }

  if (getFollowers(blocker).includes(blocked)) {
    unfollowUser(blocked, blocker);
  }

  return true;
}

export function unblockUser(
  blockerUsername: string,
  blockedUsername: string
): boolean {
  const blocker = normalizeUsername(blockerUsername);
  const blocked = normalizeUsername(blockedUsername);

  if (!blocker || !blocked) return false;

  const allBlockedUsers = getAllBlockedUsers();
  const currentList = allBlockedUsers[blocker] || [];

  if (!currentList.includes(blocked)) {
    return false;
  }

  allBlockedUsers[blocker] = currentList.filter(
    (username) => username !== blocked
  );

  saveAllBlockedUsers(allBlockedUsers);

  return true;
}

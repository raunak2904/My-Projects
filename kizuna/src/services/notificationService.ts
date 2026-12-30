
import type { Notification, NotificationType } from "../types/notification";
import { isUserBlocked } from "./blockedUserService";

const STORAGE_KEY = "kizunaNotifications";
const PREFERENCES_STORAGE_KEY = "kizunaNotificationPreferences";

export type NotificationPreferences = Record<NotificationType, boolean>;

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  follow: true,
  like: true,
  comment: true,
  reply: true,
  community: true,
  message: true,
  group_message: true,
};

function normalizeUsername(username: string): string {
  return username.trim().toLowerCase();
}

function notifyUpdate(): void {
  window.dispatchEvent(new Event("kizunaNotificationsUpdated"));
}

function getAllNotifications(): Notification[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return [];

    const parsed: unknown = JSON.parse(saved);

    if (!Array.isArray(parsed)) return [];

    return parsed.map((notification) => ({
      ...notification,
      recipientUsername: normalizeUsername(notification.recipientUsername || ""),
      actorUsername: normalizeUsername(notification.actorUsername || ""),
    })) as Notification[];
  } catch {
    return [];
  }
}

function saveAllNotifications(notifications: Notification[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(notifications));
  notifyUpdate();
}

type StoredPreferences = Record<string, Partial<NotificationPreferences>>;

function getAllPreferences(): StoredPreferences {
  try {
    const saved = localStorage.getItem(PREFERENCES_STORAGE_KEY);
    if (!saved) return {};

    const parsed: unknown = JSON.parse(saved);

    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }

    return parsed as StoredPreferences;
  } catch {
    return {};
  }
}

export function getNotificationPreferences(
  username: string
): NotificationPreferences {
  const target = normalizeUsername(username);

  if (!target) return { ...DEFAULT_NOTIFICATION_PREFERENCES };

  const saved = getAllPreferences()[target] || {};

  return {
    follow: saved.follow ?? true,
    like: saved.like ?? true,
    comment: saved.comment ?? true,
    reply: saved.reply ?? true,
    community: saved.community ?? true,
    message: saved.message ?? true,
    group_message: saved.group_message ?? true,
  };
}

export function updateNotificationPreference(
  username: string,
  type: NotificationType,
  enabled: boolean
): void {
  const target = normalizeUsername(username);
  if (!target) return;

  const allPreferences = getAllPreferences();
  const currentPreferences = getNotificationPreferences(target);

  allPreferences[target] = {
    ...currentPreferences,
    [type]: enabled,
  };

  localStorage.setItem(
    PREFERENCES_STORAGE_KEY,
    JSON.stringify(allPreferences)
  );

  notifyUpdate();
}

export function getNotifications(username: string): Notification[] {
  const target = normalizeUsername(username);

  if (!target) return [];

  return getAllNotifications()
    .filter((notification) => {
      if (notification.recipientUsername !== target) {
        return false;
      }

      // Hide direct-message notifications from users this account blocked.
      // Group-message notifications are deliberately unaffected.
      if (
        notification.type === "message" &&
        isUserBlocked(target, notification.actorUsername)
      ) {
        return false;
      }

      return true;
    })
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() -
        new Date(a.createdAt).getTime()
    );
}

export function getUnreadNotificationCount(username: string): number {
  return getNotifications(username).filter(
    (notification) => !notification.isRead
  ).length;
}

type CreateNotificationInput = {
  recipientUsername: string;
  actorUsername: string;
  actorName: string;
  actorProfileImage?: string;
  type: NotificationType;
  message: string;
  targetId?: string;
  targetType?: NonNullable<Notification["targetType"]>;
};

export function createNotification(
  input: CreateNotificationInput
): Notification | null {
  const recipientUsername = normalizeUsername(input.recipientUsername);
  const actorUsername = normalizeUsername(input.actorUsername);

  if (
    !recipientUsername ||
    !actorUsername ||
    recipientUsername === actorUsername
  ) {
    return null;
  }

  // Blocked direct messages must not create notifications.
  // Shared group messages remain allowed.
  if (
    input.type === "message" &&
    isUserBlocked(recipientUsername, actorUsername)
  ) {
    return null;
  }

  const preferences = getNotificationPreferences(recipientUsername);

  if (!preferences[input.type]) {
    return null;
  }

  const notifications = getAllNotifications();

  const notification: Notification = {
    id: crypto.randomUUID(),
    recipientUsername,
    actorUsername,
    actorName: input.actorName,
    type: input.type,
    message: input.message,
    isRead: false,
    createdAt: new Date().toISOString(),
    ...(input.actorProfileImage !== undefined
      ? { actorProfileImage: input.actorProfileImage }
      : {}),
    ...(input.targetId !== undefined
      ? { targetId: input.targetId }
      : {}),
    ...(input.targetType !== undefined
      ? { targetType: input.targetType }
      : {}),
  };

  notifications.push(notification);
  saveAllNotifications(notifications);

  return notification;
}

export function markNotificationAsRead(
  notificationId: string,
  username: string
): void {
  const target = normalizeUsername(username);
  if (!target) return;

  const notifications = getAllNotifications();

  saveAllNotifications(
    notifications.map((notification) =>
      notification.id === notificationId &&
      notification.recipientUsername === target
        ? { ...notification, isRead: true }
        : notification
    )
  );
}

export function markAllNotificationsAsRead(username: string): void {
  const target = normalizeUsername(username);
  if (!target) return;

  const notifications = getAllNotifications();

  saveAllNotifications(
    notifications.map((notification) =>
      notification.recipientUsername === target
        ? { ...notification, isRead: true }
        : notification
    )
  );
}

export function deleteNotification(
  notificationId: string,
  username: string
): void {
  const target = normalizeUsername(username);
  if (!target) return;

  const notifications = getAllNotifications();

  saveAllNotifications(
    notifications.filter(
      (notification) =>
        !(
          notification.id === notificationId &&
          notification.recipientUsername === target
        )
    )
  );
}

export function clearNotifications(username: string): void {
  const target = normalizeUsername(username);
  if (!target) return;

  saveAllNotifications(
    getAllNotifications().filter(
      (notification) =>
        notification.recipientUsername !== target
    )
  );
}

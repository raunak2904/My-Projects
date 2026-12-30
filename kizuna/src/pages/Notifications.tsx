
import { useEffect, useMemo, useState } from "react";
import type { Notification } from "../types/notification";
import {
  clearNotifications,
  deleteNotification,
  getNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  createNotification,
} from "../services/notificationService";
import {
  followUser,
  isFollowing,
} from "../services/followService";

type SavedUser = {
  username?: string;
  fullName?: string;
  profileImage?: string;
};

function getCurrentUser(): SavedUser | null {
  try {
    const saved = sessionStorage.getItem("kizunaUser");
    return saved ? (JSON.parse(saved) as SavedUser) : null;
  } catch {
    return null;
  }
}

function formatTime(date: string): string {
  const timestamp = new Date(date).getTime();

  if (Number.isNaN(timestamp)) return "";

  const difference = Math.max(0, Date.now() - timestamp);
  const minutes = Math.floor(difference / 60000);

  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;

  return new Date(date).toLocaleDateString();
}

function getNotificationIcon(type: Notification["type"]): string {
  switch (type) {
    case "follow":
      return "👤";
    case "like":
      return "❤️";
    case "comment":
      return "💬";
    case "reply":
      return "↩️";
    case "community":
      return "👥";
    case "message":
      return "✉️";
    case "group_message":
      return "👥";
    default:
      return "🔔";
  }
}

function Notifications() {
  const [currentUser] = useState<SavedUser | null>(getCurrentUser);
  const username = currentUser?.username?.trim().toLowerCase() || "";

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [activeFilter, setActiveFilter] = useState<"all" | "unread">("all");
  const [, setFollowVersion] = useState(0);

  const refreshNotifications = () => {
    if (!username) {
      setNotifications([]);
      return;
    }

    setNotifications(getNotifications(username));
  };

  useEffect(() => {
    if (!username) {
      setNotifications([]);
      return;
    }

    // Automatically mark existing notifications as read on page entry.
    markAllNotificationsAsRead(username);

    // Load the updated notification list.
    refreshNotifications();

    window.addEventListener(
      "kizunaNotificationsUpdated",
      refreshNotifications
    );

    window.addEventListener(
      "kizunaBlockedUsersUpdated",
      refreshNotifications
    );

    window.addEventListener("storage", refreshNotifications);

    return () => {
      window.removeEventListener(
        "kizunaNotificationsUpdated",
        refreshNotifications
      );

      window.removeEventListener(
        "kizunaBlockedUsersUpdated",
        refreshNotifications
      );

      window.removeEventListener("storage", refreshNotifications);
    };
  }, [username]);

  const unreadCount = useMemo(
    () => notifications.filter((item) => !item.isRead).length,
    [notifications]
  );

  const visibleNotifications = useMemo(
    () =>
      activeFilter === "unread"
        ? notifications.filter((item) => !item.isRead)
        : notifications,
    [notifications, activeFilter]
  );

  const handleMarkRead = (id: string) => {
    markNotificationAsRead(id, username);
    refreshNotifications();
  };

  const handleMarkAllRead = () => {
    markAllNotificationsAsRead(username);
    refreshNotifications();
  };

  const handleDelete = (id: string) => {
    deleteNotification(id, username);
    refreshNotifications();
  };

  const handleClearAll = () => {
    if (!window.confirm("Delete all your notifications?")) return;

    clearNotifications(username);
    refreshNotifications();
  };

  const handleFollowBack = (notification: Notification) => {
    const actorUsername = notification.actorUsername?.trim().toLowerCase();

    if (!username || !actorUsername || actorUsername === username) {
      return;
    }

    if (isFollowing(username, actorUsername)) {
      setFollowVersion((previous) => previous + 1);
      return;
    }

    const followed = followUser(username, actorUsername);

    if (!followed) {
      window.alert(
        "Unable to follow this user. Please check that both accounts are registered."
      );
      return;
    }

    createNotification({
      recipientUsername: actorUsername,
      actorUsername: username,
      actorName: currentUser?.fullName || username,
      ...(currentUser?.profileImage
        ? { actorProfileImage: currentUser.profileImage }
        : {}),
      type: "follow",
      message: "started following you.",
    });

    window.dispatchEvent(new Event("kizunaFollowsUpdated"));
    setFollowVersion((previous) => previous + 1);
  };

  return (
    <main
      className="min-h-screen px-4 py-8 transition-colors duration-300 sm:px-6"
      style={{
        background: "var(--bg-primary)",
        color: "var(--text-primary)",
      }}
    >
      <div className="mx-auto max-w-3xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Notifications
            </h1>
            <p
              className="mt-2 text-sm"
              style={{ color: "var(--text-secondary)" }}
            >
              Stay updated with what's happening on Kizuna.
            </p>
          </div>

          {notifications.length > 0 && (
            <button
              onClick={handleClearAll}
              className="rounded-lg border px-4 py-2 text-sm font-medium transition hover:opacity-75"
              style={{
                borderColor: "var(--border)",
                color: "var(--text-secondary)",
              }}
            >
              Clear all
            </button>
          )}
        </div>

        <div
          className="mb-5 flex items-center justify-between gap-3 border-b"
          style={{ borderColor: "var(--border)" }}
        >
          <div className="flex gap-6">
            <button
              onClick={() => setActiveFilter("all")}
              className="relative pb-3 text-sm font-semibold transition"
              style={{
                color:
                  activeFilter === "all"
                    ? "var(--accent-hover)"
                    : "var(--text-secondary)",
              }}
            >
              All
              {activeFilter === "all" && (
                <span
                  className="absolute bottom-0 left-0 h-0.5 w-full rounded-full"
                  style={{ background: "var(--accent)" }}
                />
              )}
            </button>

            <button
              onClick={() => setActiveFilter("unread")}
              className="relative pb-3 text-sm font-semibold transition"
              style={{
                color:
                  activeFilter === "unread"
                    ? "var(--accent-hover)"
                    : "var(--text-secondary)",
              }}
            >
              Unread
              {unreadCount > 0 && (
                <span className="ml-2 rounded-full bg-violet-500/15 px-2 py-0.5 text-xs text-violet-400">
                  {unreadCount}
                </span>
              )}
              {activeFilter === "unread" && (
                <span
                  className="absolute bottom-0 left-0 h-0.5 w-full rounded-full"
                  style={{ background: "var(--accent)" }}
                />
              )}
            </button>
          </div>

          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllRead}
              className="pb-3 text-xs font-semibold transition hover:opacity-70"
              style={{ color: "var(--accent-hover)" }}
            >
              Mark all as read
            </button>
          )}
        </div>

        {!username ? (
          <div
            className="rounded-2xl border p-10 text-center"
            style={{
              background: "var(--bg-card)",
              borderColor: "var(--border)",
            }}
          >
            <p className="font-semibold">
              Sign in to view notifications
            </p>
          </div>
        ) : visibleNotifications.length === 0 ? (
          <div
            className="rounded-2xl border px-6 py-16 text-center"
            style={{
              background: "var(--bg-card)",
              borderColor: "var(--border)",
            }}
          >
            <div className="mb-4 text-4xl">🔔</div>
            <h2 className="text-lg font-semibold">
              {activeFilter === "unread"
                ? "You're all caught up"
                : "No notifications yet"}
            </h2>
            <p
              className="mt-2 text-sm"
              style={{ color: "var(--text-secondary)" }}
            >
              {activeFilter === "unread"
                ? "You don't have any unread notifications."
                : "When something happens, you'll see it here."}
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {visibleNotifications.map((notification) => {
              const canFollowBack =
                notification.type === "follow" &&
                notification.actorUsername.toLowerCase() !== username;

              const isAlreadyFollowing = canFollowBack
                ? isFollowing(username, notification.actorUsername)
                : false;

              return (
                <article
                  key={notification.id}
                  className="group flex items-start gap-3 rounded-2xl border p-4 transition"
                  style={{
                    background: notification.isRead
                      ? "var(--bg-card)"
                      : "color-mix(in srgb, var(--accent) 7%, var(--bg-card))",
                    borderColor: "var(--border)",
                  }}
                >
                  <div className="relative shrink-0">
                    {notification.actorProfileImage ? (
                      <img
                        src={notification.actorProfileImage}
                        alt=""
                        className="h-11 w-11 rounded-full object-cover"
                      />
                    ) : (
                      <div
                        className="flex h-11 w-11 items-center justify-center rounded-full text-lg"
                        style={{
                          background:
                            "color-mix(in srgb, var(--accent) 14%, transparent)",
                        }}
                      >
                        {getNotificationIcon(notification.type)}
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-sm leading-relaxed">
                      <span className="font-semibold">
                        {notification.actorName}
                      </span>{" "}
                      {notification.message}
                    </p>

                    <p
                      className="mt-1 text-xs"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      {formatTime(notification.createdAt)}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-3">
                      {canFollowBack && (
                        <button
                          type="button"
                          onClick={() => handleFollowBack(notification)}
                          disabled={isAlreadyFollowing}
                          className="rounded-lg px-4 py-2 text-xs font-semibold transition hover:opacity-90 disabled:cursor-default disabled:opacity-70"
                          style={
                            isAlreadyFollowing
                              ? {
                                  background: "var(--bg-secondary)",
                                  color: "var(--text-secondary)",
                                  border: "1px solid var(--border)",
                                }
                              : {
                                  background: "var(--accent)",
                                  color: "white",
                                }
                          }
                        >
                          {isAlreadyFollowing ? "Following" : "Follow Back"}
                        </button>
                      )}

                      {!notification.isRead && (
                        <button
                          onClick={() => handleMarkRead(notification.id)}
                          className="text-xs font-semibold"
                          style={{ color: "var(--accent-hover)" }}
                        >
                          Mark as read
                        </button>
                      )}

                      <button
                        onClick={() => handleDelete(notification.id)}
                        className="text-xs font-medium transition hover:text-red-500"
                        style={{ color: "var(--text-secondary)" }}
                      >
                        Delete
                      </button>
                    </div>
                  </div>

                  {!notification.isRead && (
                    <span
                      className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ background: "var(--accent)" }}
                      title="Unread"
                    />
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}

export default Notifications;

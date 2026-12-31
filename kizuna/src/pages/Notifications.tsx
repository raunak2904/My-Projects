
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

    markAllNotificationsAsRead(username);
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
      className="kizuna-notifications min-h-screen px-4 py-8 transition-colors duration-300 sm:px-6"
      style={{
        background: "var(--bg-primary)",
        color: "var(--text-primary)",
      }}
    >
      <div className="kizuna-notifications-content mx-auto max-w-3xl">
        {/* Page heading */}
        <div className="kizuna-notifications-heading mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="kizuna-notifications-eyebrow mb-2 text-xs font-semibold uppercase tracking-widest">
              YOUR ACTIVITY
            </p>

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
              type="button"
              onClick={handleClearAll}
              className="kizuna-clear-notifications rounded-xl border px-4 py-2.5 text-sm font-medium transition"
              style={{
                borderColor: "var(--border)",
                color: "var(--text-secondary)",
              }}
            >
              Clear all
            </button>
          )}
        </div>

        {/* Filters */}
        <div className="kizuna-notification-toolbar mb-5 flex items-center justify-between gap-3 border-b">
          <div className="kizuna-notification-tabs flex gap-6">
            <button
              type="button"
              onClick={() => setActiveFilter("all")}
              aria-pressed={activeFilter === "all"}
              className={`kizuna-notification-tab relative pb-3 text-sm font-semibold transition ${
                activeFilter === "all" ? "is-active" : ""
              }`}
            >
              All
            </button>

            <button
              type="button"
              onClick={() => setActiveFilter("unread")}
              aria-pressed={activeFilter === "unread"}
              className={`kizuna-notification-tab relative flex items-center gap-2 pb-3 text-sm font-semibold transition ${
                activeFilter === "unread" ? "is-active" : ""
              }`}
            >
              Unread

              {unreadCount > 0 && (
                <span className="kizuna-unread-count rounded-full px-2 py-0.5 text-xs font-bold">
                  {unreadCount}
                </span>
              )}
            </button>
          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="kizuna-mark-all mb-3 text-xs font-semibold transition"
            >
              Mark all as read
            </button>
          )}
        </div>

        {/* Content */}
        {!username ? (
          <div className="kizuna-notification-empty rounded-2xl border p-10 text-center">
            <p className="font-semibold">
              Sign in to view notifications
            </p>
          </div>
        ) : visibleNotifications.length === 0 ? (
          <div className="kizuna-notification-empty rounded-2xl border px-6 py-16 text-center">
            <div className="kizuna-notification-empty-icon mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl text-3xl">
              {activeFilter === "unread" ? "✓" : "🔔"}
            </div>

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
          <div className="kizuna-notification-list space-y-3">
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
                  className={`kizuna-notification-card group flex items-start gap-3 rounded-2xl border p-4 transition ${
                    notification.isRead ? "" : "is-unread"
                  }`}
                >
                  {/* Actor avatar */}
                  <div className="kizuna-notification-avatar-wrap relative shrink-0">
                    {notification.actorProfileImage ? (
                      <img
                        src={notification.actorProfileImage}
                        alt=""
                        className="kizuna-notification-avatar h-11 w-11 rounded-full object-cover"
                      />
                    ) : (
                      <div className="kizuna-notification-avatar kizuna-notification-icon flex h-11 w-11 items-center justify-center rounded-full text-lg">
                        {getNotificationIcon(notification.type)}
                      </div>
                    )}
                  </div>

                  {/* Notification details */}
                  <div className="min-w-0 flex-1">
                    <p className="kizuna-notification-message text-sm leading-relaxed">
                      <span className="font-semibold">
                        {notification.actorName}
                      </span>{" "}
                      {notification.message}
                    </p>

                    <p
                      className="kizuna-notification-time mt-1 text-xs"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      {formatTime(notification.createdAt)}
                    </p>

                    {/* Actions */}
                    <div className="kizuna-notification-actions mt-3 flex flex-wrap items-center gap-3">
                      {canFollowBack && (
                        <button
                          type="button"
                          onClick={() => handleFollowBack(notification)}
                          disabled={isAlreadyFollowing}
                          className="kizuna-follow-back rounded-xl px-4 py-2.5 text-xs font-semibold transition disabled:cursor-default"
                        >
                          {isAlreadyFollowing ? "Following" : "Follow Back"}
                        </button>
                      )}

                      {!notification.isRead && (
                        <button
                          type="button"
                          onClick={() => handleMarkRead(notification.id)}
                          className="kizuna-notification-action text-xs font-semibold"
                        >
                          Mark as read
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleDelete(notification.id)}
                        className="kizuna-delete-notification text-xs font-medium transition"
                      >
                        Delete
                      </button>
                    </div>
                  </div>

                  {!notification.isRead && (
                    <span
                      className="kizuna-unread-dot mt-2 h-2.5 w-2.5 shrink-0 rounded-full"
                      title="Unread"
                      aria-label="Unread notification"
                    />
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>

      <style>{`
        .kizuna-notifications {
          --notification-sea-glass: #78aaa3;
          --notification-sage: #a3c4b5;
          --notification-aqua: #83b8c2;
        }

        .kizuna-notifications-eyebrow {
          color: var(--notification-sea-glass);
        }

        .kizuna-notification-toolbar {
          border-color: var(--border);
        }

        .kizuna-notification-tab {
          color: var(--text-secondary);
        }

        .kizuna-notification-tab.is-active {
          color: var(--notification-sea-glass);
        }

        .kizuna-notification-tab.is-active::after {
          content: "";
          position: absolute;
          bottom: 0;
          left: 0;
          width: 100%;
          height: 2px;
          border-radius: 999px;
          background: var(--notification-sea-glass);
        }

        .kizuna-unread-count {
          background: rgba(120, 170, 163, 0.16);
          color: var(--notification-sea-glass);
        }

        .kizuna-mark-all,
        .kizuna-notification-action {
          color: var(--notification-sea-glass);
        }

        .kizuna-clear-notifications:hover {
          border-color: var(--notification-sea-glass) !important;
          color: var(--notification-sea-glass) !important;
          background: rgba(120, 170, 163, 0.07);
        }

        .kizuna-notification-card {
          background: var(--bg-card);
          border-color: var(--border);
        }

        .kizuna-notification-card.is-unread {
          background: color-mix(
            in srgb,
            var(--notification-sea-glass) 8%,
            var(--bg-card)
          );
          border-color: rgba(120, 170, 163, 0.3);
        }

        .kizuna-notification-avatar {
          border: 1px solid rgba(120, 170, 163, 0.2);
        }

        .kizuna-notification-icon {
          background: rgba(120, 170, 163, 0.13);
        }

        .kizuna-follow-back {
          background: var(--notification-sea-glass);
          color: #102323;
        }

        .kizuna-follow-back:hover:not(:disabled) {
          background: #8bb9b1;
        }

        .kizuna-follow-back:disabled {
          background: var(--bg-secondary);
          border: 1px solid var(--border);
          color: var(--text-secondary);
          opacity: 1;
        }

        .kizuna-delete-notification {
          color: var(--text-secondary);
        }

        .kizuna-delete-notification:hover {
          color: #ef6464;
        }

        .kizuna-unread-dot {
          background: var(--notification-sea-glass);
          box-shadow: 0 0 0 4px rgba(120, 170, 163, 0.1);
        }

        .kizuna-notification-empty {
          background: var(--bg-card);
          border-color: var(--border);
        }

        .kizuna-notification-empty-icon {
          background: rgba(120, 170, 163, 0.1);
          border: 1px solid rgba(120, 170, 163, 0.2);
          color: var(--notification-sea-glass);
        }

        .kizuna-notifications button:focus-visible {
          outline: 2px solid var(--notification-sea-glass);
          outline-offset: 3px;
        }

        @media (max-width: 639px) {
          .kizuna-notifications {
            min-height: 100dvh;
            padding: 22px 13px calc(104px + env(safe-area-inset-bottom));
          }

          .kizuna-notifications-content {
            width: 100%;
          }

          .kizuna-notifications-heading {
            align-items: flex-start;
            gap: 12px;
            margin-bottom: 25px;
          }

          .kizuna-notifications-heading h1 {
            font-size: 25px;
            letter-spacing: -0.04em;
          }

          .kizuna-notifications-heading p:not(.kizuna-notifications-eyebrow) {
            max-width: 250px;
            font-size: 12px;
            line-height: 1.6;
          }

          .kizuna-notifications-eyebrow {
            font-size: 9px;
            letter-spacing: 0.16em;
          }

          .kizuna-clear-notifications {
            padding: 9px 11px;
            border-radius: 11px;
            font-size: 11px;
            white-space: nowrap;
          }

          .kizuna-notification-toolbar {
            align-items: center;
            margin-bottom: 16px;
          }

          .kizuna-notification-tabs {
            gap: 22px;
          }

          .kizuna-notification-tab {
            min-height: 42px;
            padding-bottom: 12px;
            font-size: 13px;
          }

          .kizuna-mark-all {
            max-width: 112px;
            margin-bottom: 11px;
            text-align: right;
            font-size: 10px;
            line-height: 1.4;
          }

          .kizuna-notification-list {
            display: flex;
            flex-direction: column;
            gap: 10px;
          }

          .kizuna-notification-card {
            gap: 11px;
            padding: 13px 11px;
            border-radius: 17px;
          }

          .kizuna-notification-avatar {
            width: 42px;
            height: 42px;
          }

          .kizuna-notification-icon {
            font-size: 17px;
          }

          .kizuna-notification-message {
            font-size: 12px;
            line-height: 1.65;
            overflow-wrap: anywhere;
          }

          .kizuna-notification-time {
            margin-top: 4px;
            font-size: 10px;
          }

          .kizuna-notification-actions {
            gap: 8px 13px;
            margin-top: 11px;
          }

          .kizuna-notification-actions button {
            min-height: 36px;
            padding-top: 8px;
            padding-bottom: 8px;
            font-size: 10px;
          }

          .kizuna-follow-back {
            padding-inline: 13px;
            border-radius: 10px;
          }

          .kizuna-notification-action,
          .kizuna-delete-notification {
            padding-inline: 2px;
          }

          .kizuna-unread-dot {
            width: 8px;
            height: 8px;
            margin-top: 6px;
          }

          .kizuna-notification-empty {
            padding: 48px 20px;
            border-radius: 20px;
          }

          .kizuna-notification-empty h2 {
            font-size: 16px;
          }

          .kizuna-notification-empty p {
            font-size: 12px;
            line-height: 1.65;
          }
        }

        @media (max-width: 360px) {
          .kizuna-notifications {
            padding-inline: 10px;
          }

          .kizuna-notification-card {
            gap: 9px;
            padding-inline: 9px;
          }

          .kizuna-notification-avatar {
            width: 38px;
            height: 38px;
          }

          .kizuna-notification-message {
            font-size: 11px;
          }

          .kizuna-notification-actions {
            gap: 6px 10px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .kizuna-notifications *,
          .kizuna-notifications *::before,
          .kizuna-notifications *::after {
            scroll-behavior: auto !important;
            animation-duration: 0.01ms !important;
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>
    </main>
  );
}

export default Notifications;

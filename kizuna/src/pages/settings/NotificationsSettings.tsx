
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  getNotificationPreferences,
  updateNotificationPreference,
} from "../../services/notificationService";
import type { NotificationType } from "../../types/notification";

const notificationOptions: {
  type: NotificationType;
  title: string;
  description: string;
}[] = [
  {
    type: "follow",
    title: "New followers",
    description: "When someone starts following you.",
  },
  {
    type: "like",
    title: "Likes",
    description: "When someone likes your post.",
  },
  {
    type: "comment",
    title: "Comments",
    description: "When someone comments on your post.",
  },
  {
    type: "reply",
    title: "Replies",
    description: "When someone replies to your comment.",
  },
  {
    type: "community",
    title: "Community activity",
    description: "Updates related to your communities.",
  },
  {
    type: "message",
    title: "Personal messages",
    description: "When someone sends you a personal message.",
  },
  {
    type: "group_message",
    title: "Group messages",
    description: "Messages sent in your group conversations.",
  },
];

function getCurrentUsername(): string {
  try {
    const user = sessionStorage.getItem("kizunaUser");

    if (!user) return "";

    return JSON.parse(user).username?.toLowerCase() || "";
  } catch {
    return "";
  }
}

function NotificationsSettings() {
  const [username] = useState(getCurrentUsername);
  const [preferences, setPreferences] = useState<
    Record<NotificationType, boolean> | null
  >(null);

  useEffect(() => {
    if (!username) return;

    setPreferences(getNotificationPreferences(username));
  }, [username]);

const handleToggle = (type: NotificationType, enabled: boolean) => {
  if (!username) return;

  updateNotificationPreference(username, type, enabled);

  setPreferences(getNotificationPreferences(username));
};

  if (!username) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Please log in to manage your notification preferences.
        </p>
        <Link
          to="/login"
          className="mt-4 inline-block text-sm font-semibold text-violet-600 hover:text-violet-500"
        >
          Log in
        </Link>
      </div>
    );
  }

  if (!preferences) return null;

  return (
    <main className="min-h-[60vh] px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-2xl">
        <Link
          to="/settings"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-violet-600 dark:text-slate-400 dark:hover:text-violet-400"
        >
          <span aria-hidden="true">←</span>
          Back to Settings
        </Link>

        <div className="mt-7">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Notifications
          </h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Choose which activities you want to receive notifications about.
          </p>
        </div>

        <div className="mt-8 divide-y divide-slate-200 dark:divide-slate-800">
          {notificationOptions.map((option) => (
            <div
              key={option.type}
              className="flex items-center justify-between gap-5 py-5"
            >
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  {option.title}
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  {option.description}
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={preferences[option.type]}
                aria-label={option.title}
                onClick={() =>
                  handleToggle(option.type, !preferences[option.type])
                }
                className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950 ${
                  preferences[option.type]
                    ? "bg-violet-600"
                    : "bg-slate-300 dark:bg-slate-700"
                }`}
              >
                <span
                  className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                    preferences[option.type] ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}

export default NotificationsSettings;

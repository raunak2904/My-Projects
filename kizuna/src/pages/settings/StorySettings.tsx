import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getRegisteredUsers } from "../../services/authService";
import type { UserProfile } from "../../services/authService";

type Audience = "everyone" | "followers" | "close_friends";
type StoryReplies = "everyone" | "following" | "off";

interface StoryPreferences {
  storyAudience: Audience;
  hiddenFrom: string[];
  storyReplies: StoryReplies;
  allowStorySharing: boolean;
  allowStoryResharing: boolean;
  liveAudience: Audience;
  allowLiveRequests: boolean;
  allowStoryLocation: boolean;
}

const STORAGE_KEY = "kizunaStorySettings";

const DEFAULT_PREFERENCES: StoryPreferences = {
  storyAudience: "everyone",
  hiddenFrom: [],
  storyReplies: "everyone",
  allowStorySharing: true,
  allowStoryResharing: true,
  liveAudience: "everyone",
  allowLiveRequests: true,
  allowStoryLocation: false,
};

function getCurrentUsername(): string {
  try {
    const user = sessionStorage.getItem("kizunaUser");

    if (!user) return "";

    return JSON.parse(user).username?.toLowerCase() || "";
  } catch {
    return "";
  }
}

function getPreferences(username: string): StoryPreferences {
  try {
    const stored = JSON.parse(
      localStorage.getItem(STORAGE_KEY) || "{}"
    );

    const saved = stored[username] || {};

    return {
      ...DEFAULT_PREFERENCES,
      ...saved,
      hiddenFrom: Array.isArray(saved.hiddenFrom)
        ? saved.hiddenFrom
        : [],
    };
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

function savePreferences(
  username: string,
  preferences: StoryPreferences
): void {
  try {
    const stored = JSON.parse(
      localStorage.getItem(STORAGE_KEY) || "{}"
    );

    stored[username] = preferences;

    localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));

    window.dispatchEvent(
      new Event("kizunaStorySettingsUpdated")
    );
  } catch {
    console.error("Unable to save story preferences.");
  }
}

function StorySettings() {
  const [username] = useState(getCurrentUsername);

  const [preferences, setPreferences] =
    useState<StoryPreferences | null>(null);

  const [users, setUsers] = useState<UserProfile[]>([]);
  const [showHiddenUsers, setShowHiddenUsers] = useState(false);

  useEffect(() => {
    if (!username) return;

    setPreferences(getPreferences(username));

    setUsers(
      getRegisteredUsers().filter(
        (user) => user.username.toLowerCase() !== username
      )
    );
  }, [username]);

  const updatePreference = <K extends keyof StoryPreferences>(
    key: K,
    value: StoryPreferences[K]
  ) => {
    if (!username || !preferences) return;

    const updated = {
      ...preferences,
      [key]: value,
    };

    setPreferences(updated);
    savePreferences(username, updated);
  };

  const toggle = (
    key:
      | "allowStorySharing"
      | "allowStoryResharing"
      | "allowLiveRequests"
      | "allowStoryLocation"
  ) => {
    if (!preferences) return;

    updatePreference(key, !preferences[key]);
  };

  const toggleHiddenUser = (targetUsername: string) => {
    if (!preferences) return;

    const normalized = targetUsername.toLowerCase();

    const updated = preferences.hiddenFrom.includes(normalized)
      ? preferences.hiddenFrom.filter(
          (name) => name !== normalized
        )
      : [...preferences.hiddenFrom, normalized];

    updatePreference("hiddenFrom", updated);
  };

  const renderToggle = (
    title: string,
    description: string,
    preferenceKey:
      | "allowStorySharing"
      | "allowStoryResharing"
      | "allowLiveRequests"
      | "allowStoryLocation"
  ) => {
    const enabled = preferences![preferenceKey];

    return (
      <div
        key={preferenceKey}
        className="flex items-center justify-between gap-4 py-5 first:pt-2 last:pb-2"
      >
        <div className="min-w-0 flex-1">
          <h3
            className="text-sm font-semibold"
            style={{ color: "var(--text-primary)" }}
          >
            {title}
          </h3>

          <p
            className="mt-1 text-xs leading-relaxed sm:text-sm"
            style={{ color: "var(--text-secondary)" }}
          >
            {description}
          </p>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-label={title}
          onClick={() => toggle(preferenceKey)}
          className="relative h-7 w-12 shrink-0 rounded-full transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2"
          style={{
            backgroundColor: enabled
              ? "var(--accent)"
              : "var(--border)",
          }}
        >
          <span
            className={`absolute left-0.5 top-0.5 h-6 w-6 rounded-full bg-white shadow-sm transition-transform duration-200 ${
              enabled ? "translate-x-5" : "translate-x-0"
            }`}
          />
        </button>
      </div>
    );
  };

  const renderSelect = (
    title: string,
    description: string,
    value: Audience | StoryReplies,
    onChange: (value: string) => void,
    options: { value: string; label: string }[]
  ) => (
    <div className="flex flex-col gap-3 py-5 first:pt-2 sm:flex-row sm:items-center sm:justify-between sm:gap-5">
      <div className="min-w-0">
        <h3
          className="text-sm font-semibold"
          style={{ color: "var(--text-primary)" }}
        >
          {title}
        </h3>

        <p
          className="mt-1 text-xs leading-relaxed sm:text-sm"
          style={{ color: "var(--text-secondary)" }}
        >
          {description}
        </p>
      </div>

      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-label={title}
        className="h-11 w-full rounded-xl border px-3 text-sm outline-none transition focus:ring-2 focus:ring-[var(--accent)] sm:w-56 sm:shrink-0"
        style={{
          backgroundColor: "var(--bg-secondary)",
          borderColor: "var(--border)",
          color: "var(--text-primary)",
          colorScheme: "dark",
        }}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );

  if (!username) {
    return (
      <main
        className="mx-auto min-h-[60vh] max-w-2xl px-4 py-10"
        style={{ color: "var(--text-primary)" }}
      >
        <div
          className="rounded-2xl border p-6"
          style={{
            backgroundColor: "var(--bg-card)",
            borderColor: "var(--border)",
          }}
        >
          <p
            className="text-sm"
            style={{ color: "var(--text-secondary)" }}
          >
            Please log in to manage your story preferences.
          </p>

          <Link
            to="/login"
            className="mt-4 inline-flex font-semibold transition hover:opacity-80"
            style={{ color: "var(--accent)" }}
          >
            Log in
          </Link>
        </div>
      </main>
    );
  }

  if (!preferences) return null;

  const audienceOptions = [
    { value: "everyone", label: "Everyone" },
    { value: "followers", label: "Your followers" },
    { value: "close_friends", label: "Close Friends" },
  ];

  return (
    <main className="kizuna-story-settings min-h-[60vh] px-4 pb-28 pt-5 sm:px-8 sm:pb-10 sm:pt-8">
      <div className="mx-auto max-w-2xl">
        <Link
          to="/settings"
          className="inline-flex min-h-10 items-center gap-2 rounded-lg text-sm font-medium transition hover:opacity-75"
          style={{ color: "var(--text-secondary)" }}
        >
          <span aria-hidden="true">←</span>
          Back to Settings
        </Link>

        <header className="mb-7 mt-5 sm:mb-9 sm:mt-7">
          <div
            className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl"
            style={{
              background:
                "color-mix(in srgb, var(--accent) 14%, var(--bg-card))",
              color: "var(--accent)",
            }}
          >
            <svg
              className="h-6 w-6"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="3" y="3" width="18" height="18" rx="5" />
              <circle cx="12" cy="12" r="4" />
              <path d="M17.5 6.5h.01" />
            </svg>
          </div>

          <h1
            className="text-2xl font-bold tracking-tight sm:text-3xl"
            style={{ color: "var(--text-primary)" }}
          >
            Story, Live and Location
          </h1>

          <p
            className="mt-2 max-w-lg text-sm leading-relaxed"
            style={{ color: "var(--text-secondary)" }}
          >
            Control who can see and interact with your stories and live sessions.
          </p>
        </header>

        {/* Story privacy */}
        <section className="settings-section">
          <div className="mb-3">
            <h2
              className="text-base font-bold"
              style={{ color: "var(--text-primary)" }}
            >
              Story privacy
            </h2>
            <p
              className="mt-1 text-xs"
              style={{ color: "var(--text-secondary)" }}
            >
              Manage your story audience and replies.
            </p>
          </div>

          <div className="settings-card divide-y">
            {renderSelect(
              "Who can see your stories?",
              "Choose your default story audience.",
              preferences.storyAudience,
              (value) =>
                updatePreference("storyAudience", value as Audience),
              audienceOptions
            )}

            <div className="py-5">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h3
                    className="text-sm font-semibold"
                    style={{ color: "var(--text-primary)" }}
                  >
                    Hide story from
                  </h3>

                  <p
                    className="mt-1 text-xs leading-relaxed sm:text-sm"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Select accounts that should not see your stories.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowHiddenUsers((current) => !current)}
                  aria-expanded={showHiddenUsers}
                  className="min-h-10 shrink-0 rounded-lg px-3 text-sm font-semibold transition hover:bg-[var(--bg-hover)]"
                  style={{ color: "var(--accent)" }}
                >
                  {showHiddenUsers ? "Done" : "Manage"}
                </button>
              </div>

              <div
                className="mt-3 inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium"
                style={{
                  backgroundColor: "var(--bg-secondary)",
                  color: "var(--text-secondary)",
                }}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: "var(--accent)" }}
                />
                {preferences.hiddenFrom.length} accounts selected
              </div>

              {showHiddenUsers && (
                <div
                  className="mt-4 max-h-72 overflow-y-auto rounded-xl border"
                  style={{
                    backgroundColor: "var(--bg-secondary)",
                    borderColor: "var(--border)",
                  }}
                >
                  {users.length === 0 ? (
                    <p
                      className="p-4 text-sm"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      No other registered accounts found.
                    </p>
                  ) : (
                    users.map((user) => {
                      const selected = preferences.hiddenFrom.includes(
                        user.username.toLowerCase()
                      );

                      return (
                        <label
                          key={user.username}
                          className="flex min-h-[68px] cursor-pointer items-center gap-3 border-b px-3 py-3 last:border-0 transition hover:bg-[var(--bg-hover)] sm:px-4"
                          style={{ borderColor: "var(--border)" }}
                        >
                          {user.profileImage ? (
                            <img
                              src={user.profileImage}
                              alt=""
                              className="h-10 w-10 shrink-0 rounded-full border object-cover"
                              style={{ borderColor: "var(--border)" }}
                            />
                          ) : (
                            <div
                              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold"
                              style={{
                                backgroundColor:
                                  "color-mix(in srgb, var(--accent) 16%, var(--bg-card))",
                                color: "var(--accent)",
                              }}
                            >
                              {user.fullName?.charAt(0)?.toUpperCase() ||
                                user.username.charAt(0).toUpperCase()}
                            </div>
                          )}

                          <div className="min-w-0 flex-1">
                            <p
                              className="truncate text-sm font-semibold"
                              style={{ color: "var(--text-primary)" }}
                            >
                              {user.fullName || user.username}
                            </p>

                            <p
                              className="text-xs"
                              style={{ color: "var(--text-secondary)" }}
                            >
                              @{user.username}
                            </p>
                          </div>

                          <input
                            type="checkbox"
                            checked={selected}
                            onChange={() =>
                              toggleHiddenUser(user.username)
                            }
                            aria-label={`Hide story from ${user.username}`}
                            className="h-5 w-5 shrink-0 cursor-pointer accent-[var(--accent)]"
                          />
                        </label>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            {renderSelect(
              "Who can reply to your stories?",
              "Control who can respond to your stories.",
              preferences.storyReplies,
              (value) =>
                updatePreference("storyReplies", value as StoryReplies),
              [
                { value: "everyone", label: "Everyone" },
                { value: "following", label: "People you follow" },
                { value: "off", label: "Off" },
              ]
            )}
          </div>
        </section>

        {/* Story sharing */}
        <section className="settings-section">
          <div className="mb-3">
            <h2
              className="text-base font-bold"
              style={{ color: "var(--text-primary)" }}
            >
              Story sharing
            </h2>
            <p
              className="mt-1 text-xs"
              style={{ color: "var(--text-secondary)" }}
            >
              Control how other people can share your stories.
            </p>
          </div>

          <div className="settings-card divide-y">
            {renderToggle(
              "Allow story sharing",
              "Allow other people to share your stories.",
              "allowStorySharing"
            )}

            {renderToggle(
              "Allow story resharing",
              "Allow people mentioned in your stories to reshare them.",
              "allowStoryResharing"
            )}
          </div>
        </section>

        {/* Live privacy */}
        <section className="settings-section">
          <div className="mb-3">
            <h2
              className="text-base font-bold"
              style={{ color: "var(--text-primary)" }}
            >
              Live privacy
            </h2>
            <p
              className="mt-1 text-xs"
              style={{ color: "var(--text-secondary)" }}
            >
              Choose who can watch and participate in your live sessions.
            </p>
          </div>

          <div className="settings-card divide-y">
            {renderSelect(
              "Who can watch your live sessions?",
              "Choose your default live audience.",
              preferences.liveAudience,
              (value) =>
                updatePreference("liveAudience", value as Audience),
              audienceOptions
            )}

            {renderToggle(
              "Allow requests to join your live",
              "Let viewers request to participate in your live sessions.",
              "allowLiveRequests"
            )}
          </div>
        </section>

        {/* Location privacy */}
        <section className="settings-section">
          <div className="mb-3">
            <h2
              className="text-base font-bold"
              style={{ color: "var(--text-primary)" }}
            >
              Location privacy
            </h2>
            <p
              className="mt-1 text-xs"
              style={{ color: "var(--text-secondary)" }}
            >
              Decide whether stories can include location tags.
            </p>
          </div>

          <div className="settings-card divide-y">
            {renderToggle(
              "Allow location in stories",
              "Allow location tags to be attached to your stories. This is off by default.",
              "allowStoryLocation"
            )}
          </div>
        </section>

        <p
          className="mt-7 rounded-xl border px-4 py-3 text-xs leading-relaxed"
          style={{
            backgroundColor: "var(--bg-card)",
            borderColor: "var(--border)",
            color: "var(--text-secondary)",
          }}
        >
          Your preferences are saved automatically for this account.
        </p>
      </div>

      <style>{`
        .kizuna-story-settings .settings-section {
          margin-top: 28px;
        }

        .kizuna-story-settings .settings-card {
          border: 1px solid var(--border);
          border-radius: 18px;
          padding: 8px 18px;
          background: var(--bg-card);
          box-shadow: 0 5px 22px rgba(0, 0, 0, 0.07);
        }

        .kizuna-story-settings .settings-card > .divide-y > * {
          border-color: var(--border);
        }

        .kizuna-story-settings select {
          color-scheme: light dark;
        }

        @media (max-width: 639px) {
          .kizuna-story-settings .settings-section {
            margin-top: 24px;
          }

          .kizuna-story-settings .settings-card {
            border-radius: 16px;
            padding: 8px 14px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .kizuna-story-settings *,
          .kizuna-story-settings *::before,
          .kizuna-story-settings *::after {
            scroll-behavior: auto !important;
            transition-duration: 0.01ms !important;
            animation-duration: 0.01ms !important;
          }
        }
      `}</style>
    </main>
  );
}

export default StorySettings;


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
    return DEFAULT_PREFERENCES;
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

  const selectClass =
    "w-full max-w-60 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white";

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
        className="flex items-center justify-between gap-5 py-5"
      >
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            {title}
          </h3>

          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {description}
          </p>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-label={title}
          onClick={() => toggle(preferenceKey)}
          className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950 ${
            enabled
              ? "bg-violet-600"
              : "bg-slate-300 dark:bg-slate-700"
          }`}
        >
          <span
            className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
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
    <div className="flex flex-col justify-between gap-3 py-5 sm:flex-row sm:items-center sm:gap-5">
      <div>
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
          {title}
        </h3>

        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {description}
        </p>
      </div>

      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-label={title}
        className={selectClass}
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
      <div className="mx-auto max-w-2xl px-4 py-10">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Please log in to manage your story preferences.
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

  const audienceOptions = [
    { value: "everyone", label: "Everyone" },
    { value: "followers", label: "Your followers" },
    { value: "close_friends", label: "Close Friends" },
  ];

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
            Story, Live and Location
          </h1>

          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Control who can see and interact with your stories and live sessions.
          </p>
        </div>

        {/* Story privacy */}
        <section className="mt-9">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Story privacy
          </h2>

          <div className="mt-3 divide-y divide-slate-200 dark:divide-slate-800">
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
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Hide story from
                  </h3>

                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Select accounts that should not see your stories.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowHiddenUsers(!showHiddenUsers)}
                  className="shrink-0 text-sm font-semibold text-violet-600 hover:text-violet-500 dark:text-violet-400"
                >
                  {showHiddenUsers ? "Done" : "Manage"}
                </button>
              </div>

              <p className="mt-2 text-xs text-slate-400">
                {preferences.hiddenFrom.length} accounts selected
              </p>

              {showHiddenUsers && (
                <div className="mt-4 max-h-72 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800">
                  {users.length === 0 ? (
                    <p className="p-4 text-sm text-slate-500 dark:text-slate-400">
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
                          className="flex cursor-pointer items-center gap-3 border-b border-slate-100 px-4 py-3 last:border-0 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50"
                        >
                          {user.profileImage ? (
                            <img
                              src={user.profileImage}
                              alt=""
                              className="h-9 w-9 rounded-full object-cover"
                            />
                          ) : (
                            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-violet-100 text-sm font-bold text-violet-700 dark:bg-violet-500/20 dark:text-violet-300">
                              {user.fullName?.charAt(0)?.toUpperCase() ||
                                user.username.charAt(0).toUpperCase()}
                            </div>
                          )}

                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-slate-800 dark:text-white">
                              {user.fullName}
                            </p>

                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              @{user.username}
                            </p>
                          </div>

                          <input
                            type="checkbox"
                            checked={selected}
                            onChange={() =>
                              toggleHiddenUser(user.username)
                            }
                            className="h-4 w-4 accent-violet-600"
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
                updatePreference(
                  "storyReplies",
                  value as StoryReplies
                ),
              [
                { value: "everyone", label: "Everyone" },
                { value: "following", label: "People you follow" },
                { value: "off", label: "Off" },
              ]
            )}
          </div>
        </section>

        {/* Story sharing */}
        <section className="mt-9">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Story sharing
          </h2>

          <div className="mt-3 divide-y divide-slate-200 dark:divide-slate-800">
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
        <section className="mt-9">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Live privacy
          </h2>

          <div className="mt-3 divide-y divide-slate-200 dark:divide-slate-800">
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
        <section className="mt-9">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Location privacy
          </h2>

          <div className="mt-3 divide-y divide-slate-200 dark:divide-slate-800">
            {renderToggle(
              "Allow location in stories",
              "Allow location tags to be attached to your stories. This is off by default.",
              "allowStoryLocation"
            )}
          </div>
        </section>

        <p className="mt-8 text-xs text-slate-400 dark:text-slate-500">
          Your preferences are saved automatically for this account.
        </p>
      </div>
    </main>
  );
}

export default StorySettings;


import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

type PermissionLevel =
  | "everyone"
  | "following"
  | "followers"
  | "nobody";

interface MessagePreferences {
  whoCanMessage: PermissionLevel;
  whoCanAddToGroups: PermissionLevel;
  readReceipts: boolean;
  showActivityStatus: boolean;
  showLastActive: boolean;
  allowRequestReplies: boolean;
  allowMessageSharing: boolean;
  whoCanMention: PermissionLevel;
}

const DEFAULT_PREFERENCES: MessagePreferences = {
  whoCanMessage: "everyone",
  whoCanAddToGroups: "everyone",
  readReceipts: true,
  showActivityStatus: true,
  showLastActive: true,
  allowRequestReplies: true,
  allowMessageSharing: true,
  whoCanMention: "everyone",
};

const STORAGE_KEY = "kizunaMessageSettings";

function getCurrentUsername(): string {
  try {
    const user = sessionStorage.getItem("kizunaUser");

    if (!user) return "";

    return JSON.parse(user).username?.toLowerCase() || "";
  } catch {
    return "";
  }
}

function getPreferences(username: string): MessagePreferences {
  try {
    const stored = JSON.parse(
      localStorage.getItem(STORAGE_KEY) || "{}"
    );

    return {
      ...DEFAULT_PREFERENCES,
      ...(stored[username] || {}),
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

function savePreferences(
  username: string,
  preferences: MessagePreferences
): void {
  try {
    const stored = JSON.parse(
      localStorage.getItem(STORAGE_KEY) || "{}"
    );

    stored[username] = preferences;

    localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));

    window.dispatchEvent(
      new Event("kizunaMessageSettingsUpdated")
    );
  } catch {
    console.error("Unable to save message preferences.");
  }
}

function MessageSettings() {
  const [username] = useState(getCurrentUsername);

  const [preferences, setPreferences] =
    useState<MessagePreferences | null>(null);

  useEffect(() => {
    if (!username) return;

    setPreferences(getPreferences(username));
  }, [username]);

  const updatePreference = <K extends keyof MessagePreferences>(
    key: K,
    value: MessagePreferences[K]
  ) => {
    if (!username || !preferences) return;

    const updatedPreferences = {
      ...preferences,
      [key]: value,
    };

    setPreferences(updatedPreferences);
    savePreferences(username, updatedPreferences);
  };

  const handleToggle = (
    key:
      | "readReceipts"
      | "showActivityStatus"
      | "showLastActive"
      | "allowRequestReplies"
      | "allowMessageSharing"
  ) => {
    if (!preferences) return;

    updatePreference(key, !preferences[key]);
  };

  if (!username) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Please log in to manage your message preferences.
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

  const permissionOptions = [
    { value: "everyone", label: "Everyone" },
    { value: "following", label: "People you follow" },
    { value: "followers", label: "Your followers" },
    { value: "nobody", label: "Nobody" },
  ];

  const selectClass =
    "w-full max-w-56 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white";

  const renderToggle = (
    title: string,
    description: string,
    preferenceKey:
      | "readReceipts"
      | "showActivityStatus"
      | "showLastActive"
      | "allowRequestReplies"
      | "allowMessageSharing"
  ) => {
    const enabled = preferences[preferenceKey];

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
          onClick={() => handleToggle(preferenceKey)}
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

  const renderPermission = (
    title: string,
    description: string,
    preferenceKey:
      | "whoCanMessage"
      | "whoCanAddToGroups"
      | "whoCanMention"
  ) => (
    <div
      key={preferenceKey}
      className="flex flex-col justify-between gap-3 py-5 sm:flex-row sm:items-center sm:gap-5"
    >
      <div>
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
          {title}
        </h3>

        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {description}
        </p>
      </div>

      <select
        value={preferences[preferenceKey]}
        onChange={(event) =>
          updatePreference(
            preferenceKey,
            event.target.value as PermissionLevel
          )
        }
        aria-label={title}
        className={selectClass}
      >
        {permissionOptions.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );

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
            Message Settings
          </h1>

          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Manage who can contact you and customize your messaging experience.
          </p>
        </div>

        {/* Who can contact you */}
        <section className="mt-9">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Who can contact you
          </h2>

          <div className="mt-3 divide-y divide-slate-200 dark:divide-slate-800">
            {renderPermission(
              "Who can send you message requests?",
              "Choose who can start a new personal conversation with you.",
              "whoCanMessage"
            )}

            {renderPermission(
              "Who can add you to group chats?",
              "Control who can invite you to group conversations.",
              "whoCanAddToGroups"
            )}
          </div>
        </section>

        {/* Privacy */}
        <section className="mt-9">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Messaging privacy
          </h2>

          <div className="mt-3 divide-y divide-slate-200 dark:divide-slate-800">
            {renderToggle(
              "Read receipts",
              "Let others know when you have read their personal messages.",
              "readReceipts"
            )}

            {renderToggle(
              "Show activity status",
              "Let others see when you are currently active on Kizuna.",
              "showActivityStatus"
            )}

            {renderToggle(
              "Show last active time",
              "Let others see when you were last active.",
              "showLastActive"
            )}
          </div>
        </section>

        {/* Additional controls */}
        <section className="mt-9">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Additional message controls
          </h2>

          <div className="mt-3 divide-y divide-slate-200 dark:divide-slate-800">
            {renderToggle(
              "Allow replies to message requests",
              "Allow people to continue conversations after sending you a message request.",
              "allowRequestReplies"
            )}

            {renderToggle(
              "Allow message sharing",
              "Allow messages to be shared with other conversations.",
              "allowMessageSharing"
            )}

            {renderPermission(
              "Who can mention you in group chats?",
              "Choose who can mention your username in group conversations.",
              "whoCanMention"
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

export default MessageSettings;


import { Link } from "react-router-dom";

type SettingIconName =
  | "profile"
  | "bell"
  | "privacy"
  | "star"
  | "blocked"
  | "story"
  | "message"
  | "mention"
  | "comment"
  | "share"
  | "shield"
  | "hidden";

type SettingItem = {
  title: string;
  icon: SettingIconName;
  path?: string;
  status?: string;
};

type SettingGroup = {
  title: string;
  items: SettingItem[];
};

function getLoggedInUser() {
  try {
    const savedUser = sessionStorage.getItem("kizunaUser");
    return savedUser ? JSON.parse(savedUser) : null;
  } catch {
    return null;
  }
}

const settingsGroups: SettingGroup[] = [
  {
    title: "General",
    items: [
      {
        title: "Edit profile",
        icon: "profile",
        path: "/edit-profile",
      },
      {
        title: "Notifications",
        icon: "bell",
        path: "/notifications",
      },
    ],
  },
  {
    title: "Who can see your content",
    items: [
      { title: "Profile privacy", icon: "privacy", status: "Coming soon" },
      { title: "Close Friends", icon: "star", status: "Coming soon" },
      { title: "Blocked", icon: "blocked", status: "Coming soon" },
      {
        title: "Story, live and location",
        icon: "story",
        status: "Coming soon",
      },
    ],
  },
  {
    title: "How others can interact with you",
    items: [
      {
        title: "Messages and story replies",
        icon: "message",
        status: "Coming soon",
      },
      { title: "Tags and mentions", icon: "mention", status: "Coming soon" },
      { title: "Comments", icon: "comment", status: "Coming soon" },
      { title: "Sharing", icon: "share", status: "Coming soon" },
      { title: "Restricted", icon: "shield", status: "Coming soon" },
      { title: "Hidden Words", icon: "hidden", status: "Coming soon" },
    ],
  },
];

function SettingIcon({ name }: { name: SettingIconName }) {
  const commonProps = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };

  return (
    <svg
      viewBox="0 0 24 24"
      className="h-[19px] w-[19px]"
      {...commonProps}
      aria-hidden="true"
    >
      {name === "profile" && (
        <>
          <circle cx="9" cy="8" r="3.5" />
          <path d="M2.8 20c.4-3.4 2.6-5.3 6.2-5.3 1.4 0 2.5.3 3.4.9" />
          <path d="M17 13v7m-3.5-3.5h7" />
        </>
      )}

      {name === "bell" && (
        <>
          <path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
          <path d="M10 21h4" />
        </>
      )}

      {name === "privacy" && (
        <>
          <rect x="4" y="10" width="16" height="11" rx="2" />
          <path d="M8 10V7a4 4 0 0 1 8 0v3" />
        </>
      )}

      {name === "star" && (
        <path d="m12 3 2.8 5.8 6.4.9-4.6 4.5 1.1 6.4-5.7-3-5.7 3 1.1-6.4-4.6-4.5 6.4-.9L12 3Z" />
      )}

      {name === "blocked" && (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="m5.6 5.6 12.8 12.8" />
        </>
      )}

      {name === "story" && (
        <>
          <path d="M12 3 14 9l6 2-6 2-2 6-2-6-6-2 6-2 2-6Z" />
          <path d="m19 3 .7 2.3L22 6l-2.3.7L19 9l-.7-2.3L16 6l2.3-.7L19 3Z" />
        </>
      )}

      {name === "message" && (
        <path d="M21 11.5a8.5 8.5 0 0 1-9 8.5 9.8 9.8 0 0 1-4-.9L3 21l1.5-4.3A8 8 0 0 1 3 11.5 8.5 8.5 0 0 1 12 3a8.5 8.5 0 0 1 9 8.5Z" />
      )}

      {name === "mention" && (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M16 12v2a2 2 0 0 0 4 0v-2a8 8 0 1 0-3 6.2" />
          <circle cx="12" cy="12" r="3" />
        </>
      )}

      {name === "comment" && (
        <path d="M21 11.5a8.5 8.5 0 0 1-9 8.5 9.8 9.8 0 0 1-4-.9L3 21l1.5-4.3A8 8 0 0 1 3 11.5 8.5 8.5 0 0 1 12 3a8.5 8.5 0 0 1 9 8.5Z" />
      )}

      {name === "share" && (
        <>
          <circle cx="18" cy="5" r="3" />
          <circle cx="6" cy="12" r="3" />
          <circle cx="18" cy="19" r="3" />
          <path d="m8.7 10.5 6.6-4m-6.6 7 6.6 4" />
        </>
      )}

      {name === "shield" && (
        <path d="M12 3 20 6v5c0 5-3.4 8.5-8 10-4.6-1.5-8-5-8-10V6l8-3Z" />
      )}

      {name === "hidden" && (
        <>
          <path d="M3 3 21 21" />
          <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
          <path d="M9.9 5.2A11 11 0 0 1 12 5c5.5 0 9 7 9 7a15 15 0 0 1-3.1 4.1" />
          <path d="M6.2 6.3C4.1 7.8 3 12 3 12s3.5 7 9 7c.9 0 1.7-.2 2.5-.5" />
        </>
      )}
    </svg>
  );
}

function Settings() {
  const user = getLoggedInUser();

  return (
    <main
      className="min-h-screen px-4 py-8 sm:px-6 sm:py-12"
      style={{
        background: "var(--bg-primary)",
        color: "var(--text-primary)",
      }}
    >
      <div className="mx-auto max-w-3xl">
        <header className="mb-9">
          <p
            className="mb-2 text-xs font-semibold uppercase tracking-[0.2em]"
            style={{ color: "var(--accent)" }}
          >
            Your account
          </p>

          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Settings
          </h1>

          <p
            className="mt-2 text-sm"
            style={{ color: "var(--text-secondary)" }}
          >
            Manage your privacy, preferences and interactions.
          </p>
        </header>

        <div
          className="mb-9 flex items-center gap-3 rounded-2xl border p-4"
          style={{
            background: "var(--bg-card)",
            borderColor: "var(--border)",
          }}
        >
          {user?.profileImage ? (
            <img
              src={user.profileImage}
              alt=""
              className="h-12 w-12 rounded-full object-cover"
            />
          ) : (
            <div
              className="flex h-12 w-12 items-center justify-center rounded-full text-lg font-bold text-white"
              style={{ background: "var(--accent)" }}
            >
              {user?.fullName?.charAt(0)?.toUpperCase() || "U"}
            </div>
          )}

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">
              {user?.fullName || "Kizuna User"}
            </p>
            <p
              className="mt-0.5 truncate text-xs"
              style={{ color: "var(--text-secondary)" }}
            >
              @{user?.username || "username"}
            </p>
          </div>

          <Link
            to="/profile"
            className="rounded-lg px-3 py-2 text-xs font-semibold transition hover:bg-black/5 dark:hover:bg-white/5"
            style={{ color: "var(--accent)" }}
          >
            View profile
          </Link>
        </div>

        <div className="space-y-9">
          {settingsGroups.map((group) => (
            <section key={group.title}>
              <h2
                className="mb-3 px-1 text-xs font-bold uppercase tracking-[0.13em]"
                style={{ color: "var(--text-secondary)" }}
              >
                {group.title}
              </h2>

              <div
                className="overflow-hidden rounded-2xl border"
                style={{
                  background: "var(--bg-card)",
                  borderColor: "var(--border)",
                }}
              >
                {group.items.map((item, index) => {
                  const content = (
                    <div
                      className={`flex min-h-[58px] items-center gap-3 px-4 py-3 transition-colors ${
                        item.path
                          ? "hover:bg-black/[0.035] dark:hover:bg-white/[0.045]"
                          : "cursor-default"
                      }`}
                    >
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                        style={{
                          color: "var(--text-secondary)",
                          background: "var(--bg-primary)",
                        }}
                      >
                        <SettingIcon name={item.icon} />
                      </span>

                      <span className="min-w-0 flex-1 text-sm font-medium">
                        {item.title}
                      </span>

                      {item.status ? (
                        <span
                          className="text-[10px] font-medium"
                          style={{ color: "var(--text-secondary)" }}
                        >
                          {item.status}
                        </span>
                      ) : (
                        <svg
                          viewBox="0 0 24 24"
                          className="h-4 w-4 shrink-0"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          aria-hidden="true"
                          style={{ color: "var(--text-secondary)" }}
                        >
                          <path
                            d="m9 18 6-6-6-6"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      )}
                    </div>
                  );

                  return (
                    <div key={item.title}>
                      {item.path ? (
                        <Link to={item.path} className="block">
                          {content}
                        </Link>
                      ) : (
                        content
                      )}

                      {index !== group.items.length - 1 && (
                        <div
                          className="mx-4 border-t"
                          style={{ borderColor: "var(--border)" }}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>

        <footer
          className="mt-12 pb-5 text-center text-xs"
          style={{ color: "var(--text-secondary)" }}
        >
          Kizuna · Your space, your connections.
        </footer>
      </div>
    </main>
  );
}

export default Settings;

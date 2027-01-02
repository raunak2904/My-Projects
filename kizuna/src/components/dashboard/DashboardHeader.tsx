import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { Link, useNavigate } from "react-router-dom";
import { getUnreadNotificationCount } from "../../services/notificationService";

type LoggedInUser = {
  username?: string;
  fullName?: string;
  profileImage?: string;
};

type ThemePreference = "dark" | "light" | "system";

type HeaderIconName =
  | "search"
  | "plus"
  | "message"
  | "bell"
  | "sun"
  | "moon"
  | "monitor"
  | "chevron"
  | "user"
  | "edit"
  | "settings"
  | "logout"
  | "menu"
  | "home"
  | "compass"
  | "users"
  | "play";

function HeaderIcon({ name }: { name: HeaderIconName }) {
  const props = {
    className: "h-5 w-5",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    viewBox: "0 0 24 24",
    "aria-hidden": true as const,
  };

  switch (name) {
    case "search":
      return (
        <svg {...props}>
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-4-4" />
        </svg>
      );

    case "plus":
      return (
        <svg {...props}>
          <path d="M12 5v14M5 12h14" />
        </svg>
      );

    case "message":
      return (
        <svg {...props}>
          <path d="M21 11.5a8.5 8.5 0 0 1-12.3 7.6L3 21l1.9-5.7A8.5 8.5 0 1 1 21 11.5Z" />
        </svg>
      );

    case "bell":
      return (
        <svg {...props}>
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
          <path d="M10 21h4" />
        </svg>
      );

    case "sun":
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
        </svg>
      );

    case "moon":
      return (
        <svg {...props}>
          <path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z" />
        </svg>
      );

    case "monitor":
      return (
        <svg {...props}>
          <rect x="3" y="4" width="18" height="13" rx="2" />
          <path d="M8 21h8M12 17v4" />
        </svg>
      );

    case "chevron":
      return (
        <svg {...props}>
          <path d="m7 10 5 5 5-5" />
        </svg>
      );

    case "user":
      return (
        <svg {...props}>
          <circle cx="12" cy="8" r="4" />
          <path d="M5 21v-2a7 7 0 0 1 14 0v2" />
        </svg>
      );

    case "edit":
      return (
        <svg {...props}>
          <path d="m16 4 4 4M4 20l4-.8L19 8a2.1 2.1 0 0 0-3-3L5 16l-1 4Z" />
        </svg>
      );

    case "settings":
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-1.8 1.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5v.1h-2.6v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1-1.8-1.8.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H6v-2.6h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.9l-.1-.1L9 6.6l.1.1a1.7 1.7 0 0 0 1.9.3 1.7 1.7 0 0 0 1-1.5v-.1h2.6v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1 1.8 1.8-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.5 1h.1V14h-.1a1.7 1.7 0 0 0-1.1 1Z" />
        </svg>
      );

    case "logout":
      return (
        <svg {...props}>
          <path d="M10 17l5-5-5-5M15 12H3" />
          <path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" />
        </svg>
      );

    case "menu":
      return (
        <svg {...props}>
          <path d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      );

    case "home":
      return (
        <svg {...props}>
          <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z" />
        </svg>
      );

    case "compass":
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="10" />
          <path d="m16.2 7.8-2.5 5.9-5.9 2.5 2.5-5.9Z" />
        </svg>
      );

    case "users":
      return (
        <svg {...props}>
          <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );

    case "play":
      return (
        <svg {...props}>
          <rect x="3" y="5" width="18" height="14" rx="3" />
          <path d="m10 9 5 3-5 3Z" />
        </svg>
      );
  }
}

function getCurrentUser(): LoggedInUser {
  try {
    return JSON.parse(sessionStorage.getItem("kizunaUser") || "{}") as LoggedInUser;
  } catch {
    return {};
  }
}

function getInitialTheme(): ThemePreference {
  try {
    const saved = localStorage.getItem("kizunaThemePreference");

    if (saved === "dark" || saved === "light" || saved === "system") {
      return saved;
    }
  } catch {
    // Use the system preference when browser storage is unavailable.
  }

  return "system";
}

function NotificationBadge({ count }: { count: number }) {
  if (count <= 0) return null;

  return (
    <span
      className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-[var(--bg-primary)] bg-red-500 px-1 text-[9px] font-bold leading-none text-white"
      aria-hidden="true"
    >
      {count > 9 ? "9+" : count}
    </span>
  );
}

function DashboardHeader() {
  const navigate = useNavigate();

  const headerRef = useRef<HTMLElement>(null);
  const lastScrollY = useRef(0);

  const [user, setUser] = useState<LoggedInUser>(getCurrentUser);
  const [search, setSearch] = useState("");
  const [theme, setTheme] = useState<ThemePreference>(getInitialTheme);

  const [showThemeMenu, setShowThemeMenu] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [isHeaderVisible, setIsHeaderVisible] = useState(true);
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  useEffect(() => {
    const syncUser = () => {
      const currentUser = getCurrentUser();
      setUser(currentUser);

      const username = currentUser.username?.trim().toLowerCase() || "";

      setUnreadNotifications(
        username ? getUnreadNotificationCount(username) : 0
      );
    };

    syncUser();

    window.addEventListener("kizunaAuthChanged", syncUser);
    window.addEventListener("kizunaProfileUpdated", syncUser);
    window.addEventListener("storage", syncUser);

    return () => {
      window.removeEventListener("kizunaAuthChanged", syncUser);
      window.removeEventListener("kizunaProfileUpdated", syncUser);
      window.removeEventListener("storage", syncUser);
    };
  }, []);

  useEffect(() => {
    const updateUnreadCount = () => {
      const currentUsername =
        getCurrentUser().username?.trim().toLowerCase() || "";

      setUnreadNotifications(
        currentUsername
          ? getUnreadNotificationCount(currentUsername)
          : 0
      );
    };

    updateUnreadCount();

    window.addEventListener(
      "kizunaNotificationsUpdated",
      updateUnreadCount
    );

    window.addEventListener("storage", updateUnreadCount);
    window.addEventListener("kizunaAuthChanged", updateUnreadCount);

    return () => {
      window.removeEventListener(
        "kizunaNotificationsUpdated",
        updateUnreadCount
      );

      window.removeEventListener("storage", updateUnreadCount);
      window.removeEventListener("kizunaAuthChanged", updateUnreadCount);
    };
  }, []);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-color-scheme: light)");

    const updateTheme = () => {
      const resolvedTheme =
        theme === "system"
          ? mediaQuery.matches
            ? "light"
            : "dark"
          : theme;

      document.documentElement.dataset.theme = resolvedTheme;
    };

    updateTheme();

    if (theme === "system") {
      mediaQuery.addEventListener("change", updateTheme);

      return () => {
        mediaQuery.removeEventListener("change", updateTheme);
      };
    }
  }, [theme]);

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = Math.max(window.scrollY, 0);
      const difference = currentScrollY - lastScrollY.current;

      if (currentScrollY < 80) {
        setIsHeaderVisible(true);
      } else if (difference > 5) {
        setIsHeaderVisible(false);
      } else if (difference < -5) {
        setIsHeaderVisible(true);
      }

      lastScrollY.current = currentScrollY;
    };

    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (
        headerRef.current &&
        !headerRef.current.contains(event.target as Node)
      ) {
        setShowThemeMenu(false);
        setShowProfileMenu(false);
        setShowMobileMenu(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setShowThemeMenu(false);
        setShowProfileMenu(false);
        setShowMobileMenu(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const applyTheme = (selectedTheme: ThemePreference) => {
    setTheme(selectedTheme);

    try {
      localStorage.setItem("kizunaThemePreference", selectedTheme);
    } catch {
      // Theme still applies for the current session.
    }

    setShowThemeMenu(false);
  };

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const query = search.trim();

    if (!query) return;

    navigate(`/discover?q=${encodeURIComponent(query)}`);
    setSearch("");
  };

  const handleLogout = () => {
    sessionStorage.removeItem("kizunaUser");
    sessionStorage.removeItem("kizunaAccount");

    window.dispatchEvent(new Event("kizunaAuthChanged"));

    setUser({});
    setUnreadNotifications(0);
    setShowProfileMenu(false);
    setShowMobileMenu(false);
    navigate("/login");
  };

  const displayName = user.fullName || user.username || "Your profile";

  const themeIcon: HeaderIconName =
    theme === "light" ? "sun" : theme === "dark" ? "moon" : "monitor";

  const notificationLabel =
    unreadNotifications > 0
      ? `Notifications, ${unreadNotifications} unread`
      : "Notifications";

  return (
    <header
      ref={headerRef}
      className={`sticky top-0 z-40 border-b backdrop-blur-2xl transition-transform duration-300 ease-in-out ${
        isHeaderVisible ? "translate-y-0" : "-translate-y-full"
      }`}
      style={{
        background:
          "color-mix(in srgb, var(--bg-primary) 82%, transparent)",
        borderColor: "color-mix(in srgb, var(--border) 75%, transparent)",
        boxShadow: "0 5px 25px rgba(0,0,0,0.06)",
      }}
    >
      <div className="mx-auto flex min-h-16 max-w-[1500px] items-center gap-2 px-3 sm:min-h-[76px] sm:gap-3 sm:px-6">
        {/* Mobile branding */}
        <Link
          to="/"
          className="group flex shrink-0 items-center gap-2 lg:hidden"
          aria-label="Kizuna Home"
        >
          <span
            className="flex h-9 w-9 items-center justify-center rounded-xl text-lg font-extrabold shadow-lg transition duration-300 group-hover:scale-105"
            style={{
              background: "#35D8F2",
              color: "#07131D",
              boxShadow: "0 5px 18px rgba(53,216,242,0.2)",
            }}
          >
            K
          </span>

          <span
            className="text-[17px] font-bold tracking-tight"
            style={{ color: "#35D8F2" }}
          >
            Kizuna
          </span>
        </Link>

        {/* Desktop and tablet search */}
        <form
          onSubmit={handleSearch}
          className="relative hidden min-w-0 flex-1 sm:block"
          role="search"
        >
          <span
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2"
            style={{ color: "var(--text-secondary)" }}
          >
            <HeaderIcon name="search" />
          </span>

          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search Kizuna..."
            aria-label="Search Kizuna"
            className="h-11 w-full rounded-xl border pl-11 pr-3 text-sm outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 sm:pr-4"
            style={{
              background:
                "color-mix(in srgb, var(--bg-secondary) 85%, transparent)",
              borderColor: "var(--border)",
              color: "var(--text-primary)",
            }}
          />
        </form>

        {/* Mobile search shortcut */}
        <button
          type="button"
          onClick={() => navigate("/discover")}
          title="Search Kizuna"
          aria-label="Search Kizuna"
          className="ml-auto flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition hover:bg-[var(--bg-hover)] sm:hidden"
          style={{ color: "#35D8F2" }}
        >
          <HeaderIcon name="search" />
        </button>

        {/* Create post */}
        <button
          type="button"
          onClick={() => navigate("/profile?create=post")}
          title="Create a post"
          aria-label="Create a post"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white transition duration-200 hover:scale-105 hover:shadow-lg active:scale-95"
          style={{
            background: "var(--accent)",
            boxShadow:
              "0 4px 14px color-mix(in srgb, var(--accent) 20%, transparent)",
          }}
        >
          <HeaderIcon name="plus" />
        </button>

        {/* Desktop Messages */}
        <Link
          to="/messages"
          title="Messages"
          aria-label="Messages"
          className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl transition duration-200 hover:bg-[var(--bg-hover)] md:flex"
          style={{ color: "var(--text-secondary)" }}
        >
          <HeaderIcon name="message" />
        </Link>

        {/* Desktop Notifications */}
        <Link
          to="/notifications"
          title={notificationLabel}
          aria-label={notificationLabel}
          className="relative hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl transition duration-200 hover:bg-[var(--bg-hover)] md:flex"
          style={{ color: "var(--text-secondary)" }}
        >
          <HeaderIcon name="bell" />
          <NotificationBadge count={unreadNotifications} />
        </Link>

        {/* Desktop Theme selector */}
        <div className="relative hidden shrink-0 md:block">
          <button
            type="button"
            onClick={() => {
              setShowThemeMenu((current) => !current);
              setShowProfileMenu(false);
            }}
            aria-label="Choose theme"
            aria-expanded={showThemeMenu}
            title="Theme"
            className="flex h-10 w-10 items-center justify-center rounded-xl transition duration-200 hover:bg-[var(--bg-hover)]"
            style={{ color: "var(--text-secondary)" }}
          >
            <HeaderIcon name={themeIcon} />
          </button>

          {showThemeMenu && (
            <div
              className="absolute right-0 top-12 z-50 w-44 rounded-xl border p-2 shadow-2xl backdrop-blur-xl"
              style={{
                background: "var(--bg-card)",
                borderColor: "var(--border)",
              }}
            >
              {(
                [
                  ["light", "Light", "sun"],
                  ["dark", "Dark", "moon"],
                  ["system", "System", "monitor"],
                ] as const
              ).map(([value, label, icon]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => applyTheme(value)}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition hover:bg-[var(--bg-hover)]"
                  style={{
                    color:
                      theme === value
                        ? "var(--accent-hover)"
                        : "var(--text-primary)",
                  }}
                >
                  <HeaderIcon name={icon} />
                  <span>{label}</span>

                  {theme === value && (
                    <span className="ml-auto text-xs">✓</span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Desktop Profile dropdown */}
        <div className="relative hidden shrink-0 md:block">
          <button
            type="button"
            onClick={() => {
              setShowProfileMenu((current) => !current);
              setShowThemeMenu(false);
            }}
            aria-label="Open profile menu"
            aria-expanded={showProfileMenu}
            className="flex items-center gap-2 rounded-full p-1 transition hover:bg-[var(--bg-hover)]"
          >
            {user.profileImage ? (
              <img
                src={user.profileImage}
                alt=""
                className="h-9 w-9 rounded-full border object-cover"
                style={{ borderColor: "var(--border)" }}
              />
            ) : (
              <span
                className="flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold"
                style={{
                  background: "var(--bg-hover)",
                  color: "var(--text-primary)",
                }}
              >
                {(displayName.charAt(0) || "K").toUpperCase()}
              </span>
            )}

            <span
              className="hidden max-w-28 truncate text-sm font-medium xl:block"
              style={{ color: "var(--text-primary)" }}
            >
              {displayName}
            </span>

            <span
              className="hidden xl:block"
              style={{ color: "var(--text-secondary)" }}
            >
              <HeaderIcon name="chevron" />
            </span>
          </button>

          {showProfileMenu && (
            <div
              className="absolute right-0 top-12 z-50 w-56 rounded-xl border p-2 shadow-2xl backdrop-blur-xl"
              style={{
                background: "var(--bg-card)",
                borderColor: "var(--border)",
              }}
            >
              <div
                className="border-b px-3 py-3"
                style={{ borderColor: "var(--border)" }}
              >
                <p
                  className="truncate text-sm font-semibold"
                  style={{ color: "var(--text-primary)" }}
                >
                  {displayName}
                </p>

                {user.username && (
                  <p
                    className="truncate text-xs"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    @{user.username}
                  </p>
                )}
              </div>

              <Link
                to="/profile"
                onClick={() => setShowProfileMenu(false)}
                className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition hover:bg-[var(--bg-hover)]"
                style={{ color: "var(--text-primary)" }}
              >
                <HeaderIcon name="user" />
                My Profile
              </Link>

              <Link
                to="/edit-profile"
                onClick={() => setShowProfileMenu(false)}
                className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition hover:bg-[var(--bg-hover)]"
                style={{ color: "var(--text-primary)" }}
              >
                <HeaderIcon name="edit" />
                Edit Profile
              </Link>

              <Link
                to="/settings"
                onClick={() => setShowProfileMenu(false)}
                className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition hover:bg-[var(--bg-hover)]"
                style={{ color: "var(--text-primary)" }}
              >
                <HeaderIcon name="settings" />
                Settings
              </Link>

              <div
                className="my-1 border-t"
                style={{ borderColor: "var(--border)" }}
              />

              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-red-400 transition hover:bg-red-500/10"
              >
                <HeaderIcon name="logout" />
                Logout
              </button>
            </div>
          )}
        </div>

        {/* Mobile profile and settings menu */}
        <div className="relative shrink-0 md:hidden">
          <button
            type="button"
            onClick={() => setShowMobileMenu((current) => !current)}
            aria-label="Open profile and settings menu"
            aria-expanded={showMobileMenu}
            aria-controls="mobile-profile-menu"
            className="flex h-10 w-10 items-center justify-center rounded-xl border transition active:scale-95"
            style={{
              color: "#35D8F2",
              borderColor: "rgba(53,216,242,0.24)",
              background: "rgba(53,216,242,0.08)",
            }}
          >
            <HeaderIcon name="menu" />
          </button>

          {showMobileMenu && (
            <nav
              id="mobile-profile-menu"
              aria-label="Profile and settings"
              className="absolute right-0 top-12 z-50 w-64 max-w-[calc(100vw-24px)] overflow-hidden rounded-2xl border p-2 shadow-2xl"
              style={{
                background: "#101A29",
                borderColor: "rgba(53,216,242,0.18)",
                boxShadow: "0 18px 50px rgba(0,0,0,0.4)",
              }}
            >
              {/* Account information */}
              <div
                className="mb-2 flex items-center gap-3 rounded-xl p-3"
                style={{
                  background: "rgba(53,216,242,0.07)",
                }}
              >
                {user.profileImage ? (
                  <img
                    src={user.profileImage}
                    alt=""
                    className="h-11 w-11 shrink-0 rounded-full border object-cover"
                    style={{ borderColor: "rgba(53,216,242,0.35)" }}
                  />
                ) : (
                  <span
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-base font-bold"
                    style={{
                      background: "rgba(53,216,242,0.15)",
                      color: "#35D8F2",
                    }}
                  >
                    {(displayName.charAt(0) || "K").toUpperCase()}
                  </span>
                )}

                <div className="min-w-0">
                  <p
                    className="truncate text-sm font-semibold"
                    style={{ color: "#F1F7FC" }}
                  >
                    {displayName}
                  </p>

                  <p
                    className="mt-0.5 truncate text-xs"
                    style={{ color: "#91A5B8" }}
                  >
                    {user.username ? `@${user.username}` : "Your Kizuna account"}
                  </p>
                </div>
              </div>

              {/* Profile */}
              <Link
                to="/profile"
                onClick={() => setShowMobileMenu(false)}
                className="flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition"
                style={{ color: "#E5EEF7" }}
              >
                <span style={{ color: "#35D8F2" }}>
                  <HeaderIcon name="user" />
                </span>
                My Profile
              </Link>

              <Link
                to="/edit-profile"
                onClick={() => setShowMobileMenu(false)}
                className="flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition"
                style={{ color: "#E5EEF7" }}
              >
                <span style={{ color: "#91A5B8" }}>
                  <HeaderIcon name="edit" />
                </span>
                Edit Profile
              </Link>

              <Link
                to="/settings"
                onClick={() => setShowMobileMenu(false)}
                className="flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition"
                style={{ color: "#E5EEF7" }}
              >
                <span style={{ color: "#35D8F2" }}>
                  <HeaderIcon name="settings" />
                </span>
                Settings
              </Link>

              <Link
                to="/notifications"
                onClick={() => setShowMobileMenu(false)}
                aria-label={notificationLabel}
                className="flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition"
                style={{ color: "#E5EEF7" }}
              >
                <span className="relative" style={{ color: "#91A5B8" }}>
                  <HeaderIcon name="bell" />
                  {unreadNotifications > 0 && (
                    <span
                      className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white"
                      aria-hidden="true"
                    >
                      {unreadNotifications > 9 ? "9+" : unreadNotifications}
                    </span>
                  )}
                </span>
                Notifications
                {unreadNotifications > 0 && (
                  <span className="ml-auto text-xs font-semibold text-red-400">
                    {unreadNotifications} new
                  </span>
                )}
              </Link>

              <div
                className="my-2 border-t"
                style={{ borderColor: "rgba(255,255,255,0.09)" }}
              />

              <button
                type="button"
                onClick={handleLogout}
                className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-red-400 transition hover:bg-red-500/10"
              >
                <HeaderIcon name="logout" />
                Logout
              </button>
            </nav>
          )}
        </div>
      </div>
    </header>
  );
}

export default DashboardHeader;

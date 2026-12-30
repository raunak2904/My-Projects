
import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { getUnreadNotificationCount } from "../services/notificationService";

type UserProfile = {
  fullName: string;
  username: string;
  email: string;
};

type NavigationItem = {
  label: string;
  path: string;
  icon: "home" | "watch" | "communities" | "messages" | "notifications";
};

function getLoggedInUser(): UserProfile | null {
  try {
    const savedUser = sessionStorage.getItem("kizunaUser");
    return savedUser ? (JSON.parse(savedUser) as UserProfile) : null;
  } catch {
    return null;
  }
}

function applySystemTheme() {
  const systemPrefersDark = window.matchMedia(
    "(prefers-color-scheme: dark)"
  ).matches;

  document.documentElement.setAttribute(
    "data-theme",
    systemPrefersDark ? "dark" : "light"
  );
}

function NavigationIcon({
  name,
  className = "h-5 w-5",
}: {
  name: NavigationItem["icon"];
  className?: string;
}) {
  const commonProps = {
    className,
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    viewBox: "0 0 24 24",
    "aria-hidden": true as const,
  };

  switch (name) {
    case "home":
      return (
        <svg {...commonProps}>
          <path d="m3 10 9-7 9 7" />
          <path d="M5 9v11h14V9" />
          <path d="M9 20v-7h6v7" />
        </svg>
      );

    case "watch":
      return (
        <svg {...commonProps}>
          <rect x="3" y="4" width="18" height="16" rx="3" />
          <path d="m10 8 6 4-6 4V8Z" />
        </svg>
      );

    case "communities":
      return (
        <svg {...commonProps}>
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );

    case "messages":
      return (
        <svg {...commonProps}>
          <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z" />
        </svg>
      );

    case "notifications":
      return (
        <svg {...commonProps}>
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
          <path d="M10 21h4" />
        </svg>
      );
  }
}

function Navbar() {
  const location = useLocation();

  const mobileMenuRef = useRef<HTMLDivElement>(null);
  const mobileMenuButtonRef = useRef<HTMLButtonElement>(null);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const profileMenuButtonRef = useRef<HTMLButtonElement>(null);

  const [isVisible, setIsVisible] = useState(true);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(getLoggedInUser);
  const [unreadCount, setUnreadCount] = useState(0);

  const navigationItems: NavigationItem[] = [
    { label: "Home", path: "/", icon: "home" },
    { label: "Watch Party", path: "/watch", icon: "watch" },
    { label: "Communities", path: "/communities", icon: "communities" },
    ...(user
      ? [
          { label: "Messages", path: "/messages", icon: "messages" as const },
          {
            label: "Notifications",
            path: "/notifications",
            icon: "notifications" as const,
          },
        ]
      : []),
  ];

  const isActive = (path: string) => {
    if (path === "/") return location.pathname === "/";

    return (
      location.pathname === path ||
      location.pathname.startsWith(`${path}/`)
    );
  };

  const refreshUnreadCount = () => {
    const currentUser = getLoggedInUser();
    setUser(currentUser);

    setUnreadCount(
      currentUser?.username
        ? getUnreadNotificationCount(currentUser.username)
        : 0
    );
  };

  useEffect(() => {
    setUser(getLoggedInUser());
    setIsMenuOpen(false);
    setIsProfileMenuOpen(false);
  }, [location.pathname]);

  // Close either dropdown when clicking or tapping outside.
  // Escape closes both dropdowns.
  useEffect(() => {
    if (!isMenuOpen && !isProfileMenuOpen) return;

    const handleOutsideClick = (event: MouseEvent | TouchEvent) => {
      const target = event.target;

      if (!(target instanceof Node)) return;

      if (
        isMenuOpen &&
        !mobileMenuRef.current?.contains(target) &&
        !mobileMenuButtonRef.current?.contains(target)
      ) {
        setIsMenuOpen(false);
      }

      if (
        isProfileMenuOpen &&
        !profileMenuRef.current?.contains(target) &&
        !profileMenuButtonRef.current?.contains(target)
      ) {
        setIsProfileMenuOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsMenuOpen(false);
        setIsProfileMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("touchstart", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("touchstart", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isMenuOpen, isProfileMenuOpen]);

  useEffect(() => {
    refreshUnreadCount();

    const handleNotificationUpdate = () => refreshUnreadCount();

    window.addEventListener(
      "kizunaNotificationsUpdated",
      handleNotificationUpdate
    );
    window.addEventListener("storage", handleNotificationUpdate);

    return () => {
      window.removeEventListener(
        "kizunaNotificationsUpdated",
        handleNotificationUpdate
      );
      window.removeEventListener("storage", handleNotificationUpdate);
    };
  }, []);

  useEffect(() => {
    applySystemTheme();

    const mediaQuery = window.matchMedia(
      "(prefers-color-scheme: dark)"
    );

    const handleSystemThemeChange = () => applySystemTheme();

    mediaQuery.addEventListener("change", handleSystemThemeChange);

    return () => {
      mediaQuery.removeEventListener(
        "change",
        handleSystemThemeChange
      );
    };
  }, []);

  useEffect(() => {
    let lastScrollY = window.scrollY;

    const handleScroll = () => {
      const currentScrollY = window.scrollY;

      if (currentScrollY <= 80) {
        setIsVisible(true);
      } else if (currentScrollY > lastScrollY + 5) {
        setIsVisible(false);
        setIsMenuOpen(false);
        setIsProfileMenuOpen(false);
      } else if (currentScrollY < lastScrollY - 5) {
        setIsVisible(true);
      }

      lastScrollY = currentScrollY;
    };

    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleLogout = () => {
    sessionStorage.removeItem("kizunaUser");
    setUser(null);
    setUnreadCount(0);
    setIsProfileMenuOpen(false);
    setIsMenuOpen(false);
  };

  const avatarInitial = user?.fullName?.charAt(0).toUpperCase() || "U";

  const renderNavigationLink = (item: NavigationItem) => {
    const active = isActive(item.path);

    return (
      <Link
        key={item.path}
        to={item.path}
        aria-label={item.label}
        aria-current={active ? "page" : undefined}
        title={item.label}
        className={`group relative inline-flex h-10 items-center justify-center gap-2 overflow-hidden rounded-full px-3 transition-all duration-300 ease-out motion-reduce:transition-none ${
          active
            ? "bg-white/10 text-white"
            : "text-slate-300 hover:bg-white/10 hover:text-white"
        }`}
        style={active ? { color: "var(--accent-hover)" } : undefined}
      >
        <span className="relative shrink-0">
          <NavigationIcon
            name={item.icon}
            className="h-[19px] w-[19px]"
          />

          {item.icon === "notifications" && unreadCount > 0 && (
            <span
              className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-bold text-white"
              style={{ background: "#ef4444" }}
            >
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </span>

        <span className="max-w-0 overflow-hidden whitespace-nowrap text-sm font-medium opacity-0 transition-all duration-300 ease-out group-hover:max-w-28 group-hover:opacity-100 group-focus-visible:max-w-28 group-focus-visible:opacity-100 motion-reduce:transition-none">
          {item.label}
        </span>
      </Link>
    );
  };

  return (
    <div
      className={`sticky top-0 z-50 px-3 pt-3 transition-transform duration-500 ease-in-out sm:px-6 ${
        isVisible ? "translate-y-0" : "-translate-y-full"
      }`}
    >
      <nav
        className="relative mx-auto flex max-w-7xl items-center justify-between rounded-2xl border px-4 py-3 shadow-sm backdrop-blur-md transition-colors duration-300 sm:px-6"
        style={{
          background: "color-mix(in srgb, var(--bg-card) 88%, transparent)",
          borderColor: "var(--border)",
        }}
      >
        <Link
          to="/"
          className="flex shrink-0 items-center gap-2.5"
          onClick={() => setIsMenuOpen(false)}
          aria-label="Kizuna Home"
        >
          <span
            className="flex h-9 w-9 items-center justify-center rounded-xl text-lg font-bold text-white shadow-sm"
            style={{ background: "var(--accent)" }}
          >
            K
          </span>

          <span
            className="text-xl font-bold tracking-tight sm:text-2xl"
            style={{ color: "var(--text-primary)" }}
          >
            Kizuna
          </span>
        </Link>

        <div className="hidden items-center gap-1.5 rounded-full border border-white/5 bg-black/5 p-1.5 md:flex">
          {navigationItems.map(renderNavigationLink)}
        </div>

        <div className="relative hidden shrink-0 items-center gap-3 md:flex">
          {user ? (
            <>
              <button
                ref={profileMenuButtonRef}
                type="button"
                onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
                className="flex h-10 w-10 items-center justify-center rounded-full border-2 text-base font-bold text-white transition-all duration-200 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
                style={{
                  borderColor: "var(--accent-hover)",
                  background: "var(--accent)",
                }}
                title="My Profile"
                aria-label="Open profile menu"
                aria-expanded={isProfileMenuOpen}
              >
                {avatarInitial}
              </button>

              {isProfileMenuOpen && (
                <div
                  ref={profileMenuRef}
                  className="absolute right-0 top-14 z-50 w-56 rounded-2xl border p-2 shadow-xl backdrop-blur-xl"
                  style={{
                    background: "var(--bg-card)",
                    borderColor: "var(--border)",
                  }}
                >
                  <Link
                    to="/profile"
                    onClick={() => setIsProfileMenuOpen(false)}
                    className="block rounded-xl px-4 py-3 text-sm transition hover:bg-black/5"
                    style={{ color: "var(--text-primary)" }}
                  >
                    My Profile
                  </Link>

                  <Link
                    to="/settings"
                    onClick={() => setIsProfileMenuOpen(false)}
                    className="block rounded-xl px-4 py-3 text-sm transition hover:bg-black/5"
                    style={{ color: "var(--text-primary)" }}
                  >
                    Settings
                  </Link>

                  <div
                    className="my-2 border-t"
                    style={{ borderColor: "var(--border)" }}
                  />

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full rounded-xl px-4 py-3 text-left text-sm text-red-400 transition hover:bg-red-500/10"
                  >
                    Log out
                  </button>
                </div>
              )}
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-xl px-4 py-2 text-sm font-medium transition hover:bg-black/5"
                style={{ color: "var(--text-primary)" }}
              >
                Log in
              </Link>

              <Link
                to="/signup"
                className="rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-85"
                style={{ background: "var(--accent)" }}
              >
                Sign up
              </Link>
            </>
          )}
        </div>

        <button
          ref={mobileMenuButtonRef}
          type="button"
          className="flex h-10 w-10 items-center justify-center rounded-xl transition hover:bg-black/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 md:hidden"
          style={{ color: "var(--text-primary)" }}
          onClick={() => setIsMenuOpen(!isMenuOpen)}
          aria-label={isMenuOpen ? "Close menu" : "Open menu"}
          aria-expanded={isMenuOpen}
        >
          {isMenuOpen ? (
            <svg
              className="h-6 w-6"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <path d="m18 6-12 12M6 6l12 12" />
            </svg>
          ) : (
            <svg
              className="h-6 w-6"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          )}
        </button>

        <div
          ref={mobileMenuRef}
          className={`absolute left-0 top-full mt-2 w-full overflow-y-auto rounded-2xl border shadow-xl backdrop-blur-xl transition-all duration-300 ease-in-out md:hidden ${
            isMenuOpen
              ? "visible max-h-[calc(100vh-100px)] translate-y-0 opacity-100"
              : "invisible max-h-0 -translate-y-2 opacity-0"
          }`}
          style={{
            background: "var(--bg-card)",
            borderColor: "var(--border)",
          }}
        >
          <div className="flex flex-col gap-2 p-4">
            {navigationItems.map((item) => {
              const active = isActive(item.path);

              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setIsMenuOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition hover:bg-black/5"
                  style={{
                    color: active
                      ? "var(--accent-hover)"
                      : "var(--text-secondary)",
                    background: active
                      ? "var(--bg-primary)"
                      : "transparent",
                  }}
                >
                  <span className="relative">
                    <NavigationIcon name={item.icon} />

                    {item.icon === "notifications" && unreadCount > 0 && (
                      <span
                        className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-bold text-white"
                        style={{ background: "#ef4444" }}
                      >
                        {unreadCount > 99 ? "99+" : unreadCount}
                      </span>
                    )}
                  </span>

                  {item.label}
                </Link>
              );
            })}

            <div
              className="my-2 border-t"
              style={{ borderColor: "var(--border)" }}
            />

            {user ? (
              <>
                <Link
                  to="/profile"
                  onClick={() => setIsMenuOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm transition hover:bg-black/5"
                  style={{ color: "var(--text-primary)" }}
                >
                  <span
                    className="flex h-9 w-9 items-center justify-center rounded-full font-bold text-white"
                    style={{ background: "var(--accent)" }}
                  >
                    {avatarInitial}
                  </span>
                  My Profile
                </Link>

                <Link
                  to="/settings"
                  onClick={() => setIsMenuOpen(false)}
                  className="rounded-xl px-4 py-3 text-sm transition hover:bg-black/5"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Settings
                </Link>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-xl px-4 py-3 text-left text-sm text-red-400 transition hover:bg-red-500/10"
                >
                  Log out
                </button>
              </>
            ) : (
              <div className="flex flex-col gap-2">
                <Link
                  to="/login"
                  onClick={() => setIsMenuOpen(false)}
                  className="rounded-xl px-4 py-3 text-sm transition hover:bg-black/5"
                  style={{ color: "var(--text-primary)" }}
                >
                  Log in
                </Link>

                <Link
                  to="/signup"
                  onClick={() => setIsMenuOpen(false)}
                  className="rounded-xl px-4 py-3 text-center text-sm font-semibold text-white"
                  style={{ background: "var(--accent)" }}
                >
                  Sign up
                </Link>
              </div>
            )}
          </div>
        </div>
      </nav>
    </div>
  );
}

export default Navbar;

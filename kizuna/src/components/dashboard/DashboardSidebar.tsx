
import { Link, useLocation } from "react-router-dom";

type NavigationItem = {
  label: string;
  path: string;
  icon:
    | "home"
    | "discover"
    | "communities"
    | "watch"
    | "messages"
    | "profile"
    | "settings";
};

const navigationItems: NavigationItem[] = [
  { label: "Home", path: "/", icon: "home" },
  { label: "Discover", path: "/discover", icon: "discover" },
  { label: "Communities", path: "/communities", icon: "communities" },
  { label: "Watch Party", path: "/watch", icon: "watch" },
  { label: "Messages", path: "/messages", icon: "messages" },
  { label: "Profile", path: "/profile", icon: "profile" },
  { label: "Settings", path: "/settings", icon: "settings" },
];

function SidebarIcon({ name }: { name: NavigationItem["icon"] }) {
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
    case "home":
      return (
        <svg {...props}>
          <path d="m3 10 9-7 9 7" />
          <path d="M5 9v11h14V9" />
          <path d="M9 20v-7h6v7" />
        </svg>
      );

    case "discover":
      return (
        <svg {...props}>
          <circle cx="11" cy="11" r="8" />
          <path d="m16.65 16.65 4.35 4.35" />
          <path d="m14.5 7.5-2 5-5 2 2-5 5-2Z" />
        </svg>
      );

    case "communities":
      return (
        <svg {...props}>
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );

    case "watch":
      return (
        <svg {...props}>
          <rect x="3" y="4" width="18" height="16" rx="3" />
          <path d="m10 8 6 4-6 4V8Z" />
        </svg>
      );

    case "messages":
      return (
        <svg {...props}>
          <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z" />
        </svg>
      );

    case "profile":
      return (
        <svg {...props}>
          <circle cx="12" cy="8" r="4" />
          <path d="M5 21v-2a7 7 0 0 1 14 0v2" />
        </svg>
      );

    case "settings":
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="3" />
          <path d="m19.4 15 .1.1a1.7 1.7 0 0 1-2.4 2.4l-.1-.1a1.7 1.7 0 0 0-2.9 1.2v.2a1.7 1.7 0 0 1-3.4 0v-.2a1.7 1.7 0 0 0-2.9-1.2l-.1.1a1.7 1.7 0 0 1-2.4-2.4l.1-.1a1.7 1.7 0 0 0-1.2-2.9H4a1.7 1.7 0 0 1 0-3.4h.2a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a1.7 1.7 0 0 1 2.4-2.4l.1.1a1.7 1.7 0 0 0 2.9-1.2V4a1.7 1.7 0 0 1 3.4 0v.2a1.7 1.7 0 0 0 2.9 1.2l.1-.1a1.7 1.7 0 0 1 2.4 2.4l-.1.1a1.7 1.7 0 0 0 1.2 2.9h.2a1.7 1.7 0 0 1 0 3.4h-.2a1.7 1.7 0 0 0-1.2.9Z" />
        </svg>
      );
  }
}

function DashboardSidebar() {
  const location = useLocation();

  const isActive = (path: string) => {
    if (path === "/") {
      return location.pathname === "/";
    }

    if (path === "/profile") {
      return (
        location.pathname === "/profile" ||
        location.pathname.startsWith("/profile/")
      );
    }

    return (
      location.pathname === path ||
      location.pathname.startsWith(`${path}/`)
    );
  };

  return (
    <aside
      aria-label="Desktop navigation"
      className="sticky top-0 z-50 flex h-screen w-[76px] shrink-0 flex-col items-center border-r py-5 backdrop-blur-2xl transition-colors duration-300"
      style={{
        background:
          "color-mix(in srgb, var(--bg-secondary) 82%, transparent)",
        borderColor: "color-mix(in srgb, var(--border) 75%, transparent)",
      }}
    >
      {/* Kizuna Branding */}
      <Link
        to="/"
        aria-label="Kizuna Home"
        className="group mb-10 flex h-11 w-11 items-center justify-center rounded-2xl text-xl font-extrabold text-white shadow-lg transition-all duration-300 hover:scale-105 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
        style={{
          background: "var(--accent)",
          boxShadow: "0 8px 25px color-mix(in srgb, var(--accent) 30%, transparent)",
        }}
      >
        <span className="transition-transform duration-300 group-hover:rotate-6">
          K
        </span>
      </Link>

      {/* Main Navigation */}
      <nav
        aria-label="Main navigation"
        className="flex w-full flex-1 flex-col items-center gap-3"
      >
        {navigationItems.map((item) => {
          const active = isActive(item.path);

          return (
            <Link
              key={item.path}
              to={item.path}
              aria-label={item.label}
              aria-current={active ? "page" : undefined}
              className="group relative flex h-11 w-11 items-center justify-center rounded-xl transition-all duration-200 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
              style={{
                color: active
                  ? "var(--accent-hover)"
                  : "var(--text-secondary)",
                background: active
                  ? "color-mix(in srgb, var(--accent) 17%, transparent)"
                  : "transparent",
              }}
            >
              {/* Active Indicator */}
              {active && (
                <span
                  className="absolute -left-[18px] h-7 w-1 rounded-r-full"
                  style={{
                    background: "var(--accent)",
                    boxShadow:
                      "0 0 12px color-mix(in srgb, var(--accent) 55%, transparent)",
                  }}
                />
              )}

              {/* Icon */}
              <span
                className="transition-transform duration-200 group-hover:scale-110"
                style={{
                  color: active ? "var(--accent-hover)" : "inherit",
                }}
              >
                <SidebarIcon name={item.icon} />
              </span>

              {/* Animated Tooltip */}
              <span
                role="tooltip"
                className="pointer-events-none absolute left-[58px] z-[60] translate-x-[-5px] whitespace-nowrap rounded-xl border px-3.5 py-2.5 text-xs font-semibold opacity-0 shadow-2xl backdrop-blur-xl transition-all duration-200 ease-out group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100"
                style={{
                  background:
                    "color-mix(in srgb, var(--bg-card) 92%, transparent)",
                  borderColor: "var(--border)",
                  color: "var(--text-primary)",
                }}
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </nav>

      {/* Bottom Accent */}
      <div
        className="mt-auto h-1.5 w-1.5 rounded-full"
        style={{
          background: "var(--accent)",
          boxShadow: "0 0 10px var(--accent)",
        }}
      />
    </aside>
  );
}

export default DashboardSidebar;

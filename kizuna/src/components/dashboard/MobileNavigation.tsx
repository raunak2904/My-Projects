
import { NavLink } from "react-router-dom";

type NavigationItem = {
  label: string;
  path: string;
  icon: "home" | "discover" | "watch" | "messages" | "profile";
};

const navigationItems: NavigationItem[] = [
  { label: "Home", path: "/", icon: "home" },
  { label: "Discover", path: "/discover", icon: "discover" },
  { label: "Watch", path: "/watch", icon: "watch" },
  { label: "Messages", path: "/messages", icon: "messages" },
  { label: "Profile", path: "/profile", icon: "profile" },
];

function NavigationIcon({ name }: { name: NavigationItem["icon"] }) {
  const commonProps = {
    className: "h-[22px] w-[22px]",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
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

    case "discover":
      return (
        <svg {...commonProps}>
          <circle cx="11" cy="11" r="7.5" />
          <path d="m16.5 16.5 4 4" />
          <path d="m13.8 8.2-1.5 4.1-4.1 1.5 1.5-4.1 4.1-1.5Z" />
        </svg>
      );

    case "watch":
      return (
        <svg {...commonProps}>
          <rect x="3" y="4" width="18" height="16" rx="3" />
          <path d="m10 8 6 4-6 4V8Z" />
        </svg>
      );

    case "messages":
      return (
        <svg {...commonProps}>
          <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z" />
        </svg>
      );

    case "profile":
      return (
        <svg {...commonProps}>
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21a8 8 0 0 1 16 0" />
        </svg>
      );
  }
}

function MobileNavigation() {
  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-50 border-t lg:hidden"
      style={{
        background: "rgba(9, 17, 29, 0.96)",
        borderColor: "rgba(53, 216, 242, 0.13)",
        paddingBottom: "env(safe-area-inset-bottom)",
        boxShadow:
          "0 -8px 35px rgba(0, 0, 0, 0.32), 0 -1px 12px rgba(53, 216, 242, 0.035)",
        backdropFilter: "blur(24px)",
        WebkitBackdropFilter: "blur(24px)",
      }}
    >
      <div className="mx-auto flex h-[70px] max-w-xl items-center justify-around px-2">
        {navigationItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === "/"}
            aria-label={item.label}
            className="group relative flex min-w-0 flex-1 flex-col items-center justify-center gap-[5px] rounded-xl py-2 outline-none transition-all duration-200 focus-visible:ring-2 focus-visible:ring-[#35D8F2]"
            style={({ isActive }) => ({
              color: isActive ? "#35D8F2" : "#8294A8",
            })}
          >
            {({ isActive }) => (
              <>
                <span
                  className={`flex h-[34px] w-[48px] items-center justify-center rounded-xl transition-all duration-200 ${
                    isActive
                      ? "scale-105"
                      : "group-hover:-translate-y-0.5 group-active:scale-95"
                  }`}
                  style={{
                    background: isActive
                      ? "rgba(53, 216, 242, 0.12)"
                      : "transparent",
                    boxShadow: isActive
                      ? "0 0 18px rgba(53, 216, 242, 0.07)"
                      : "none",
                  }}
                >
                  <NavigationIcon name={item.icon} />
                </span>

                <span
                  className={`text-[10px] leading-none transition-all duration-200 ${
                    isActive ? "font-bold" : "font-medium"
                  }`}
                >
                  {item.label}
                </span>

                <span
                  className={`absolute bottom-[1px] h-[3px] w-5 rounded-full transition-all duration-200 ${
                    isActive
                      ? "scale-100 opacity-100"
                      : "scale-50 opacity-0"
                  }`}
                  style={{
                    backgroundColor: "#35D8F2",
                    boxShadow: "0 0 9px rgba(53, 216, 242, 0.65)",
                  }}
                />
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}

export default MobileNavigation;

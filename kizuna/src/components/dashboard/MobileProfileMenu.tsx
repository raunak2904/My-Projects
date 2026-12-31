
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

function MobileProfileMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleOutsideClick = (event: PointerEvent) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };

    document.addEventListener("pointerdown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("pointerdown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const handleLogout = () => {
    sessionStorage.removeItem("kizunaUser");
    sessionStorage.removeItem("kizunaAccount");

    window.dispatchEvent(new Event("kizunaAuthChanged"));

    setIsOpen(false);
    navigate("/login");
  };

  const menuItems = [
    { label: "My Profile", icon: "👤", path: "/profile" },
    { label: "Edit Profile", icon: "✏️", path: "/edit-profile" },
    { label: "Settings", icon: "⚙️", path: "/settings" },
  ];

  return (
    <div ref={menuRef} className="relative md:hidden">
      <button
        type="button"
        onClick={() => setIsOpen((previous) => !previous)}
        aria-label={isOpen ? "Close profile menu" : "Open profile menu"}
        aria-expanded={isOpen}
        aria-haspopup="true"
        className="flex h-11 w-11 items-center justify-center rounded-xl border transition-all duration-200 hover:scale-105 active:scale-95"
        style={{
          backgroundColor: "var(--bg-card)",
          borderColor: "var(--border)",
          color: "var(--text-primary)",
        }}
      >
        {isOpen ? (
          <span className="text-2xl leading-none">×</span>
        ) : (
          <svg
            className="h-6 w-6"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        )}
      </button>

      {isOpen && (
        <div
          role="menu"
          className="absolute right-0 top-14 z-[80] w-56 overflow-hidden rounded-2xl border p-2 shadow-2xl"
          style={{
            backgroundColor: "var(--bg-secondary)",
            borderColor: "var(--border)",
          }}
        >
          {menuItems.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              onClick={() => {
                setIsOpen(false);
                navigate(item.path);
              }}
              className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium transition hover:bg-black/5 dark:hover:bg-white/5"
              style={{ color: "var(--text-primary)" }}
            >
              <span className="w-5 text-center">{item.icon}</span>
              {item.label}
            </button>
          ))}

          <div
            className="my-2 border-t"
            style={{ borderColor: "var(--border)" }}
          />

          <button
            type="button"
            role="menuitem"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium text-red-500 transition hover:bg-red-500/10"
          >
            <span className="w-5 text-center">↪</span>
            Logout
          </button>
        </div>
      )}
    </div>
  );
}

export default MobileProfileMenu;

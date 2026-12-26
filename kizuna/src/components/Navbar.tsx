
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";

type UserProfile = {
  fullName: string;
  username: string;
  email: string;
};

function getLoggedInUser(): UserProfile | null {
  try {
    const savedUser =
      localStorage.getItem("kizunaUser") ||
      sessionStorage.getItem("kizunaUser");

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

function Navbar() {
  const location = useLocation();

  const [isVisible, setIsVisible] = useState(true);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(getLoggedInUser);

  // Update logged-in user and close menus after navigation.
  useEffect(() => {
    setUser(getLoggedInUser());
    setIsMenuOpen(false);
    setIsProfileMenuOpen(false);
  }, [location.pathname]);

  // Automatically follow the device's light/dark theme.
  useEffect(() => {
    applySystemTheme();

    const mediaQuery = window.matchMedia(
      "(prefers-color-scheme: dark)"
    );

    const handleSystemThemeChange = () => {
      applySystemTheme();
    };

    mediaQuery.addEventListener("change", handleSystemThemeChange);

    return () => {
      mediaQuery.removeEventListener(
        "change",
        handleSystemThemeChange
      );
    };
  }, []);

  // Hide Navbar while scrolling down and show it while scrolling up.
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

    window.addEventListener("scroll", handleScroll);

    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("kizunaUser");
    sessionStorage.removeItem("kizunaUser");

    setUser(null);
    setIsProfileMenuOpen(false);
    setIsMenuOpen(false);
  };

  const avatarInitial = user?.fullName?.charAt(0).toUpperCase() || "U";

  const navigationLinkStyle = {
    color: "var(--text-secondary)",
  };

  return (
    <nav
      className={`sticky top-0 z-50 flex items-center justify-between border-b px-4 py-4 backdrop-blur-xl transition-transform duration-500 ease-in-out sm:px-8 ${
        isVisible ? "translate-y-0" : "-translate-y-full"
      }`}
      style={{
        background: "var(--bg-primary)",
        borderColor: "var(--border)",
      }}
    >
      {/* Branding */}
      <Link
        to="/"
        className="text-2xl font-bold"
        style={{ color: "var(--accent-hover)" }}
        onClick={() => setIsMenuOpen(false)}
      >
        Kizuna
      </Link>

      {/* Mobile Menu Button */}
      <button
        type="button"
        className="text-2xl md:hidden"
        style={{ color: "var(--text-primary)" }}
        onClick={() => setIsMenuOpen(!isMenuOpen)}
        aria-label={isMenuOpen ? "Close menu" : "Open menu"}
        aria-expanded={isMenuOpen}
      >
        {isMenuOpen ? "✕" : "☰"}
      </button>

      {/* Desktop Navigation */}
      <div className="hidden items-center gap-8 md:flex">
        <Link
          to="/"
          style={navigationLinkStyle}
          className="transition hover:opacity-70"
        >
          Home
        </Link>

        <Link
          to="/watch"
          style={navigationLinkStyle}
          className="transition hover:opacity-70"
        >
          Watch Party
        </Link>

        <Link
          to="/communities"
          style={navigationLinkStyle}
          className="transition hover:opacity-70"
        >
          Communities
        </Link>

        {user && (
          <Link
            to="/messages"
            className="transition hover:opacity-70"
            style={{
              color:
                location.pathname === "/messages"
                  ? "var(--accent-hover)"
                  : "var(--text-secondary)",
              fontWeight:
                location.pathname === "/messages" ? 600 : 400,
            }}
          >
            Messages
          </Link>
        )}
      </div>

      {/* Desktop Account Menu */}
      <div className="relative hidden items-center gap-3 md:flex">
        {user ? (
          <>
            <button
              type="button"
              onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
              className="flex h-11 w-11 items-center justify-center rounded-full border-2 text-lg font-bold text-white transition hover:scale-105"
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
                className="absolute right-0 top-14 z-50 w-56 rounded-xl border p-2 shadow-xl"
                style={{
                  background: "var(--bg-card)",
                  borderColor: "var(--border)",
                }}
              >
                <Link
                  to="/profile"
                  onClick={() => setIsProfileMenuOpen(false)}
                  className="block rounded-lg px-4 py-3 transition hover:opacity-70"
                  style={{ color: "var(--text-primary)" }}
                >
                  My Profile
                </Link>

                <Link
                  to="/edit-profile"
                  onClick={() => setIsProfileMenuOpen(false)}
                  className="block rounded-lg px-4 py-3 transition hover:opacity-70"
                  style={{ color: "var(--text-primary)" }}
                >
                  Edit Profile
                </Link>

                <Link
                  to="/profile"
                  onClick={() => setIsProfileMenuOpen(false)}
                  className="block rounded-lg px-4 py-3 transition hover:opacity-70"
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
                  className="w-full rounded-lg px-4 py-3 text-left text-red-400 transition hover:bg-red-500/10"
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
              className="px-4 py-2 transition hover:opacity-70"
              style={{ color: "var(--text-primary)" }}
            >
              Log in
            </Link>

            <Link
              to="/signup"
              className="rounded-lg px-5 py-2 text-white transition hover:opacity-80"
              style={{ background: "var(--accent)" }}
            >
              Sign up
            </Link>
          </>
        )}
      </div>

      {/* Mobile Navigation */}
      <div
        className={`absolute left-0 top-full w-full overflow-y-auto border-b shadow-xl transition-all duration-500 ease-in-out md:hidden ${
          isMenuOpen
            ? "visible max-h-[calc(100vh-80px)] opacity-100"
            : "invisible max-h-0 opacity-0"
        }`}
        style={{
          background: "var(--bg-primary)",
          borderColor: "var(--border)",
        }}
      >
        <div className="flex flex-col gap-5 p-6">
          <Link
            to="/"
            onClick={() => setIsMenuOpen(false)}
            style={navigationLinkStyle}
          >
            Home
          </Link>

          <Link
            to="/watch"
            onClick={() => setIsMenuOpen(false)}
            style={navigationLinkStyle}
          >
            Watch Party
          </Link>

          <Link
            to="/communities"
            onClick={() => setIsMenuOpen(false)}
            style={navigationLinkStyle}
          >
            Communities
          </Link>

          {user && (
            <Link
              to="/messages"
              onClick={() => setIsMenuOpen(false)}
              style={{
                color:
                  location.pathname === "/messages"
                    ? "var(--accent-hover)"
                    : "var(--text-secondary)",
              }}
            >
              Messages
            </Link>
          )}

          <div
            className="flex flex-col gap-4 border-t pt-4"
            style={{ borderColor: "var(--border)" }}
          >
            {user ? (
              <div className="flex flex-col gap-2">
                <Link
                  to="/profile"
                  onClick={() => setIsMenuOpen(false)}
                  className="flex items-center gap-3 rounded-lg px-3 py-3 transition hover:opacity-70"
                  style={{ color: "var(--text-primary)" }}
                >
                  <span
                    className="flex h-10 w-10 items-center justify-center rounded-full font-bold text-white"
                    style={{ background: "var(--accent)" }}
                  >
                    {avatarInitial}
                  </span>
                  My Profile
                </Link>

                <Link
                  to="/edit-profile"
                  onClick={() => setIsMenuOpen(false)}
                  className="rounded-lg px-3 py-3 transition hover:opacity-70"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Edit Profile
                </Link>

                <Link
                  to="/profile"
                  onClick={() => setIsMenuOpen(false)}
                  className="rounded-lg px-3 py-3 transition hover:opacity-70"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Settings
                </Link>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-lg px-3 py-3 text-left text-red-400 transition hover:bg-red-500/10"
                >
                  Log out
                </button>
              </div>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setIsMenuOpen(false)}
                  style={{ color: "var(--text-primary)" }}
                >
                  Log in
                </Link>

                <Link
                  to="/signup"
                  onClick={() => setIsMenuOpen(false)}
                  className="rounded-lg px-5 py-3 text-center text-white"
                  style={{ background: "var(--accent)" }}
                >
                  Sign up
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;

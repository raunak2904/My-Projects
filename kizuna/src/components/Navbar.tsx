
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

function Navbar() {
  const location = useLocation();

  const [isVisible, setIsVisible] = useState(true);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(getLoggedInUser);

  useEffect(() => {
    setUser(getLoggedInUser());
  }, [location.pathname]);

  useEffect(() => {
    let lastScrollY = window.scrollY;

    const handleScroll = () => {
      const currentScrollY = window.scrollY;

      if (currentScrollY <= 80) {
        setIsVisible(true);
      } else if (currentScrollY > lastScrollY + 5) {
        setIsVisible(false);
        setIsMenuOpen(false);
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

  return (
    <nav
      className={`sticky top-0 z-50 flex items-center justify-between border-b border-slate-800 bg-slate-950/65 px-8 py-5 backdrop-blur-xl transition-transform duration-700 ease-in-out ${
        isVisible ? "translate-y-0" : "-translate-y-full"
      }`}
    >
      <Link
        to="/"
        className="text-2xl font-bold text-violet-400"
        onClick={() => setIsMenuOpen(false)}
      >
        Kizuna
      </Link>

      <button
        className="text-2xl text-white md:hidden"
        onClick={() => setIsMenuOpen(!isMenuOpen)}
        aria-label={isMenuOpen ? "Close menu" : "Open menu"}
        aria-expanded={isMenuOpen}
      >
        {isMenuOpen ? "✕" : "☰"}
      </button>

      <div className="hidden items-center gap-8 md:flex">
        <Link to="/" className="text-gray-300 transition hover:text-white">
          Home
        </Link>

        <Link to="/watch" className="text-gray-300 transition hover:text-white">
          Watch Party
        </Link>

        <Link
          to="/communities"
          className="text-gray-300 transition hover:text-white"
        >
          Communities
        </Link>

        {user && (
          <Link
            to="/messages"
            className={`transition hover:text-white ${
              location.pathname === "/messages"
                ? "font-semibold text-violet-400"
                : "text-gray-300"
            }`}
          >
            Messages
          </Link>
        )}
      </div>

      <div className="relative hidden items-center gap-3 md:flex">
        {user ? (
          <>
            <button
              onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
              className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-violet-400 bg-violet-600 text-lg font-bold text-white transition hover:scale-105 hover:bg-violet-500"
              title="My Profile"
            >
              {avatarInitial}
            </button>

            {isProfileMenuOpen && (
              <div className="absolute right-0 top-14 z-50 w-56 rounded-xl border border-slate-700 bg-slate-900 p-2 shadow-xl">
                <Link
                  to="/profile"
                  onClick={() => setIsProfileMenuOpen(false)}
                  className="block rounded-lg px-4 py-3 text-gray-300 transition hover:bg-slate-800 hover:text-white"
                >
                  My Profile
                </Link>

                <Link
                  to="/edit-profile"
                  onClick={() => setIsProfileMenuOpen(false)}
                  className="block rounded-lg px-4 py-3 text-gray-300 transition hover:bg-slate-800 hover:text-white"
                >
                  Edit Profile
                </Link>

                <Link
                  to="/profile"
                  onClick={() => setIsProfileMenuOpen(false)}
                  className="block rounded-lg px-4 py-3 text-gray-300 transition hover:bg-slate-800 hover:text-white"
                >
                  Settings
                </Link>

                <div className="my-2 border-t border-slate-700" />

                <button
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
              className="px-4 py-2 text-gray-200 transition hover:text-white"
            >
              Log in
            </Link>

            <Link
              to="/signup"
              className="rounded-lg bg-violet-600 px-5 py-2 text-white transition hover:bg-violet-500"
            >
              Sign up
            </Link>
          </>
        )}
      </div>

      <div
        className={`absolute left-0 top-full w-full overflow-y-auto border-b border-slate-800 bg-slate-950 shadow-xl transition-all duration-500 ease-in-out md:hidden ${
          isMenuOpen
            ? "visible max-h-[calc(100vh-80px)] opacity-100"
            : "invisible max-h-0 opacity-0"
        }`}
      >
        <div className="flex flex-col gap-5 p-6">
          <Link
            to="/"
            onClick={() => setIsMenuOpen(false)}
            className="text-gray-300 hover:text-white"
          >
            Home
          </Link>

          <Link
            to="/watch"
            onClick={() => setIsMenuOpen(false)}
            className="text-gray-300 hover:text-white"
          >
            Watch Party
          </Link>

          <Link
            to="/communities"
            onClick={() => setIsMenuOpen(false)}
            className="text-gray-300 hover:text-white"
          >
            Communities
          </Link>

          {user && (
            <Link
              to="/messages"
              onClick={() => setIsMenuOpen(false)}
              className={`${
                location.pathname === "/messages"
                  ? "font-semibold text-violet-400"
                  : "text-gray-300"
              }`}
            >
              Messages
            </Link>
          )}

          <div className="flex flex-col gap-4 border-t border-slate-800 pt-4">
            {user ? (
              <div className="flex flex-col gap-2">
                <Link
                  to="/profile"
                  onClick={() => setIsMenuOpen(false)}
                  className="flex items-center gap-3 rounded-lg px-3 py-3 text-gray-200 transition hover:bg-slate-800"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-violet-600 font-bold text-white">
                    {avatarInitial}
                  </span>
                  My Profile
                </Link>

                <Link
                  to="/edit-profile"
                  onClick={() => setIsMenuOpen(false)}
                  className="rounded-lg px-3 py-3 text-gray-300 transition hover:bg-slate-800 hover:text-white"
                >
                  Edit Profile
                </Link>

                <Link
                  to="/profile"
                  onClick={() => setIsMenuOpen(false)}
                  className="rounded-lg px-3 py-3 text-gray-300 transition hover:bg-slate-800 hover:text-white"
                >
                  Settings
                </Link>

                <button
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
                  className="text-gray-200"
                >
                  Log in
                </Link>

                <Link
                  to="/signup"
                  onClick={() => setIsMenuOpen(false)}
                  className="rounded-lg bg-violet-600 px-5 py-3 text-white"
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

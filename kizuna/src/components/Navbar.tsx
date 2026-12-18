
import { useEffect, useState } from "react";

function Navbar() {
  const [isVisible, setIsVisible] = useState(true);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  useEffect(() => {
    let lastScrollY = window.scrollY;

    const handleScroll = () => {
      const currentScrollY = window.scrollY;

      if (currentScrollY <= 80) {
        setIsVisible(true);
     } else if (currentScrollY > lastScrollY + 5) {
  setIsVisible(false);
} else if (currentScrollY < lastScrollY - 5) {
  setIsVisible(true);
}

      lastScrollY = currentScrollY;
    };

    window.addEventListener("scroll", handleScroll);

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  return (
    <nav
      className={`sticky top-0 z-50 flex items-center justify-between px-8 py-5 bg-slate-950/65 backdrop-blur-xl border-b border-slate-800 transition-transform duration-700 ease-in-out ${
        isVisible ? "translate-y-0" : "-translate-y-full"
      }`}
    >
      <h2 className="text-2xl font-bold text-violet-400">
        Kizuna
      </h2>

      {/* Mobile Menu Button */}
      <button
        className="md:hidden text-white text-2xl"
        onClick={() => setIsMenuOpen(!isMenuOpen)}
        aria-label={isMenuOpen ? "Close menu" : "Open menu"}
        aria-expanded={isMenuOpen}
      >
        {isMenuOpen ? "✕" : "☰"}
      </button>

      {/* Desktop Navigation */}
      <div className="hidden md:flex items-center gap-8">
        <a href="/" className="text-gray-300 hover:text-white">
          Home
        </a>

        <a href="/watch" className="text-gray-300 hover:text-white">
          Watch Party
        </a>

        <a href="/communities" className="text-gray-300 hover:text-white">
          Communities
        </a>
      </div>

      {/* Desktop Authentication */}
      <div className="hidden md:flex items-center gap-3">
        <button className="px-4 py-2 text-gray-200 hover:text-white">
          Log in
        </button>

        <button className="px-5 py-2 rounded-lg bg-violet-600 text-white hover:bg-violet-500 transition">
          Sign up
        </button>
      </div>

      {/* Mobile Dropdown Menu */}
      <div
        className={`absolute top-full left-0 w-full md:hidden bg-slate-950 border-b border-slate-800 shadow-xl overflow-hidden transition-all duration-500 ease-in-out ${
          isMenuOpen
            ? "max-h-96 opacity-100 visible"
            : "max-h-0 opacity-0 invisible"
        }`}
      >
        <div className="p-6 flex flex-col gap-5">
          <a
            href="/"
            onClick={() => setIsMenuOpen(false)}
            className="text-gray-300 hover:text-white"
          >
            Home
          </a>

          <a
            href="/watch"
            onClick={() => setIsMenuOpen(false)}
            className="text-gray-300 hover:text-white"
          >
            Watch Party
          </a>

          <a
            href="/communities"
            onClick={() => setIsMenuOpen(false)}
            className="text-gray-300 hover:text-white"
          >
            Communities
          </a>

          <div className="border-t border-slate-800 pt-4 flex flex-col gap-3">
            <button className="text-left text-gray-200">
              Log in
            </button>

            <button className="rounded-lg bg-violet-600 px-5 py-3 text-white">
              Sign up
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;

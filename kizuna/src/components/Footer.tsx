import { Link } from "react-router-dom";

function Footer() {
  return (
    <footer className="border-t border-slate-800 bg-slate-950 px-6 py-14">
      <div className="mx-auto max-w-7xl">

        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">

          {/* Brand */}
          <div className="md:col-span-2">
            <Link to="/" className="text-3xl font-bold text-violet-400">
              Kizuna
            </Link>

            <p className="mt-4 max-w-sm leading-relaxed text-gray-400">
              Different people. Shared moments. Stronger bonds.
              Connect with people, discover communities and
              experience moments together.
            </p>
          </div>

          {/* Explore */}
          <div>
            <h3 className="mb-5 font-semibold text-white">
              Explore
            </h3>

            <div className="flex flex-col gap-3 text-sm text-gray-400">
              <Link to="/discover" className="transition hover:text-violet-400">
                Discover
              </Link>

              <Link to="/watch" className="transition hover:text-violet-400">
                Watch Parties
              </Link>

              <Link to="/communities" className="transition hover:text-violet-400">
                Communities
              </Link>
            </div>
          </div>

          {/* About */}
          <div>
            <h3 className="mb-5 font-semibold text-white">
              About Kizuna
            </h3>

            <div className="flex flex-col gap-3 text-sm text-gray-400">
              <a href="#" className="transition hover:text-violet-400">
                About Us
              </a>

              <a href="#" className="transition hover:text-violet-400">
                Privacy Policy
              </a>

              <a href="#" className="transition hover:text-violet-400">
                Terms of Service
              </a>

              <a href="#" className="transition hover:text-violet-400">
                Contact
              </a>
            </div>
          </div>

        </div>

        {/* Bottom Section */}
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-slate-800 pt-7 text-sm text-gray-500 md:flex-row">
          <p>
            © {new Date().getFullYear()} Kizuna. All rights reserved.
          </p>

          <p>
            Made for meaningful connections.
          </p>
        </div>

      </div>
    </footer>
  );
}

export default Footer;
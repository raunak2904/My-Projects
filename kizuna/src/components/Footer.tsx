
import { Link } from "react-router-dom";

function Footer() {
  const footerLinkStyle = {
    color: "var(--text-secondary)",
  };

  const footerLinkClass =
    "text-sm transition-colors duration-200 hover:!text-[var(--accent)]";

  return (
    <footer
      className="border-t px-6 py-14 transition-colors duration-300"
      style={{
        background: "var(--bg-secondary)",
        borderColor: "var(--border)",
        color: "var(--text-primary)",
      }}
    >
      <div className="mx-auto max-w-7xl">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          {/* Brand */}
          <div className="md:col-span-2">
            <Link
              to="/"
              className="text-3xl font-bold transition-opacity duration-200 hover:opacity-80"
              style={{ color: "var(--accent-hover)" }}
            >
              Kizuna
            </Link>

            <p
              className="mt-4 max-w-sm leading-relaxed"
              style={{ color: "var(--text-secondary)" }}
            >
              Different people. Shared moments. Stronger bonds.
              Connect with people, discover communities and
              experience moments together.
            </p>
          </div>

          {/* Explore */}
          <div>
            <h3
              className="mb-5 font-semibold"
              style={{ color: "var(--text-primary)" }}
            >
              Explore
            </h3>

            <div className="flex flex-col gap-3">
              <Link to="/discover" className={footerLinkClass} style={footerLinkStyle}>
                Discover
              </Link>

              <Link to="/watch" className={footerLinkClass} style={footerLinkStyle}>
                Watch Parties
              </Link>

              <Link to="/communities" className={footerLinkClass} style={footerLinkStyle}>
                Communities
              </Link>
            </div>
          </div>

          {/* About */}
          <div>
            <h3
              className="mb-5 font-semibold"
              style={{ color: "var(--text-primary)" }}
            >
              About Kizuna
            </h3>

            <div className="flex flex-col gap-3">
              {[
                "About Us",
                "Privacy Policy",
                "Terms of Service",
                "Contact",
              ].map((item) => (
                <a
                  key={item}
                  href="#"
                  className={footerLinkClass}
                  style={footerLinkStyle}
                  onClick={(event) => event.preventDefault()}
                >
                  {item}
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Section */}
        <div
          className="mt-12 flex flex-col items-center justify-between gap-4 border-t pt-7 text-sm md:flex-row"
          style={{
            borderColor: "var(--border)",
            color: "var(--text-secondary)",
          }}
        >
          <p>
            © {new Date().getFullYear()} Kizuna. All rights reserved.
          </p>

          <p>Made for meaningful connections.</p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;

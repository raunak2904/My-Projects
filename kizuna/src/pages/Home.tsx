
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import DashboardFeed from "../components/dashboard/DashboardFeed";

function getLoggedInUsername(): string {
  try {
    const user = JSON.parse(
      sessionStorage.getItem("kizunaUser") || "{}"
    );

    return user.username || "";
  } catch {
    return "";
  }
}

function Home() {
  const [username, setUsername] = useState(getLoggedInUsername);

  useEffect(() => {
    const syncAuthentication = () => {
      setUsername(getLoggedInUsername());
    };

    window.addEventListener("kizunaAuthChanged", syncAuthentication);
    window.addEventListener("storage", syncAuthentication);

    return () => {
      window.removeEventListener("kizunaAuthChanged", syncAuthentication);
      window.removeEventListener("storage", syncAuthentication);
    };
  }, []);

  // Logged-in dashboard
  if (username) {
    return <DashboardFeed />;
  }

  // Logged-out promotional landing page
  return (
    <main
      className="min-h-screen transition-colors duration-300"
      style={{
        background: "var(--bg-primary)",
        color: "var(--text-primary)",
      }}
    >
      {/* Public Navigation */}
      <header
        className="sticky top-0 z-50 w-full border-b backdrop-blur-xl"
        style={{
          background: "color-mix(in srgb, var(--bg-primary) 90%, transparent)",
          borderColor: "var(--border)",
        }}
      >
        <nav className="mx-auto flex min-h-[72px] max-w-[1400px] items-center justify-between px-5 sm:px-8">
          <Link
            to="/"
            className="text-2xl font-extrabold tracking-tight"
            style={{ color: "var(--accent-hover)" }}
          >
            Kizuna
          </Link>

          <div className="flex items-center gap-3 sm:gap-5">
            <Link
              to="/login"
              className="rounded-xl px-4 py-2.5 text-sm font-semibold transition hover:opacity-75"
              style={{ color: "var(--text-primary)" }}
            >
              Log in
            </Link>

            <Link
              to="/signup"
              className="rounded-xl px-5 py-2.5 text-sm font-semibold text-white shadow-lg transition hover:-translate-y-0.5"
              style={{
                background: "var(--accent)",
                boxShadow: "0 5px 20px color-mix(in srgb, var(--accent) 22%, transparent)",
              }}
            >
              Sign up
            </Link>
          </div>
        </nav>
      </header>

      <section className="relative flex min-h-[85vh] flex-col items-center justify-center overflow-hidden px-6 py-20 text-center">
        {/* Subtle background glow */}
        <div
          className="pointer-events-none absolute left-1/2 top-1/2 -z-0 h-96 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
          style={{
            background: "color-mix(in srgb, var(--accent) 12%, transparent)",
          }}
        />

        <div className="relative z-10 flex flex-col items-center">
          <span
            className="mb-6 rounded-full border px-5 py-2 text-sm font-medium"
            style={{
              borderColor: "color-mix(in srgb, var(--accent) 30%, transparent)",
              background: "color-mix(in srgb, var(--accent) 10%, transparent)",
              color: "var(--accent-hover)",
            }}
          >
            Different people. Shared moments.
          </span>

          <h1 className="max-w-4xl text-5xl font-bold leading-tight tracking-tight md:text-7xl">
            Find your people.
            <span
              className="block"
              style={{
                color: "var(--accent-hover)",
                textShadow:
                  "0 0 25px color-mix(in srgb, var(--accent) 20%, transparent)",
              }}
            >
              Share the moment.
            </span>
          </h1>

          <p
            className="mt-7 max-w-2xl text-base leading-relaxed md:text-lg"
            style={{ color: "var(--text-secondary)" }}
          >
            Meet new people, watch together, share conversations
            and build meaningful connections on Kizuna.
          </p>

          <div className="mt-10 flex flex-wrap justify-center gap-4">
            <Link
              to="/watch"
              className="rounded-xl px-8 py-4 font-semibold text-white shadow-lg transition duration-200 hover:-translate-y-1"
              style={{ background: "var(--accent)" }}
            >
              Explore Watch Parties
            </Link>

            <Link
              to="/discover"
              className="rounded-xl border px-8 py-4 font-semibold transition duration-200 hover:-translate-y-1"
              style={{
                borderColor: "var(--border)",
                background: "var(--bg-card)",
                color: "var(--text-primary)",
              }}
            >
              Discover Kizuna
            </Link>
          </div>

          <div className="mt-8 flex items-center gap-2 text-sm sm:hidden">
            <span style={{ color: "var(--text-secondary)" }}>
              Already have an account?
            </span>
            <Link
              to="/login"
              className="font-semibold"
              style={{ color: "var(--accent-hover)" }}
            >
              Log in
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}

export default Home;

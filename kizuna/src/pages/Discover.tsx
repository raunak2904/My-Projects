
import { useState } from "react";
import { Link } from "react-router-dom";

function Discover() {
  const [activeTab, setActiveTab] = useState("For You");

  const tabs = [
    "For You",
    "People",
    "Communities",
    "Watch Parties",
    "Trending",
  ];

  const cardStyle = {
    background: "var(--bg-card)",
    borderColor: "var(--border)",
  };

  const headingStyle = {
    color: "var(--text-primary)",
  };

  const descriptionStyle = {
    color: "var(--text-secondary)",
  };

  const actionStyle = {
    color: "var(--accent-hover)",
  };

  const sectionTitleClass = "mb-3 text-2xl font-bold";

  const cardClass =
    "rounded-2xl border p-6 sm:p-7 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg";

  return (
    <main
      className="min-h-screen px-4 py-12 transition-colors duration-300 sm:px-6 sm:py-16"
      style={{
        background: "var(--bg-primary)",
        color: "var(--text-primary)",
      }}
    >
      <div className="mx-auto max-w-7xl">
        {/* Page Heading */}
        <div className="mb-10 sm:mb-12">
          <span
            className="text-sm font-semibold uppercase tracking-wider"
            style={{ color: "var(--accent-hover)" }}
          >
            Explore Kizuna
          </span>

          <h1
            className="mt-4 text-4xl font-bold md:text-5xl"
            style={headingStyle}
          >
            Discover something
            <span
              className="block"
              style={{ color: "var(--accent-hover)" }}
            >
              new today.
            </span>
          </h1>

          <p
            className="mt-5 max-w-2xl text-base leading-relaxed sm:text-lg"
            style={descriptionStyle}
          >
            Find interesting people, explore communities,
            and discover moments worth sharing.
          </p>
        </div>

        {/* Search Bar */}
        <div className="relative mb-8 sm:mb-10">
          <span
            className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2"
            style={{ color: "var(--text-secondary)" }}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.35-4.35" />
            </svg>
          </span>

          <input
            type="text"
            placeholder="Search people, communities and watch parties..."
            aria-label="Search people, communities and watch parties"
            className="w-full rounded-xl border py-4 pl-14 pr-5 text-sm outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/10 sm:text-base"
            style={{
              background: "var(--bg-card)",
              color: "var(--text-primary)",
              borderColor: "var(--border)",
            }}
          />
        </div>

        {/* Discover Tabs */}
        <div className="mb-10 overflow-x-auto pb-2 sm:mb-12">
          <div className="flex min-w-max gap-3">
            {tabs.map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                aria-pressed={activeTab === tab}
                className="rounded-full border px-5 py-3 text-sm font-medium transition sm:px-6"
                style={{
                  background:
                    activeTab === tab
                      ? "var(--accent)"
                      : "var(--bg-card)",
                  color:
                    activeTab === tab
                      ? "#ffffff"
                      : "var(--text-secondary)",
                  borderColor:
                    activeTab === tab
                      ? "var(--accent)"
                      : "var(--border)",
                  boxShadow:
                    activeTab === tab
                      ? "0 4px 18px rgba(139, 92, 246, 0.18)"
                      : "none",
                }}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {/* For You */}
        {activeTab === "For You" && (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3 sm:gap-6">
            {/* People */}
            <div
              className={`${cardClass} hover:border-violet-500/60`}
              style={cardStyle}
            >
              <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-xl bg-violet-500/10 text-3xl">
                👥
              </div>

              <h2 className="text-xl font-semibold" style={headingStyle}>
                People
              </h2>

              <p className="mt-3 leading-relaxed" style={descriptionStyle}>
                Meet interesting people and build meaningful connections.
              </p>

              <button
                onClick={() => setActiveTab("People")}
                className="mt-6 font-medium transition hover:opacity-70"
                style={actionStyle}
              >
                Explore People →
              </button>
            </div>

            {/* Communities */}
            <div
              className={`${cardClass} hover:border-blue-500/60`}
              style={cardStyle}
            >
              <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-xl bg-blue-500/10 text-3xl">
                🌍
              </div>

              <h2 className="text-xl font-semibold" style={headingStyle}>
                Communities
              </h2>

              <p className="mt-3 leading-relaxed" style={descriptionStyle}>
                Join communities and connect with like-minded people.
              </p>

              <Link
                to="/communities"
                className="mt-6 inline-block font-medium text-blue-500 transition hover:opacity-70"
              >
                Explore Communities →
              </Link>
            </div>

            {/* Watch Parties */}
            <div
              className={`${cardClass} hover:border-pink-500/60`}
              style={cardStyle}
            >
              <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-xl bg-pink-500/10 text-3xl">
                🎬
              </div>

              <h2 className="text-xl font-semibold" style={headingStyle}>
                Watch Parties
              </h2>

              <p className="mt-3 leading-relaxed" style={descriptionStyle}>
                Find exciting watch parties and enjoy shared experiences.
              </p>

              <Link
                to="/watch"
                className="mt-6 inline-block font-medium text-pink-500 transition hover:opacity-70"
              >
                Explore Watch Parties →
              </Link>
            </div>
          </div>
        )}

        {/* People */}
        {activeTab === "People" && (
          <section>
            <h2 className={sectionTitleClass} style={headingStyle}>
              Discover People
            </h2>

            <p style={descriptionStyle}>
              Meet new people, discover shared interests and grow your network.
            </p>

            <div
              className="mt-8 rounded-2xl border p-8 text-center sm:p-10"
              style={cardStyle}
            >
              <div className="text-4xl">👥</div>

              <h3 className="mt-4 text-xl font-semibold" style={headingStyle}>
                People discovery coming soon
              </h3>

              <p className="mt-3" style={descriptionStyle}>
                Soon you'll discover people based on interests and connections.
              </p>
            </div>
          </section>
        )}

        {/* Communities */}
        {activeTab === "Communities" && (
          <section>
            <h2 className={sectionTitleClass} style={headingStyle}>
              Explore Communities
            </h2>

            <p style={descriptionStyle}>
              Find your people through shared interests and discussions.
            </p>

            <Link
              to="/communities"
              className="mt-8 inline-flex items-center rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-500"
            >
              Browse Communities →
            </Link>
          </section>
        )}

        {/* Watch Parties */}
        {activeTab === "Watch Parties" && (
          <section>
            <h2 className={sectionTitleClass} style={headingStyle}>
              Discover Watch Parties
            </h2>

            <p style={descriptionStyle}>
              Watch together, meet strangers and share unforgettable moments.
            </p>

            <Link
              to="/watch"
              className="mt-8 inline-flex items-center rounded-xl bg-pink-600 px-6 py-3 font-semibold text-white transition hover:bg-pink-500"
            >
              Explore Watch Parties →
            </Link>
          </section>
        )}

        {/* Trending */}
        {activeTab === "Trending" && (
          <section>
            <h2 className={sectionTitleClass} style={headingStyle}>
              Trending on Kizuna
            </h2>

            <p style={descriptionStyle}>
              Discover popular conversations, communities and experiences.
            </p>

            <div
              className="mt-8 rounded-2xl border p-8 text-center sm:p-10"
              style={cardStyle}
            >
              <div className="text-4xl">🔥</div>

              <h3 className="mt-4 text-xl font-semibold" style={headingStyle}>
                Trending content coming soon
              </h3>

              <p className="mt-3" style={descriptionStyle}>
                Popular posts, videos and discussions will appear here.
              </p>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}

export default Discover;

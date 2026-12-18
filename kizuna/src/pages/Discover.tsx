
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

  return (
    <main className="min-h-screen px-6 py-16">
      <div className="mx-auto max-w-7xl">

        {/* Page Heading */}
        <div className="mb-12">
          <span className="text-sm font-semibold uppercase tracking-wider text-violet-400">
            Explore Kizuna
          </span>

          <h1 className="mt-4 text-4xl font-bold text-white md:text-5xl">
            Discover something
            <span className="block text-violet-400">
              new today.
            </span>
          </h1>

          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-gray-400">
            Find interesting people, explore communities,
            and discover moments worth sharing.
          </p>
        </div>

        {/* Search Bar */}
        <div className="mb-10">
          <input
            type="text"
            placeholder="Search people, communities and watch parties..."
            className="w-full rounded-xl border border-slate-700 bg-slate-900 px-6 py-4 text-white outline-none transition placeholder:text-gray-500 focus:border-violet-500"
          />
        </div>

        {/* Discover Tabs */}
        <div className="mb-12 flex flex-wrap gap-3">
          {tabs.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`rounded-full px-6 py-3 text-sm font-medium transition ${
                activeTab === tab
                  ? "bg-violet-600 text-white shadow-lg shadow-violet-500/20"
                  : "border border-slate-700 bg-slate-900 text-gray-400 hover:border-violet-500 hover:text-white"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* For You */}
        {activeTab === "For You" && (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">

            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-7 transition hover:border-violet-500/50">
              <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-xl bg-violet-500/10 text-3xl">
                👥
              </div>
              <h2 className="text-xl font-semibold text-white">
                People
              </h2>
              <p className="mt-3 leading-relaxed text-gray-400">
                Meet interesting people and build meaningful connections.
              </p>
              <button
                onClick={() => setActiveTab("People")}
                className="mt-6 font-medium text-violet-400 hover:text-violet-300"
              >
                Explore People →
              </button>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-7 transition hover:border-violet-500/50">
              <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-xl bg-blue-500/10 text-3xl">
                🌍
              </div>
              <h2 className="text-xl font-semibold text-white">
                Communities
              </h2>
              <p className="mt-3 leading-relaxed text-gray-400">
                Join communities and connect with like-minded people.
              </p>
              <Link
                to="/communities"
                className="mt-6 inline-block font-medium text-violet-400 hover:text-violet-300"
              >
                Explore Communities →
              </Link>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-7 transition hover:border-violet-500/50">
              <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-xl bg-pink-500/10 text-3xl">
                🎬
              </div>
              <h2 className="text-xl font-semibold text-white">
                Watch Parties
              </h2>
              <p className="mt-3 leading-relaxed text-gray-400">
                Find exciting watch parties and enjoy shared experiences.
              </p>
              <Link
                to="/watch"
                className="mt-6 inline-block font-medium text-violet-400 hover:text-violet-300"
              >
                Explore Watch Parties →
              </Link>
            </div>

          </div>
        )}

        {/* People */}
        {activeTab === "People" && (
          <section>
            <h2 className="mb-3 text-2xl font-bold text-white">
              Discover People
            </h2>
            <p className="text-gray-400">
              Meet new people, discover shared interests and grow your network.
            </p>

            <div className="mt-8 rounded-2xl border border-slate-800 bg-slate-900 p-10 text-center">
              <div className="text-4xl">👥</div>
              <h3 className="mt-4 text-xl font-semibold text-white">
                People discovery coming soon
              </h3>
              <p className="mt-3 text-gray-400">
                Soon you'll discover people based on interests and connections.
              </p>
            </div>
          </section>
        )}

        {/* Communities */}
        {activeTab === "Communities" && (
          <section>
            <h2 className="mb-3 text-2xl font-bold text-white">
              Explore Communities
            </h2>
            <p className="text-gray-400">
              Find your people through shared interests and discussions.
            </p>

            <Link
              to="/communities"
              className="mt-8 inline-flex items-center rounded-xl bg-violet-600 px-6 py-3 font-semibold text-white transition hover:bg-violet-500"
            >
              Browse Communities →
            </Link>
          </section>
        )}

        {/* Watch Parties */}
        {activeTab === "Watch Parties" && (
          <section>
            <h2 className="mb-3 text-2xl font-bold text-white">
              Discover Watch Parties
            </h2>
            <p className="text-gray-400">
              Watch together, meet strangers and share unforgettable moments.
            </p>

            <Link
              to="/watch"
              className="mt-8 inline-flex items-center rounded-xl bg-violet-600 px-6 py-3 font-semibold text-white transition hover:bg-violet-500"
            >
              Explore Watch Parties →
            </Link>
          </section>
        )}

        {/* Trending */}
        {activeTab === "Trending" && (
          <section>
            <h2 className="mb-3 text-2xl font-bold text-white">
              Trending on Kizuna
            </h2>
            <p className="text-gray-400">
              Discover popular conversations, communities and experiences.
            </p>

            <div className="mt-8 rounded-2xl border border-slate-800 bg-slate-900 p-10 text-center">
              <div className="text-4xl">🔥</div>
              <h3 className="mt-4 text-xl font-semibold text-white">
                Trending content coming soon
              </h3>
              <p className="mt-3 text-gray-400">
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

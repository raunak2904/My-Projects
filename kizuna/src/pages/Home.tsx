
function Home() {
  return (
    <main>
      {/* Hero Section */}
      <section className="flex min-h-[85vh] flex-col items-center justify-center px-6 text-center">

        <span className="mb-6 rounded-full border border-violet-500/30 bg-violet-500/10 px-5 py-2 text-sm text-violet-300">
          Different people. Shared moments.
        </span>

        <h1 className="max-w-4xl text-5xl font-bold leading-tight drop-shadow-[0_0_25px_rgba(139,92,246,0.25)] md:text-7xl">
          Find your people.
          <span className="block text-violet-400">
            Share the moment.
          </span>
        </h1>

        <p className="mt-7 max-w-2xl text-lg leading-relaxed text-gray-400">
          Meet new people, watch together, share conversations
          and build meaningful connections on Kizuna.
        </p>

        <div className="mt-10 flex flex-wrap justify-center gap-6">

          <button className="rounded-xl bg-violet-600 px-10 py-4 font-semibold transition hover:bg-violet-500">
            Explore Watch Parties
          </button>

          <button className="rounded-xl border border-slate-700 px-10 py-4 font-semibold transition hover:bg-slate-800">
            Discover Kizuna
          </button>

        </div>

      </section>
    </main>
  );
}

export default Home;

function Communities() {
  return (
    <main className="min-h-screen px-6 py-16">
      <div className="mx-auto max-w-7xl">

        {/* Page Heading */}
        <div className="mb-12">
          <span className="text-sm font-semibold uppercase tracking-wider text-violet-400">
            Find Your People
          </span>

          <h1 className="mt-4 text-4xl font-bold text-white md:text-5xl">
            Find your community.
            <span className="block text-violet-400">
              Belong somewhere.
            </span>
          </h1>

          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-gray-400">
            Connect with people who share your interests,
            discover new communities and create meaningful bonds.
          </p>
        </div>

        {/* Search Bar */}
        <div className="mb-12">
          <input
            type="text"
            placeholder="Search communities..."
            className="w-full rounded-xl border border-slate-700 bg-slate-900 px-6 py-4 text-white outline-none transition placeholder:text-gray-500 focus:border-violet-500"
          />
        </div>

        {/* Community Categories */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">

          {/* Gaming */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-7 transition hover:border-violet-500/50">
            <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-xl bg-violet-500/10 text-3xl">
              🎮
            </div>

            <h2 className="text-xl font-semibold text-white">
              Gaming
            </h2>

            <p className="mt-3 leading-relaxed text-gray-400">
              Meet gamers, discuss your favourite games
              and find people to play with.
            </p>
          </div>

          {/* Movies & Entertainment */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-7 transition hover:border-violet-500/50">
            <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-xl bg-pink-500/10 text-3xl">
              🎬
            </div>

            <h2 className="text-xl font-semibold text-white">
              Movies & Entertainment
            </h2>

            <p className="mt-3 leading-relaxed text-gray-400">
              Share reviews, discuss stories and
              enjoy entertainment together.
            </p>
          </div>

          {/* Technology */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-7 transition hover:border-violet-500/50">
            <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-xl bg-blue-500/10 text-3xl">
              💻
            </div>

            <h2 className="text-xl font-semibold text-white">
              Technology
            </h2>

            <p className="mt-3 leading-relaxed text-gray-400">
              Explore technology, programming,
              innovation and new ideas.
            </p>
          </div>

          {/* Music */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-7 transition hover:border-violet-500/50">
            <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-xl bg-emerald-500/10 text-3xl">
              🎵
            </div>

            <h2 className="text-xl font-semibold text-white">
              Music
            </h2>

            <p className="mt-3 leading-relaxed text-gray-400">
              Discover artists, share playlists
              and talk about your favourite music.
            </p>
          </div>

          {/* Sports */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-7 transition hover:border-violet-500/50">
            <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-xl bg-orange-500/10 text-3xl">
              🏏
            </div>

            <h2 className="text-xl font-semibold text-white">
              Sports
            </h2>

            <p className="mt-3 leading-relaxed text-gray-400">
              Discuss matches, celebrate teams
              and connect with fellow fans.
            </p>
          </div>

          {/* Lifestyle */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-7 transition hover:border-violet-500/50">
            <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-xl bg-yellow-500/10 text-3xl">
              🌱
            </div>

            <h2 className="text-xl font-semibold text-white">
              Lifestyle
            </h2>

            <p className="mt-3 leading-relaxed text-gray-400">
              Share experiences, hobbies,
              creativity and everyday moments.
            </p>
          </div>

        </div>
      </div>
    </main>
  );
}

export default Communities;
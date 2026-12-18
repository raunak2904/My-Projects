function WatchParty() {
  return (
    <section className="relative bg-slate-950 px-6 py-24">
      <div className="mx-auto max-w-7xl">

        {/* Section Heading */}
        <div className="mb-16 text-center">

          <span className="text-sm font-semibold uppercase tracking-wider text-violet-400">
            Watch Together
          </span>

          <h2 className="mt-4 text-4xl font-bold text-white md:text-5xl">
            Every moment is better
            <span className="block text-violet-400">
              when shared.
            </span>
          </h2>

          <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-gray-400">
            Join watch parties, meet new people and
            experience your favourite content together.
          </p>

        </div>

        {/* Watch Party Preview */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">

          {/* Video Preview */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 lg:col-span-2">

            <div className="flex aspect-video items-center justify-center rounded-xl bg-gradient-to-br from-violet-950 via-slate-900 to-slate-950">

              <div className="text-center">

                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-violet-500/40 bg-violet-600/20">
                  <span className="text-3xl">▶</span>
                </div>

                <h3 className="text-xl font-semibold text-white">
                  Your next watch party starts here
                </h3>

                <p className="mt-2 text-sm text-gray-400">
                  Watch together. Connect together.
                </p>

              </div>

            </div>

            <div className="flex items-center justify-between gap-4 p-3">

              <div>
                <h3 className="font-semibold text-white">
                  Movie Night
                </h3>

                <p className="text-sm text-gray-400">
                  A shared experience on Kizuna
                </p>
              </div>

              <span className="rounded-full bg-red-500/10 px-3 py-1 text-xs font-semibold text-red-400">
                ● LIVE
              </span>

            </div>

          </div>

          {/* Participants and Chat Preview */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">

            <div className="flex items-center justify-between">

              <h3 className="font-semibold text-white">
                People watching
              </h3>

              <span className="text-sm text-violet-400">
                4 people
              </span>

            </div>

            {/* Participants */}
            <div className="mt-5 flex -space-x-3">

              <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-slate-900 bg-violet-500">
                A
              </div>

              <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-slate-900 bg-blue-500">
                R
              </div>

              <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-slate-900 bg-pink-500">
                S
              </div>

              <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-slate-900 bg-emerald-500">
                M
              </div>

            </div>

            {/* Party Chat */}
            <div className="mt-8 border-t border-slate-800 pt-5">

              <h3 className="font-semibold text-white">
                Party chat
              </h3>

              <div className="mt-5 space-y-4 text-sm">

                <p>
                  <span className="font-semibold text-violet-400">
                    Alex:
                  </span>
                  <span className="text-gray-300">
                    {" "}This is amazing!
                  </span>
                </p>

                <p>
                  <span className="font-semibold text-blue-400">
                    Ryan:
                  </span>
                  <span className="text-gray-300">
                    {" "}Let's watch another one.
                  </span>
                </p>

                <p>
                  <span className="font-semibold text-pink-400">
                    Sarah:
                  </span>
                  <span className="text-gray-300">
                    {" "}Haha, absolutely!
                  </span>
                </p>

              </div>

            </div>

          </div>

        </div>

      </div>
    </section>
  );
}

export default WatchParty;

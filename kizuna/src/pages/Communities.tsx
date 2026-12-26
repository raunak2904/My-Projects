
function Communities() {
  const categories = [
    {
      name: "Gaming",
      icon: "🎮",
      color: "blue",
      description:
        "Meet gamers, discuss your favourite games and find people to play with.",
      members: "Explore gaming",
    },
    {
      name: "Movies & Entertainment",
      icon: "🎬",
      color: "pink",
      description:
        "Share reviews, discuss stories and enjoy entertainment together.",
      members: "Explore entertainment",
    },
    {
      name: "Technology",
      icon: "💻",
      color: "cyan",
      description:
        "Explore technology, programming, innovation and new ideas.",
      members: "Explore technology",
    },
    {
      name: "Music",
      icon: "🎵",
      color: "emerald",
      description:
        "Discover artists, share playlists and talk about your favourite music.",
      members: "Explore music",
    },
    {
      name: "Sports",
      icon: "🏏",
      color: "orange",
      description:
        "Discuss matches, celebrate teams and connect with fellow fans.",
      members: "Explore sports",
    },
    {
      name: "Lifestyle",
      icon: "🌱",
      color: "yellow",
      description:
        "Share experiences, hobbies, creativity and everyday moments.",
      members: "Explore lifestyle",
    },
  ];

  const colorStyles: Record<
    string,
    { icon: string; hover: string; accent: string }
  > = {
    blue: {
      icon: "bg-blue-500/10",
      hover: "hover:border-blue-500/50",
      accent: "text-blue-500",
    },
    pink: {
      icon: "bg-pink-500/10",
      hover: "hover:border-pink-500/50",
      accent: "text-pink-500",
    },
    cyan: {
      icon: "bg-cyan-500/10",
      hover: "hover:border-cyan-500/50",
      accent: "text-cyan-500",
    },
    emerald: {
      icon: "bg-emerald-500/10",
      hover: "hover:border-emerald-500/50",
      accent: "text-emerald-500",
    },
    orange: {
      icon: "bg-orange-500/10",
      hover: "hover:border-orange-500/50",
      accent: "text-orange-500",
    },
    yellow: {
      icon: "bg-yellow-500/10",
      hover: "hover:border-yellow-500/50",
      accent: "text-yellow-500",
    },
  };

  return (
    <main
      className="min-h-screen px-4 py-12 transition-colors duration-300 sm:px-6 md:py-16"
      style={{
        backgroundColor: "var(--bg-primary)",
        color: "var(--text-primary)",
      }}
    >
      <div className="mx-auto max-w-7xl">
        {/* Page Heading */}
        <div className="mb-10 sm:mb-12">
          <span className="text-sm font-semibold uppercase tracking-[0.2em] text-cyan-500">
            Find Your People
          </span>

          <h1 className="mt-4 text-4xl font-bold tracking-tight sm:text-5xl">
            Find your community.
            <span className="mt-2 block text-cyan-500">
              Belong somewhere.
            </span>
          </h1>

          <p
            className="mt-5 max-w-2xl text-base leading-relaxed md:text-lg"
            style={{ color: "var(--text-secondary)" }}
          >
            Connect with people who share your interests, discover new
            communities and create meaningful bonds.
          </p>
        </div>

        {/* Search Bar */}
        <div className="mb-10 sm:mb-12">
          <div
            className="flex items-center gap-3 rounded-2xl border px-5 py-4 transition focus-within:border-cyan-500 focus-within:ring-2 focus-within:ring-cyan-500/10"
            style={{
              backgroundColor: "var(--bg-card)",
              borderColor: "var(--border)",
            }}
          >
            <span className="text-xl" aria-hidden="true">
              🔎
            </span>

            <input
              type="text"
              placeholder="Search communities..."
              aria-label="Search communities"
              className="w-full bg-transparent text-sm outline-none placeholder:text-[var(--text-secondary)]"
              style={{ color: "var(--text-primary)" }}
            />
          </div>
        </div>

        {/* Section Heading */}
        <div className="mb-7">
          <h2 className="text-2xl font-bold">
            Explore interests
          </h2>

          <p
            className="mt-2 text-sm"
            style={{ color: "var(--text-secondary)" }}
          >
            Discover spaces built around the things you love.
          </p>
        </div>

        {/* Community Categories */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 sm:gap-6">
          {categories.map((category) => {
            const styles =
              colorStyles[category.color] ?? colorStyles.blue!;

            return (
              <article
                key={category.name}
                className={`group rounded-2xl border p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl sm:p-7 ${styles.hover}`}
                style={{
                  backgroundColor: "var(--bg-card)",
                  borderColor: "var(--border)",
                }}
              >
                <div className="mb-6 flex items-center justify-between">
                  <div
                    className={`flex h-14 w-14 items-center justify-center rounded-2xl text-3xl ${styles.icon}`}
                  >
                    {category.icon}
                  </div>

                  <span
                    className={`text-2xl transition duration-300 group-hover:-translate-y-1 group-hover:translate-x-1 ${styles.accent}`}
                  >
                    ↗
                  </span>
                </div>

                <h3 className="text-xl font-bold">
                  {category.name}
                </h3>

                <p
                  className="mt-3 min-h-14 text-sm leading-relaxed"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {category.description}
                </p>

                <div
                  className="mt-7 border-t pt-5"
                  style={{ borderColor: "var(--border)" }}
                >
                  <span
                    className={`text-sm font-semibold ${styles.accent}`}
                  >
                    {category.members}
                    <span className="ml-2 inline-block transition-transform duration-300 group-hover:translate-x-1">
                      →
                    </span>
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </main>
  );
}

export default Communities;


import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  getRegisteredUsers,
  type UserProfile,
} from "../services/authService";
import {
  followUser,
  unfollowUser,
  isFollowing,
  getFollowerCount,
} from "../services/followService";
import { createNotification } from "../services/notificationService";

type TabIndicator = {
  left: number;
  width: number;
};

type LoggedInUser = UserProfile;

function getLoggedInUser(): LoggedInUser | null {
  try {
    const savedUser = sessionStorage.getItem("kizunaUser");

    return savedUser
      ? (JSON.parse(savedUser) as LoggedInUser)
      : null;
  } catch {
    return null;
  }
}

function normalizeUsername(username: string): string {
  return username.trim().toLowerCase();
}

function Discover() {
  const [activeTab, setActiveTab] = useState("For You");
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const [currentUser] = useState<LoggedInUser | null>(getLoggedInUser);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [followingUsernames, setFollowingUsernames] = useState<string[]>([]);
  const [followVersion, setFollowVersion] = useState(0);

  const searchContainerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const tabs = [
    "For You",
    "People",
    "Communities",
    "Watch Parties",
    "Trending",
  ];

  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const [indicator, setIndicator] = useState<TabIndicator>({
    left: 0,
    width: 0,
  });

  function loadPeople() {
    const registeredUsers = getRegisteredUsers();

    const uniqueUsers = registeredUsers.filter(
      (user, index, array) =>
        array.findIndex(
          (item) =>
            normalizeUsername(item.username) ===
            normalizeUsername(user.username)
        ) === index
    );

    setUsers(uniqueUsers);

    if (currentUser) {
      setFollowingUsernames(
        uniqueUsers
          .filter((user) =>
            isFollowing(currentUser.username, user.username)
          )
          .map((user) => normalizeUsername(user.username))
      );
    } else {
      setFollowingUsernames([]);
    }

    setFollowVersion((previous) => previous + 1);
  }

  useEffect(() => {
    loadPeople();

    const handleFollowUpdate = () => {
      loadPeople();
    };

    window.addEventListener("storage", handleFollowUpdate);
    window.addEventListener(
      "kizunaFollowsUpdated",
      handleFollowUpdate
    );

    return () => {
      window.removeEventListener("storage", handleFollowUpdate);
      window.removeEventListener(
        "kizunaFollowsUpdated",
        handleFollowUpdate
      );
    };
  }, [currentUser?.username]);

  // Measure the active tab and move the sliding pill.
  useEffect(() => {
    const updateIndicator = () => {
      const activeButton = tabRefs.current[activeTab];

      if (!activeButton) return;

      setIndicator({
        left: activeButton.offsetLeft,
        width: activeButton.offsetWidth,
      });
    };

    updateIndicator();

    window.addEventListener("resize", updateIndicator);

    return () => {
      window.removeEventListener("resize", updateIndicator);
    };
  }, [activeTab]);

  // Focus the search input when the search bar expands.
  useEffect(() => {
    if (isSearchExpanded) {
      searchInputRef.current?.focus();
    }
  }, [isSearchExpanded]);

  // Close search when clicking outside, provided it is empty.
  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node) &&
        searchQuery.trim() === ""
      ) {
        setIsSearchExpanded(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, [searchQuery]);

  const handleSearchKeyDown = (
    event: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (event.key === "Escape" && searchQuery.trim() === "") {
      setIsSearchExpanded(false);
    }
  };

  function handleFollowToggle(user: UserProfile) {
    if (!currentUser) {
      return;
    }

    const targetUsername = normalizeUsername(user.username);

    const alreadyFollowing = followingUsernames.includes(targetUsername);

    if (alreadyFollowing) {
      const success = unfollowUser(
        currentUser.username,
        user.username
      );

      if (success) {
        setFollowingUsernames((previous) =>
          previous.filter(
            (username) => username !== targetUsername
          )
        );

        setFollowVersion((previous) => previous + 1);
        window.dispatchEvent(new Event("kizunaFollowsUpdated"));
      }

      return;
    }

    const success = followUser(
      currentUser.username,
      user.username
    );

    if (!success) {
      return;
    }

    setFollowingUsernames((previous) => [
      ...previous,
      targetUsername,
    ]);

    setFollowVersion((previous) => previous + 1);
    window.dispatchEvent(new Event("kizunaFollowsUpdated"));

    createNotification({
      recipientUsername: user.username,
      actorUsername: currentUser.username,
      actorName: currentUser.fullName || currentUser.username,
      ...(currentUser.profileImage
        ? { actorProfileImage: currentUser.profileImage }
        : {}),
      type: "follow",
      message: "started following you.",
    });
  }

  const filteredUsers = users.filter((user) => {
    if (
      !currentUser ||
      normalizeUsername(user.username) ===
        normalizeUsername(currentUser.username)
    ) {
      return false;
    }

    const query = searchQuery.trim().toLowerCase();

    if (!query) return true;

    return (
      user.fullName.toLowerCase().includes(query) ||
      user.username.toLowerCase().includes(query) ||
      (user.bio || "").toLowerCase().includes(query) ||
      (user.interests || "").toLowerCase().includes(query) ||
      (user.location || "").toLowerCase().includes(query)
    );
  });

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

        {/* Expandable Search */}
        <div
          ref={searchContainerRef}
          className="relative mb-8 flex h-14 items-center sm:mb-10"
        >
          <div
            className={`flex h-14 items-center overflow-hidden rounded-xl border transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              isSearchExpanded ? "w-full" : "w-14"
            }`}
            style={{
              background: "var(--bg-card)",
              borderColor: isSearchExpanded
                ? "var(--accent)"
                : "var(--border)",
              boxShadow: isSearchExpanded
                ? "0 0 0 3px rgba(139, 92, 246, 0.10)"
                : "none",
            }}
          >
            <button
              type="button"
              onClick={() => setIsSearchExpanded(true)}
              aria-label="Expand search"
              aria-expanded={isSearchExpanded}
              className={`flex h-14 w-14 shrink-0 items-center justify-center transition-colors duration-300 ${
                isSearchExpanded ? "cursor-default" : "hover:bg-violet-500/10"
              }`}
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
            </button>

            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              onKeyDown={handleSearchKeyDown}
              tabIndex={isSearchExpanded ? 0 : -1}
              placeholder="Search people, communities and watch parties..."
              aria-label="Search people, communities and watch parties"
              className={`h-full min-w-0 flex-1 bg-transparent pr-3 text-sm outline-none transition-opacity duration-300 sm:text-base ${
                isSearchExpanded
                  ? "opacity-100"
                  : "pointer-events-none opacity-0"
              }`}
              style={{ color: "var(--text-primary)" }}
            />

            <button
              type="button"
              onClick={() => {
                if (searchQuery) {
                  setSearchQuery("");
                  searchInputRef.current?.focus();
                } else {
                  setIsSearchExpanded(false);
                }
              }}
              tabIndex={isSearchExpanded ? 0 : -1}
              aria-label={searchQuery ? "Clear search" : "Close search"}
              className={`mr-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-all duration-300 hover:bg-violet-500/10 ${
                isSearchExpanded
                  ? "opacity-100"
                  : "pointer-events-none opacity-0"
              }`}
              style={{ color: "var(--text-secondary)" }}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M18 6 6 18" />
                <path d="m6 6 12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Discover Tabs with Sliding Pill */}
        <div className="mb-10 overflow-x-auto pb-2 sm:mb-12">
          <div
            className="relative flex min-w-max items-center gap-1 rounded-full border p-1.5"
            style={{
              background: "var(--bg-card)",
              borderColor: "var(--border)",
            }}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-1.5 top-1.5 rounded-full transition-all duration-800 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
              style={{
                left: 0,
                width: `${indicator.width}px`,
                transform: `translateX(${indicator.left}px)`,
                background: "var(--accent)",
                boxShadow: "0 4px 18px rgba(139, 92, 246, 0.2)",
              }}
            />

            {tabs.map((tab) => {
              const isActive = activeTab === tab;

              return (
                <button
                  key={tab}
                  ref={(element) => {
                    tabRefs.current[tab] = element;
                  }}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  aria-pressed={isActive}
                  className="relative z-10 shrink-0 rounded-full px-5 py-3 text-sm font-medium transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 motion-reduce:transition-none sm:px-6"
                  style={{
                    color: isActive
                      ? "#ffffff"
                      : "var(--text-secondary)",
                    background: "transparent",
                  }}
                >
                  {tab}
                </button>
              );
            })}
          </div>
        </div>

        {/* For You */}
        {activeTab === "For You" && (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3 sm:gap-6">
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
                type="button"
                onClick={() => setActiveTab("People")}
                className="mt-6 font-medium transition hover:opacity-70"
                style={actionStyle}
              >
                Explore People →
              </button>
            </div>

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
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className={sectionTitleClass} style={headingStyle}>
                  Discover People
                </h2>

                <p style={descriptionStyle}>
                  Meet new people, discover shared interests and grow your network.
                </p>
              </div>

              <p className="text-sm" style={descriptionStyle}>
                {filteredUsers.length}{" "}
                {filteredUsers.length === 1 ? "person" : "people"}
              </p>
            </div>

            {!currentUser ? (
              <div
                className="mt-8 rounded-2xl border p-8 text-center"
                style={cardStyle}
              >
                <div className="text-4xl">🔐</div>
                <h3 className="mt-4 text-xl font-semibold" style={headingStyle}>
                  Log in to discover people
                </h3>
                <p className="mt-2" style={descriptionStyle}>
                  Sign in to connect with other Kizuna users.
                </p>
                <Link
                  to="/login"
                  className="mt-5 inline-flex rounded-xl px-6 py-3 font-semibold text-white transition hover:opacity-90"
                  style={{ background: "var(--accent)" }}
                >
                  Log In
                </Link>
              </div>
            ) : filteredUsers.length > 0 ? (
              <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {filteredUsers.map((user) => {
                  const following = followingUsernames.includes(
                    normalizeUsername(user.username)
                  );

                  return (
                    <article
                      key={user.username}
                      className="rounded-2xl border p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
                      style={cardStyle}
                    >
                      <div className="flex items-center gap-4">
                        <div
                          className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full text-2xl font-bold text-white"
                          style={{ background: "var(--accent)" }}
                        >
                          {user.profileImage ? (
                            <img
                              src={user.profileImage}
                              alt={user.fullName}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            user.fullName.charAt(0).toUpperCase()
                          )}
                        </div>

                        <div className="min-w-0">
                          <h3
                            className="truncate text-lg font-semibold"
                            style={headingStyle}
                          >
                            {user.fullName}
                          </h3>
                          <p className="truncate text-sm" style={descriptionStyle}>
                            @{user.username}
                          </p>
                        </div>
                      </div>

                      <p
                        className="mt-4 min-h-12 text-sm leading-relaxed"
                        style={descriptionStyle}
                      >
                        {user.bio || "This user hasn't added a bio yet."}
                      </p>

                      {user.location && (
                        <p className="mt-3 truncate text-xs" style={descriptionStyle}>
                          📍 {user.location}
                        </p>
                      )}

                      {user.interests && (
                        <p className="mt-2 line-clamp-2 text-xs" style={descriptionStyle}>
                          Interests: {user.interests}
                        </p>
                      )}

                      <div
                        className="mt-5 flex items-center justify-between border-t pt-4"
                        style={{ borderColor: "var(--border)" }}
                      >
                        <div>
                          <p className="font-bold" style={headingStyle}>
                            {getFollowerCount(user.username)}
                          </p>
                          <p className="text-xs" style={descriptionStyle}>
                            Followers
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleFollowToggle(user)}
                          className={`rounded-xl px-5 py-2.5 text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 ${
                            following
                              ? "border hover:border-rose-400 hover:text-rose-500"
                              : "text-white hover:opacity-90"
                          }`}
                          style={
                            following
                              ? {
                                  borderColor: "var(--border)",
                                  color: "var(--text-primary)",
                                  background: "var(--bg-secondary)",
                                }
                              : {
                                  background: "var(--accent)",
                                  color: "#ffffff",
                                }
                          }
                        >
                          {following ? "Following" : "Follow"}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div
                className="mt-8 rounded-2xl border p-8 text-center sm:p-10"
                style={cardStyle}
              >
                <div className="text-4xl">
                  {searchQuery.trim() ? "🔎" : "👥"}
                </div>

                <h3 className="mt-4 text-xl font-semibold" style={headingStyle}>
                  {searchQuery.trim()
                    ? "No matching people found"
                    : "No other users yet"}
                </h3>

                <p className="mt-3" style={descriptionStyle}>
                  {searchQuery.trim()
                    ? "Try searching with another name, username or interest."
                    : "When more people join Kizuna, you'll discover them here."}
                </p>
              </div>
            )}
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

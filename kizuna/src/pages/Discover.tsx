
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
    return savedUser ? (JSON.parse(savedUser) as LoggedInUser) : null;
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
  const [, setFollowVersion] = useState(0);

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

    const handleFollowUpdate = () => loadPeople();

    window.addEventListener("storage", handleFollowUpdate);
    window.addEventListener("kizunaFollowsUpdated", handleFollowUpdate);

    return () => {
      window.removeEventListener("storage", handleFollowUpdate);
      window.removeEventListener("kizunaFollowsUpdated", handleFollowUpdate);
    };
  }, [currentUser?.username]);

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

    return () => window.removeEventListener("resize", updateIndicator);
  }, [activeTab]);

  useEffect(() => {
    if (isSearchExpanded) searchInputRef.current?.focus();
  }, [isSearchExpanded]);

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

    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [searchQuery]);

  const handleSearchKeyDown = (
    event: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (event.key === "Escape" && searchQuery.trim() === "") {
      setIsSearchExpanded(false);
    }
  };

  function handleFollowToggle(user: UserProfile) {
    if (!currentUser) return;

    const targetUsername = normalizeUsername(user.username);
    const alreadyFollowing = followingUsernames.includes(targetUsername);

    if (alreadyFollowing) {
      const success = unfollowUser(currentUser.username, user.username);

      if (success) {
        setFollowingUsernames((previous) =>
          previous.filter((username) => username !== targetUsername)
        );

        setFollowVersion((previous) => previous + 1);
        window.dispatchEvent(new Event("kizunaFollowsUpdated"));
      }

      return;
    }

    const success = followUser(currentUser.username, user.username);
    if (!success) return;

    setFollowingUsernames((previous) => [...previous, targetUsername]);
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

  const cardClass =
    "discover-card rounded-2xl border p-6 sm:p-7 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg";

  return (
    <main
      className="discover-page min-h-screen px-4 py-12 transition-colors duration-300 sm:px-6 sm:py-16"
      style={{
        background: "var(--bg-primary)",
        color: "var(--text-primary)",
      }}
    >
      <style>{`
        .discover-page .discover-feature-icon {
          display: flex;
          width: 56px;
          height: 56px;
          align-items: center;
          justify-content: center;
          border-radius: 17px;
          font-size: 27px;
          background: rgba(120,170,163,0.12);
          border: 1px solid rgba(120,170,163,0.18);
        }

        .discover-page .discover-feature-link {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          font-weight: 600;
          transition: gap 180ms ease, opacity 180ms ease;
        }

        .discover-page .discover-feature-link:hover {
          gap: 11px;
          opacity: 0.8;
        }

        .discover-page .discover-feature-card {
          position: relative;
          overflow: hidden;
        }

        .discover-page .discover-feature-card::after {
          content: "";
          position: absolute;
          right: -42px;
          top: -42px;
          width: 120px;
          height: 120px;
          border-radius: 50%;
          background: rgba(120,170,163,0.045);
          pointer-events: none;
        }

        .discover-page .discover-user-card {
          min-width: 0;
        }

        .discover-page .discover-empty {
          background: var(--bg-card);
          border-color: var(--border);
        }

        @media (max-width: 639px) {
          .discover-page {
            padding: 25px 15px 110px !important;
          }

          .discover-page .discover-heading {
            margin-bottom: 24px !important;
          }

          .discover-page .discover-eyebrow {
            color: #A3C4B5 !important;
            font-size: 10px !important;
            letter-spacing: 0.16em !important;
          }

          .discover-page .discover-title {
            margin-top: 10px !important;
            font-size: 32px !important;
            line-height: 1.12 !important;
            letter-spacing: -0.04em !important;
          }

          .discover-page .discover-title span {
            color: #78AAA3 !important;
          }

          .discover-page .discover-description {
            margin-top: 12px !important;
            font-size: 13px !important;
            line-height: 1.65 !important;
          }

          .discover-page .discover-search {
            margin-bottom: 19px !important;
            height: 50px !important;
          }

          .discover-page .discover-search > div {
            height: 50px !important;
            border-radius: 16px !important;
          }

          .discover-page .discover-search button:first-child {
            height: 50px !important;
            width: 50px !important;
            color: #A3C4B5 !important;
          }

          .discover-page .discover-search button:last-child {
            color: #A3C4B5 !important;
          }

          .discover-page .discover-search input {
            font-size: 13px !important;
          }

          .discover-page .discover-tabs {
            margin-bottom: 25px !important;
            padding-bottom: 5px !important;
            scrollbar-width: none;
            -ms-overflow-style: none;
          }

          .discover-page .discover-tabs::-webkit-scrollbar {
            display: none;
          }

          .discover-page .discover-tabs > div {
            border-radius: 16px !important;
            padding: 5px !important;
            gap: 3px !important;
          }

          .discover-page .discover-tabs button {
            padding: 10px 14px !important;
            font-size: 11px !important;
          }

          .discover-page .discover-tabs button[aria-pressed="true"] {
            color: #10201F !important;
            font-weight: 700 !important;
          }

          .discover-page .discover-tabs > div > div {
            border-radius: 12px !important;
            background: #78AAA3 !important;
            box-shadow: 0 3px 12px rgba(120,170,163,0.18) !important;
          }

          .discover-page .discover-section-title {
            font-size: 21px !important;
            line-height: 1.25 !important;
            margin-bottom: 8px !important;
          }

          .discover-page .discover-card {
            padding: 20px !important;
            border-radius: 21px !important;
          }

          .discover-page .discover-feature-card {
            min-height: 190px;
          }

          .discover-page .discover-feature-icon {
            width: 49px;
            height: 49px;
            border-radius: 15px;
            font-size: 24px;
          }

          .discover-page .discover-card h2 {
            font-size: 17px !important;
            letter-spacing: -0.02em;
          }

          .discover-page .discover-card p {
            font-size: 12px !important;
            line-height: 1.65 !important;
          }

          .discover-page .discover-feature-link {
            margin-top: 17px !important;
            font-size: 12px !important;
          }

          .discover-page .discover-user-card {
            padding: 17px !important;
            border-radius: 20px !important;
          }

          .discover-page .discover-user-card .discover-avatar {
            height: 56px !important;
            width: 56px !important;
            border: 2px solid rgba(120,170,163,0.65) !important;
            background: rgba(120,170,163,0.15) !important;
            color: #A3C4B5 !important;
          }

          .discover-page .discover-user-card h3 {
            font-size: 15px !important;
          }

          .discover-page .discover-user-card .discover-follow-button {
            min-height: 40px !important;
            padding: 9px 15px !important;
            border-radius: 12px !important;
            font-size: 12px !important;
          }

          .discover-page .discover-user-card .discover-follow-button:not(.is-following) {
            background: #78AAA3 !important;
            color: #0B1717 !important;
          }

          .discover-page .discover-empty {
            padding: 27px 18px !important;
            border-radius: 20px !important;
          }

          .discover-page .discover-empty h3 {
            font-size: 17px !important;
          }

          .discover-page .discover-empty p {
            font-size: 12px !important;
            line-height: 1.65 !important;
          }

          .discover-page .discover-cta {
            background: #78AAA3 !important;
            color: #0B1717 !important;
            border-radius: 13px !important;
            font-size: 13px !important;
          }

          .discover-page .discover-accent {
            color: #A3C4B5 !important;
          }

          .discover-page .discover-secondary-accent {
            color: #83B8C2 !important;
          }

          .discover-page .discover-accent-bg {
            background: rgba(120,170,163,0.13) !important;
          }

          .discover-page .discover-accent-border {
            border-color: rgba(120,170,163,0.32) !important;
          }

          .discover-page .discover-section-intro {
            font-size: 12px !important;
            line-height: 1.65 !important;
          }

          .discover-page .discover-explore-panel {
            margin-top: 20px !important;
            padding: 21px !important;
            border-radius: 21px !important;
          }

          .discover-page .discover-explore-panel .discover-panel-icon {
            width: 48px;
            height: 48px;
            border-radius: 15px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 24px;
            background: rgba(120,170,163,0.13);
            border: 1px solid rgba(120,170,163,0.2);
          }

          .discover-page .discover-explore-panel h3 {
            font-size: 17px !important;
          }

          .discover-page .discover-explore-panel p {
            font-size: 12px !important;
            line-height: 1.7 !important;
          }

          .discover-page .discover-panel-link {
            min-height: 43px;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            padding: 0 16px;
            border-radius: 12px;
            background: #78AAA3;
            color: #0B1717;
            font-size: 12px;
            font-weight: 700;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .discover-page *,
          .discover-page *::before,
          .discover-page *::after {
            scroll-behavior: auto !important;
            animation-duration: 0.01ms !important;
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>

      <div className="mx-auto max-w-7xl">
        <div className="discover-heading mb-10 sm:mb-12">
          <span
            className="discover-eyebrow text-sm font-semibold uppercase tracking-wider"
            style={{ color: "var(--accent-hover)" }}
          >
            Explore Kizuna
          </span>

          <h1
            className="discover-title mt-4 text-4xl font-bold md:text-5xl"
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
            className="discover-description mt-5 max-w-2xl text-base leading-relaxed sm:text-lg"
            style={descriptionStyle}
          >
            Find interesting people, explore communities,
            and discover moments worth sharing.
          </p>
        </div>

        <div
          ref={searchContainerRef}
          className="discover-search relative mb-8 flex h-14 items-center sm:mb-10"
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
                ? "0 0 0 3px rgba(120,170,163,0.10)"
                : "none",
            }}
          >
            <button
              type="button"
              onClick={() => setIsSearchExpanded(true)}
              aria-label="Expand search"
              aria-expanded={isSearchExpanded}
              className={`flex h-14 w-14 shrink-0 items-center justify-center transition-colors duration-300 ${
                isSearchExpanded ? "cursor-default" : "hover:bg-teal-500/10"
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
              className={`mr-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-all duration-300 hover:bg-teal-500/10 ${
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

        <div className="discover-tabs mb-10 overflow-x-auto pb-2 sm:mb-12">
          <div
            className="relative flex min-w-max items-center gap-1 rounded-full border p-1.5"
            style={{
              background: "var(--bg-card)",
              borderColor: "var(--border)",
            }}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-1.5 top-1.5 rounded-full transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
              style={{
                left: 0,
                width: `${indicator.width}px`,
                transform: `translateX(${indicator.left}px)`,
                background: "var(--accent)",
                boxShadow: "0 4px 18px rgba(120,170,163,0.2)",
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
                  className="relative z-10 shrink-0 rounded-full px-5 py-3 text-sm font-medium transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 focus-visible:ring-offset-2 motion-reduce:transition-none"
                  style={{
                    color: isActive ? "#10201F" : "var(--text-secondary)",
                    background: "transparent",
                    fontWeight: isActive ? 700 : 500,
                  }}
                >
                  {tab}
                </button>
              );
            })}
          </div>
        </div>

        {activeTab === "For You" && (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3 sm:gap-6">
            <article
              className={`${cardClass} discover-feature-card discover-accent-border`}
              style={cardStyle}
            >
              <div className="discover-feature-icon mb-5">👥</div>
              <h2 className="text-xl font-semibold" style={headingStyle}>
                People
              </h2>
              <p className="mt-3 leading-relaxed" style={descriptionStyle}>
                Meet interesting people, discover shared interests and build
                meaningful connections.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab("People")}
                className="discover-feature-link discover-accent mt-6"
              >
                Explore People <span>→</span>
              </button>
            </article>

            <article
              className={`${cardClass} discover-feature-card`}
              style={cardStyle}
            >
              <div className="discover-feature-icon mb-5">🌍</div>
              <h2 className="text-xl font-semibold" style={headingStyle}>
                Communities
              </h2>
              <p className="mt-3 leading-relaxed" style={descriptionStyle}>
                Find your people through shared passions, conversations and
                communities.
              </p>
              <Link
                to="/communities"
                className="discover-feature-link discover-secondary-accent mt-6"
              >
                Explore Communities <span>→</span>
              </Link>
            </article>

            <article
              className={`${cardClass} discover-feature-card`}
              style={cardStyle}
            >
              <div className="discover-feature-icon mb-5">🎬</div>
              <h2 className="text-xl font-semibold" style={headingStyle}>
                Watch Parties
              </h2>
              <p className="mt-3 leading-relaxed" style={descriptionStyle}>
                Find people to watch with and turn shared moments into
                memorable experiences.
              </p>
              <Link
                to="/watch"
                className="discover-feature-link discover-secondary-accent mt-6"
              >
                Explore Watch Parties <span>→</span>
              </Link>
            </article>
          </div>
        )}

        {activeTab === "People" && (
          <section>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2
                  className="discover-section-title mb-3 text-2xl font-bold"
                  style={headingStyle}
                >
                  Discover People
                </h2>
                <p className="discover-section-intro" style={descriptionStyle}>
                  Meet new people, discover shared interests and grow your
                  network.
                </p>
              </div>

              <p className="text-sm" style={descriptionStyle}>
                {filteredUsers.length}{" "}
                {filteredUsers.length === 1 ? "person" : "people"}
              </p>
            </div>

            {!currentUser ? (
              <div
                className="discover-empty mt-8 rounded-2xl border p-8 text-center"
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
                  className="discover-cta mt-5 inline-flex rounded-xl px-6 py-3 font-semibold transition hover:opacity-90"
                  style={{ background: "var(--accent)", color: "#ffffff" }}
                >
                  Log In
                </Link>
              </div>
            ) : filteredUsers.length > 0 ? (
              <div className="mt-6 grid grid-cols-1 gap-4 sm:mt-8 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
                {filteredUsers.map((user) => {
                  const following = followingUsernames.includes(
                    normalizeUsername(user.username)
                  );

                  return (
                    <article
                      key={user.username}
                      className="discover-user-card rounded-2xl border p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
                      style={cardStyle}
                    >
                      <div className="flex items-center gap-4">
                        <div
                          className="discover-avatar flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full text-2xl font-bold text-white"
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
                          className={`discover-follow-button rounded-xl px-5 py-2.5 text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 ${
                            following
                              ? "is-following border hover:border-rose-400 hover:text-rose-500"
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
                className="discover-empty mt-8 rounded-2xl border p-8 text-center sm:p-10"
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

        {activeTab === "Communities" && (
          <section>
            <h2
              className="discover-section-title mb-3 text-2xl font-bold"
              style={headingStyle}
            >
              Explore Communities
            </h2>
            <p className="discover-section-intro" style={descriptionStyle}>
              Find your people through shared interests and discussions.
            </p>

            <div
              className="discover-explore-panel mt-8 rounded-2xl border p-8 sm:p-9"
              style={cardStyle}
            >
              <div className="discover-panel-icon">🌍</div>
              <h3 className="mt-5 text-xl font-semibold" style={headingStyle}>
                Your interests deserve a community
              </h3>
              <p className="mt-3 max-w-xl leading-relaxed" style={descriptionStyle}>
                Explore spaces for gaming, movies, technology, music, sports
                and lifestyle. Join conversations and meet people who enjoy
                the same things you do.
              </p>
              <Link to="/communities" className="discover-panel-link mt-6">
                Browse Communities <span className="ml-2">→</span>
              </Link>
            </div>
          </section>
        )}

        {activeTab === "Watch Parties" && (
          <section>
            <h2
              className="discover-section-title mb-3 text-2xl font-bold"
              style={headingStyle}
            >
              Discover Watch Parties
            </h2>
            <p className="discover-section-intro" style={descriptionStyle}>
              Watch together, meet people and share unforgettable moments.
            </p>

            <div
              className="discover-explore-panel mt-8 rounded-2xl border p-8 sm:p-9"
              style={cardStyle}
            >
              <div className="discover-panel-icon">🎬</div>
              <h3 className="mt-5 text-xl font-semibold" style={headingStyle}>
                Good things are better together
              </h3>
              <p className="mt-3 max-w-xl leading-relaxed" style={descriptionStyle}>
                Step into a shared viewing experience. Find a watch party,
                meet fellow viewers and enjoy movies or videos together.
              </p>
              <Link to="/watch" className="discover-panel-link mt-6">
                Explore Watch Parties <span className="ml-2">→</span>
              </Link>
            </div>
          </section>
        )}

        {activeTab === "Trending" && (
          <section>
            <h2
              className="discover-section-title mb-3 text-2xl font-bold"
              style={headingStyle}
            >
              Trending on Kizuna
            </h2>
            <p className="discover-section-intro" style={descriptionStyle}>
              Discover popular conversations, communities and experiences.
            </p>

            <div
              className="discover-empty mt-8 rounded-2xl border p-8 text-center sm:p-10"
              style={cardStyle}
            >
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-teal-300/20 bg-teal-300/10 text-3xl">
                🔥
              </div>
              <h3 className="mt-5 text-xl font-semibold" style={headingStyle}>
                Trending content is on its way
              </h3>
              <p className="mx-auto mt-3 max-w-md" style={descriptionStyle}>
                Popular posts, videos and discussions will appear here as the
                Kizuna community grows.
              </p>
              <Link
                to="/communities"
                className="discover-cta mt-6 inline-flex rounded-xl px-6 py-3 font-semibold transition hover:opacity-90"
                style={{ background: "var(--accent)", color: "#ffffff" }}
              >
                Explore Communities
              </Link>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}

export default Discover;

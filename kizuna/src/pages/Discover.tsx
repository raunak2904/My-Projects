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
import { getPosts } from "../services/postService";
import type { Post } from "../types/post";

type TabIndicator = {
  left: number;
  width: number;
};

type LoggedInUser = UserProfile;

type TrendingTopic = {
  name: string;
  count: number;
};

type Community = {
  id: string;
  name: string;
  description: string;
  category: string;
  createdBy: string;
  members: string[];
  createdAt: string;
  logo?: string;
};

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

function normalizeHashtag(hashtag: string): string {
  return hashtag.trim().replace(/^#+/, "").toLowerCase();
}

function getTopicIcon(topic: string): string {
  const value = topic.toLowerCase();

  if (/game|gaming|gamer|playstation|xbox|minecraft/.test(value)) return "🎮";
  if (/movie|film|cinema|series|anime|netflix/.test(value)) return "🎬";
  if (/tech|technology|coding|programming|developer|ai/.test(value)) return "💻";
  if (/music|song|singing|artist/.test(value)) return "🎵";
  if (/sport|cricket|football|soccer|basketball/.test(value)) return "⚽";
  if (/travel|nature|photography/.test(value)) return "🌍";
  if (/food|cooking|recipe/.test(value)) return "🍜";
  if (/art|design|drawing/.test(value)) return "🎨";

  return "🔥";
}

function getCategoryIcon(category: string): string {
  const value = category.toLowerCase();

  if (value.includes("gaming")) return "🎮";
  if (value.includes("movie") || value.includes("entertainment")) return "🎬";
  if (value.includes("technology") || value.includes("tech")) return "💻";
  if (value.includes("music")) return "🎵";
  if (value.includes("sport")) return "⚽";
  if (value.includes("lifestyle")) return "🌿";

  return "🌍";
}

function isCommunity(value: unknown): value is Community {
  if (!value || typeof value !== "object") return false;

  const community = value as Record<string, unknown>;

  return (
    typeof community.id === "string" &&
    typeof community.name === "string" &&
    typeof community.description === "string" &&
    typeof community.category === "string" &&
    typeof community.createdBy === "string" &&
    Array.isArray(community.members) &&
    community.members.every((member) => typeof member === "string") &&
    typeof community.createdAt === "string" &&
    (community.logo === undefined || typeof community.logo === "string")
  );
}

function getStoredCommunities(): Community[] {
  try {
    const saved = localStorage.getItem("kizunaCommunities");

    if (!saved) return [];

    const parsed: unknown = JSON.parse(saved);

    if (!Array.isArray(parsed)) return [];

    return parsed.filter(isCommunity);
  } catch {
    return [];
  }
}

function Discover() {
  const [activeTab, setActiveTab] = useState("For You");
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const [currentUser] = useState<LoggedInUser | null>(getLoggedInUser);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [followingUsernames, setFollowingUsernames] = useState<string[]>([]);
  const [, setFollowVersion] = useState(0);

  const [posts, setPosts] = useState<Post[]>([]);
  const [communities, setCommunities] = useState<Community[]>([]);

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

  function loadPosts() {
    setPosts(getPosts());
  }

  function loadCommunities() {
    setCommunities(
      getStoredCommunities().sort(
        (a, b) => b.members.length - a.members.length
      )
    );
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
    loadPosts();

    const handlePostsUpdate = () => loadPosts();

    window.addEventListener("storage", handlePostsUpdate);
    window.addEventListener("kizunaPostsUpdated", handlePostsUpdate);

    return () => {
      window.removeEventListener("storage", handlePostsUpdate);
      window.removeEventListener("kizunaPostsUpdated", handlePostsUpdate);
    };
  }, []);

  useEffect(() => {
    loadCommunities();

    const handleCommunitiesUpdate = () => loadCommunities();

    window.addEventListener("storage", handleCommunitiesUpdate);
    window.addEventListener("kizunaCommunitiesUpdated", handleCommunitiesUpdate);

    return () => {
      window.removeEventListener("storage", handleCommunitiesUpdate);
      window.removeEventListener(
        "kizunaCommunitiesUpdated",
        handleCommunitiesUpdate
      );
    };
  }, []);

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

  const trendingTopics: TrendingTopic[] = (() => {
    const topicCounts = new Map<string, number>();

    posts.forEach((post) => {
      const uniquePostHashtags = new Set(
        (post.hashtags || [])
          .map(normalizeHashtag)
          .filter(Boolean)
      );

      uniquePostHashtags.forEach((hashtag) => {
        topicCounts.set(
          hashtag,
          (topicCounts.get(hashtag) || 0) + 1
        );
      });
    });

    return Array.from(topicCounts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 12);
  })();

  const filteredCommunities = communities.filter((community) => {
    const query = searchQuery.trim().toLowerCase();

    if (!query) return true;

    return (
      community.name.toLowerCase().includes(query) ||
      community.description.toLowerCase().includes(query) ||
      community.category.toLowerCase().includes(query)
    );
  });

  const popularCommunities = filteredCommunities.slice(0, 5);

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

  const renderPopularCommunities = (showHeading = true) => (
    <section className="discover-popular-communities">
      {showHeading && (
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <h2
              className="discover-section-title text-xl font-bold"
              style={headingStyle}
            >
              Popular Communities
            </h2>
            <p className="mt-1 text-xs" style={descriptionStyle}>
              Find people who share your interests
            </p>
          </div>

          <Link
            to="/communities"
            className="shrink-0 text-xs font-semibold"
            style={{ color: "#35D8F2" }}
          >
            See all →
          </Link>
        </div>
      )}

      {popularCommunities.length > 0 ? (
        <div className="discover-community-list">
          {popularCommunities.map((community) => (
            <Link
              to="/communities"
              key={community.id}
              className="discover-community-row"
            >
              <div className="discover-community-logo">
                {community.logo ? (
                  <img
                    src={community.logo}
                    alt={`${community.name} logo`}
                    loading="lazy"
                  />
                ) : (
                  <span>{getCategoryIcon(community.category)}</span>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <h3 className="discover-community-name">
                  {community.name}
                </h3>
                <p className="discover-community-meta">
                  {community.members.length.toLocaleString()}{" "}
                  {community.members.length === 1 ? "member" : "members"}
                </p>
              </div>

              <span className="discover-community-arrow" aria-hidden="true">
                →
              </span>
            </Link>
          ))}
        </div>
      ) : (
        <div className="discover-communities-empty">
          <span className="text-2xl">🌍</span>
          <p>
            {searchQuery.trim()
              ? "No matching communities found."
              : "Popular communities will appear here when people create and join them."}
          </p>
          <Link to="/communities">Explore Communities →</Link>
        </div>
      )}

      <Link to="/communities" className="discover-community-browse">
        Browse all communities <span>→</span>
      </Link>
    </section>
  );

  return (
    <main
      className="discover-page min-h-screen px-4 py-12 transition-colors duration-300 sm:px-6 sm:py-16"
      style={{
        background: "var(--bg-primary)",
        color: "var(--text-primary)",
      }}
    >
      <style>{`
        .discover-page .discover-user-card {
          min-width: 0;
        }

        .discover-page .discover-empty {
          background: var(--bg-card);
          border-color: var(--border);
        }

        .discover-page .discover-trending-mobile {
          display: none;
        }

        /* Trending topics: clean text-only layout */
        .discover-page .discover-topic-panel {
          padding: 0;
          background: transparent;
          border: 0;
          box-shadow: none;
        }

        .discover-page .discover-topic-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 10px 0;
        }

        .discover-page .discover-topic-name {
          min-width: 0;
          overflow-wrap: anywhere;
          color: var(--text-primary);
          font-size: 14px;
          font-weight: 650;
        }

        .discover-page .discover-topic-count {
          flex-shrink: 0;
          color: var(--text-secondary);
          font-size: 11px;
        }

        .discover-page .discover-topic-empty {
          padding: 12px 0;
          color: var(--text-secondary);
          font-size: 12px;
          line-height: 1.7;
        }

        .discover-page .discover-popular-communities {
          display: none;
        }

        @media (max-width: 639px) {
          .discover-page {
            padding: 25px 15px 110px !important;
          }

          .discover-page .discover-heading {
            margin-bottom: 21px !important;
          }

          .discover-page .discover-mobile-title {
            display: block !important;
            margin: 0 !important;
            font-size: 34px !important;
            line-height: 1.15 !important;
            letter-spacing: -0.045em !important;
            font-weight: 800 !important;
            color: #35D8F2 !important;
          }

          .discover-page .discover-desktop-heading {
            display: none !important;
          }

          .discover-page .discover-search {
            width: 100% !important;
            margin-bottom: 19px !important;
            height: 54px !important;
          }

          .discover-page .discover-search > div {
            width: 100% !important;
            height: 54px !important;
            border-radius: 18px !important;
            background: #171B2C !important;
            border: 1px solid rgba(53,216,242,0.10) !important;
            box-shadow: inset 0 1px 0 rgba(255,255,255,0.025) !important;
          }

          .discover-page .discover-search > div:focus-within {
            border-color: rgba(53,216,242,0.55) !important;
            box-shadow: 0 0 0 3px rgba(53,216,242,0.08) !important;
          }

          .discover-page .discover-search button:first-child {
            height: 54px !important;
            width: 54px !important;
            color: #A7B4C8 !important;
          }

          .discover-page .discover-search button:last-child {
            color: #35D8F2 !important;
          }

          .discover-page .discover-search input {
            font-size: 13px !important;
            opacity: 1 !important;
            pointer-events: auto !important;
          }

          .discover-page .discover-search input::placeholder {
            color: #8993A8 !important;
            opacity: 1 !important;
          }

          .discover-page .discover-tabs {
            margin: 0 -15px 27px !important;
            padding: 0 15px 5px !important;
            overflow-x: auto !important;
            scrollbar-width: none;
            -ms-overflow-style: none;
          }

          .discover-page .discover-tabs::-webkit-scrollbar {
            display: none;
          }

          .discover-page .discover-tabs > div {
            width: max-content;
            min-width: 100%;
            border: 0 !important;
            border-radius: 0 !important;
            padding: 0 !important;
            gap: 8px !important;
            background: transparent !important;
          }

          .discover-page .discover-tabs button {
            padding: 11px 19px !important;
            border-radius: 999px !important;
            font-size: 13px !important;
            line-height: 1.2 !important;
            background: #171B2C !important;
            color: #B5BED0 !important;
            border: 1px solid rgba(255,255,255,0.035) !important;
          }

          .discover-page .discover-tabs button[aria-pressed="true"] {
            color: #06151B !important;
            background: #35D8F2 !important;
            border-color: #35D8F2 !important;
            font-weight: 750 !important;
            box-shadow: 0 4px 16px rgba(53,216,242,0.19) !important;
          }

          .discover-page .discover-tabs > div > div {
            display: none !important;
          }

          .discover-page .discover-section-title {
            font-size: 21px !important;
            line-height: 1.25 !important;
            margin-bottom: 8px !important;
          }

          .discover-page .discover-user-card {
            padding: 17px !important;
            border-radius: 20px !important;
          }

          .discover-page .discover-user-card .discover-avatar {
            height: 56px !important;
            width: 56px !important;
            border: 2px solid rgba(53,216,242,0.55) !important;
            background: rgba(53,216,242,0.12) !important;
            color: #35D8F2 !important;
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
            background: #35D8F2 !important;
            color: #06151B !important;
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
            background: #35D8F2 !important;
            color: #06151B !important;
            border-radius: 13px !important;
            font-size: 13px !important;
          }

          .discover-page .discover-accent {
            color: #35D8F2 !important;
          }

          .discover-page .discover-secondary-accent {
            color: #75E8F8 !important;
          }

          .discover-page .discover-accent-bg {
            background: rgba(53,216,242,0.13) !important;
          }

          .discover-page .discover-accent-border {
            border-color: rgba(53,216,242,0.32) !important;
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
            background: rgba(53,216,242,0.13);
            border: 1px solid rgba(53,216,242,0.2);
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
            background: #35D8F2;
            color: #06151B;
            font-size: 12px;
            font-weight: 700;
          }

          .discover-page .discover-trending-mobile {
            display: block;
            margin-top: 30px;
          }

          .discover-page .discover-topic-panel {
            margin-top: 14px;
            padding: 0;
            background: transparent;
            border: 0;
            border-radius: 0;
            box-shadow: none;
          }

          .discover-page .discover-topic-row {
            padding: 10px 0;
          }

          .discover-page .discover-topic-name {
            font-size: 13px;
          }

          .discover-page .discover-topic-count {
            font-size: 10px;
          }

          .discover-page .discover-popular-communities {
            display: block;
            margin-top: 30px;
          }

          .discover-page .discover-community-list {
            display: flex;
            flex-direction: column;
          }

          .discover-page .discover-community-row {
            display: flex;
            align-items: center;
            gap: 13px;
            min-width: 0;
            padding: 12px 0;
            text-decoration: none;
            transition: opacity 180ms ease;
          }

          .discover-page .discover-community-row:active {
            opacity: 0.7;
          }

          .discover-page .discover-community-logo {
            display: flex;
            width: 53px;
            height: 53px;
            flex-shrink: 0;
            align-items: center;
            justify-content: center;
            overflow: hidden;
            border-radius: 17px;
            background: #172638;
            color: #35D8F2;
            font-size: 24px;
          }

          .discover-page .discover-community-logo img {
            width: 100%;
            height: 100%;
            object-fit: cover;
          }

          .discover-page .discover-community-name {
            overflow: hidden;
            color: #F0F5FC;
            font-size: 14px;
            font-weight: 700;
            text-overflow: ellipsis;
            white-space: nowrap;
          }

          .discover-page .discover-community-meta {
            margin-top: 4px;
            color: #91A0B5;
            font-size: 11px;
          }

          .discover-page .discover-community-arrow {
            flex-shrink: 0;
            color: #35D8F2;
            font-size: 19px;
          }

          .discover-page .discover-community-browse {
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin-top: 12px;
            padding: 14px 0 2px;
            color: #35D8F2;
            font-size: 12px;
            font-weight: 700;
          }

          .discover-page .discover-communities-empty {
            display: flex;
            flex-direction: column;
            align-items: flex-start;
            gap: 9px;
            padding: 18px 0;
            color: #9BA8BB;
            font-size: 12px;
            line-height: 1.7;
          }

          .discover-page .discover-communities-empty a {
            color: #35D8F2;
            font-weight: 700;
          }

          .discover-page .discover-topic-empty {
            padding: 12px 0;
            color: #9BA8BB;
            font-size: 12px;
            line-height: 1.7;
          }

          .discover-page .discover-desktop-trending-empty {
            display: none;
          }
        }

        @media (min-width: 640px) {
          .discover-mobile-title {
            display: none !important;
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
          <h1 className="discover-mobile-title" style={{ display: "none" }}>
            Discover
          </h1>

          <div className="discover-desktop-heading">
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
                ? "0 0 0 3px rgba(53,216,242,0.10)"
                : "none",
            }}
          >
            <button
              type="button"
              onClick={() => setIsSearchExpanded(true)}
              aria-label="Expand search"
              aria-expanded={isSearchExpanded}
              className={`flex h-14 w-14 shrink-0 items-center justify-center transition-colors duration-300 ${
                isSearchExpanded ? "cursor-default" : "hover:bg-cyan-500/10"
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
              placeholder="Search people, posts, communities..."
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
              className={`mr-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-all duration-300 hover:bg-cyan-500/10 ${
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
                boxShadow: "0 4px 18px rgba(53,216,242,0.2)",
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
                  className="relative z-10 shrink-0 rounded-full px-5 py-3 text-sm font-medium transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2 motion-reduce:transition-none"
                  style={{
                    color: isActive ? "#06151B" : "var(--text-secondary)",
                    background: "transparent",
                    fontWeight: isActive ? 700 : 500,
                  }}
                >
                  {tab === "For You" ? "All" : tab}
                </button>
              );
            })}
          </div>
        </div>

        {activeTab === "For You" && (
          <>
            <section className="discover-trending-mobile">
              <div className="mb-4 flex items-end justify-between gap-3">
                <div>
                  <h2
                    className="discover-section-title text-xl font-bold"
                    style={headingStyle}
                  >
                    Trending Topics
                  </h2>
                  <p className="mt-1 text-xs" style={descriptionStyle}>
                    What people are talking about
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTab("Trending")}
                  className="shrink-0 text-xs font-semibold"
                  style={{ color: "#35D8F2" }}
                >
                  See all →
                </button>
              </div>

              <div className="discover-topic-panel">
                {trendingTopics.length > 0 ? (
                  trendingTopics.slice(0, 4).map((topic) => (
                    <div className="discover-topic-row" key={topic.name}>
                      <h3 className="discover-topic-name">
                        #{topic.name}
                      </h3>

                      <p className="discover-topic-count">
                        {topic.count} {topic.count === 1 ? "post" : "posts"}
                      </p>
                    </div>
                  ))
                ) : (
                  <div className="discover-topic-empty">
                    Trending topics will appear here when posts with
                    hashtags are shared on Kizuna.
                  </div>
                )}
              </div>
            </section>

            {renderPopularCommunities()}
          </>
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

            {renderPopularCommunities()}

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

            <div className="discover-trending-mobile mt-6">
              <div className="discover-topic-panel">
                {trendingTopics.length > 0 ? (
                  trendingTopics.map((topic) => (
                    <div className="discover-topic-row" key={topic.name}>
                      <h3 className="discover-topic-name">
                        #{topic.name}
                      </h3>

                      <p className="discover-topic-count">
                        {topic.count} {topic.count === 1 ? "post" : "posts"}
                      </p>
                    </div>
                  ))
                ) : (
                  <div className="discover-topic-empty">
                    No trending topics yet. Hashtags from published posts
                    will appear here.
                  </div>
                )}
              </div>
            </div>

            <div
              className="discover-empty discover-desktop-trending-empty mt-8 rounded-2xl border p-8 text-center sm:p-10"
              style={cardStyle}
            >
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-300/20 bg-cyan-300/10 text-3xl">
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
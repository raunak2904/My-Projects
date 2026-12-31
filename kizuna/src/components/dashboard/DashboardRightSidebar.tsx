
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { getRegisteredUsers } from "../../services/authService";
import { getFollowing } from "../../services/followService";
import { hasBlockingRelationship } from "../../services/blockedUserService";
import { getPosts } from "../../services/postService";
import type { Post } from "../../types/post";

type SuggestedUser = {
  fullName: string;
  username: string;
  profileImage?: string;
  bio?: string;
};

type TrendingTopic = {
  name: string;
  count: number;
};

function getCurrentUsername() {
  try {
    const user = JSON.parse(sessionStorage.getItem("kizunaUser") || "{}");
    return String(user.username || "").toLowerCase();
  } catch {
    return "";
  }
}

function DashboardRightSidebar() {
  const [currentUsername] = useState(getCurrentUsername);
  const [users, setUsers] = useState<SuggestedUser[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);

  useEffect(() => {
    const loadData = () => {
      if (!currentUsername) return;

      const registeredUsers = getRegisteredUsers();
      const following = getFollowing(currentUsername);

      const followingUsernames = new Set(
        following.map((username) => username.toLowerCase())
      );

      const suggestions = registeredUsers
        .filter((user) => {
          const username = user.username.toLowerCase();

          return (
            username !== currentUsername &&
            !followingUsernames.has(username) &&
            !hasBlockingRelationship(currentUsername, username)
          );
        })
        .slice(0, 5);

      setUsers(suggestions);
      setPosts(getPosts());
    };

    loadData();

    window.addEventListener("kizunaFollowsUpdated", loadData);
    window.addEventListener("kizunaBlockedUsersUpdated", loadData);
    window.addEventListener("kizunaPostsUpdated", loadData);

    return () => {
      window.removeEventListener("kizunaFollowsUpdated", loadData);
      window.removeEventListener("kizunaBlockedUsersUpdated", loadData);
      window.removeEventListener("kizunaPostsUpdated", loadData);
    };
  }, [currentUsername]);

  const trendingTopics = useMemo<TrendingTopic[]>(() => {
    const counts = new Map<string, number>();

    posts.forEach((post) => {
      const hashtags = [
        ...(post.hashtags || []),
        ...(post.content.match(/#[\p{L}\p{N}_]+/gu) || []),
      ];

      const uniqueHashtags = new Set(
        hashtags.map((tag) => tag.replace(/^#/, "").toLowerCase())
      );

      uniqueHashtags.forEach((tag) => {
        if (tag) {
          counts.set(tag, (counts.get(tag) || 0) + 1);
        }
      });
    });

    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [posts]);

  return (
    <aside className="kizuna-right-sidebar space-y-5">
      {/* People you may know */}
      <section className="krs-card">
        <div className="krs-section-heading">
          <div className="min-w-0">
            <h2 className="krs-heading">People you may know</h2>
            <p className="krs-subheading">Discover new connections</p>
          </div>

          <Link to="/discover" className="krs-text-link">
            See all
          </Link>
        </div>

        {users.length > 0 ? (
          <div className="space-y-4">
            {users.map((user) => (
              <div
                key={user.username}
                className="flex min-w-0 items-center gap-3"
              >
                <Link
                  to={`/profile/${encodeURIComponent(user.username)}`}
                  className="krs-avatar"
                  aria-label={`View ${user.fullName}'s profile`}
                >
                  {user.profileImage ? (
                    <img
                      src={user.profileImage}
                      alt=""
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="krs-avatar-fallback">
                      {user.fullName.charAt(0).toUpperCase()}
                    </span>
                  )}
                </Link>

                <div className="min-w-0 flex-1">
                  <Link
                    to={`/profile/${encodeURIComponent(user.username)}`}
                    className="block truncate text-sm font-semibold transition hover:underline"
                    style={{ color: "var(--text-primary)" }}
                  >
                    {user.fullName}
                  </Link>

                  <p
                    className="truncate text-xs"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    @{user.username}
                  </p>
                </div>

                <Link
                  to={`/profile/${encodeURIComponent(user.username)}`}
                  aria-label={`View ${user.fullName}'s profile`}
                  className="krs-view-button"
                >
                  View
                </Link>
              </div>
            ))}
          </div>
        ) : (
          <div className="krs-empty">
            <span className="krs-empty-icon">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="h-5 w-5"
                stroke="currentColor"
                strokeWidth="1.7"
              >
                <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="10" cy="7" r="4" />
                <path d="M20 8v6m3-3h-6" />
              </svg>
            </span>
            <p>No new suggestions right now.</p>
          </div>
        )}
      </section>

      {/* Trending topics */}
      <section className="krs-card">
        <div className="krs-section-heading">
          <div>
            <h2 className="krs-heading">Trending on Kizuna</h2>
            <p className="krs-subheading">Popular community topics</p>
          </div>

          <span className="krs-live-indicator">
            <span />
            Live
          </span>
        </div>

        {trendingTopics.length > 0 ? (
          <div className="space-y-4">
            {trendingTopics.map((topic, index) => (
              <Link
                key={topic.name}
                to={`/discover?q=${encodeURIComponent(`#${topic.name}`)}`}
                className="krs-trending-item"
              >
                <span className="krs-trending-rank">
                  {index + 1}
                </span>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">
                    #{topic.name}
                  </p>
                  <p className="mt-0.5 text-xs" style={{ color: "var(--text-secondary)" }}>
                    {topic.count} {topic.count === 1 ? "post" : "posts"}
                  </p>
                </div>

                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  className="h-4 w-4 shrink-0"
                  stroke="currentColor"
                  strokeWidth="1.8"
                >
                  <path d="m9 18 6-6-6-6" />
                </svg>
              </Link>
            ))}
          </div>
        ) : (
          <div className="krs-empty">
            <span className="krs-empty-icon">#</span>
            <p>Trending topics will appear as people share posts.</p>
          </div>
        )}
      </section>

      {/* Watch Parties */}
      <section className="krs-watch-card">
        <div className="krs-watch-content">
          <div className="mb-4 flex items-center justify-between">
            <span className="krs-watch-icon">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="h-5 w-5"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="3" y="5" width="18" height="14" rx="3" />
                <path d="m10 9 5 3-5 3V9Z" />
              </svg>
            </span>

            <span className="krs-watch-label">
              Kizuna Watch
            </span>
          </div>

          <h2 className="text-lg font-bold" style={{ color: "var(--text-primary)" }}>
            Watch together.
          </h2>

          <p
            className="mt-2 text-sm leading-relaxed"
            style={{ color: "var(--text-secondary)" }}
          >
            Find a party, invite friends and share the moment.
          </p>

          <Link to="/watch" className="krs-watch-button">
            Explore Watch Parties
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="h-4 w-4"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M5 12h14m-6-6 6 6-6 6" />
            </svg>
          </Link>
        </div>
      </section>

      {/* Communities shortcut */}
      <Link to="/communities" className="krs-community-card">
        <span className="krs-community-icon">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            className="h-5 w-5"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
            <circle cx="10" cy="7" r="4" />
            <path d="M20 8v6m3-3h-6" />
          </svg>
        </span>

        <span className="min-w-0 flex-1">
          <span className="block text-sm font-bold" style={{ color: "var(--text-primary)" }}>
            Find your community
          </span>
          <span
            className="mt-1 block text-xs"
            style={{ color: "var(--text-secondary)" }}
          >
            Connect over shared interests.
          </span>
        </span>

        <svg
          viewBox="0 0 24 24"
          fill="none"
          className="h-5 w-5 shrink-0"
          stroke="currentColor"
          strokeWidth="1.8"
          style={{ color: "var(--accent)" }}
        >
          <path d="m9 18 6-6-6-6" />
        </svg>
      </Link>

      <p className="px-2 text-center text-[11px] leading-relaxed" style={{ color: "var(--text-muted)" }}>
        Kizuna · Different people. Shared moments.
      </p>

      <style>{`
        .kizuna-right-sidebar {
          width: 100%;
          min-width: 0;
        }

        .krs-card {
          padding: 19px;
          border: 1px solid var(--border);
          border-radius: 20px;
          background: var(--bg-card);
        }

        .krs-section-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 18px;
        }

        .krs-heading {
          color: var(--text-primary);
          font-size: 14px;
          font-weight: 750;
          letter-spacing: -0.015em;
        }

        .krs-subheading {
          margin-top: 3px;
          color: var(--text-muted);
          font-size: 11px;
        }

        .krs-text-link {
          flex-shrink: 0;
          color: var(--accent);
          font-size: 12px;
          font-weight: 700;
          transition: opacity 160ms ease;
        }

        .krs-text-link:hover {
          opacity: 0.75;
        }

        .krs-avatar {
          width: 42px;
          height: 42px;
          flex-shrink: 0;
          overflow: hidden;
          border: 1px solid var(--border);
          border-radius: 50%;
          background: var(--bg-secondary);
        }

        .krs-avatar-fallback {
          display: flex;
          width: 100%;
          height: 100%;
          align-items: center;
          justify-content: center;
          background: rgba(120,170,163,0.14);
          color: var(--accent);
          font-size: 15px;
          font-weight: 700;
        }

        .krs-view-button {
          display: inline-flex;
          min-height: 34px;
          align-items: center;
          justify-content: center;
          padding: 0 12px;
          border: 1px solid rgba(120,170,163,0.22);
          border-radius: 10px;
          background: rgba(120,170,163,0.11);
          color: var(--accent);
          font-size: 11px;
          font-weight: 700;
          transition: background 160ms ease;
        }

        .krs-view-button:hover {
          background: rgba(120,170,163,0.2);
        }

        .krs-empty {
          display: flex;
          min-height: 90px;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 9px;
          color: var(--text-muted);
          text-align: center;
          font-size: 12px;
        }

        .krs-empty-icon {
          display: flex;
          width: 34px;
          height: 34px;
          align-items: center;
          justify-content: center;
          border-radius: 11px;
          background: var(--bg-secondary);
          color: var(--accent);
          font-size: 18px;
        }

        .krs-live-indicator {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          color: var(--text-muted);
          font-size: 10px;
          font-weight: 600;
        }

        .krs-live-indicator span {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: var(--accent);
        }

        .krs-trending-item {
          display: flex;
          min-height: 42px;
          align-items: center;
          gap: 11px;
          color: var(--text-primary);
          transition: opacity 160ms ease;
        }

        .krs-trending-item:hover {
          opacity: 0.75;
        }

        .krs-trending-rank {
          display: flex;
          width: 31px;
          height: 31px;
          flex-shrink: 0;
          align-items: center;
          justify-content: center;
          border: 1px solid rgba(120,170,163,0.16);
          border-radius: 10px;
          background: rgba(120,170,163,0.1);
          color: var(--accent);
          font-size: 12px;
          font-weight: 750;
        }

        .krs-watch-card {
          overflow: hidden;
          border: 1px solid var(--border);
          border-radius: 20px;
          background: var(--bg-card);
        }

        .krs-watch-content {
          padding: 20px;
          background:
            radial-gradient(circle at 100% 0%, rgba(120,170,163,0.16), transparent 55%),
            var(--bg-card);
        }

        .krs-watch-icon {
          display: flex;
          width: 39px;
          height: 39px;
          align-items: center;
          justify-content: center;
          border: 1px solid rgba(120,170,163,0.22);
          border-radius: 12px;
          background: rgba(120,170,163,0.13);
          color: var(--accent);
        }

        .krs-watch-label {
          padding: 6px 10px;
          border: 1px solid rgba(120,170,163,0.22);
          border-radius: 999px;
          background: rgba(120,170,163,0.1);
          color: var(--accent);
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 0.09em;
          text-transform: uppercase;
        }

        .krs-watch-button {
          display: inline-flex;
          min-height: 43px;
          align-items: center;
          justify-content: center;
          gap: 9px;
          margin-top: 17px;
          padding: 0 15px;
          border-radius: 12px;
          background: var(--accent);
          color: #071514;
          font-size: 12px;
          font-weight: 750;
          transition: filter 160ms ease, transform 160ms ease;
        }

        .krs-watch-button:hover {
          filter: brightness(1.06);
          transform: translateY(-1px);
        }

        .krs-community-card {
          display: flex;
          min-height: 82px;
          align-items: center;
          gap: 13px;
          padding: 15px;
          border: 1px solid var(--border);
          border-radius: 18px;
          background: var(--bg-card);
          transition: border-color 160ms ease, background 160ms ease;
        }

        .krs-community-card:hover {
          border-color: var(--accent);
          background: var(--bg-secondary);
        }

        .krs-community-icon {
          display: flex;
          width: 40px;
          height: 40px;
          flex-shrink: 0;
          align-items: center;
          justify-content: center;
          border-radius: 12px;
          background: rgba(120,170,163,0.12);
          color: var(--accent);
        }

        .kizuna-right-sidebar a:focus-visible {
          outline: 2px solid var(--accent);
          outline-offset: 3px;
          border-radius: 9px;
        }

        @media (max-width: 640px) {
          .kizuna-right-sidebar {
            gap: 14px;
          }

          .krs-card {
            padding: 16px;
            border-radius: 17px;
          }

          .krs-section-heading {
            margin-bottom: 15px;
          }

          .krs-avatar {
            width: 40px;
            height: 40px;
          }

          .krs-view-button {
            min-height: 38px;
            padding: 0 13px;
          }

          .krs-watch-content {
            padding: 17px;
          }

          .krs-watch-button {
            min-height: 45px;
          }

          .krs-community-card {
            min-height: 78px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .kizuna-right-sidebar *,
          .kizuna-right-sidebar *::before,
          .kizuna-right-sidebar *::after {
            transition-duration: 0.01ms !important;
            animation-duration: 0.01ms !important;
          }
        }
      `}</style>
    </aside>
  );
}

export default DashboardRightSidebar;

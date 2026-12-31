
import { useCallback, useEffect, useState } from "react";
import StoryTray from "../stories/StoryTray";
import Post from "../Post";
import { getPosts } from "../../services/postService";
import { hasBlockingRelationship } from "../../services/blockedUserService";
import type { Post as PostType } from "../../types/post";

function getCurrentUsername(): string {
  try {
    const user = JSON.parse(sessionStorage.getItem("kizunaUser") || "{}");
    return String(user.username || "").toLowerCase();
  } catch {
    return "";
  }
}

function DashboardFeed() {
  const [username] = useState(getCurrentUsername);
  const [posts, setPosts] = useState<PostType[]>([]);

  const loadPosts = useCallback(() => {
    const allPosts = getPosts();

    const visiblePosts = allPosts.filter((post) => {
      const authorUsername = post.author.username.toLowerCase();

      if (!username || !authorUsername) return false;

      return !hasBlockingRelationship(username, authorUsername);
    });

    setPosts(visiblePosts);
  }, [username]);

  useEffect(() => {
    loadPosts();

    window.addEventListener("kizunaPostsUpdated", loadPosts);
    window.addEventListener("kizunaBlockedUsersUpdated", loadPosts);

    return () => {
      window.removeEventListener("kizunaPostsUpdated", loadPosts);
      window.removeEventListener("kizunaBlockedUsersUpdated", loadPosts);
    };
  }, [loadPosts]);

  return (
    <div className="kizuna-dashboard-feed space-y-5 sm:space-y-6">
      <style>{`
        @media (max-width: 639px) {
          .kizuna-dashboard-feed {
            gap: 18px;
          }

          .kizuna-dashboard-feed .feed-heading {
            padding: 2px 3px 0;
          }

          .kizuna-dashboard-feed .feed-heading h1 {
            font-size: 20px;
            letter-spacing: -0.035em;
          }

          .kizuna-dashboard-feed .feed-heading p {
            margin-top: 5px;
            font-size: 11px;
            line-height: 1.5;
          }

          .kizuna-dashboard-feed .feed-posts {
            gap: 15px;
          }

          .kizuna-dashboard-feed .feed-empty {
            padding: 34px 19px;
            border-radius: 23px;
          }

          .kizuna-dashboard-feed .feed-empty-icon {
            width: 62px;
            height: 62px;
            border-radius: 20px;
          }

          .kizuna-dashboard-feed .feed-empty h2 {
            font-size: 17px;
          }

          .kizuna-dashboard-feed .feed-empty p {
            font-size: 12px;
            line-height: 1.7;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .kizuna-dashboard-feed a {
            transition: none !important;
          }
        }
      `}</style>

      {/* Stories */}
      <StoryTray currentUsername={username} />

      {/* Feed Heading */}
      <div className="feed-heading flex items-center justify-between px-1 pt-1">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{
                backgroundColor: "#78AAA3",
                boxShadow: "0 0 10px rgba(120,170,163,0.45)",
              }}
            />

            <h1
              className="text-xl font-bold tracking-tight sm:text-2xl"
              style={{ color: "var(--text-primary)" }}
            >
              Your feed
            </h1>
          </div>

          <p
            className="mt-1.5 text-xs leading-relaxed sm:text-sm"
            style={{ color: "var(--text-secondary)" }}
          >
            Discover what's happening around Kizuna.
          </p>
        </div>
      </div>

      {/* Posts */}
      {posts.length > 0 ? (
        <div className="feed-posts flex flex-col gap-4 sm:gap-5">
          {posts.map((post) => (
            <Post key={post.id} post={post} />
          ))}
        </div>
      ) : (
        <section
          className="feed-empty relative flex flex-col items-center justify-center overflow-hidden rounded-[1.5rem] border px-5 py-12 text-center sm:rounded-2xl sm:px-6 sm:py-20"
          style={{
            backgroundColor: "var(--bg-card)",
            borderColor: "var(--border)",
          }}
        >
          <div
            className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full blur-3xl"
            style={{
              backgroundColor: "rgba(120,170,163,0.09)",
            }}
          />

          <div
            className="feed-empty-icon relative mb-5 flex h-[68px] w-[68px] items-center justify-center rounded-[1.4rem] border text-3xl"
            style={{
              backgroundColor: "rgba(120,170,163,0.12)",
              borderColor: "rgba(120,170,163,0.22)",
              color: "#A3C4B5",
            }}
          >
            ✨
          </div>

          <h2
            className="text-lg font-bold tracking-tight sm:text-xl"
            style={{ color: "var(--text-primary)" }}
          >
            Your feed starts here
          </h2>

          <p
            className="mt-2 max-w-sm text-xs leading-relaxed sm:text-sm"
            style={{ color: "var(--text-secondary)" }}
          >
            Follow people, explore communities and share your first moments
            to make Kizuna feel like yours.
          </p>

          <div className="relative mt-6 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
            <a
              href="/discover"
              className="inline-flex min-h-11 items-center justify-center rounded-xl px-5 py-3 text-sm font-semibold transition duration-200 hover:brightness-110 active:scale-[0.98]"
              style={{
                backgroundColor: "#78AAA3",
                color: "#0B1118",
                boxShadow: "0 5px 18px rgba(120,170,163,0.18)",
              }}
            >
              Discover people
            </a>

            <a
              href="/communities"
              className="inline-flex min-h-11 items-center justify-center rounded-xl border px-5 py-3 text-sm font-semibold transition duration-200 hover:bg-[var(--bg-hover)] active:scale-[0.98]"
              style={{
                borderColor: "var(--border)",
                color: "var(--text-primary)",
              }}
            >
              Explore communities
            </a>
          </div>
        </section>
      )}
    </div>
  );
}

export default DashboardFeed;

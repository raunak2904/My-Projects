
import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import CreatePost from "../components/CreatePost";
import PostComponent from "../components/Post";
import type { Post as PostType } from "../types/post";
import { getPosts } from "../services/postService";
import { getMediaUrl } from "../services/mediaStorage";
import {
  getFollowerCount,
  getFollowingCount,
  getFollowers,
  getFollowing,
} from "../services/followService";
import {
  getRegisteredUsers,
  type UserProfile,
} from "../services/authService";
import {
  blockUser,
  unblockUser,
  isUserBlocked,
} from "../services/blockedUserService";

type ProfileTab = "Posts" | "Photos" | "Videos" | "About";
type FollowListType = "Followers" | "Following";

type GalleryMedia = NonNullable<PostType["media"]>[number];

type MediaCarouselProps = {
  media: GalleryMedia[];
  createdAt: string;
  caption: string;
  resolvedMediaUrls: Record<string, string>;
};

function normalizeUsername(username: string): string {
  return username.trim().toLowerCase();
}

function formatDateTime(date: string): string {
  const postDate = new Date(date);

  if (Number.isNaN(postDate.getTime())) {
    return "Date unavailable";
  }

  return postDate.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

function MediaCarousel({
  media,
  createdAt,
  caption,
  resolvedMediaUrls,
}: MediaCarouselProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const currentMedia = media[currentIndex];

  function showPrevious() {
    setCurrentIndex((previous) => Math.max(0, previous - 1));
  }

  function showNext() {
    setCurrentIndex((previous) =>
      Math.min(media.length - 1, previous + 1)
    );
  }

  if (!currentMedia) return null;

  const mediaUrl = currentMedia.url.startsWith("indexeddb:")
    ? resolvedMediaUrls[currentMedia.id]
    : currentMedia.url;

  return (
    <div
      className="overflow-hidden rounded-2xl border p-4"
      style={{
        backgroundColor: "var(--bg-card)",
        borderColor: "var(--border)",
      }}
    >
      {caption && (
        <p
          className="mb-4 whitespace-pre-wrap"
          style={{ color: "var(--text-primary)" }}
        >
          {caption}
        </p>
      )}

      <div className="relative flex min-h-52 items-center justify-center overflow-hidden rounded-xl bg-black">
        {mediaUrl ? (
          currentMedia.type === "image" ? (
            <img
              src={mediaUrl}
              alt={currentMedia.name}
              loading="lazy"
              className="max-h-[500px] w-full object-contain"
            />
          ) : (
            <video
              key={currentMedia.id}
              src={mediaUrl}
              controls
              preload="metadata"
              className="max-h-[500px] w-full"
            />
          )
        ) : (
          <div
            className="flex h-52 w-full items-center justify-center text-sm"
            style={{ color: "var(--text-secondary)" }}
          >
            Loading media...
          </div>
        )}

        {media.length > 1 && currentIndex > 0 && (
          <button
            onClick={showPrevious}
            aria-label="Previous media"
            className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-2xl text-white transition hover:bg-black/85"
          >
            ‹
          </button>
        )}

        {media.length > 1 && currentIndex < media.length - 1 && (
          <button
            onClick={showNext}
            aria-label="Next media"
            className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-2xl text-white transition hover:bg-black/85"
          >
            ›
          </button>
        )}

        {media.length > 1 && (
          <div className="absolute right-3 top-3 rounded-full bg-black/60 px-3 py-1 text-xs text-white">
            {currentIndex + 1}/{media.length}
          </div>
        )}
      </div>

      {media.length > 1 && (
        <div className="mt-3 flex justify-center gap-2">
          {media.map((item, index) => (
            <button
              key={item.id}
              onClick={() => setCurrentIndex(index)}
              aria-label={`Show media ${index + 1}`}
              aria-current={currentIndex === index ? "true" : undefined}
              className={`h-2 w-2 rounded-full transition-all ${
                currentIndex === index
                  ? "scale-110 bg-violet-500"
                  : "bg-gray-500 hover:bg-gray-400"
              }`}
            />
          ))}
        </div>
      )}

      <p
        className="mt-4 text-xs"
        style={{ color: "var(--text-secondary)" }}
      >
        {formatDateTime(createdAt)}
      </p>
    </div>
  );
}

function Profile() {
  const { username: routeUsername } = useParams();

  const [currentUser] = useState<UserProfile | null>(() => {
    try {
      const savedUser = sessionStorage.getItem("kizunaUser");

      return savedUser
        ? (JSON.parse(savedUser) as UserProfile)
        : null;
    } catch {
      return null;
    }
  });

  const [registeredUsers, setRegisteredUsers] = useState<UserProfile[]>(
    () => getRegisteredUsers()
  );

  const [posts, setPosts] = useState<PostType[]>([]);
  const [resolvedMediaUrls, setResolvedMediaUrls] = useState<
    Record<string, string>
  >({});

  const [followerCount, setFollowerCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);

  const [activeTab, setActiveTab] = useState<ProfileTab>("Posts");
  const [activeFollowList, setActiveFollowList] =
    useState<FollowListType | null>(null);

  const [followListVersion, setFollowListVersion] = useState(0);
  const [isBlockedByMe, setIsBlockedByMe] = useState(false);

  const profileUsername = routeUsername
    ? normalizeUsername(routeUsername)
    : normalizeUsername(currentUser?.username || "");

  const user = useMemo(() => {
    if (!profileUsername) return null;

    if (
      currentUser &&
      normalizeUsername(currentUser.username) === profileUsername
    ) {
      return currentUser;
    }

    return (
      registeredUsers.find(
        (registeredUser) =>
          normalizeUsername(registeredUser.username) === profileUsername
      ) || null
    );
  }, [profileUsername, currentUser, registeredUsers]);

  const isOwnProfile =
    !!currentUser &&
    !!user &&
    normalizeUsername(currentUser.username) ===
      normalizeUsername(user.username);

  useEffect(() => {
    const updateBlockStatus = () => {
      if (!currentUser || !user || isOwnProfile) {
        setIsBlockedByMe(false);
        return;
      }

      setIsBlockedByMe(
        isUserBlocked(currentUser.username, user.username)
      );
    };

    updateBlockStatus();

    window.addEventListener(
      "kizunaBlockedUsersUpdated",
      updateBlockStatus
    );

    window.addEventListener("storage", updateBlockStatus);

    return () => {
      window.removeEventListener(
        "kizunaBlockedUsersUpdated",
        updateBlockStatus
      );

      window.removeEventListener("storage", updateBlockStatus);
    };
  }, [currentUser, user, isOwnProfile]);

  const handleBlockToggle = () => {
    if (!currentUser || !user || isOwnProfile) return;

    if (isBlockedByMe) {
      const confirmed = window.confirm(
        `Are you sure you want to unblock @${user.username}?`
      );

      if (!confirmed) return;

      unblockUser(currentUser.username, user.username);
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to block @${user.username}? They will be removed from your followers and following relationships.`
    );

    if (!confirmed) return;

    blockUser(currentUser.username, user.username);
  };

  const followerUsernames = useMemo(
    () => (user ? getFollowers(user.username) : []),
    [user?.username, followListVersion]
  );

  const followingUsernames = useMemo(
    () => (user ? getFollowing(user.username) : []),
    [user?.username, followListVersion]
  );

  const followListUsernames =
    activeFollowList === "Followers"
      ? followerUsernames
      : followingUsernames;

  const followListUsers = useMemo(() => {
    return followListUsernames
      .map((username) =>
        registeredUsers.find(
          (registeredUser) =>
            normalizeUsername(registeredUser.username) ===
            normalizeUsername(username)
        )
      )
      .filter((profile): profile is UserProfile => Boolean(profile));
  }, [followListUsernames, registeredUsers]);

  const userPosts = useMemo(
    () =>
      posts.filter(
        (post) =>
          normalizeUsername(post.author.username) ===
          normalizeUsername(user?.username || "")
      ),
    [posts, user?.username]
  );

  const galleryMedia = useMemo(
    () => userPosts.flatMap((post) => post.media ?? []),
    [userPosts]
  );

  const postsWithPhotos = useMemo(
    () =>
      userPosts
        .map((post) => ({
          ...post,
          media: (post.media ?? []).filter(
            (item) => item.type === "image"
          ),
        }))
        .filter((post) => post.media.length > 0),
    [userPosts]
  );

  const postsWithVideos = useMemo(
    () =>
      userPosts
        .map((post) => ({
          ...post,
          media: (post.media ?? []).filter(
            (item) => item.type === "video"
          ),
        }))
        .filter((post) => post.media.length > 0),
    [userPosts]
  );

  useEffect(() => {
    const loadPosts = () => {
      setPosts(getPosts());
    };

    loadPosts();
    window.addEventListener("kizunaPostsUpdated", loadPosts);

    return () => {
      window.removeEventListener("kizunaPostsUpdated", loadPosts);
    };
  }, []);

  useEffect(() => {
    const loadUsers = () => {
      setRegisteredUsers(getRegisteredUsers());
    };

    loadUsers();

    window.addEventListener("storage", loadUsers);
    window.addEventListener("kizunaFollowsUpdated", loadUsers);

    return () => {
      window.removeEventListener("storage", loadUsers);
      window.removeEventListener("kizunaFollowsUpdated", loadUsers);
    };
  }, []);

  useEffect(() => {
    if (!user?.username) {
      setFollowerCount(0);
      setFollowingCount(0);
      return;
    }

    const loadFollowCounts = () => {
      setFollowerCount(getFollowerCount(user.username));
      setFollowingCount(getFollowingCount(user.username));
      setFollowListVersion((previous) => previous + 1);
    };

    loadFollowCounts();

    window.addEventListener(
      "kizunaFollowsUpdated",
      loadFollowCounts
    );
    window.addEventListener("storage", loadFollowCounts);

    return () => {
      window.removeEventListener(
        "kizunaFollowsUpdated",
        loadFollowCounts
      );
      window.removeEventListener("storage", loadFollowCounts);
    };
  }, [user?.username]);

  useEffect(() => {
    let cancelled = false;
    const objectUrls: string[] = [];

    async function resolveMedia() {
      const urls: Record<string, string> = {};

      for (const item of galleryMedia) {
        if (item.url.startsWith("indexeddb:")) {
          const mediaId = item.url.replace("indexeddb:", "");

          try {
            const mediaUrl = await getMediaUrl(mediaId);

            if (mediaUrl) {
              urls[item.id] = mediaUrl;

              if (mediaUrl.startsWith("blob:")) {
                objectUrls.push(mediaUrl);
              }
            }
          } catch (mediaError) {
            console.error(
              "Unable to load profile media:",
              mediaError
            );
          }
        } else {
          urls[item.id] = item.url;
        }
      }

      if (!cancelled) {
        setResolvedMediaUrls(urls);
      }
    }

    resolveMedia();

    return () => {
      cancelled = true;
      objectUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [galleryMedia]);

  const tabs: ProfileTab[] = ["Posts", "Photos", "Videos", "About"];

  const displayName = user?.fullName || "User not found";
  const displayUsername = user?.username || "";
  const avatarInitial = displayName.charAt(0).toUpperCase();

  const interests = user?.interests
    ?.split(",")
    .map((interest) => interest.trim())
    .filter(Boolean);

  const photoCount = postsWithPhotos.reduce(
    (total, post) => total + post.media.length,
    0
  );

  const videoCount = postsWithVideos.reduce(
    (total, post) => total + post.media.length,
    0
  );

  const surfaceStyle = {
    backgroundColor: "var(--bg-card)",
    borderColor: "var(--border)",
  };

  const primaryTextStyle = {
    color: "var(--text-primary)",
  };

  const secondaryTextStyle = {
    color: "var(--text-secondary)",
  };

  if (!user) {
    return (
      <main
        className="flex min-h-[70vh] items-center justify-center px-4"
        style={{
          backgroundColor: "var(--bg-primary)",
          color: "var(--text-primary)",
        }}
      >
        <div className="text-center">
          <div className="mb-4 text-5xl">👤</div>
          <h1 className="text-2xl font-bold">Profile not found</h1>
          <p className="mt-2" style={secondaryTextStyle}>
            This user may not exist or their profile is unavailable.
          </p>
          <Link
            to="/discover"
            className="mt-6 inline-block rounded-xl px-6 py-3 font-semibold text-white"
            style={{ backgroundColor: "var(--accent)" }}
          >
            Explore Kizuna
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main
      className="min-h-screen px-4 py-8 transition-colors duration-300 md:px-6 md:py-12"
      style={{
        backgroundColor: "var(--bg-primary)",
        color: "var(--text-primary)",
      }}
    >
      <div className="mx-auto max-w-6xl">
        {/* Cover Photo */}
        <div
          className="relative h-56 overflow-hidden rounded-2xl border md:h-72"
          style={{
            borderColor: "color-mix(in srgb, var(--accent) 25%, var(--border))",
            background:
              "linear-gradient(110deg, color-mix(in srgb, var(--accent) 45%, var(--bg-secondary)), var(--bg-secondary), var(--bg-card))",
          }}
        >
          {user.coverImage && (
            <img
              src={user.coverImage}
              alt="Profile cover"
              className="h-full w-full object-cover"
            />
          )}

          {user.coverImage && (
            <div className="absolute inset-0 bg-linear-to-t from-black/50 to-transparent" />
          )}
        </div>

        {/* Profile Information */}
        <div
          className="relative -mt-1 rounded-b-2xl border border-t-0 px-4 pb-8 md:px-8"
          style={{
            backgroundColor: "var(--bg-secondary)",
            borderColor: "var(--border)",
          }}
        >
          <div className="-mt-16 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            {/* Avatar */}
            <div
              className="flex h-32 w-32 shrink-0 items-center justify-center overflow-hidden rounded-full border-4 text-5xl font-bold text-white"
              style={{
                borderColor: "var(--bg-secondary)",
                backgroundColor: "var(--accent)",
              }}
            >
              {user.profileImage ? (
                <img
                  src={user.profileImage}
                  alt={displayName}
                  className="h-full w-full object-cover"
                />
              ) : (
                avatarInitial
              )}
            </div>

            {/* Profile Actions */}
            <div className="flex flex-wrap gap-3 md:mb-2">
              <button
                className="rounded-xl border px-6 py-3 font-semibold transition hover:opacity-80"
                style={{
                  ...surfaceStyle,
                  ...primaryTextStyle,
                }}
              >
                Share Profile
              </button>

              {!isOwnProfile && currentUser && (
                <button
                  type="button"
                  onClick={handleBlockToggle}
                  className="rounded-xl border px-6 py-3 font-semibold transition hover:opacity-80"
                  style={{
                    ...surfaceStyle,
                    color: isBlockedByMe ? "#16a34a" : "#ef4444",
                  }}
                >
                  {isBlockedByMe ? "Unblock User" : "Block User"}
                </button>
              )}
            </div>
          </div>

          {/* User Details */}
          <div className="mt-6">
            <h1
              className="text-3xl font-bold"
              style={primaryTextStyle}
            >
              {displayName}
            </h1>

            <p className="mt-1" style={secondaryTextStyle}>
              @{displayUsername}
            </p>

            <p
              className="mt-5 max-w-2xl whitespace-pre-wrap leading-relaxed"
              style={primaryTextStyle}
            >
              {user.bio || "No bio added yet."}
            </p>

            {user.location && (
              <p
                className="mt-4 flex items-center gap-2 text-sm"
                style={secondaryTextStyle}
              >
                <span>📍</span>
                {user.location}
              </p>
            )}

            {interests && interests.length > 0 && (
              <div className="mt-5">
                <p
                  className="mb-3 text-sm font-medium"
                  style={secondaryTextStyle}
                >
                  Interests
                </p>

                <div className="flex flex-wrap gap-2">
                  {interests.map((interest, index) => (
                    <span
                      key={index}
                      className="rounded-full border px-4 py-2 text-sm"
                      style={{
                        borderColor:
                          "color-mix(in srgb, var(--accent) 30%, transparent)",
                        backgroundColor:
                          "color-mix(in srgb, var(--accent) 10%, transparent)",
                        color: "var(--accent-hover)",
                      }}
                    >
                      {interest}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Profile Statistics */}
            <div className="mt-7 flex flex-wrap gap-8">
              <div>
                <p className="text-xl font-bold" style={primaryTextStyle}>
                  {userPosts.length}
                </p>
                <p className="text-sm" style={secondaryTextStyle}>
                  Posts
                </p>
              </div>

              <button
                type="button"
                onClick={() => setActiveFollowList("Followers")}
                className="text-left transition hover:opacity-70"
                aria-label={`View ${followerCount} followers`}
              >
                <p className="text-xl font-bold" style={primaryTextStyle}>
                  {followerCount}
                </p>
                <p className="text-sm" style={secondaryTextStyle}>
                  Followers
                </p>
              </button>

              <button
                type="button"
                onClick={() => setActiveFollowList("Following")}
                className="text-left transition hover:opacity-70"
                aria-label={`View ${followingCount} following`}
              >
                <p className="text-xl font-bold" style={primaryTextStyle}>
                  {followingCount}
                </p>
                <p className="text-sm" style={secondaryTextStyle}>
                  Following
                </p>
              </button>
            </div>
          </div>
        </div>

        {/* Create Post - Own Profile Only */}
        {isOwnProfile && <CreatePost />}

        {/* Profile Tabs */}
        <div
          className="mt-8 border-b"
          style={{ borderColor: "var(--border)" }}
        >
          <div className="flex gap-8 overflow-x-auto">
            {tabs.map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`shrink-0 border-b-2 px-2 py-4 font-semibold transition ${
                  activeTab === tab
                    ? "border-violet-500 text-violet-500"
                    : "border-transparent hover:text-violet-500"
                }`}
                style={
                  activeTab === tab
                    ? undefined
                    : secondaryTextStyle
                }
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {/* Tab Content */}
        <div className="min-h-[300px]">
          {activeTab === "Posts" && (
            <div className="space-y-5 py-8">
              {userPosts.length > 0 ? (
                userPosts.map((post) => (
                  <PostComponent key={post.id} post={post} />
                ))
              ) : (
                <div className="py-20 text-center">
                  <div className="mb-4 text-5xl">📝</div>
                  <h2
                    className="text-xl font-semibold"
                    style={primaryTextStyle}
                  >
                    No posts yet
                  </h2>
                  <p className="mt-3" style={secondaryTextStyle}>
                    {isOwnProfile
                      ? "Share your moments and let people discover your world."
                      : "This user hasn't shared any posts yet."}
                  </p>
                </div>
              )}
            </div>
          )}

          {activeTab === "Photos" && (
            <div className="space-y-5 py-8">
              {postsWithPhotos.length > 0 ? (
                <>
                  <p className="text-sm" style={secondaryTextStyle}>
                    {photoCount} {photoCount === 1 ? "photo" : "photos"}
                  </p>

                  {postsWithPhotos.map((post) => (
                    <MediaCarousel
                      key={post.id}
                      media={post.media}
                      createdAt={post.createdAt}
                      caption={post.content}
                      resolvedMediaUrls={resolvedMediaUrls}
                    />
                  ))}
                </>
              ) : (
                <div className="py-20 text-center">
                  <div className="mb-4 text-5xl">📸</div>
                  <h2
                    className="text-xl font-semibold"
                    style={primaryTextStyle}
                  >
                    No photos shared yet
                  </h2>
                  <p className="mt-3" style={secondaryTextStyle}>
                    Photos shared on Kizuna will appear here.
                  </p>
                </div>
              )}
            </div>
          )}

          {activeTab === "Videos" && (
            <div className="space-y-5 py-8">
              {postsWithVideos.length > 0 ? (
                <>
                  <p className="text-sm" style={secondaryTextStyle}>
                    {videoCount} {videoCount === 1 ? "video" : "videos"}
                  </p>

                  {postsWithVideos.map((post) => (
                    <MediaCarousel
                      key={post.id}
                      media={post.media}
                      createdAt={post.createdAt}
                      caption={post.content}
                      resolvedMediaUrls={resolvedMediaUrls}
                    />
                  ))}
                </>
              ) : (
                <div className="py-20 text-center">
                  <div className="mb-4 text-5xl">🎬</div>
                  <h2
                    className="text-xl font-semibold"
                    style={primaryTextStyle}
                  >
                    No videos shared yet
                  </h2>
                  <p className="mt-3" style={secondaryTextStyle}>
                    Videos shared on Kizuna will appear here.
                  </p>
                </div>
              )}
            </div>
          )}

          {activeTab === "About" && (
            <div className="py-10">
              <h2
                className="mb-6 text-2xl font-bold"
                style={primaryTextStyle}
              >
                About {displayName}
              </h2>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-xl border p-5" style={surfaceStyle}>
                  <p className="text-sm" style={secondaryTextStyle}>
                    Full Name
                  </p>
                  <p className="mt-2 font-medium" style={primaryTextStyle}>
                    {user.fullName || "Not provided"}
                  </p>
                </div>

                <div className="rounded-xl border p-5" style={surfaceStyle}>
                  <p className="text-sm" style={secondaryTextStyle}>
                    Username
                  </p>
                  <p className="mt-2 font-medium" style={primaryTextStyle}>
                    @{displayUsername}
                  </p>
                </div>

                <div className="rounded-xl border p-5" style={surfaceStyle}>
                  <p className="text-sm" style={secondaryTextStyle}>
                    Email Address
                  </p>
                  <p
                    className="mt-2 break-all font-medium"
                    style={primaryTextStyle}
                  >
                    {isOwnProfile ? user.email || "Not provided" : "Private"}
                  </p>
                </div>

                <div className="rounded-xl border p-5" style={surfaceStyle}>
                  <p className="text-sm" style={secondaryTextStyle}>
                    Location
                  </p>
                  <p className="mt-2 font-medium" style={primaryTextStyle}>
                    {user.location || "Not provided"}
                  </p>
                </div>

                <div
                  className="rounded-xl border p-5 md:col-span-2"
                  style={surfaceStyle}
                >
                  <p className="text-sm" style={secondaryTextStyle}>
                    Bio
                  </p>
                  <p
                    className="mt-2 whitespace-pre-wrap leading-relaxed"
                    style={primaryTextStyle}
                  >
                    {user.bio || "No bio added yet."}
                  </p>
                </div>

                <div
                  className="rounded-xl border p-5 md:col-span-2"
                  style={surfaceStyle}
                >
                  <p className="text-sm" style={secondaryTextStyle}>
                    Interests
                  </p>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {interests && interests.length > 0 ? (
                      interests.map((interest, index) => (
                        <span
                          key={index}
                          className="rounded-full border px-4 py-2 text-sm"
                          style={{
                            borderColor:
                              "color-mix(in srgb, var(--accent) 30%, transparent)",
                            backgroundColor:
                              "color-mix(in srgb, var(--accent) 10%, transparent)",
                            color: "var(--accent-hover)",
                          }}
                        >
                          {interest}
                        </span>
                      ))
                    ) : (
                      <p style={primaryTextStyle}>
                        No interests added yet.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Followers / Following Modal */}
      {activeFollowList && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 px-4 py-6 backdrop-blur-sm"
          onClick={() => setActiveFollowList(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="follow-list-title"
            className="flex max-h-[80vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border shadow-2xl"
            style={{
              backgroundColor: "var(--bg-secondary)",
              borderColor: "var(--border)",
            }}
            onClick={(event) => event.stopPropagation()}
          >
            <div
              className="flex items-center justify-between border-b px-5 py-4"
              style={{ borderColor: "var(--border)" }}
            >
              <div>
                <h2
                  id="follow-list-title"
                  className="text-lg font-bold"
                  style={primaryTextStyle}
                >
                  {activeFollowList}
                </h2>
                <p className="mt-1 text-xs" style={secondaryTextStyle}>
                  {followListUsers.length}{" "}
                  {followListUsers.length === 1 ? "person" : "people"}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setActiveFollowList(null)}
                aria-label="Close"
                className="flex h-9 w-9 items-center justify-center rounded-full text-xl transition hover:bg-black/10 dark:hover:bg-white/10"
                style={primaryTextStyle}
              >
                ×
              </button>
            </div>

            <div className="overflow-y-auto p-3">
              {followListUsers.length > 0 ? (
                <div className="space-y-1">
                  {followListUsers.map((profile) => (
                    <Link
                      key={normalizeUsername(profile.username)}
                      to={`/profile/${encodeURIComponent(profile.username)}`}
                      onClick={() => setActiveFollowList(null)}
                      className="flex items-center gap-3 rounded-xl p-3 transition hover:bg-black/5 dark:hover:bg-white/5"
                    >
                      <div
                        className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full text-lg font-bold text-white"
                        style={{ backgroundColor: "var(--accent)" }}
                      >
                        {profile.profileImage ? (
                          <img
                            src={profile.profileImage}
                            alt={profile.fullName}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          profile.fullName.charAt(0).toUpperCase()
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p
                          className="truncate font-semibold"
                          style={primaryTextStyle}
                        >
                          {profile.fullName}
                        </p>
                        <p
                          className="truncate text-sm"
                          style={secondaryTextStyle}
                        >
                          @{profile.username}
                        </p>
                      </div>

                      <span
                        className="text-lg"
                        style={secondaryTextStyle}
                      >
                        ›
                      </span>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="px-4 py-12 text-center">
                  <div className="mb-3 text-4xl">👥</div>
                  <p
                    className="font-semibold"
                    style={primaryTextStyle}
                  >
                    No {activeFollowList.toLowerCase()} yet
                  </p>
                  <p className="mt-2 text-sm" style={secondaryTextStyle}>
                    People will appear here when they{" "}
                    {activeFollowList === "Followers"
                      ? "follow this account."
                      : "are followed by this account."}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default Profile;

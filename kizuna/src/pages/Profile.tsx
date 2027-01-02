
import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import CreatePost from "../components/CreatePost";
import PostComponent from "../components/Post";
import MobileProfileMenu from "../components/dashboard/MobileProfileMenu";
import type { Post as PostType } from "../types/post";
import { getPosts } from "../services/postService";
import { getMediaUrl } from "../services/mediaStorage";
import {
  getFollowerCount,
  getFollowingCount,
  getFollowers,
  getFollowing,
  isFollowing,
  followUser,
  unfollowUser,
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
    <article className="kp-media-card">
      {caption && <p className="kp-media-caption">{caption}</p>}

      <div className="kp-media-stage">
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
          <div className="flex h-44 w-full items-center justify-center text-sm md:h-52">
            Loading media...
          </div>
        )}

        {media.length > 1 && currentIndex > 0 && (
          <button
            type="button"
            onClick={showPrevious}
            aria-label="Previous media"
            className="kp-carousel-arrow left-2 md:left-3"
          >
            ‹
          </button>
        )}

        {media.length > 1 && currentIndex < media.length - 1 && (
          <button
            type="button"
            onClick={showNext}
            aria-label="Next media"
            className="kp-carousel-arrow right-2 md:right-3"
          >
            ›
          </button>
        )}

        {media.length > 1 && (
          <div className="absolute right-3 top-3 rounded-full bg-black/65 px-3 py-1 text-xs text-white">
            {currentIndex + 1}/{media.length}
          </div>
        )}
      </div>

      {media.length > 1 && (
        <div className="mt-4 flex justify-center gap-2">
          {media.map((item, index) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setCurrentIndex(index)}
              aria-label={`Show media ${index + 1}`}
              aria-current={currentIndex === index ? "true" : undefined}
              className={`h-2 rounded-full transition-all ${
                currentIndex === index
                  ? "w-5 bg-[var(--accent)]"
                  : "w-2 bg-[var(--text-secondary)] opacity-40"
              }`}
            />
          ))}
        </div>
      )}

      <p className="kp-media-date">{formatDateTime(createdAt)}</p>
    </article>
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
  const [isFollowingProfile, setIsFollowingProfile] = useState(false);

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

  // Keep Follow / Unfollow status synchronized.
  useEffect(() => {
    if (!currentUser || !user || isOwnProfile) {
      setIsFollowingProfile(false);
      return;
    }

    const updateFollowStatus = () => {
      setIsFollowingProfile(
        isFollowing(currentUser.username, user.username)
      );
    };

    updateFollowStatus();

    window.addEventListener(
      "kizunaFollowsUpdated",
      updateFollowStatus
    );
    window.addEventListener("storage", updateFollowStatus);

    return () => {
      window.removeEventListener(
        "kizunaFollowsUpdated",
        updateFollowStatus
      );
      window.removeEventListener("storage", updateFollowStatus);
    };
  }, [currentUser, user, isOwnProfile]);

  // Follow / Unfollow current profile.
  const handleFollowToggle = () => {
    if (!currentUser || !user || isOwnProfile) return;

    if (isFollowingProfile) {
      const success = unfollowUser(
        currentUser.username,
        user.username
      );

      if (success) {
        setIsFollowingProfile(false);
      }

      return;
    }

    const success = followUser(
      currentUser.username,
      user.username
    );

    if (success) {
      setIsFollowingProfile(true);
    }
  };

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
    const loadPosts = () => setPosts(getPosts());

    loadPosts();
    window.addEventListener("kizunaPostsUpdated", loadPosts);

    return () => {
      window.removeEventListener("kizunaPostsUpdated", loadPosts);
    };
  }, []);

  useEffect(() => {
    const loadUsers = () => setRegisteredUsers(getRegisteredUsers());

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

    window.addEventListener("kizunaFollowsUpdated", loadFollowCounts);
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
      className="kizuna-profile min-h-screen px-3 py-4 transition-colors duration-300 md:px-6 md:py-12"
      style={{
        backgroundColor: "var(--bg-primary)",
        color: "var(--text-primary)",
      }}
    >
      <div className="mx-auto max-w-6xl">
        {/* Cover */}
        <div className="kp-cover">
          {user.coverImage && (
            <img
              src={user.coverImage}
              alt="Profile cover"
              className="h-full w-full object-cover"
            />
          )}
          <div className="kp-cover-overlay" />
          <div className="kp-cover-decoration" />
        </div>

        {/* Profile information */}
        <section className="kp-profile-panel">
          <div className="kp-profile-top">
            <div className="kp-avatar">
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

            <div className="kp-profile-actions">
              <button
                type="button"
                className="kp-action-button"
              >
                <span aria-hidden="true">↗</span>
                Share Profile
              </button>

              {isOwnProfile && <MobileProfileMenu />}

              {!isOwnProfile && currentUser && (
                <>
                  <button
                    type="button"
                    onClick={handleFollowToggle}
                    aria-label={
                      isFollowingProfile
                        ? `Unfollow ${displayName}`
                        : `Follow ${displayName}`
                    }
                    className="kp-action-button"
                    style={{
                      backgroundColor: isFollowingProfile
                        ? "var(--bg-card)"
                        : "var(--accent)",
                      color: isFollowingProfile
                        ? "var(--text-primary)"
                        : "#ffffff",
                      borderColor: isFollowingProfile
                        ? "var(--border)"
                        : "var(--accent)",
                    }}
                  >
                    {isFollowingProfile ? "Unfollow" : "Follow"}
                  </button>

                  <button
                    type="button"
                    onClick={handleBlockToggle}
                    className="kp-action-button"
                    style={{
                      color: isBlockedByMe ? "#78AAA3" : "#ef7777",
                    }}
                  >
                    {isBlockedByMe ? "Unblock User" : "Block User"}
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="kp-user-details">
            <h1 className="kp-display-name">{displayName}</h1>
            <p className="kp-username">@{displayUsername}</p>

            <p className="kp-bio">
              {user.bio || "No bio added yet."}
            </p>

            {user.location && (
              <p className="kp-location">
                <span aria-hidden="true">⌖</span>
                {user.location}
              </p>
            )}

            {interests && interests.length > 0 && (
              <div className="kp-interests">
                <p className="kp-section-label">Interests</p>
                <div className="flex flex-wrap gap-2">
                  {interests.map((interest, index) => (
                    <span key={index} className="kp-interest-chip">
                      {interest}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Statistics */}
            <div className="kp-stats">
              <div className="kp-stat">
                <p className="kp-stat-number">{userPosts.length}</p>
                <p className="kp-stat-label">Posts</p>
              </div>

              <button
                type="button"
                onClick={() => setActiveFollowList("Followers")}
                className="kp-stat"
                aria-label={`View ${followerCount} followers`}
              >
                <p className="kp-stat-number">{followerCount}</p>
                <p className="kp-stat-label">Followers</p>
              </button>

              <button
                type="button"
                onClick={() => setActiveFollowList("Following")}
                className="kp-stat"
                aria-label={`View ${followingCount} following`}
              >
                <p className="kp-stat-number">{followingCount}</p>
                <p className="kp-stat-label">Following</p>
              </button>
            </div>
          </div>
        </section>

        {isOwnProfile && <CreatePost />}

        {/* Tabs */}
        <nav className="kp-tabs" aria-label="Profile sections">
          {tabs.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              aria-current={activeTab === tab ? "page" : undefined}
              className={`kp-tab ${
                activeTab === tab ? "kp-tab-active" : ""
              }`}
            >
              {tab}
              {tab === "Photos" && photoCount > 0 && (
                <span className="kp-tab-count">{photoCount}</span>
              )}
              {tab === "Videos" && videoCount > 0 && (
                <span className="kp-tab-count">{videoCount}</span>
              )}
            </button>
          ))}
        </nav>

        {/* Tab content */}
        <div className="min-h-[300px]">
          {activeTab === "Posts" && (
            <div className="space-y-4 py-5 md:space-y-5 md:py-8">
              {userPosts.length > 0 ? (
                userPosts.map((post) => (
                  <PostComponent key={post.id} post={post} />
                ))
              ) : (
                <div className="kp-empty-state">
                  <div className="kp-empty-icon">✳</div>
                  <h2>No posts yet</h2>
                  <p>
                    {isOwnProfile
                      ? "Share your moments and let people discover your world."
                      : "This user hasn't shared any posts yet."}
                  </p>
                </div>
              )}
            </div>
          )}

          {activeTab === "Photos" && (
            <div className="space-y-4 py-5 md:space-y-5 md:py-8">
              {postsWithPhotos.length > 0 ? (
                <>
                  <p className="kp-gallery-count">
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
                <div className="kp-empty-state">
                  <div className="kp-empty-icon">▧</div>
                  <h2>No photos shared yet</h2>
                  <p>Photos shared on Kizuna will appear here.</p>
                </div>
              )}
            </div>
          )}

          {activeTab === "Videos" && (
            <div className="space-y-4 py-5 md:space-y-5 md:py-8">
              {postsWithVideos.length > 0 ? (
                <>
                  <p className="kp-gallery-count">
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
                <div className="kp-empty-state">
                  <div className="kp-empty-icon">▷</div>
                  <h2>No videos shared yet</h2>
                  <p>Videos shared on Kizuna will appear here.</p>
                </div>
              )}
            </div>
          )}

          {activeTab === "About" && (
            <div className="kp-about-section">
              <h2>About {displayName}</h2>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4">
                <div className="kp-about-card">
                  <p>Full Name</p>
                  <span>{user.fullName || "Not provided"}</span>
                </div>

                <div className="kp-about-card">
                  <p>Username</p>
                  <span>@{displayUsername}</span>
                </div>

                <div className="kp-about-card">
                  <p>Email Address</p>
                  <span className="break-all">
                    {isOwnProfile ? user.email || "Not provided" : "Private"}
                  </span>
                </div>

                <div className="kp-about-card">
                  <p>Location</p>
                  <span>{user.location || "Not provided"}</span>
                </div>

                <div className="kp-about-card md:col-span-2">
                  <p>Bio</p>
                  <span className="whitespace-pre-wrap">
                    {user.bio || "No bio added yet."}
                  </span>
                </div>

                <div className="kp-about-card md:col-span-2">
                  <p>Interests</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {interests && interests.length > 0 ? (
                      interests.map((interest, index) => (
                        <span key={index} className="kp-interest-chip">
                          {interest}
                        </span>
                      ))
                    ) : (
                      <span>No interests added yet.</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Followers / Following modal */}
      {activeFollowList && (
        <div
          className="kp-modal-backdrop"
          onClick={() => setActiveFollowList(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="follow-list-title"
            className="kp-follow-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="kp-modal-header">
              <div>
                <h2 id="follow-list-title">{activeFollowList}</h2>
                <p>
                  {followListUsers.length}{" "}
                  {followListUsers.length === 1 ? "person" : "people"}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setActiveFollowList(null)}
                aria-label="Close"
                className="kp-modal-close"
              >
                ×
              </button>
            </div>

            <div className="kp-follow-list">
              {followListUsers.length > 0 ? (
                followListUsers.map((profile) => (
                  <Link
                    key={normalizeUsername(profile.username)}
                    to={`/profile/${encodeURIComponent(profile.username)}`}
                    onClick={() => setActiveFollowList(null)}
                    className="kp-follow-person"
                  >
                    <div className="kp-follow-avatar">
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
                      <p>{profile.fullName}</p>
                      <span>@{profile.username}</span>
                    </div>

                    <span className="kp-follow-chevron">›</span>
                  </Link>
                ))
              ) : (
                <div className="kp-empty-follow">
                  <div className="kp-empty-icon">◎</div>
                  <p>No {activeFollowList.toLowerCase()} yet</p>
                  <span>
                    People will appear here when they{" "}
                    {activeFollowList === "Followers"
                      ? "follow this account."
                      : "are followed by this account."}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <style>{`
        .kizuna-profile {
          --kp-sea: #78AAA3;
          --kp-mint: #A3C4B5;
          --kp-aqua: #83B8C2;
        }

        .kp-cover {
          position: relative;
          height: 9rem;
          overflow: hidden;
          border: 1px solid color-mix(in srgb, var(--kp-sea) 25%, var(--border));
          border-radius: 1.25rem;
          background:
            radial-gradient(circle at 80% 15%, color-mix(in srgb, var(--kp-aqua) 25%, transparent), transparent 42%),
            linear-gradient(115deg, color-mix(in srgb, var(--kp-sea) 35%, var(--bg-secondary)), var(--bg-secondary) 55%, var(--bg-card));
        }

        .kp-cover-overlay {
          position: absolute;
          inset: 0;
          background: linear-gradient(to top, rgba(5, 15, 20, .25), transparent 70%);
          pointer-events: none;
        }

        .kp-cover-decoration {
          position: absolute;
          width: 10rem;
          height: 10rem;
          right: -3rem;
          top: -5rem;
          border: 1px solid rgba(163, 196, 181, .18);
          border-radius: 50%;
          box-shadow: 0 0 0 1.5rem rgba(163, 196, 181, .035), 0 0 0 3rem rgba(163, 196, 181, .025);
          pointer-events: none;
        }

        .kp-profile-panel {
          position: relative;
          margin-top: -.1rem;
          padding: 0 1rem 1.25rem;
          border: 1px solid var(--border);
          border-top: 0;
          border-radius: 0 0 1.25rem 1.25rem;
          background: var(--bg-secondary);
        }

        .kp-profile-top {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          gap: 1rem;
          margin-top: -3.25rem;
        }

        .kp-avatar {
          display: flex;
          width: 7rem;
          height: 7rem;
          flex-shrink: 0;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          border: 5px solid var(--bg-secondary);
          border-radius: 50%;
          background: linear-gradient(145deg, var(--kp-sea), #527e7a);
          color: #f4fbf9;
          font-size: 2.5rem;
          font-weight: 750;
          box-shadow: 0 8px 25px rgba(0, 0, 0, .18);
        }

        .kp-profile-actions {
          display: flex;
          align-items: center;
          justify-content: flex-end;
          flex-wrap: wrap;
          gap: .5rem;
          padding-bottom: .35rem;
        }

        .kp-action-button {
          display: inline-flex;
          min-height: 2.65rem;
          align-items: center;
          justify-content: center;
          gap: .4rem;
          padding: .65rem .95rem;
          border: 1px solid var(--border);
          border-radius: .9rem;
          background: var(--bg-card);
          color: var(--text-primary);
          font-size: .8rem;
          font-weight: 650;
          transition: border-color .2s ease, background .2s ease, transform .2s ease;
        }

        .kp-action-button:hover {
          border-color: var(--kp-sea);
          transform: translateY(-1px);
        }

        .kp-user-details {
          margin-top: 1rem;
        }

        .kp-display-name {
          color: var(--text-primary);
          font-size: 1.45rem;
          font-weight: 780;
          letter-spacing: -.035em;
          line-height: 1.2;
        }

        .kp-username {
          margin-top: .3rem;
          color: var(--text-secondary);
          font-size: .85rem;
        }

        .kp-bio {
          max-width: 42rem;
          margin-top: 1rem;
          color: var(--text-primary);
          font-size: .9rem;
          line-height: 1.7;
          white-space: pre-wrap;
        }

        .kp-location {
          display: flex;
          align-items: center;
          gap: .45rem;
          margin-top: .8rem;
          color: var(--text-secondary);
          font-size: .8rem;
        }

        .kp-location span {
          color: var(--kp-sea);
          font-size: 1rem;
        }

        .kp-interests {
          margin-top: 1.1rem;
        }

        .kp-section-label {
          margin-bottom: .55rem;
          color: var(--text-secondary);
          font-size: .75rem;
          font-weight: 650;
          letter-spacing: .04em;
          text-transform: uppercase;
        }

        .kp-interest-chip {
          display: inline-flex;
          align-items: center;
          border: 1px solid color-mix(in srgb, var(--kp-sea) 30%, var(--border));
          border-radius: 999px;
          background: color-mix(in srgb, var(--kp-sea) 11%, var(--bg-card));
          padding: .42rem .8rem;
          color: var(--kp-mint);
          font-size: .75rem;
          font-weight: 550;
        }

        .kp-stats {
          display: flex;
          flex-wrap: wrap;
          gap: 2rem;
          margin-top: 1.6rem;
        }

        .kp-stat {
          min-width: 4rem;
          text-align: left;
        }

        .kp-stat-number {
          color: var(--text-primary);
          font-size: 1.2rem;
          font-weight: 780;
          line-height: 1.2;
          font-variant-numeric: tabular-nums;
        }

        .kp-stat-label {
          margin-top: .25rem;
          color: var(--text-secondary);
          font-size: .78rem;
        }

        .kp-tabs {
          display: flex;
          gap: 1.75rem;
          overflow-x: auto;
          margin-top: 1.75rem;
          border-bottom: 1px solid var(--border);
          scrollbar-width: none;
        }

        .kp-tabs::-webkit-scrollbar {
          display: none;
        }

        .kp-tab {
          position: relative;
          display: inline-flex;
          flex-shrink: 0;
          align-items: center;
          gap: .4rem;
          padding: .9rem .15rem;
          border: 0;
          background: transparent;
          color: var(--text-secondary);
          font-size: .9rem;
          font-weight: 650;
          transition: color .2s ease;
        }

        .kp-tab::after {
          position: absolute;
          right: 0;
          bottom: -1px;
          left: 0;
          height: 2px;
          border-radius: 99px;
          background: var(--kp-sea);
          content: "";
          transform: scaleX(0);
          transition: transform .2s ease;
        }

        .kp-tab:hover,
        .kp-tab-active {
          color: var(--kp-mint);
        }

        .kp-tab-active::after {
          transform: scaleX(1);
        }

        .kp-tab-count {
          display: inline-flex;
          min-width: 1.2rem;
          height: 1.2rem;
          align-items: center;
          justify-content: center;
          border-radius: 999px;
          background: color-mix(in srgb, var(--kp-sea) 16%, var(--bg-card));
          color: var(--kp-mint);
          font-size: .65rem;
        }

        .kp-empty-state {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 3.5rem 1rem;
          text-align: center;
        }

        .kp-empty-icon {
          display: flex;
          width: 3.5rem;
          height: 3.5rem;
          align-items: center;
          justify-content: center;
          margin-bottom: 1rem;
          border: 1px solid color-mix(in srgb, var(--kp-sea) 25%, var(--border));
          border-radius: 1.2rem;
          background: color-mix(in srgb, var(--kp-sea) 10%, var(--bg-card));
          color: var(--kp-mint);
          font-size: 1.7rem;
        }

        .kp-empty-state h2 {
          color: var(--text-primary);
          font-size: 1.05rem;
          font-weight: 700;
        }

        .kp-empty-state p {
          max-width: 22rem;
          margin-top: .5rem;
          color: var(--text-secondary);
          font-size: .85rem;
          line-height: 1.6;
        }

        .kp-gallery-count {
          color: var(--text-secondary);
          font-size: .8rem;
        }

        .kp-media-card {
          overflow: hidden;
          border: 1px solid var(--border);
          border-radius: 1.15rem;
          background: var(--bg-card);
          padding: .8rem;
        }

        .kp-media-caption {
          margin-bottom: .8rem;
          color: var(--text-primary);
          font-size: .875rem;
          line-height: 1.6;
          white-space: pre-wrap;
        }

        .kp-media-stage {
          position: relative;
          display: flex;
          min-height: 11rem;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          border-radius: .85rem;
          background: #05070b;
        }

        .kp-carousel-arrow {
          position: absolute;
          top: 50%;
          display: flex;
          width: 2.5rem;
          height: 2.5rem;
          align-items: center;
          justify-content: center;
          transform: translateY(-50%);
          border: 1px solid rgba(255,255,255,.15);
          border-radius: 50%;
          background: rgba(0,0,0,.65);
          color: white;
          font-size: 1.8rem;
          line-height: 1;
        }

        .kp-media-date {
          margin-top: .85rem;
          color: var(--text-secondary);
          font-size: .7rem;
        }

        .kp-about-section {
          padding: 1.5rem 0;
        }

        .kp-about-section h2 {
          margin-bottom: 1.1rem;
          color: var(--text-primary);
          font-size: 1.25rem;
          font-weight: 750;
        }

        .kp-about-card {
          min-width: 0;
          border: 1px solid var(--border);
          border-radius: 1rem;
          background: var(--bg-card);
          padding: 1rem;
        }

        .kp-about-card > p {
          color: var(--text-secondary);
          font-size: .75rem;
        }

        .kp-about-card > span {
          display: block;
          margin-top: .55rem;
          color: var(--text-primary);
          font-size: .9rem;
          font-weight: 550;
          line-height: 1.6;
        }

        .kp-modal-backdrop {
          position: fixed;
          z-index: 100;
          inset: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 1.25rem;
          background: rgba(0,0,0,.65);
          backdrop-filter: blur(8px);
        }

        .kp-follow-modal {
          display: flex;
          width: 100%;
          max-width: 28rem;
          max-height: 80vh;
          flex-direction: column;
          overflow: hidden;
          border: 1px solid var(--border);
          border-radius: 1.25rem;
          background: var(--bg-secondary);
          box-shadow: 0 24px 70px rgba(0,0,0,.3);
        }

        .kp-modal-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          border-bottom: 1px solid var(--border);
          padding: 1rem 1.15rem;
        }

        .kp-modal-header h2 {
          color: var(--text-primary);
          font-size: 1rem;
          font-weight: 750;
        }

        .kp-modal-header p {
          margin-top: .25rem;
          color: var(--text-secondary);
          font-size: .75rem;
        }

        .kp-modal-close {
          display: flex;
          width: 2.35rem;
          height: 2.35rem;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
          color: var(--text-primary);
          font-size: 1.5rem;
        }

        .kp-modal-close:hover {
          background: color-mix(in srgb, var(--kp-sea) 12%, transparent);
        }

        .kp-follow-list {
          overflow-y: auto;
          padding: .5rem;
        }

        .kp-follow-person {
          display: flex;
          min-height: 4.4rem;
          align-items: center;
          gap: .8rem;
          border-radius: .9rem;
          padding: .65rem;
          transition: background .2s ease;
        }

        .kp-follow-person:hover {
          background: color-mix(in srgb, var(--kp-sea) 9%, transparent);
        }

        .kp-follow-avatar {
          display: flex;
          width: 2.8rem;
          height: 2.8rem;
          flex-shrink: 0;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          border: 1px solid color-mix(in srgb, var(--kp-sea) 35%, var(--border));
          border-radius: 50%;
          background: var(--kp-sea);
          color: #f4fbf9;
          font-weight: 700;
        }

        .kp-follow-person p {
          overflow: hidden;
          color: var(--text-primary);
          font-size: .875rem;
          font-weight: 650;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .kp-follow-person span {
          color: var(--text-secondary);
          font-size: .75rem;
        }

        .kp-follow-chevron {
          margin-left: auto;
          font-size: 1.25rem !important;
        }

        .kp-empty-follow {
          display: flex;
          flex-direction: column;
          align-items: center;
          padding: 2.5rem 1rem;
          text-align: center;
        }

        .kp-empty-follow .kp-empty-icon {
          margin-bottom: .8rem;
        }

        .kp-empty-follow p {
          color: var(--text-primary);
          font-size: .9rem;
          font-weight: 700;
        }

        .kp-empty-follow > span {
          max-width: 18rem;
          margin-top: .4rem;
          color: var(--text-secondary);
          font-size: .75rem;
          line-height: 1.5;
        }

        @media (max-width: 767px) {
          .kp-cover {
            height: 8.5rem;
            border-radius: 1.15rem;
          }

          .kp-profile-panel {
            padding: 0 .9rem 1.1rem;
            border-radius: 0 0 1.15rem 1.15rem;
          }

          .kp-profile-top {
            align-items: flex-end;
            gap: .5rem;
            margin-top: -2.8rem;
          }

          .kp-avatar {
            width: 6rem;
            height: 6rem;
            border-width: 4px;
            font-size: 2rem;
          }

          .kp-profile-actions {
            gap: .4rem;
            padding-bottom: .15rem;
          }

          .kp-action-button {
            min-height: 2.45rem;
            gap: .3rem;
            padding: .55rem .7rem;
            border-radius: .8rem;
            font-size: .72rem;
          }

          .kp-user-details {
            margin-top: .85rem;
          }

          .kp-display-name {
            font-size: 1.3rem;
          }

          .kp-username {
            font-size: .78rem;
          }

          .kp-bio {
            margin-top: .8rem;
            font-size: .84rem;
            line-height: 1.65;
          }

          .kp-location {
            margin-top: .7rem;
            font-size: .75rem;
          }

          .kp-interests {
            margin-top: .95rem;
          }

          .kp-interest-chip {
            padding: .38rem .7rem;
            font-size: .7rem;
          }

          .kp-stats {
            display: grid;
            grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: .55rem;
            margin-top: 1.25rem;
          }

          .kp-stat {
            display: flex;
            min-width: 0;
            min-height: 4.2rem;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            border: 1px solid var(--border);
            border-radius: .9rem;
            background: var(--bg-card);
            text-align: center;
          }

          .kp-stat-number {
            font-size: 1.1rem;
          }

          .kp-stat-label {
            margin-top: .2rem;
            font-size: .68rem;
          }

          .kp-tabs {
            gap: 1.25rem;
            margin-top: 1.25rem;
          }

          .kp-tab {
            padding: .8rem .1rem;
            font-size: .82rem;
          }

          .kp-empty-state {
            padding: 3rem .75rem;
          }

          .kp-media-card {
            border-radius: 1rem;
            padding: .65rem;
          }

          .kp-media-stage {
            min-height: 10rem;
            border-radius: .75rem;
          }

          .kp-carousel-arrow {
            width: 2.25rem;
            height: 2.25rem;
          }

          .kp-about-section {
            padding: 1.25rem 0;
          }

          .kp-about-section h2 {
            margin-bottom: .9rem;
            font-size: 1.1rem;
          }

          .kp-about-card {
            border-radius: .9rem;
            padding: .9rem;
          }

          .kp-modal-backdrop {
            align-items: flex-end;
            padding: .65rem;
          }

          .kp-follow-modal {
            max-height: min(76vh, 40rem);
            border-radius: 1.35rem;
          }

          .kp-modal-header {
            padding: .95rem 1rem;
          }

          .kp-follow-list {
            padding: .45rem;
          }

          .kp-follow-person {
            min-height: 4.25rem;
            padding: .6rem;
          }
        }

        @media (max-width: 360px) {
          .kp-profile-top {
            align-items: center;
          }

          .kp-avatar {
            width: 5.25rem;
            height: 5.25rem;
            font-size: 1.8rem;
          }

          .kp-action-button {
            padding: .5rem .55rem;
            font-size: .67rem;
          }

          .kp-stats {
            gap: .35rem;
          }

          .kp-stat {
            min-height: 3.9rem;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .kp-action-button,
          .kp-tab,
          .kp-tab::after,
          .kp-follow-person {
            transition: none;
          }
        }
      `}</style>
    </main>
  );
}

export default Profile;

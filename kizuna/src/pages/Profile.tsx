
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import CreatePost from "../components/CreatePost";
import PostComponent from "../components/Post";
import type { Post as PostType } from "../types/post";
import { getPosts } from "../services/postService";
import { getMediaUrl } from "../services/mediaStorage";

type UserProfile = {
  fullName: string;
  username: string;
  email: string;
  bio?: string;
  location?: string;
  interests?: string;
  profileImage?: string;
  coverImage?: string;
};

type ProfileTab = "Posts" | "Photos" | "Videos" | "About";

type GalleryMedia = NonNullable<PostType["media"]>[number];

type MediaCarouselProps = {
  media: GalleryMedia[];
  createdAt: string;
  caption: string;
  resolvedMediaUrls: Record<string, string>;
};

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

// Reusable carousel for the Photos and Videos tabs
function MediaCarousel({
  media,
  createdAt,
  caption,
  resolvedMediaUrls,
}: MediaCarouselProps) {
  const [currentIndex, setCurrentIndex] = useState(0);

  const currentMedia = media[currentIndex];

  // Move to the previous media without wrapping around
  function showPrevious() {
    setCurrentIndex((previous) => Math.max(0, previous - 1));
  }

  // Move to the next media without wrapping around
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
    <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 p-4">

      {/* Post Caption */}
      {caption && (
        <p className="mb-4 whitespace-pre-wrap text-gray-200">
          {caption}
        </p>
      )}

      {/* Carousel */}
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
          <div className="flex h-52 w-full items-center justify-center text-sm text-gray-400">
            Loading media...
          </div>
        )}

        {/* Previous Arrow: Show only after the first media */}
        {media.length > 1 && currentIndex > 0 && (
          <button
            onClick={showPrevious}
            aria-label="Previous media"
            className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-2xl text-white transition hover:bg-black/85"
          >
            ‹
          </button>
        )}

        {/* Next Arrow: Hide on the last media */}
        {media.length > 1 && currentIndex < media.length - 1 && (
          <button
            onClick={showNext}
            aria-label="Next media"
            className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-2xl text-white transition hover:bg-black/85"
          >
            ›
          </button>
        )}

        {/* Media Counter */}
        {media.length > 1 && (
          <div className="absolute right-3 top-3 rounded-full bg-black/60 px-3 py-1 text-xs text-white">
            {currentIndex + 1}/{media.length}
          </div>
        )}
      </div>

      {/* Position Dots */}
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
                  ? "scale-110 bg-white"
                  : "bg-gray-600 hover:bg-gray-400"
              }`}
            />
          ))}
        </div>
      )}

      {/* Publication Date and Time */}
      <p className="mt-4 text-xs text-gray-500">
        {formatDateTime(createdAt)}
      </p>
    </div>
  );
}

function Profile() {
  const [user] = useState<UserProfile | null>(() => {
    try {
      const savedUser =
        localStorage.getItem("kizunaUser") ||
        sessionStorage.getItem("kizunaUser");

      return savedUser
        ? (JSON.parse(savedUser) as UserProfile)
        : null;
    } catch {
      return null;
    }
  });

  // Posts State
  const [posts, setPosts] = useState<PostType[]>([]);

  // Resolved media URLs
  const [resolvedMediaUrls, setResolvedMediaUrls] = useState<
    Record<string, string>
  >({});

  // Load Posts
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

  // Posts created by the logged-in user
  const userPosts = useMemo(
    () =>
      posts.filter(
        (post) => post.author.username === user?.username
      ),
    [posts, user?.username]
  );

  // Collect all media for URL resolution
  const galleryMedia = useMemo(
    () =>
      userPosts.flatMap((post) => post.media ?? []),
    [userPosts]
  );

  // Resolve IndexedDB media references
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

  // Posts containing photos
  const postsWithPhotos = userPosts
    .map((post) => ({
      ...post,
      media: (post.media ?? []).filter(
        (item) => item.type === "image"
      ),
    }))
    .filter((post) => post.media.length > 0);

  // Posts containing videos
  const postsWithVideos = userPosts
    .map((post) => ({
      ...post,
      media: (post.media ?? []).filter(
        (item) => item.type === "video"
      ),
    }))
    .filter((post) => post.media.length > 0);

  const [activeTab, setActiveTab] = useState<ProfileTab>("Posts");

  const tabs: ProfileTab[] = ["Posts", "Photos", "Videos", "About"];

  const displayName = user?.fullName || "Your Name";
  const username = user?.username || "yourusername";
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

  return (
    <main className="min-h-screen px-6 py-12">
      <div className="mx-auto max-w-6xl">

        {/* Cover Photo */}
        <div className="relative h-56 overflow-hidden rounded-2xl border border-slate-800 bg-linear-to-r from-violet-950 via-purple-900 to-slate-900 md:h-72">
          {user?.coverImage && (
            <img
              src={user.coverImage}
              alt="Profile cover"
              className="h-full w-full object-cover"
            />
          )}

          <div className="absolute inset-0 bg-linear-to-t from-slate-950/50 to-transparent" />
        </div>

        {/* Profile Information */}
        <div className="relative px-4 pb-8 md:px-8">
          <div className="-mt-16 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">

            {/* Avatar */}
            <div className="flex h-32 w-32 items-center justify-center overflow-hidden rounded-full border-4 border-slate-950 bg-violet-600 text-5xl font-bold text-white">
              {user?.profileImage ? (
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
            <div className="flex gap-3 md:mb-2">
              {user && (
                <Link
                  to="/edit-profile"
                  className="rounded-xl bg-violet-600 px-6 py-3 font-semibold text-white transition hover:bg-violet-500"
                >
                  Edit Profile
                </Link>
              )}

              <button className="rounded-xl border border-slate-700 px-6 py-3 font-semibold text-white transition hover:bg-slate-800">
                Share Profile
              </button>
            </div>
          </div>

          {/* User Details */}
          <div className="mt-6">
            <h1 className="text-3xl font-bold text-white">
              {displayName}
            </h1>

            <p className="mt-1 text-gray-400">
              @{username}
            </p>

            {/* Bio */}
            <p className="mt-5 max-w-2xl whitespace-pre-wrap leading-relaxed text-gray-300">
              {user?.bio ||
                (user
                  ? "No bio added yet. Tell people a little about yourself!"
                  : "Your bio will appear here. Create an account to get started.")}
            </p>

            {/* Location */}
            {user?.location && (
              <p className="mt-4 flex items-center gap-2 text-sm text-gray-400">
                <span>📍</span>
                {user.location}
              </p>
            )}

            {/* Interests */}
            {interests && interests.length > 0 && (
              <div className="mt-5">
                <p className="mb-3 text-sm font-medium text-gray-400">
                  Interests
                </p>

                <div className="flex flex-wrap gap-2">
                  {interests.map((interest, index) => (
                    <span
                      key={index}
                      className="rounded-full border border-violet-500/30 bg-violet-500/10 px-4 py-2 text-sm text-violet-300"
                    >
                      {interest}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Profile Statistics */}
            <div className="mt-7 flex gap-8">
              <div>
                <p className="text-xl font-bold text-white">
                  {userPosts.length}
                </p>
                <p className="text-sm text-gray-400">Posts</p>
              </div>

              <div>
                <p className="text-xl font-bold text-white">0</p>
                <p className="text-sm text-gray-400">Followers</p>
              </div>

              <div>
                <p className="text-xl font-bold text-white">0</p>
                <p className="text-sm text-gray-400">Following</p>
              </div>
            </div>
          </div>
        </div>

        {/* Create Post */}
        {user && <CreatePost />}

        {/* Profile Tabs */}
        <div className="mt-8 border-b border-slate-800">
          <div className="flex gap-8 overflow-x-auto">
            {tabs.map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`shrink-0 border-b-2 px-2 py-4 font-semibold transition ${
                  activeTab === tab
                    ? "border-violet-500 text-violet-400"
                    : "border-transparent text-gray-400 hover:text-white"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {/* Tab Content */}
        <div className="min-h-[300px]">

          {/* Posts Tab */}
          {activeTab === "Posts" && (
            <div className="space-y-5 py-8">
              {userPosts.length > 0 ? (
                userPosts.map((post) => (
                  <PostComponent key={post.id} post={post} />
                ))
              ) : (
                <div className="py-20 text-center">
                  <div className="mb-4 text-5xl">📝</div>

                  <h2 className="text-xl font-semibold text-white">
                    No posts yet
                  </h2>

                  <p className="mt-3 text-gray-400">
                    Share your moments and let people discover your world.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Photos Tab */}
          {activeTab === "Photos" && (
            <div className="space-y-5 py-8">
              {postsWithPhotos.length > 0 ? (
                <>
                  <p className="text-sm text-gray-400">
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

                  <h2 className="text-xl font-semibold text-white">
                    No photos shared yet
                  </h2>

                  <p className="mt-3 text-gray-400">
                    Photos you share on Kizuna will appear here.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Videos Tab */}
          {activeTab === "Videos" && (
            <div className="space-y-5 py-8">
              {postsWithVideos.length > 0 ? (
                <>
                  <p className="text-sm text-gray-400">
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

                  <h2 className="text-xl font-semibold text-white">
                    No videos shared yet
                  </h2>

                  <p className="mt-3 text-gray-400">
                    Your shared videos will appear here.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* About Tab */}
          {activeTab === "About" && (
            <div className="py-10">
              <h2 className="mb-6 text-2xl font-bold text-white">
                About {displayName}
              </h2>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                  <p className="text-sm text-gray-400">Full Name</p>
                  <p className="mt-2 font-medium text-white">
                    {user?.fullName || "Not provided"}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                  <p className="text-sm text-gray-400">Username</p>
                  <p className="mt-2 font-medium text-white">
                    @{username}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                  <p className="text-sm text-gray-400">Email Address</p>
                  <p className="mt-2 break-all font-medium text-white">
                    {user?.email || "Not provided"}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                  <p className="text-sm text-gray-400">Location</p>
                  <p className="mt-2 font-medium text-white">
                    {user?.location || "Not provided"}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-900 p-5 md:col-span-2">
                  <p className="text-sm text-gray-400">Bio</p>
                  <p className="mt-2 whitespace-pre-wrap leading-relaxed text-white">
                    {user?.bio || "No bio added yet."}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-900 p-5 md:col-span-2">
                  <p className="text-sm text-gray-400">Interests</p>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {interests && interests.length > 0 ? (
                      interests.map((interest, index) => (
                        <span
                          key={index}
                          className="rounded-full border border-violet-500/30 bg-violet-500/10 px-4 py-2 text-sm text-violet-300"
                        >
                          {interest}
                        </span>
                      ))
                    ) : (
                      <p className="text-white">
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
    </main>
  );
}

export default Profile;

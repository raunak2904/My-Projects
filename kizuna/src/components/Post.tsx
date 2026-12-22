
import { useEffect, useRef, useState } from "react";
import type { Post as PostType } from "../types/post";
import Comments from "./Comments";
import PostEditor from "./PostEditor";

import {
  updatePost,
  deletePost,
  toggleLike,
} from "../services/postService";

import {
  saveMediaFile,
  getMediaUrl,
  deleteMediaFile,
} from "../services/mediaStorage";

type PostProps = {
  post: PostType;
};

// Get logged-in user from either storage
function getLoggedInUsername(): string | null {
  try {
    const savedUser =
      localStorage.getItem("kizunaUser") ||
      sessionStorage.getItem("kizunaUser");

    if (!savedUser) return null;

    const user = JSON.parse(savedUser) as {
      username: string;
    };

    return user.username || null;
  } catch {
    return null;
  }
}

// Convert post date into a relative timestamp
function getRelativeTime(date: string): string {
  const now = new Date();
  const postDate = new Date(date);

  const seconds = Math.floor(
    (now.getTime() - postDate.getTime()) / 1000
  );

  if (Number.isNaN(seconds)) return "Date unavailable";

  if (seconds < 0) return postDate.toLocaleDateString("en-IN");

  if (seconds < 60) return "Just now";

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days}d ago`;

  return postDate.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

// Display the exact publication date and time
function getFormattedDateTime(date: string): string {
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

function Post({ post }: PostProps) {
  const [showMenu, setShowMenu] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  const [showDeleteConfirmation, setShowDeleteConfirmation] =
    useState(false);

  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const [resolvedMediaUrls, setResolvedMediaUrls] = useState<
    Record<string, string>
  >({});

  // Current carousel position
  const [currentMediaIndex, setCurrentMediaIndex] = useState(0);

  const menuRef = useRef<HTMLDivElement>(null);

  const media = post.media ?? [];
  const mediaCount = media.length;
  const currentMedia = media[currentMediaIndex];

  // Reset carousel when the post or media count changes
  useEffect(() => {
    setCurrentMediaIndex(0);
  }, [post.id, mediaCount]);

  // Close menu when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target as Node)
      ) {
        setShowMenu(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Get the currently logged-in user's username
  const [currentUsername] = useState(getLoggedInUsername);

  // Check post ownership
  const isAuthor = currentUsername === post.author.username;

  // Check whether the current user has liked this post
  const isLiked = (post.likedBy ?? []).includes(
    currentUsername ?? ""
  );

  // Resolve IndexedDB media references into displayable URLs
  useEffect(() => {
    let cancelled = false;
    const createdUrls: string[] = [];

    async function loadMedia() {
      const urls: Record<string, string> = {};

      for (const item of post.media ?? []) {
        if (item.url.startsWith("indexeddb:")) {
          const mediaId = item.url.replace("indexeddb:", "");

          try {
            const url = await getMediaUrl(mediaId);

            if (url) {
              if (cancelled) {
                URL.revokeObjectURL(url);
                return;
              }

              urls[item.id] = url;
              createdUrls.push(url);
            }
          } catch (mediaError) {
            console.error("Unable to load post media:", mediaError);
          }
        }
      }

      if (!cancelled) {
        setResolvedMediaUrls(urls);
      }
    }

    loadMedia();

    return () => {
      cancelled = true;

      createdUrls.forEach((url) => {
        URL.revokeObjectURL(url);
      });
    };
  }, [post.media]);

  // Handle Like and Unlike
  function handleLike() {
    if (!currentUsername) {
      setError("Please log in to like posts.");
      return;
    }

    toggleLike(post.id, currentUsername);

    window.dispatchEvent(new Event("kizunaPostsUpdated"));
    setError("");
  }

  // Calculate the 20-minute editing deadline
  const canEdit = (() => {
    const elapsedTime =
      Date.now() - new Date(post.createdAt).getTime();

    return elapsedTime >= 0 && elapsedTime <= 20 * 60 * 1000;
  })();

  // Open the edit interface
  function handleEdit() {
    const elapsedTime =
      Date.now() - new Date(post.createdAt).getTime();

    if (
      elapsedTime < 0 ||
      elapsedTime > 20 * 60 * 1000
    ) {
      setShowMenu(false);
      setError("The 20-minute editing period has expired.");
      return;
    }

    setIsEditing(true);
    setShowMenu(false);
    setError("");
  }

  // Save the edited post, including media and hashtags
  async function handleSaveEdit(updatedPost: {
    content: string;
    media: PostType["media"];
    hashtags: string[];
    files: File[];
  }) {
    if (isSaving) return;

    const elapsedTime =
      Date.now() - new Date(post.createdAt).getTime();

    if (
      elapsedTime < 0 ||
      elapsedTime > 20 * 60 * 1000
    ) {
      setError("The 20-minute editing period has expired.");
      setIsEditing(false);
      return;
    }

    if (!updatedPost.content.trim() && updatedPost.media.length === 0) {
      setError("Your post cannot be empty.");
      return;
    }

    setIsSaving(true);
    setError("");

    const originalMediaIds = new Set(
      (post.media ?? []).map((item) => item.id)
    );

    const newlyAddedMedia = updatedPost.media.filter(
      (item) => !originalMediaIds.has(item.id)
    );

    const savedMediaIds: string[] = [];

    try {
      if (newlyAddedMedia.length !== updatedPost.files.length) {
        throw new Error(
          "Some selected media files are missing. Please try again."
        );
      }

      // Save newly selected files in IndexedDB
      for (let index = 0; index < newlyAddedMedia.length; index++) {
        const mediaItem = newlyAddedMedia[index];
        const file = updatedPost.files[index];

        if (!mediaItem || !file) {
          throw new Error("Unable to match a media file.");
        }

        await saveMediaFile(mediaItem.id, file);
        savedMediaIds.push(mediaItem.id);
      }

      // Replace temporary preview URLs with permanent IndexedDB references
      const persistentMedia = updatedPost.media.map((item) => {
        if (originalMediaIds.has(item.id)) {
          return item;
        }

        return {
          ...item,
          url: `indexeddb:${item.id}`,
        };
      });

      // Save updated post information
      updatePost(post.id, {
        content: updatedPost.content,
        media: persistentMedia,
        hashtags: updatedPost.hashtags,
      });

      // Delete files that were removed from the post
      const remainingMediaIds = new Set(
        persistentMedia.map((item) => item.id)
      );

      const removedMedia = (post.media ?? []).filter(
        (item) =>
          !remainingMediaIds.has(item.id) &&
          item.url.startsWith("indexeddb:")
      );

      await Promise.allSettled(
        removedMedia.map((item) =>
          deleteMediaFile(item.url.replace("indexeddb:", ""))
        )
      );

      window.dispatchEvent(new Event("kizunaPostsUpdated"));

      setCurrentMediaIndex(0);
      setIsEditing(false);
      setError("");
    } catch (saveError) {
      // Remove newly saved files if the update fails
      await Promise.allSettled(
        savedMediaIds.map((id) => deleteMediaFile(id))
      );

      console.error("Unable to save edited post:", saveError);

      setError(
        saveError instanceof Error
          ? saveError.message
          : "Something went wrong while saving your post."
      );
    } finally {
      setIsSaving(false);
    }
  }

  // Delete the post and its IndexedDB media
  async function handleDelete() {
    deletePost(post.id);

    window.dispatchEvent(new Event("kizunaPostsUpdated"));

    setShowDeleteConfirmation(false);
    setShowMenu(false);

    const mediaIds = (post.media ?? [])
      .filter((item) => item.url.startsWith("indexeddb:"))
      .map((item) => item.url.replace("indexeddb:", ""));

    await Promise.allSettled(
      mediaIds.map((id) => deleteMediaFile(id))
    );
  }

  // Navigate to the previous media item without wrapping around
  function showPreviousMedia() {
    setCurrentMediaIndex((previousIndex) =>
      Math.max(0, previousIndex - 1)
    );
  }

  // Navigate to the next media item without wrapping around
  function showNextMedia() {
    setCurrentMediaIndex((previousIndex) =>
      Math.min(mediaCount - 1, previousIndex + 1)
    );
  }

  // Resolve the current media URL
  const isIndexedDBMedia =
    currentMedia?.url.startsWith("indexeddb:") ?? false;

  const currentMediaUrl = currentMedia
    ? isIndexedDBMedia
      ? resolvedMediaUrls[currentMedia.id]
      : currentMedia.url
    : undefined;

  return (
    <article className="relative rounded-2xl border border-slate-800 bg-slate-900 p-5">

      {/* Author Information and Menu */}
      <div className="flex items-center justify-between">

        <div className="flex items-center gap-3">
          {post.author.profileImage ? (
            <img
              src={post.author.profileImage}
              alt={post.author.fullName}
              className="h-11 w-11 rounded-full object-cover"
            />
          ) : (
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-violet-600 font-bold text-white">
              {post.author.fullName.charAt(0).toUpperCase()}
            </div>
          )}

          <div>
            <h3 className="font-semibold text-white">
              {post.author.fullName}
            </h3>

            <p className="text-sm text-gray-400">
              @{post.author.username}
            </p>
          </div>
        </div>

        {/* Three-dot Menu - Only Visible to Post Owner */}
        {isAuthor && (
          <div ref={menuRef} className="relative">
            <button
              onClick={() => setShowMenu(!showMenu)}
              className="rounded-lg px-3 py-1 text-xl text-gray-400 transition hover:bg-slate-800 hover:text-white"
              aria-label="Post options"
            >
              ⋯
            </button>

            {showMenu && (
              <div className="absolute right-0 top-10 z-20 w-44 rounded-xl border border-slate-700 bg-slate-800 p-2 shadow-xl">

                {canEdit && (
                  <button
                    onClick={handleEdit}
                    className="w-full rounded-lg px-3 py-2 text-left text-sm text-white transition hover:bg-slate-700"
                  >
                    ✏️ Edit Post
                  </button>
                )}

                <button
                  onClick={() => {
                    setShowMenu(false);
                    setShowDeleteConfirmation(true);
                  }}
                  className="w-full rounded-lg px-3 py-2 text-left text-sm text-red-400 transition hover:bg-slate-700"
                >
                  🗑️ Delete Post
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Edit Post Interface */}
      {isEditing ? (
        <div className="mt-4">
          <PostEditor
            post={post}
            onSave={handleSaveEdit}
            onCancel={() => {
              setIsEditing(false);
              setError("");
            }}
          />

          {error && (
            <p className="mt-2 text-sm text-red-400">
              {error}
            </p>
          )}

          {isSaving && (
            <p className="mt-2 text-sm text-violet-400">
              Saving your post...
            </p>
          )}
        </div>
      ) : (
        <>
          {/* Post Caption */}
          {post.content && (
            <p className="mt-4 whitespace-pre-wrap leading-relaxed text-gray-200">
              {post.content}
            </p>
          )}

          {/* Post Hashtags */}
          {post.hashtags && post.hashtags.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {post.hashtags.map((hashtag) => (
                <span
                  key={hashtag}
                  className="text-sm text-violet-400"
                >
                  #{hashtag}
                </span>
              ))}
            </div>
          )}

          {/* Post Media Carousel */}
          {mediaCount > 0 && currentMedia && (
            <div className="mt-4">

              {/* Current Image or Video */}
              <div className="relative flex min-h-52 items-center justify-center overflow-hidden rounded-xl bg-black">

                {currentMediaUrl ? (
                  currentMedia.type === "image" ? (
                    <img
                      src={currentMediaUrl}
                      alt={currentMedia.name}
                      className="max-h-[500px] w-full object-contain"
                    />
                  ) : (
                    <video
                      key={currentMedia.id}
                      src={currentMediaUrl}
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
                {mediaCount > 1 && currentMediaIndex > 0 && (
                  <button
                    onClick={showPreviousMedia}
                    aria-label="Previous media"
                    className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-2xl text-white shadow-lg transition hover:bg-black/85"
                  >
                    ‹
                  </button>
                )}

                {/* Next Arrow: Hide on the last media */}
                {mediaCount > 1 &&
                  currentMediaIndex < mediaCount - 1 && (
                    <button
                      onClick={showNextMedia}
                      aria-label="Next media"
                      className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-2xl text-white shadow-lg transition hover:bg-black/85"
                    >
                      ›
                    </button>
                  )}

                {/* Current Position */}
                {mediaCount > 1 && (
                  <div className="absolute right-3 top-3 rounded-full bg-black/60 px-3 py-1 text-xs text-white">
                    {currentMediaIndex + 1}/{mediaCount}
                  </div>
                )}
              </div>

              {/* Carousel Position Dots */}
              {mediaCount > 1 && (
                <div className="mt-3 flex justify-center gap-2">
                  {media.map((item, index) => (
                    <button
                      key={item.id}
                      onClick={() => setCurrentMediaIndex(index)}
                      aria-label={`Show media ${index + 1}`}
                      aria-current={
                        currentMediaIndex === index ? "true" : undefined
                      }
                      className={`h-2 w-2 rounded-full transition-all ${
                        currentMediaIndex === index
                          ? "scale-110 bg-white"
                          : "bg-gray-600 hover:bg-gray-400"
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* Post Date and Edited Label */}
      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-gray-500">
        <span title={getFormattedDateTime(post.createdAt)}>
          {getRelativeTime(post.createdAt)}
        </span>

        <span>·</span>

        <span>
          {getFormattedDateTime(post.createdAt)}
        </span>

        {post.editedAt && (
          <span className="text-violet-400">
            · Edited
          </span>
        )}
      </div>

      {/* Error Message */}
      {!isEditing && error && (
        <p className="mt-2 text-sm text-red-400">
          {error}
        </p>
      )}

      {/* Post Actions */}
      <div className="mt-4 flex gap-6 border-t border-slate-800 pt-4 text-sm">

        <button
          onClick={handleLike}
          className={`transition ${
            isLiked
              ? "font-medium text-pink-500"
              : "text-gray-400 hover:text-pink-500"
          }`}
        >
          {isLiked ? "♥" : "♡"} {post.likes} Likes
        </button>

        <span className="text-gray-400">
          💬 {post.commentList?.length ?? 0} Comments
        </span>

      </div>

      {/* Comments Section */}
      <Comments
        postId={post.id}
        comments={post.commentList ?? []}
      />

      {/* Delete Confirmation Dialog */}
      {showDeleteConfirmation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4">

          <div className="w-full max-w-sm rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">

            <h2 className="text-lg font-semibold text-white">
              Delete this post?
            </h2>

            <p className="mt-3 text-sm leading-relaxed text-gray-400">
              Are you sure you want to delete this post?
              This action cannot be undone.
            </p>

            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setShowDeleteConfirmation(false)}
                className="rounded-lg px-4 py-2 text-sm text-gray-300 transition hover:bg-slate-800"
              >
                Cancel
              </button>

              <button
                onClick={handleDelete}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-500"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </article>
  );
}

export default Post;

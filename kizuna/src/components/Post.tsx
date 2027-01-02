
import { useEffect, useRef, useState } from "react";
import type { Post as PostType } from "../types/post";
import Comments from "./Comments";
import PostEditor from "./PostEditor";

import {
  updatePost,
  deletePost,
  toggleLike,
} from "../services/postService";

import { createNotification } from "../services/notificationService";

import {
  saveMediaFile,
  getMediaUrl,
  deleteMediaFile,
} from "../services/mediaStorage";

type PostProps = {
  post: PostType;
};

type LoggedInUser = {
  username: string;
  fullName: string;
  profileImage?: string;
};

function getLoggedInUser(): LoggedInUser | null {
  try {
    const savedUser = sessionStorage.getItem("kizunaUser");

    if (!savedUser) return null;

    return JSON.parse(savedUser) as LoggedInUser;
  } catch {
    return null;
  }
}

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
  const [showComments, setShowComments] = useState(false);

  const [showDeleteConfirmation, setShowDeleteConfirmation] =
    useState(false);

  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const [resolvedMediaUrls, setResolvedMediaUrls] = useState<
    Record<string, string>
  >({});

  const [currentMediaIndex, setCurrentMediaIndex] = useState(0);
  const [heartPulse, setHeartPulse] = useState(false);

  const menuRef = useRef<HTMLDivElement>(null);

  const media = post.media ?? [];
  const mediaCount = media.length;
  const currentMedia = media[currentMediaIndex];

  useEffect(() => {
    setCurrentMediaIndex(0);
  }, [post.id, mediaCount]);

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

  useEffect(() => {
    if (!heartPulse) return;

    const timeout = window.setTimeout(() => {
      setHeartPulse(false);
    }, 320);

    return () => window.clearTimeout(timeout);
  }, [heartPulse]);

  const [currentUser] = useState(getLoggedInUser);

  const currentUsername = currentUser?.username ?? null;

  const isAuthor = currentUsername === post.author.username;

  const isLiked = (post.likedBy ?? []).includes(
    currentUsername ?? ""
  );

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

  function handleLike() {
    if (!currentUser || !currentUsername) {
      setError("Please log in to like posts.");
      return;
    }

    const isNewLike = !isLiked;

    setHeartPulse(false);

    window.requestAnimationFrame(() => {
      setHeartPulse(true);
    });

    toggleLike(post.id, currentUsername);

    if (isNewLike) {
      createNotification({
        recipientUsername: post.author.username,
        actorUsername: currentUser.username,
        actorName: currentUser.fullName || currentUser.username,
        ...(currentUser.profileImage
          ? { actorProfileImage: currentUser.profileImage }
          : {}),
        type: "like",
        message: "liked your post.",
        targetId: post.id,
        targetType: "post",
      });
    }

    window.dispatchEvent(new Event("kizunaPostsUpdated"));
    setError("");
  }

  const canEdit = (() => {
    const elapsedTime =
      Date.now() - new Date(post.createdAt).getTime();

    return elapsedTime >= 0 && elapsedTime <= 20 * 60 * 1000;
  })();

  function handleEdit() {
    const elapsedTime =
      Date.now() - new Date(post.createdAt).getTime();

    if (elapsedTime < 0 || elapsedTime > 20 * 60 * 1000) {
      setShowMenu(false);
      setError("The 20-minute editing period has expired.");
      return;
    }

    setIsEditing(true);
    setShowMenu(false);
    setError("");
  }

  async function handleSaveEdit(updatedPost: {
    content: string;
    media: PostType["media"];
    hashtags: string[];
    files: File[];
  }) {
    if (isSaving) return;

    const elapsedTime =
      Date.now() - new Date(post.createdAt).getTime();

    if (elapsedTime < 0 || elapsedTime > 20 * 60 * 1000) {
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

      for (let index = 0; index < newlyAddedMedia.length; index++) {
        const mediaItem = newlyAddedMedia[index];
        const file = updatedPost.files[index];

        if (!mediaItem || !file) {
          throw new Error("Unable to match a media file.");
        }

        await saveMediaFile(mediaItem.id, file);
        savedMediaIds.push(mediaItem.id);
      }

      const persistentMedia = updatedPost.media.map((item) => {
        if (originalMediaIds.has(item.id)) {
          return item;
        }

        return {
          ...item,
          url: `indexeddb:${item.id}`,
        };
      });

      updatePost(post.id, {
        content: updatedPost.content,
        media: persistentMedia,
        hashtags: updatedPost.hashtags,
      });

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

  function showPreviousMedia() {
    setCurrentMediaIndex((previousIndex) =>
      Math.max(0, previousIndex - 1)
    );
  }

  function showNextMedia() {
    setCurrentMediaIndex((previousIndex) =>
      Math.min(mediaCount - 1, previousIndex + 1)
    );
  }

  const isIndexedDBMedia =
    currentMedia?.url.startsWith("indexeddb:") ?? false;

  const currentMediaUrl = currentMedia
    ? isIndexedDBMedia
      ? resolvedMediaUrls[currentMedia.id]
      : currentMedia.url
    : undefined;

  const commentCount = post.commentList?.length ?? 0;

  return (
    <article
      className="kizuna-post relative overflow-visible rounded-[1.5rem] border p-4 transition-colors duration-200 sm:rounded-2xl sm:p-5"
      style={{
        backgroundColor: "var(--bg-card)",
        borderColor: "var(--border)",
        color: "var(--text-primary)",
      }}
    >
      <style>{`
        @media (max-width: 639px) {
          .kizuna-post {
            padding: 15px;
            border-radius: 21px;
          }

          .kizuna-post .post-caption {
            font-size: 13px;
            line-height: 1.75;
          }

          .kizuna-post .post-media-frame {
            border-radius: 17px;
          }

          .kizuna-post .post-action-row {
            margin-top: 11px;
            padding-top: 10px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .kizuna-post,
          .kizuna-post button {
            transition: none !important;
          }
        }
      `}</style>

      {/* Author Information and Menu */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-3">
          <div
            className="h-11 w-11 shrink-0 rounded-full p-[2px] sm:h-11 sm:w-11"
            style={{
              background:
                "linear-gradient(135deg, #35D8F2, #83E8F4)",
            }}
          >
            {post.author.profileImage ? (
              <img
                src={post.author.profileImage}
                alt={post.author.fullName}
                className="h-full w-full rounded-full border-2 object-cover"
                style={{ borderColor: "var(--bg-card)" }}
              />
            ) : (
              <div
                className="flex h-full w-full items-center justify-center rounded-full border-2 font-bold"
                style={{
                  backgroundColor: "var(--bg-secondary)",
                  borderColor: "var(--bg-card)",
                  color: "#35D8F2",
                }}
              >
                {post.author.fullName.charAt(0).toUpperCase()}
              </div>
            )}
          </div>

          <div className="min-w-0">
            <h3
              className="truncate text-sm font-semibold sm:text-base"
              style={{ color: "var(--text-primary)" }}
            >
              {post.author.fullName}
            </h3>

            <p
              className="mt-0.5 truncate text-xs"
              style={{ color: "var(--text-muted)" }}
            >
              @{post.author.username}
            </p>
          </div>
        </div>

        {isAuthor && (
          <div ref={menuRef} className="relative shrink-0">
            <button
              type="button"
              onClick={() => setShowMenu(!showMenu)}
              className="flex h-10 w-10 items-center justify-center rounded-xl text-xl transition hover:bg-[#35D8F2]/10 active:scale-95"
              style={{ color: "var(--text-secondary)" }}
              aria-label="Post options"
              aria-expanded={showMenu}
            >
              ⋯
            </button>

            {showMenu && (
              <div
                className="absolute right-0 top-10 z-20 w-44 rounded-xl border p-2 shadow-xl"
                style={{
                  backgroundColor: "var(--bg-secondary)",
                  borderColor: "var(--border)",
                }}
              >
                {canEdit && (
                  <button
                    type="button"
                    onClick={handleEdit}
                    className="w-full rounded-lg px-3 py-2 text-left text-sm transition hover:bg-[#35D8F2]/10"
                    style={{ color: "var(--text-primary)" }}
                  >
                    ✏️ Edit Post
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setShowMenu(false);
                    setShowDeleteConfirmation(true);
                  }}
                  className="w-full rounded-lg px-3 py-2 text-left text-sm text-red-500 transition hover:bg-red-500/10"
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
            <p className="mt-2 text-sm text-red-500">{error}</p>
          )}

          {isSaving && (
            <p className="mt-2 text-sm" style={{ color: "#35D8F2" }}>
              Saving your post...
            </p>
          )}
        </div>
      ) : (
        <>
          {/* Post Caption */}
          {post.content && (
            <p
              className="post-caption mt-4 whitespace-pre-wrap break-words text-sm leading-[1.7] sm:text-base sm:leading-relaxed"
              style={{ color: "var(--text-secondary)" }}
            >
              {post.content}
            </p>
          )}

          {/* Post Hashtags */}
          {post.hashtags && post.hashtags.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-x-2 gap-y-1.5">
              {post.hashtags.map((hashtag) => (
                <span
                  key={hashtag}
                  className="break-all text-sm"
                  style={{ color: "#35D8F2" }}
                >
                  #{hashtag}
                </span>
              ))}
            </div>
          )}

          {/* Post Media Carousel */}
          {mediaCount > 0 && currentMedia && (
            <div className="mt-4">
              <div
                className="post-media-frame relative flex min-h-48 items-center justify-center overflow-hidden rounded-[1.2rem] border bg-black sm:rounded-2xl"
                style={{ borderColor: "var(--border)" }}
              >
                {currentMediaUrl ? (
                  currentMedia.type === "image" ? (
                    <img
                      src={currentMediaUrl}
                      alt={currentMedia.name}
                      className="max-h-[420px] w-full object-contain sm:max-h-[500px]"
                    />
                  ) : (
                    <video
                      key={currentMedia.id}
                      src={currentMediaUrl}
                      controls
                      playsInline
                      preload="metadata"
                      className="max-h-[420px] w-full sm:max-h-[500px]"
                    />
                  )
                ) : (
                  <div className="flex h-48 w-full items-center justify-center text-sm text-gray-400">
                    Loading media...
                  </div>
                )}

                {mediaCount > 1 && currentMediaIndex > 0 && (
                  <button
                    type="button"
                    onClick={showPreviousMedia}
                    aria-label="Previous media"
                    className="absolute left-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-2xl text-white shadow-lg transition hover:bg-black/85 active:scale-95"
                  >
                    ‹
                  </button>
                )}

                {mediaCount > 1 &&
                  currentMediaIndex < mediaCount - 1 && (
                    <button
                      type="button"
                      onClick={showNextMedia}
                      aria-label="Next media"
                      className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-2xl text-white shadow-lg transition hover:bg-black/85 active:scale-95"
                    >
                      ›
                    </button>
                  )}

                {mediaCount > 1 && (
                  <div className="absolute right-3 top-3 rounded-full bg-black/60 px-3 py-1 text-xs text-white">
                    {currentMediaIndex + 1}/{mediaCount}
                  </div>
                )}
              </div>

              {mediaCount > 1 && (
                <div className="mt-3 flex justify-center gap-2">
                  {media.map((item, index) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setCurrentMediaIndex(index)}
                      aria-label={`Show media ${index + 1}`}
                      aria-current={
                        currentMediaIndex === index ? "true" : undefined
                      }
                      className="flex h-5 w-5 items-center justify-center rounded-full transition"
                    >
                      <span
                        className="h-2 w-2 rounded-full transition-all"
                        style={{
                          transform:
                            currentMediaIndex === index
                              ? "scale(1.2)"
                              : "scale(1)",
                          backgroundColor:
                            currentMediaIndex === index
                              ? "#35D8F2"
                              : "var(--text-muted)",
                        }}
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* Post Date and Edited Label */}
      <div
        className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] sm:text-xs"
        style={{ color: "var(--text-muted)" }}
      >
        <span title={getFormattedDateTime(post.createdAt)}>
          {getRelativeTime(post.createdAt)}
        </span>

        <span>·</span>

        <span>{getFormattedDateTime(post.createdAt)}</span>

        {post.editedAt && (
          <span style={{ color: "#35D8F2" }}>· Edited</span>
        )}
      </div>

      {/* Like and Comment Counts */}
      <div
        className="post-action-row mt-3 flex items-center gap-6 border-t pt-3 sm:mt-4 sm:pt-4"
        style={{ borderColor: "var(--border)" }}
      >
        <button
          type="button"
          onClick={handleLike}
          aria-label={isLiked ? "Unlike post" : "Like post"}
          aria-pressed={isLiked}
          className={`inline-flex min-h-10 items-center gap-2 rounded-lg px-1 text-sm transition ${
            isLiked
              ? "font-semibold text-pink-500"
              : "hover:text-pink-500"
          }`}
          style={
            isLiked
              ? undefined
              : { color: "var(--text-secondary)" }
          }
        >
          <span
            className="relative inline-flex items-center justify-center text-xl leading-none"
            style={{
              transform: heartPulse ? "scale(1.3)" : "scale(1)",
              transition:
                "transform 320ms cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          >
            <span>♡</span>

            <span
              aria-hidden="true"
              className="absolute inset-0 flex items-center justify-center text-pink-500"
              style={{
                clipPath: isLiked
                  ? "inset(0% 0% 0% 0%)"
                  : "inset(100% 0% 0% 0%)",
                transition:
                  "clip-path 420ms cubic-bezier(0.22, 1, 0.36, 1)",
              }}
            >
              ♥
            </span>
          </span>

          <span>{post.likes ?? 0}</span>
        </button>

        <button
          type="button"
          onClick={() => setShowComments((previous) => !previous)}
          aria-label={
            showComments ? "Hide comments" : "Show comments"
          }
          aria-expanded={showComments}
          aria-controls={`comments-${post.id}`}
          className="inline-flex min-h-10 items-center gap-2 rounded-lg px-1 text-sm transition hover:text-[#35D8F2]"
          style={{ color: "var(--text-secondary)" }}
        >
          <svg
            className="h-5 w-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z" />
          </svg>

          <span>{commentCount}</span>
        </button>
      </div>

      {/* Expandable Comments */}
      {showComments && (
        <div
          id={`comments-${post.id}`}
          className="mt-3 border-t pt-3 sm:mt-4 sm:pt-4"
          style={{ borderColor: "var(--border)" }}
        >
          <Comments
            postId={post.id}
            comments={post.commentList ?? []}
          />
        </div>
      )}

      {/* Error Message */}
      {!isEditing && error && (
        <p className="mt-2 break-words text-sm text-red-500">{error}</p>
      )}

      {/* Delete Confirmation Dialog */}
      {showDeleteConfirmation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 py-6">
          <div
            className="w-full max-w-sm rounded-2xl border p-5 shadow-2xl sm:p-6"
            style={{
              backgroundColor: "var(--bg-card)",
              borderColor: "var(--border)",
            }}
          >
            <h2
              className="text-lg font-semibold"
              style={{ color: "var(--text-primary)" }}
            >
              Delete this post?
            </h2>

            <p
              className="mt-3 text-sm leading-relaxed"
              style={{ color: "var(--text-secondary)" }}
            >
              Are you sure you want to delete this post?
              This action cannot be undone.
            </p>

            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end sm:gap-3">
              <button
                type="button"
                onClick={() => setShowDeleteConfirmation(false)}
                className="min-h-10 rounded-lg px-4 py-2 text-sm transition hover:bg-[#35D8F2]/10"
                style={{ color: "var(--text-secondary)" }}
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleDelete}
                className="min-h-10 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-500"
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

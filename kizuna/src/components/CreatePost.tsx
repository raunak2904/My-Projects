
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import type { MouseEvent as ReactMouseEvent } from "react";

import { createPost } from "../services/postService";
import {
  saveMediaFile,
  deleteMediaFile,
} from "../services/mediaStorage";
import type { Post, PostMedia } from "../types/post";
import MediaUploader from "./MediaUploader";
import CaptionEditor from "./CaptionEditor";

type LoggedInUser = {
  fullName: string;
  username: string;
  profileImage?: string;
};

type PublishStatus = "idle" | "publishing" | "success";

function getLoggedInUser(): LoggedInUser | null {
  try {
    const savedUser = sessionStorage.getItem("kizunaUser");

    if (!savedUser) return null;

    return JSON.parse(savedUser) as LoggedInUser;
  } catch {
    return null;
  }
}

function CreatePost() {
  const [postText, setPostText] = useState("");
  const [hashtags, setHashtags] = useState<string[]>([]);
  const [media, setMedia] = useState<PostMedia[]>([]);
  const [files, setFiles] = useState<File[]>([]);

  const [error, setError] = useState("");
  const [publishStatus, setPublishStatus] =
    useState<PublishStatus>("idle");
  const [uploaderKey, setUploaderKey] = useState(0);

  const successTimeoutRef = useRef<number | null>(null);
  const magneticButtonRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    return () => {
      if (successTimeoutRef.current !== null) {
        window.clearTimeout(successTimeoutRef.current);
      }
    };
  }, []);

  const handleMediaChange = useCallback(
    (updatedMedia: PostMedia[], selectedFiles: File[]) => {
      setMedia(updatedMedia);
      setFiles(selectedFiles);
      setError("");
    },
    []
  );

  function handleMagneticMove(event: ReactMouseEvent<HTMLButtonElement>) {
    const button = magneticButtonRef.current;

    if (!button || publishStatus !== "idle") return;

    if (
      window.matchMedia("(pointer: coarse)").matches ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();

    const offsetX = event.clientX - (rect.left + rect.width / 2);
    const offsetY = event.clientY - (rect.top + rect.height / 2);

    const moveX = Math.max(-5, Math.min(5, offsetX * 0.12));
    const moveY = Math.max(-5, Math.min(5, offsetY * 0.12));

    button.style.transform = `translate3d(${moveX}px, ${moveY}px, 0)`;
  }

  function handleMagneticLeave() {
    const button = magneticButtonRef.current;

    if (button) {
      button.style.transform = "translate3d(0, 0, 0)";
    }
  }

  async function handlePost() {
    const cleanedCaption = postText.trim();

    if (!cleanedCaption && media.length === 0) {
      setError("Please add a caption, photo or video.");
      return;
    }

    if (publishStatus !== "idle") return;

    setPublishStatus("publishing");
    handleMagneticLeave();
    setError("");

    const savedMediaIds: string[] = [];

    try {
      const user = getLoggedInUser();

      if (!user) {
        setError("Please log in to create a post.");
        return;
      }

      if (!user.fullName || !user.username) {
        setError("Your account information is incomplete.");
        return;
      }

      const storedMedia: PostMedia[] = [];

      for (let index = 0; index < media.length; index++) {
        const item = media[index];
        const file = files[index];

        if (!item || !file) {
          throw new Error("Some selected media files are missing.");
        }

        await saveMediaFile(item.id, file);
        savedMediaIds.push(item.id);

        storedMedia.push({
          ...item,
          url: `indexeddb:${item.id}`,
        });
      }

      const newPost: Post = {
        id: crypto.randomUUID(),

        author: {
          fullName: user.fullName,
          username: user.username,
          ...(user.profileImage && {
            profileImage: user.profileImage,
          }),
        },

        content: cleanedCaption,
        media: storedMedia,
        hashtags,
        createdAt: new Date().toISOString(),
        likes: 0,
        comments: 0,
      };

      createPost(newPost);

      window.dispatchEvent(new Event("kizunaPostsUpdated"));

      setPostText("");
      setHashtags([]);
      setMedia([]);
      setFiles([]);
      setUploaderKey((previous) => previous + 1);
      setError("");

      setPublishStatus("success");

      successTimeoutRef.current = window.setTimeout(() => {
        setPublishStatus("idle");
        successTimeoutRef.current = null;
      }, 1600);
    } catch (publishError) {
      console.error("Unable to publish post:", publishError);

      await Promise.allSettled(
        savedMediaIds.map((id) => deleteMediaFile(id))
      );

      setError(
        publishError instanceof Error
          ? publishError.message
          : "Unable to publish your post. Please try again."
      );
    } finally {
      setPublishStatus((current) =>
        current === "publishing" ? "idle" : current
      );
    }
  }

  const hasContent = Boolean(postText.trim() || media.length > 0);

  return (
    <section
      className="kizuna-create-post overflow-hidden rounded-2xl border transition-colors duration-300 sm:rounded-3xl"
      style={{
        backgroundColor: "var(--bg-card)",
        borderColor: "var(--border)",
        color: "var(--text-primary)",
      }}
    >
      <div className="p-4 sm:p-6">
        <div className="mb-5 flex items-center gap-3">
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"
            style={{
              backgroundColor: "rgba(120,170,163,0.13)",
              color: "var(--accent)",
            }}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="h-5 w-5"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 5v14M5 12h14" />
            </svg>
          </div>

          <div className="min-w-0">
            <h2 className="text-base font-bold sm:text-lg">
              Create a Post
            </h2>
            <p
              className="mt-0.5 text-xs"
              style={{ color: "var(--text-secondary)" }}
            >
              Share something with your community.
            </p>
          </div>
        </div>

        <CaptionEditor
          caption={postText}
          hashtags={hashtags}
          onCaptionChange={setPostText}
          onHashtagsChange={setHashtags}
        />

        <div className="mt-5">
          <MediaUploader
            key={uploaderKey}
            onMediaChange={handleMediaChange}
          />
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-xl border border-red-500/25 bg-red-500/10 p-3 text-sm leading-relaxed text-red-400"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="mt-0.5 h-4 w-4 shrink-0"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="12" cy="12" r="9" />
              <path d="M12 8v5m0 3h.01" />
            </svg>
            <span className="whitespace-pre-line">{error}</span>
          </div>
        )}

        <div
          className="mt-6 flex flex-col gap-4 border-t pt-5 sm:flex-row sm:items-center sm:justify-between"
          style={{ borderColor: "var(--border)" }}
        >
          <div className="flex items-center gap-2">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="h-4 w-4 shrink-0"
              stroke="var(--accent)"
              strokeWidth="1.7"
            >
              <path d="M12 3 14.5 9.5 21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3Z" />
            </svg>

            <p
              className="text-xs sm:text-sm"
              style={{ color: "var(--text-secondary)" }}
            >
              Your moments belong here.
            </p>
          </div>

          <div
            ref={magneticButtonRef}
            className="w-full shrink-0 sm:w-auto"
            style={{
              transition:
                "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)",
              willChange: "transform",
            }}
          >
            <button
              type="button"
              onClick={handlePost}
              onMouseMove={handleMagneticMove}
              onMouseLeave={handleMagneticLeave}
              disabled={publishStatus !== "idle" || !hasContent}
              aria-live="polite"
              className="relative flex min-h-12 w-full items-center justify-center gap-2 overflow-hidden rounded-xl px-6 py-3 text-sm font-bold transition-all duration-300 hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
              style={{
                backgroundColor:
                  publishStatus === "success"
                    ? "#478f79"
                    : "var(--accent)",
                color: "#071514",
                boxShadow:
                  publishStatus === "idle" && hasContent
                    ? "0 5px 18px rgba(120,170,163,0.18)"
                    : "none",
              }}
            >
              {publishStatus === "publishing" && (
                <span
                  className="h-4 w-4 animate-spin rounded-full border-2 border-black/20 border-t-black"
                  aria-hidden="true"
                />
              )}

              {publishStatus === "success" && (
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  className="h-4 w-4"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  aria-hidden="true"
                >
                  <path d="m5 12 5 5L20 7" />
                </svg>
              )}

              {publishStatus === "idle" && (
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  className="h-4 w-4"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <path d="m5 12 5 5L20 7" />
                </svg>
              )}

              <span>
                {publishStatus === "publishing"
                  ? "Publishing..."
                  : publishStatus === "success"
                    ? "Published!"
                    : "Publish Post"}
              </span>
            </button>
          </div>
        </div>
      </div>

      <style>{`
        @media (prefers-reduced-motion: reduce) {
          .kizuna-create-post *,
          .kizuna-create-post *::before,
          .kizuna-create-post *::after {
            animation-duration: 0.01ms !important;
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>
    </section>
  );
}

export default CreatePost;

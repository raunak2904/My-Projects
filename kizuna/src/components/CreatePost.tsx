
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
    const savedUser =
      localStorage.getItem("kizunaUser") ||
      sessionStorage.getItem("kizunaUser");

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

  return (
    <section
      className="rounded-2xl border p-5 transition-colors duration-300"
      style={{
        backgroundColor: "var(--bg-card)",
        borderColor: "var(--border)",
        color: "var(--text-primary)",
      }}
    >
      <h2
        className="mb-4 text-lg font-semibold"
        style={{ color: "var(--text-primary)" }}
      >
        Create a Post
      </h2>

      <CaptionEditor
        caption={postText}
        hashtags={hashtags}
        onCaptionChange={setPostText}
        onHashtagsChange={setHashtags}
      />

      <MediaUploader
        key={uploaderKey}
        onMediaChange={handleMediaChange}
      />

      {error && (
        <p className="mt-3 whitespace-pre-line text-sm text-red-500">
          {error}
        </p>
      )}

      <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p
          className="text-sm"
          style={{ color: "var(--text-secondary)" }}
        >
          Share your moments with Kizuna.
        </p>

        <div
          ref={magneticButtonRef}
          className="shrink-0"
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
            disabled={
              publishStatus !== "idle" ||
              (!postText.trim() && media.length === 0)
            }
            aria-live="polite"
            className={`relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl px-6 py-2.5 font-medium text-white transition-all duration-300 disabled:cursor-not-allowed ${
              publishStatus === "success"
                ? "scale-[1.03]"
                : "hover:-translate-y-0.5"
            } disabled:opacity-70`}
            style={{
              backgroundColor:
                publishStatus === "success"
                  ? "#16a34a"
                  : "var(--accent)",
            }}
          >
            {publishStatus === "publishing" && (
              <span
                className="h-4 w-4 animate-spin rounded-full border-2 border-white/35 border-t-white"
                aria-hidden="true"
              />
            )}

            {publishStatus === "success" && (
              <span
                className="animate-[success-pop_300ms_ease-out]"
                aria-hidden="true"
              >
                ✓
              </span>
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

      <style>{`
        @keyframes success-pop {
          0% {
            transform: scale(0.4);
            opacity: 0;
          }
          70% {
            transform: scale(1.2);
            opacity: 1;
          }
          100% {
            transform: scale(1);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          button,
          button span {
            animation: none !important;
            transition: none !important;
          }
        }
      `}</style>
    </section>
  );
}

export default CreatePost;

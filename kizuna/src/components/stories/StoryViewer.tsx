
import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import type { Story, StorySlide } from "../../types/story";
import {
  addStoryReaction,
  deleteStory,
  recordStoryView,
} from "../../services/storyService";
import { deleteMediaFile, getMediaUrl } from "../../services/mediaStorage";
import {
  getConversations,
  restoreConversationForMe,
  sendMessage,
} from "../../services/messageService";
import { isFollowing } from "../../services/followService";

type StoryViewerProps = {
  stories: Story[];
  initialStoryId: string;
  onClose: () => void;
};

type StoryPreferences = {
  storyReplies?: "everyone" | "following" | "off";
};

const IMAGE_DURATION = 5000;
const SETTINGS_KEY = "kizunaStorySettings";
const REACTIONS = ["❤️", "🔥", "😍", "😂", "😮"];

const THEME = {
  background: "#070B14",
  surface: "#101827",
  cyan: "#35D8F2",
  cyanSoft: "rgba(53,216,242,.14)",
  muted: "#9BAABA",
};

function getUsername(): string {
  try {
    const user = JSON.parse(
      sessionStorage.getItem("kizunaUser") || "{}"
    ) as { username?: string };

    return typeof user.username === "string"
      ? user.username.trim().toLowerCase()
      : "";
  } catch {
    return "";
  }
}

function canReplyToStory(owner: string, viewer: string): boolean {
  try {
    const settings = JSON.parse(
      localStorage.getItem(SETTINGS_KEY) || "{}"
    ) as Record<string, StoryPreferences>;

    const permission = settings[owner]?.storyReplies || "everyone";

    if (permission === "off") return false;
    if (permission === "following") return isFollowing(owner, viewer);

    return true;
  } catch {
    return false;
  }
}

function StoryViewer({
  stories: initialStories,
  initialStoryId,
  onClose,
}: StoryViewerProps) {
  const [stories, setStories] = useState(initialStories);
  const [storyIndex, setStoryIndex] = useState(() => {
    const index = initialStories.findIndex(
      (story) => story.id === initialStoryId
    );
    return Math.max(index, 0);
  });

  const [slideIndex, setSlideIndex] = useState(0);
  const [mediaUrl, setMediaUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reply, setReply] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [reactions, setReactions] = useState<Record<string, string>>({});

  const videoRef = useRef<HTMLVideoElement>(null);
  const viewedRef = useRef(new Set<string>());
  const replyInputRef = useRef<HTMLInputElement>(null);

  const username = getUsername();
  const currentStory = stories[storyIndex];
  const currentSlide: StorySlide | undefined =
    currentStory?.slides[slideIndex];

  const owner = currentStory?.author.username.trim().toLowerCase() || "";
  const isOwner = Boolean(username && username === owner);

  const currentReaction = currentStory
    ? reactions[currentStory.id] || ""
    : "";

  const canReply =
    Boolean(currentStory && username && !isOwner) &&
    canReplyToStory(owner, username);

  const goNextStory = useCallback(() => {
    if (storyIndex >= stories.length - 1) {
      onClose();
      return;
    }

    setStoryIndex((index) => index + 1);
    setSlideIndex(0);
    setProgress(0);
    setReply("");
    setError("");
    setPaused(false);
  }, [storyIndex, stories.length, onClose]);

  const goPreviousStory = useCallback(() => {
    if (storyIndex <= 0) return;

    const previous = stories[storyIndex - 1];

    setStoryIndex((index) => index - 1);
    setSlideIndex(Math.max((previous?.slides.length || 1) - 1, 0));
    setProgress(0);
    setReply("");
    setError("");
    setPaused(false);
  }, [storyIndex, stories]);

  const goNextSlide = useCallback(() => {
    if (!currentStory) return;

    if (slideIndex < currentStory.slides.length - 1) {
      setSlideIndex((index) => index + 1);
      setProgress(0);
      setError("");
      return;
    }

    goNextStory();
  }, [currentStory, slideIndex, goNextStory]);

  const goPreviousSlide = useCallback(() => {
    if (slideIndex > 0) {
      setSlideIndex((index) => index - 1);
      setProgress(0);
      setError("");
      return;
    }

    goPreviousStory();
  }, [slideIndex, goPreviousStory]);

  // Load and clean up media URLs.
  useEffect(() => {
    let cancelled = false;
    let objectUrl = "";

    async function loadMedia() {
      setLoading(true);
      setMediaUrl("");
      setProgress(0);
      setError("");

      if (!currentSlide) {
        setLoading(false);
        return;
      }

      try {
        const url = await getMediaUrl(currentSlide.mediaId);

        if (!url) {
          throw new Error("Story media is unavailable.");
        }

        objectUrl = url;

        if (cancelled) {
          URL.revokeObjectURL(url);
          return;
        }

        setMediaUrl(url);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Unable to load story."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadMedia();

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [currentSlide?.id, currentSlide?.mediaId]);

  // Record each story view once.
  useEffect(() => {
    if (!currentStory || !username || isOwner) return;
    if (viewedRef.current.has(currentStory.id)) return;

    viewedRef.current.add(currentStory.id);

    try {
      recordStoryView(currentStory.id, username);

      setStories((previous) =>
        previous.map((story) =>
          story.id === currentStory.id
            ? {
                ...story,
                viewedBy: story.viewedBy.some(
                  (viewer) => viewer.toLowerCase() === username
                )
                  ? story.viewedBy
                  : [...story.viewedBy, username],
              }
            : story
        )
      );
    } catch {
      viewedRef.current.delete(currentStory.id);
    }
  }, [currentStory?.id, username, isOwner]);

  // Image progress.
  useEffect(() => {
    if (
      paused ||
      loading ||
      !mediaUrl ||
      currentSlide?.type !== "image"
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      setProgress((value) => Math.min(value + 1, 100));
    }, IMAGE_DURATION / 100);

    return () => window.clearInterval(timer);
  }, [paused, loading, mediaUrl, currentSlide?.id, currentSlide?.type]);

  useEffect(() => {
    if (progress >= 100 && currentSlide?.type === "image") {
      goNextSlide();
    }
  }, [progress, currentSlide?.type, goNextSlide]);

  // Keep video playback synchronized with pause state.
  useEffect(() => {
    const video = videoRef.current;
    if (!video || loading || currentSlide?.type !== "video") return;

    if (paused) {
      video.pause();
    } else {
      void video.play().catch(() => {});
    }
  }, [paused, mediaUrl, loading, currentSlide?.type]);

  // Keyboard navigation.
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      const target = event.target;

      if (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          ["INPUT", "TEXTAREA"].includes(target.tagName))
      ) {
        return;
      }

      switch (event.key) {
        case "Escape":
          onClose();
          break;
        case "ArrowRight":
          event.preventDefault();
          goNextSlide();
          break;
        case "ArrowLeft":
          event.preventDefault();
          goPreviousSlide();
          break;
        case " ":
          event.preventDefault();
          setPaused((value) => !value);
          break;
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, goNextSlide, goPreviousSlide]);

  function handleReaction(emoji: string) {
    if (!currentStory || !username || isOwner) return;

    try {
      if (addStoryReaction(currentStory.id, emoji, username)) {
        setReactions((previous) => ({
          ...previous,
          [currentStory.id]: emoji,
        }));
        setError("");
      } else {
        setError("Unable to send reaction. Please try again.");
      }
    } catch {
      setError("Unable to send reaction.");
    }
  }

  async function handleReply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!currentStory || !username || !canReply || sending) return;

    const message = reply.trim();
    if (!message) return;

    setSending(true);
    setError("");

    try {
      const conversations = getConversations();

      let conversation = conversations.find((item) => {
        if (item.type === "group") return false;

        return (
          item.participants.some(
            (name) => name.toLowerCase() === username
          ) &&
          item.participants.some(
            (name) => name.toLowerCase() === owner
          )
        );
      });

      if (!conversation) {
        const now = new Date().toISOString();

        conversation = {
          id: crypto.randomUUID(),
          participants: [username, owner],
          type: "personal",
          lastMessage: "",
          lastMessageAt: now,
          createdAt: now,
        };
      }

      restoreConversationForMe(conversation.id, username);

      sendMessage(
        conversation.id,
        username,
        owner,
        `↪ Story reply to ${currentStory.author.fullName}: ${message}`
      );

      window.dispatchEvent(new Event("kizunaMessagesUpdated"));
      setReply("");
      setError("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to send reply."
      );
    } finally {
      setSending(false);
    }
  }

  async function handleDeleteStory() {
    if (!currentStory || !isOwner || deleting) return;

    if (!window.confirm("Are you sure you want to delete this story?")) {
      return;
    }

    setDeleting(true);
    setError("");

    try {
      const mediaIds = currentStory.slides.map((slide) => slide.mediaId);

      deleteStory(currentStory.id);

      await Promise.all(
        mediaIds.map((id) =>
          deleteMediaFile(id).catch((err) => {
            console.error("Story media cleanup failed:", err);
          })
        )
      );

      const remaining = stories.filter(
        (story) => story.id !== currentStory.id
      );

      if (!remaining.length) {
        onClose();
        return;
      }

      setStories(remaining);
      setStoryIndex((index) => Math.min(index, remaining.length - 1));
      setSlideIndex(0);
      setProgress(0);
      setReply("");
      setError("");
      setPaused(false);
    } catch (err) {
      console.error("Story deletion failed:", err);
      setError(
        err instanceof Error ? err.message : "Unable to delete story."
      );
    } finally {
      setDeleting(false);
    }
  }

  if (!currentStory || !currentSlide) return null;

  return (
    <div
      className="story-viewer"
      onContextMenu={(event) => event.preventDefault()}
    >
      <div className="story-card">
        <div className="story-progress">
          {currentStory.slides.map((slide, index) => (
            <div className="story-progress-track" key={slide.id}>
              <div
                className="story-progress-fill"
                style={{
                  width:
                    index < slideIndex
                      ? "100%"
                      : index === slideIndex
                        ? `${progress}%`
                        : "0%",
                }}
              />
            </div>
          ))}
        </div>

        <div
          className="story-media"
          onPointerDown={() => setPaused(true)}
          onPointerUp={() => setPaused(false)}
          onPointerCancel={() => setPaused(false)}
          onPointerLeave={() => setPaused(false)}
        >
          {loading ? (
            <div className="story-loading">
              <span className="story-spinner" />
              Loading story
            </div>
          ) : mediaUrl ? (
            currentSlide.type === "image" ? (
              <img
                className="story-media-content"
                src={mediaUrl}
                alt={currentSlide.name}
                draggable={false}
              />
            ) : (
              <video
                ref={videoRef}
                key={currentSlide.id}
                className="story-media-content"
                src={mediaUrl}
                autoPlay
                playsInline
                onEnded={goNextSlide}
                onTimeUpdate={(event) => {
                  const video = event.currentTarget;

                  if (video.duration && Number.isFinite(video.duration)) {
                    setProgress(
                      Math.min(
                        100,
                        (video.currentTime / video.duration) * 100
                      )
                    );
                  }
                }}
              />
            )
          ) : (
            <p className="story-error">
              {error || "Story unavailable."}
            </p>
          )}

          {currentSlide.text && (
            <div className="story-caption">{currentSlide.text}</div>
          )}

          {currentSlide.location && (
            <div className="story-location">
              <span>⌖</span> {currentSlide.location}
            </div>
          )}

          <button
            type="button"
            className="story-nav story-nav-left"
            onClick={goPreviousSlide}
            aria-label="Previous story"
          />

          <button
            type="button"
            className="story-nav story-nav-right"
            onClick={goNextSlide}
            aria-label="Next story"
          />

          <header className="story-header">
            <div className="story-author">
              {currentStory.author.profileImage ? (
                <img
                  src={currentStory.author.profileImage}
                  alt=""
                  className="story-avatar"
                />
              ) : (
                <div className="story-avatar story-avatar-fallback">
                  {currentStory.author.fullName.charAt(0).toUpperCase()}
                </div>
              )}

              <div className="story-author-info">
                <strong>{currentStory.author.fullName}</strong>
                <span>
                  {new Date(currentStory.createdAt).toLocaleTimeString([], {
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </span>
              </div>
            </div>

            <button
              type="button"
              className="story-close"
              onClick={onClose}
              aria-label="Close story"
            >
              ×
            </button>
          </header>

          {paused && <div className="story-paused">Paused</div>}
        </div>

        <footer className="story-interactions">
          <div className="story-meta">
            <span>◉ {currentStory.viewedBy.length} views</span>

            {isOwner && (
              <button
                type="button"
                className="story-delete"
                onClick={handleDeleteStory}
                disabled={deleting}
              >
                {deleting ? "Deleting..." : "Delete story"}
              </button>
            )}
          </div>

          {!isOwner && (
            <>
              <div className="story-reactions">
                {REACTIONS.map((emoji) => (
                  <button
                    type="button"
                    key={emoji}
                    className={`story-reaction ${
                      currentReaction === emoji ? "selected" : ""
                    }`}
                    onClick={() => handleReaction(emoji)}
                    aria-label={`React ${emoji}`}
                    aria-pressed={currentReaction === emoji}
                  >
                    {emoji}
                  </button>
                ))}
              </div>

              {canReply ? (
                <form className="story-reply" onSubmit={handleReply}>
                  <input
                    ref={replyInputRef}
                    value={reply}
                    onChange={(event) => setReply(event.target.value)}
                    placeholder={`Reply to ${currentStory.author.fullName}...`}
                    maxLength={1000}
                    disabled={sending}
                    aria-label="Story reply"
                  />

                  <button
                    type="submit"
                    disabled={sending || !reply.trim()}
                    aria-label="Send reply"
                  >
                    {sending ? "…" : "➤"}
                  </button>
                </form>
              ) : (
                <p className="story-reply-disabled">
                  {username
                    ? "Story replies are restricted."
                    : "Log in to reply to stories."}
                </p>
              )}
            </>
          )}

          {error && (
            <p className="story-feedback" role="alert">
              {error}
            </p>
          )}
        </footer>
      </div>

      <style>{`
        .story-viewer {
          position: fixed;
          inset: 0;
          z-index: 120;
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          color: #F4F8FC;
          background: rgba(2,6,14,.97);
        }

        .story-viewer *,
        .story-viewer *::before,
        .story-viewer *::after {
          box-sizing: border-box;
        }

        .story-card {
          position: relative;
          display: flex;
          flex-direction: column;
          width: 100%;
          max-width: 480px;
          height: 100%;
          overflow: hidden;
          background: ${THEME.background};
        }

        .story-progress {
          position: absolute;
          z-index: 30;
          top: 12px;
          left: 13px;
          right: 13px;
          display: flex;
          gap: 4px;
        }

        .story-progress-track {
          flex: 1;
          height: 3px;
          overflow: hidden;
          border-radius: 10px;
          background: rgba(255,255,255,.3);
        }

        .story-progress-fill {
          height: 100%;
          border-radius: inherit;
          background: ${THEME.cyan};
          box-shadow: 0 0 8px ${THEME.cyan};
        }

        .story-media {
          position: relative;
          display: flex;
          flex: 1;
          min-height: 0;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          background: #03060B;
          touch-action: pan-y;
          user-select: none;
        }

        .story-media-content {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          object-fit: contain;
        }

        .story-loading {
          display: flex;
          align-items: center;
          gap: 10px;
          color: ${THEME.muted};
          font-size: 13px;
        }

        .story-spinner {
          width: 19px;
          height: 19px;
          border: 2px solid ${THEME.cyanSoft};
          border-top-color: ${THEME.cyan};
          border-radius: 50%;
          animation: story-spin .7s linear infinite;
        }

        .story-error {
          padding: 20px;
          color: #F0A5A5;
          font-size: 13px;
        }

        .story-caption {
          position: absolute;
          z-index: 5;
          inset: 0 20px;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 14px;
          color: white;
          font-size: clamp(20px,5vw,27px);
          font-weight: 750;
          text-align: center;
          overflow-wrap: anywhere;
          white-space: pre-wrap;
          text-shadow: 0 2px 12px #000;
          pointer-events: none;
        }

        .story-location {
          position: absolute;
          z-index: 7;
          bottom: 24px;
          left: 50%;
          max-width: 85%;
          padding: 9px 14px;
          overflow: hidden;
          border: 1px solid rgba(53,216,242,.25);
          border-radius: 30px;
          color: white;
          background: rgba(5,12,22,.75);
          font-size: 12px;
          text-overflow: ellipsis;
          white-space: nowrap;
          transform: translateX(-50%);
          backdrop-filter: blur(12px);
        }

        .story-nav {
          position: absolute;
          z-index: 10;
          top: 75px;
          bottom: 0;
          width: 27%;
          padding: 0;
          border: 0;
          background: transparent;
          cursor: pointer;
        }

        .story-nav-left { left: 0; }
        .story-nav-right { right: 0; }

        .story-header {
          position: absolute;
          z-index: 20;
          top: 29px;
          left: 15px;
          right: 15px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          pointer-events: none;
        }

        .story-author {
          display: flex;
          min-width: 0;
          align-items: center;
          gap: 10px;
          pointer-events: auto;
        }

        .story-avatar {
          width: 42px;
          height: 42px;
          flex-shrink: 0;
          border: 2px solid ${THEME.cyan};
          border-radius: 50%;
          object-fit: cover;
          background: ${THEME.surface};
          box-shadow: 0 0 12px rgba(53,216,242,.2);
        }

        .story-avatar-fallback {
          display: grid;
          place-items: center;
          color: ${THEME.cyan};
          font-weight: 700;
        }

        .story-author-info {
          display: grid;
          gap: 3px;
          min-width: 0;
        }

        .story-author-info strong {
          overflow: hidden;
          color: white;
          font-size: 13px;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .story-author-info span {
          color: rgba(255,255,255,.7);
          font-size: 10px;
        }

        .story-close {
          width: 39px;
          height: 39px;
          flex-shrink: 0;
          border: 1px solid rgba(255,255,255,.16);
          border-radius: 50%;
          color: white;
          background: rgba(0,0,0,.48);
          font-size: 25px;
          pointer-events: auto;
          backdrop-filter: blur(10px);
          cursor: pointer;
        }

        .story-paused {
          position: absolute;
          z-index: 12;
          top: 50%;
          left: 50%;
          padding: 10px 18px;
          border: 1px solid rgba(53,216,242,.25);
          border-radius: 30px;
          color: white;
          background: rgba(0,0,0,.65);
          font-size: 12px;
          transform: translate(-50%,-50%);
          pointer-events: none;
        }

        .story-interactions {
          position: relative;
          z-index: 20;
          flex-shrink: 0;
          padding: 12px 17px calc(17px + env(safe-area-inset-bottom));
          border-top: 1px solid rgba(53,216,242,.17);
          background: ${THEME.surface};
        }

        .story-meta {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          margin-bottom: 12px;
          color: ${THEME.muted};
          font-size: 11px;
        }

        .story-delete {
          min-height: 35px;
          padding: 7px 12px;
          border: 1px solid rgba(235,100,100,.25);
          border-radius: 10px;
          color: #F0A5A5;
          background: rgba(180,70,70,.08);
          font-size: 11px;
          cursor: pointer;
        }

        .story-delete:disabled { opacity: .5; }

        .story-reactions {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          margin-bottom: 13px;
        }

        .story-reaction {
          display: grid;
          width: 43px;
          height: 43px;
          flex-shrink: 0;
          place-items: center;
          border: 1px solid rgba(255,255,255,.12);
          border-radius: 50%;
          background: rgba(255,255,255,.05);
          font-size: 19px;
          transition: .18s ease;
          cursor: pointer;
        }

        .story-reaction.selected {
          border-color: ${THEME.cyan};
          background: ${THEME.cyanSoft};
          box-shadow: 0 0 14px rgba(53,216,242,.16);
        }

        .story-reply {
          display: flex;
          min-height: 49px;
          align-items: center;
          gap: 8px;
          padding: 4px 5px 4px 15px;
          border: 1px solid rgba(53,216,242,.3);
          border-radius: 30px;
          background: rgba(3,9,17,.55);
        }

        .story-reply:focus-within {
          border-color: ${THEME.cyan};
          box-shadow: 0 0 0 3px rgba(53,216,242,.08);
        }

        .story-reply input {
          width: 100%;
          min-width: 0;
          min-height: 38px;
          border: 0;
          outline: none;
          color: white;
          background: transparent;
          font: inherit;
          font-size: 13px;
        }

        .story-reply input::placeholder {
          color: ${THEME.muted};
        }

        .story-reply button {
          display: grid;
          width: 39px;
          height: 39px;
          flex-shrink: 0;
          place-items: center;
          border: 0;
          border-radius: 50%;
          color: #04131A;
          background: ${THEME.cyan};
          font-size: 17px;
          font-weight: 700;
          cursor: pointer;
          box-shadow: 0 0 14px rgba(53,216,242,.2);
        }

        .story-reply button:disabled { opacity: .4; }

        .story-reply-disabled {
          margin: 0;
          padding: 12px;
          border: 1px solid rgba(255,255,255,.08);
          border-radius: 12px;
          color: ${THEME.muted};
          font-size: 11px;
          text-align: center;
        }

        .story-feedback {
          margin: 9px 0 0;
          color: #F0A5A5;
          font-size: 11px;
          text-align: center;
        }

        .story-viewer button:focus-visible {
          outline: 2px solid ${THEME.cyan};
          outline-offset: 3px;
        }

        @keyframes story-spin {
          to { transform: rotate(360deg); }
        }

        @media (min-width: 641px) {
          .story-card {
            width: min(100%,480px);
            height: min(94vh,900px);
            border: 1px solid rgba(53,216,242,.2);
            border-radius: 23px;
            box-shadow: 0 24px 80px rgba(0,0,0,.5);
          }

          .story-interactions {
            border-radius: 0 0 23px 23px;
          }
        }

        @media (max-width: 380px) {
          .story-interactions {
            padding-right: 12px;
            padding-left: 12px;
          }

          .story-reactions { gap: 7px; }
          .story-reaction { width: 40px; height: 40px; }
        }

        @media (prefers-reduced-motion: reduce) {
          .story-viewer *,
          .story-viewer *::before,
          .story-viewer *::after {
            animation-duration: .01ms !important;
            transition-duration: .01ms !important;
          }
        }
      `}</style>
    </div>
  );
}

export default StoryViewer;

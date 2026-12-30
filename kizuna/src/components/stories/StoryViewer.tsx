
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import type { FormEvent } from "react";
import type { Story, StorySlide } from "../../types/story";
import {
  addStoryReaction,
  deleteStory,
  recordStoryView,
} from "../../services/storyService";
import {
  getMediaUrl,
  deleteMediaFile,
} from "../../services/mediaStorage";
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
const STORY_SETTINGS_KEY = "kizunaStorySettings";

const REACTIONS = ["❤️", "🔥", "😍", "😂", "😮"];

function canReplyToStory(
  ownerUsername: string,
  viewerUsername: string
): boolean {
  try {
    const stored = JSON.parse(
      localStorage.getItem(STORY_SETTINGS_KEY) || "{}"
    ) as Record<string, StoryPreferences>;

    const preferences =
      stored[ownerUsername.toLowerCase()] || {};

    const replyPermission =
      preferences.storyReplies || "everyone";

    if (replyPermission === "off") {
      return false;
    }

    if (replyPermission === "following") {
      return isFollowing(ownerUsername, viewerUsername);
    }

    return replyPermission === "everyone";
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
  const [loadingMedia, setLoadingMedia] = useState(true);
  const [reply, setReply] = useState("");
  const [error, setError] = useState("");
  const [sendingReply, setSendingReply] = useState(false);
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(0);

  const [reactions, setReactions] = useState<
    Record<string, string>
  >({});

  const videoRef = useRef<HTMLVideoElement>(null);
  const pointerStartRef = useRef<number | null>(null);
  const viewedStoriesRef = useRef<Set<string>>(new Set());

  const currentStory = stories[storyIndex];

  const currentSlide: StorySlide | undefined =
    currentStory?.slides[slideIndex];

  const storedUser = sessionStorage.getItem("kizunaUser");

  let username = "";

  try {
    username = storedUser
      ? (
          JSON.parse(storedUser) as {
            username?: string;
          }
        ).username?.trim().toLowerCase() || ""
      : "";
  } catch {
    username = "";
  }

  const isOwner =
    Boolean(username) &&
    username === currentStory?.author.username.toLowerCase();

  const currentReaction = currentStory
    ? reactions[currentStory.id] || ""
    : "";

  const ownerUsername =
    currentStory?.author.username.toLowerCase() || "";

  const canReply =
    Boolean(currentStory) &&
    Boolean(username) &&
    !isOwner &&
    canReplyToStory(ownerUsername, username);

  const goToNextStory = useCallback(() => {
    if (storyIndex < stories.length - 1) {
      setStoryIndex((previous) => previous + 1);
      setSlideIndex(0);
      setProgress(0);
      setReply("");
      setError("");
      return;
    }

    onClose();
  }, [storyIndex, stories.length, onClose]);

  const goToPreviousStory = useCallback(() => {
    if (storyIndex > 0) {
      setStoryIndex((previous) => previous - 1);

      const previousStory = stories[storyIndex - 1];

      setSlideIndex(
        Math.max((previousStory?.slides.length || 1) - 1, 0)
      );

      setProgress(0);
      setReply("");
      setError("");
    }
  }, [storyIndex, stories]);

  const goToNextSlide = useCallback(() => {
    if (!currentStory) return;

    if (slideIndex < currentStory.slides.length - 1) {
      setSlideIndex((previous) => previous + 1);
      setProgress(0);
    } else {
      goToNextStory();
    }
  }, [currentStory, slideIndex, goToNextStory]);

  const goToPreviousSlide = useCallback(() => {
    if (slideIndex > 0) {
      setSlideIndex((previous) => previous - 1);
      setProgress(0);
    } else {
      goToPreviousStory();
    }
  }, [slideIndex, goToPreviousStory]);

  // Load the current slide from IndexedDB.
  useEffect(() => {
    let cancelled = false;
    let objectUrl = "";

    async function loadSlide() {
      if (!currentSlide) {
        setLoadingMedia(false);
        return;
      }

      setLoadingMedia(true);
      setMediaUrl("");

      try {
        const url = await getMediaUrl(currentSlide.mediaId);

        if (!url) {
          throw new Error("This story media is unavailable.");
        }

        objectUrl = url;

        if (cancelled) {
          URL.revokeObjectURL(url);
          return;
        }

        setMediaUrl(url);
      } catch (loadError) {
        if (!cancelled) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Unable to load this story."
          );
        }
      } finally {
        if (!cancelled) {
          setLoadingMedia(false);
        }
      }
    }

    loadSlide();

    return () => {
      cancelled = true;

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [currentSlide?.id, currentSlide?.mediaId]);

  // Record a view once per viewer per story.
  useEffect(() => {
    if (
      !currentStory ||
      !username ||
      isOwner ||
      viewedStoriesRef.current.has(currentStory.id)
    ) {
      return;
    }

    recordStoryView(currentStory.id, username);

    viewedStoriesRef.current.add(currentStory.id);

    setStories((previous) =>
      previous.map((story) =>
        story.id === currentStory.id
          ? {
              ...story,
              viewedBy: story.viewedBy.includes(username)
                ? story.viewedBy
                : [...story.viewedBy, username],
            }
          : story
      )
    );
  }, [currentStory?.id, username, isOwner]);

  // Automatically advance image slides.
  useEffect(() => {
    if (
      paused ||
      loadingMedia ||
      !currentSlide ||
      currentSlide.type !== "image"
    ) {
      return;
    }

    const interval = 50;
    const increment = (interval / IMAGE_DURATION) * 100;

    const timer = window.setInterval(() => {
      setProgress((previous) => {
        const next = previous + increment;

        if (next >= 100) {
          window.clearInterval(timer);
          goToNextSlide();
          return 0;
        }

        return next;
      });
    }, interval);

    return () => window.clearInterval(timer);
  }, [
    paused,
    loadingMedia,
    currentSlide?.id,
    currentSlide?.type,
    goToNextSlide,
  ]);

  // Keep video playback paused when the viewer is paused.
  useEffect(() => {
    const video = videoRef.current;

    if (!video) return;

    if (paused) {
      video.pause();
    } else {
      void video.play().catch(() => {
        // The user can start playback using video controls.
      });
    }
  }, [paused, mediaUrl]);

  function handlePointerDown() {
    pointerStartRef.current = Date.now();
    setPaused(true);
  }

  function handlePointerUp() {
    if (pointerStartRef.current !== null) {
      pointerStartRef.current = null;
      setPaused(false);
    }
  }

  function handlePointerCancel() {
    pointerStartRef.current = null;
    setPaused(false);
  }

  function handleReaction(emoji: string) {
    if (!currentStory || !username || isOwner) return;

    try {
      const result = addStoryReaction(
        currentStory.id,
        emoji,
        username
      );

      if (result) {
        setReactions((previous) => ({
          ...previous,
          [currentStory.id]: emoji,
        }));
      }
    } catch (reactionError) {
      console.error(
        "Unable to add story reaction:",
        reactionError
      );

      setError("Unable to send your reaction.");
    }
  }

  async function handleReply(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (!currentStory || !username || isOwner) return;

    const ownerUsername =
      currentStory.author.username.toLowerCase();

    // Check the latest saved reply permission before sending.
    if (!canReplyToStory(ownerUsername, username)) {
      setError(
        "This person does not allow you to reply to their stories."
      );
      return;
    }

    const trimmedReply = reply.trim();

    if (!trimmedReply) return;

    setSendingReply(true);
    setError("");

    try {
      if (ownerUsername === username) {
        throw new Error(
          "You cannot reply to your own story."
        );
      }

      const conversations = getConversations();

      let conversation = conversations.find((item) => {
        if (item.type === "group") return false;

        return (
          item.participants.some(
            (participant) =>
              participant.toLowerCase() === username
          ) &&
          item.participants.some(
            (participant) =>
              participant.toLowerCase() === ownerUsername
          )
        );
      });

      if (!conversation) {
        conversation = {
          id: crypto.randomUUID(),
          participants: [username, ownerUsername],
          type: "personal",
          lastMessage: "",
          lastMessageAt: new Date().toISOString(),
          createdAt: new Date().toISOString(),
        };
      }

      restoreConversationForMe(
        conversation.id,
        username
      );

      sendMessage(
        conversation.id,
        username,
        ownerUsername,
        `↪ Story reply to ${currentStory.author.fullName}: ${trimmedReply}`
      );

      window.dispatchEvent(
        new Event("kizunaMessagesUpdated")
      );

      setReply("");
      setError("");
    } catch (replyError) {
      setError(
        replyError instanceof Error
          ? replyError.message
          : "Unable to send your reply."
      );
    } finally {
      setSendingReply(false);
    }
  }

  async function handleDeleteStory() {
    if (!currentStory || !isOwner) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete this story?"
    );

    if (!confirmed) return;

    try {
      const mediaIds = currentStory.slides.map(
        (slide) => slide.mediaId
      );

      deleteStory(currentStory.id);

      await Promise.all(
        mediaIds.map((id) =>
          deleteMediaFile(id).catch((deleteError) => {
            console.error(
              "Unable to delete story media:",
              deleteError
            );
          })
        )
      );

      const remainingStories = stories.filter(
        (story) => story.id !== currentStory.id
      );

      if (remainingStories.length === 0) {
        onClose();
        return;
      }

      setStories(remainingStories);

      setStoryIndex((previous) =>
        Math.min(previous, remainingStories.length - 1)
      );

      setSlideIndex(0);
      setProgress(0);
    } catch (deleteError) {
      setError("Unable to delete this story.");
      console.error(deleteError);
    }
  }

  if (!currentStory || !currentSlide) {
    return null;
  }

  const viewCount = currentStory.viewedBy.length;

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/95 p-0 sm:p-4"
      onContextMenu={(event) => event.preventDefault()}
    >
      <div className="relative flex h-full w-full max-w-[480px] flex-col overflow-hidden bg-[#11111b] sm:h-[min(94vh,900px)] sm:rounded-3xl sm:border sm:border-white/10">
        {/* Progress bars */}
        <div className="absolute left-3 right-3 top-3 z-30 flex gap-1">
          {currentStory.slides.map((slide, index) => (
            <div
              key={slide.id}
              className="h-1 flex-1 overflow-hidden rounded-full bg-white/30"
            >
              <div
                className="h-full rounded-full bg-white transition-none"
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

        {/* Story media */}
        <div
          className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-black"
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
          onPointerLeave={handlePointerCancel}
        >
          {loadingMedia ? (
            <div className="text-sm text-white/60">
              Loading story...
            </div>
          ) : mediaUrl ? (
            currentSlide.type === "image" ? (
              <img
                src={mediaUrl}
                alt={currentSlide.name}
                className="absolute inset-0 h-full w-full object-contain"
                draggable={false}
              />
            ) : (
              <video
                ref={videoRef}
                key={currentSlide.id}
                src={mediaUrl}
                autoPlay
                playsInline
                onEnded={goToNextSlide}
                onTimeUpdate={(event) => {
                  const video = event.currentTarget;

                  if (video.duration) {
                    setProgress(
                      (video.currentTime / video.duration) * 100
                    );
                  }
                }}
                className="absolute inset-0 h-full w-full object-contain"
              />
            )
          ) : (
            <div className="px-6 text-center text-sm text-red-400">
              {error || "Story media unavailable."}
            </div>
          )}

          {currentSlide.text && (
            <div className="pointer-events-none absolute inset-x-6 top-1/2 -translate-y-1/2 text-center">
              <span className="inline-block max-w-full whitespace-pre-wrap break-words rounded-xl bg-black/45 px-4 py-3 text-2xl font-bold text-white shadow-lg">
                {currentSlide.text}
              </span>
            </div>
          )}

          {currentSlide.location && (
            <div className="absolute bottom-28 left-1/2 -translate-x-1/2 rounded-full bg-black/50 px-4 py-2 text-sm text-white">
              <span>📍 {currentSlide.location}</span>
            </div>
          )}

          {/* Navigation zones */}
          <button
            type="button"
            aria-label="Previous slide"
            onClick={goToPreviousSlide}
            className="absolute bottom-32 left-0 top-20 z-10 w-[28%] cursor-pointer"
          />

          <button
            type="button"
            aria-label="Next slide"
            onClick={goToNextSlide}
            className="absolute bottom-32 right-0 top-20 z-10 w-[28%] cursor-pointer"
          />

          {/* Header */}
          <div className="absolute left-4 right-4 top-8 z-20 flex items-center justify-between">
            <div className="flex min-w-0 items-center gap-3">
              {currentStory.author.profileImage ? (
                <img
                  src={currentStory.author.profileImage}
                  alt=""
                  className="h-11 w-11 rounded-full border-2 border-white/80 object-cover"
                />
              ) : (
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-violet-600 font-bold text-white">
                  {currentStory.author.fullName
                    .charAt(0)
                    .toUpperCase()}
                </div>
              )}

              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-white">
                  {currentStory.author.fullName}
                </p>

                <p className="text-xs text-white/65">
                  {new Date(
                    currentStory.createdAt
                  ).toLocaleTimeString([], {
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="rounded-full bg-black/40 px-3 py-2 text-2xl text-white transition hover:bg-white/20"
              aria-label="Close story viewer"
            >
              ×
            </button>
          </div>

          {paused && (
            <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
              <span className="rounded-full bg-black/50 px-5 py-3 text-sm text-white">
                Paused
              </span>
            </div>
          )}

          {error && (
            <p className="absolute bottom-4 left-4 right-4 z-30 rounded-lg bg-black/75 px-3 py-2 text-center text-xs text-red-300">
              {error}
            </p>
          )}
        </div>

        {/* Story interactions */}
        <div className="relative z-20 shrink-0 border-t border-white/10 bg-[#11111b] px-4 pb-5 pt-3">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs text-white/65">
              <span>◉</span>
              <span>{viewCount} views</span>
            </div>

            {isOwner && (
              <button
                type="button"
                onClick={handleDeleteStory}
                className="rounded-full px-3 py-2 text-sm text-red-400 transition hover:bg-red-500/10"
              >
                Delete story
              </button>
            )}
          </div>

          {!isOwner && (
            <>
              <div className="mb-3 flex items-center justify-center gap-2">
                {REACTIONS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => handleReaction(emoji)}
                    className={`flex h-11 w-11 items-center justify-center rounded-full border text-xl transition hover:scale-110 ${
                      currentReaction === emoji
                        ? "border-violet-400 bg-violet-500/20"
                        : "border-white/15 bg-white/5"
                    }`}
                    aria-label={`React ${emoji}`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>

              {canReply ? (
                <form
                  onSubmit={handleReply}
                  className="flex items-center gap-2 rounded-full border border-white/20 bg-black/30 p-2"
                >
                  <input
                    type="text"
                    value={reply}
                    onChange={(event) =>
                      setReply(event.target.value)
                    }
                    placeholder={`Reply to ${currentStory.author.fullName}...`}
                    maxLength={1000}
                    disabled={sendingReply}
                    className="min-w-0 flex-1 bg-transparent px-3 py-2 text-sm text-white outline-none placeholder:text-white/40"
                  />

                  <button
                    type="submit"
                    disabled={sendingReply || !reply.trim()}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-violet-600 text-lg text-white transition hover:bg-violet-500 disabled:opacity-40"
                    aria-label="Send story reply"
                  >
                    {sendingReply ? "…" : "➤"}
                  </button>
                </form>
              ) : (
                <p className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-center text-sm text-white/50">
                  {username
                    ? "Story replies are turned off or restricted by this person."
                    : "Log in to reply to stories."}
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default StoryViewer;

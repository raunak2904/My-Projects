
import { useEffect, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import type { StoryAudience, StorySlide } from "../../types/story";
import { createStory } from "../../services/storyService";
import { saveMediaFile } from "../../services/mediaStorage";

type StoryCreatorProps = {
  onClose: () => void;
  onPublished?: () => void;
};

type SelectedSlide = {
  id: string;
  file: File;
  url: string;
  type: "image" | "video";
  text: string;
};

type SessionUser = {
  username?: string;
  fullName?: string;
  profileImage?: string;
};

type StoryPreferences = {
  storyAudience?: string;
  hiddenFrom?: string[];
};

const MAX_SLIDES = 10;
const MAX_IMAGE_SIZE = 10 * 1024 * 1024;
const MAX_VIDEO_SIZE = 100 * 1024 * 1024;

const STORY_SETTINGS_KEY = "kizunaStorySettings";

const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

const ALLOWED_VIDEO_TYPES = [
  "video/mp4",
  "video/webm",
];

function getStoryPreferences(username: string): {
  audience: StoryAudience;
  hiddenFrom: string[];
} {
  const defaults: StoryAudience = "everyone";

  try {
    const stored = JSON.parse(
      localStorage.getItem(STORY_SETTINGS_KEY) || "{}"
    ) as Record<string, StoryPreferences>;

    const preferences = stored[username] || {};

    const savedAudience = preferences.storyAudience;

    let audience: StoryAudience = defaults;

    if (
      savedAudience === "everyone" ||
      savedAudience === "followers"
    ) {
      audience = savedAudience;
    } else if (
      savedAudience === "close_friends" ||
      savedAudience === "close-friends"
    ) {
      audience = "close-friends";
    }

    const hiddenFrom = Array.isArray(preferences.hiddenFrom)
      ? preferences.hiddenFrom
          .filter(
            (name): name is string =>
              typeof name === "string"
          )
          .map((name) => name.trim().toLowerCase())
          .filter(Boolean)
      : [];

    return {
      audience,
      hiddenFrom,
    };
  } catch {
    return {
      audience: defaults,
      hiddenFrom: [],
    };
  }
}

function getCurrentUsername(): string {
  try {
    const storedUser = sessionStorage.getItem("kizunaUser");

    if (!storedUser) {
      return "";
    }

    const user = JSON.parse(storedUser) as SessionUser;

    return user.username?.trim().toLowerCase() || "";
  } catch {
    return "";
  }
}

function StoryCreator({
  onClose,
  onPublished,
}: StoryCreatorProps) {
  const [slides, setSlides] = useState<SelectedSlide[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);

  const [audience, setAudience] = useState<StoryAudience>(() => {
    const username = getCurrentUsername();

    return username
      ? getStoryPreferences(username).audience
      : "everyone";
  });

  const [error, setError] = useState("");
  const [publishing, setPublishing] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const slidesRef = useRef<SelectedSlide[]>([]);

  const activeSlide = slides[activeIndex];

  useEffect(() => {
    slidesRef.current = slides;
  }, [slides]);

  useEffect(() => {
    return () => {
      slidesRef.current.forEach((slide) => {
        URL.revokeObjectURL(slide.url);
      });
    };
  }, []);

  function handleFileSelect(
    event: ChangeEvent<HTMLInputElement>
  ) {
    const files = Array.from(event.target.files ?? []);
    const accepted: SelectedSlide[] = [];
    const errors: string[] = [];

    let remaining = MAX_SLIDES - slides.length;

    for (const file of files) {
      if (remaining <= 0) {
        errors.push(
          "A story can contain a maximum of 10 slides."
        );
        break;
      }

      const isImage = ALLOWED_IMAGE_TYPES.includes(file.type);
      const isVideo = ALLOWED_VIDEO_TYPES.includes(file.type);

      if (!isImage && !isVideo) {
        errors.push(
          `${file.name}: Only JPG, PNG, WEBP, MP4 and WEBM are supported.`
        );
        continue;
      }

      if (isImage && file.size > MAX_IMAGE_SIZE) {
        errors.push(
          `${file.name}: Image size cannot exceed 10 MB.`
        );
        continue;
      }

      if (isVideo && file.size > MAX_VIDEO_SIZE) {
        errors.push(
          `${file.name}: Video size cannot exceed 100 MB.`
        );
        continue;
      }

      accepted.push({
        id: crypto.randomUUID(),
        file,
        url: URL.createObjectURL(file),
        type: isImage ? "image" : "video",
        text: "",
      });

      remaining--;
    }

    if (accepted.length > 0) {
      setSlides((previous) => [...previous, ...accepted]);

      if (slides.length === 0) {
        setActiveIndex(0);
      }
    }

    setError(errors.join("\n"));
    event.target.value = "";
  }

  function updateActiveText(text: string) {
    setSlides((previous) =>
      previous.map((slide, index) =>
        index === activeIndex
          ? { ...slide, text }
          : slide
      )
    );
  }

  function removeSlide(id: string) {
    const removed = slides.find(
      (slide) => slide.id === id
    );

    if (removed) {
      URL.revokeObjectURL(removed.url);
    }

    const remaining = slides.filter(
      (slide) => slide.id !== id
    );

    setSlides(remaining);

    setActiveIndex((previous) =>
      Math.min(
        previous,
        Math.max(remaining.length - 1, 0)
      )
    );
  }

  async function handlePublish() {
    if (slides.length === 0) {
      setError("Add at least one photo or video first.");
      return;
    }

    setPublishing(true);
    setError("");

    const savedMediaIds: string[] = [];

    try {
      const storedUser = sessionStorage.getItem("kizunaUser");

      if (!storedUser) {
        throw new Error(
          "Please log in before publishing a story."
        );
      }

      const user = JSON.parse(storedUser) as SessionUser;

      const username = user.username
        ?.trim()
        .toLowerCase();

      if (!username) {
        throw new Error(
          "Your account username could not be found."
        );
      }

      // Read the latest Story Settings before publishing.
      const storyPreferences =
        getStoryPreferences(username);

      const storySlides: StorySlide[] = [];

      for (const slide of slides) {
        const mediaId = `story_${crypto.randomUUID()}`;

        await saveMediaFile(mediaId, slide.file);

        savedMediaIds.push(mediaId);

        storySlides.push({
          id: slide.id,
          mediaId,
          type: slide.type,
          name: slide.file.name,
          ...(slide.text.trim()
            ? { text: slide.text.trim() }
            : {}),
        });
      }

      createStory({
        id: crypto.randomUUID(),
        author: {
          username,
          fullName: user.fullName?.trim() || username,
          ...(user.profileImage
            ? { profileImage: user.profileImage }
            : {}),
        },
        slides: storySlides,
        audience,
        hiddenFrom: storyPreferences.hiddenFrom,
      });

      onPublished?.();
      onClose();
    } catch (publishError) {
      await Promise.all(
        savedMediaIds.map(async (id) => {
          try {
            const { deleteMediaFile } = await import(
              "../../services/mediaStorage"
            );

            await deleteMediaFile(id);
          } catch (cleanupError) {
            console.error(
              "Unable to clean up unpublished story media:",
              cleanupError
            );
          }
        })
      );

      setError(
        publishError instanceof Error
          ? publishError.message
          : "Unable to publish your story. Please try again."
      );
    } finally {
      setPublishing(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col"
      style={{
        backgroundColor: "#09090f",
        color: "#ffffff",
      }}
    >
      <header className="flex items-center justify-between border-b border-white/10 px-4 py-4 sm:px-8">
        <button
          type="button"
          onClick={onClose}
          disabled={publishing}
          className="rounded-full px-3 py-2 text-sm text-white/70 transition hover:bg-white/10 hover:text-white"
        >
          ✕ Close
        </button>

        <h2 className="text-lg font-semibold tracking-wide">
          Create Story
        </h2>

        <span className="text-xs text-white/50">
          {slides.length}/{MAX_SLIDES}
        </span>
      </header>

      <main className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 overflow-y-auto p-4 sm:p-6">
        <div className="relative flex h-[min(65vh,650px)] w-full max-w-[380px] items-center justify-center overflow-hidden rounded-3xl border border-white/10 bg-slate-900 shadow-2xl">
          {activeSlide ? (
            <>
              {activeSlide.type === "image" ? (
                <img
                  src={activeSlide.url}
                  alt={activeSlide.file.name}
                  className="absolute inset-0 h-full w-full object-contain"
                />
              ) : (
                <video
                  key={activeSlide.id}
                  src={activeSlide.url}
                  controls
                  playsInline
                  className="absolute inset-0 h-full w-full object-contain"
                />
              )}

              {activeSlide.text && (
                <div className="pointer-events-none absolute inset-x-4 top-1/2 -translate-y-1/2 text-center">
                  <span className="inline-block max-w-full whitespace-pre-wrap break-words rounded-xl bg-black/50 px-4 py-3 text-2xl font-bold text-white shadow-lg">
                    {activeSlide.text}
                  </span>
                </div>
              )}

              <button
                type="button"
                onClick={() => removeSlide(activeSlide.id)}
                disabled={publishing}
                className="absolute right-3 top-3 rounded-full bg-black/60 px-3 py-2 text-sm text-white transition hover:bg-red-600"
                aria-label="Remove current slide"
              >
                Remove ✕
              </button>

              <span className="absolute bottom-3 left-3 max-w-[75%] truncate rounded-lg bg-black/60 px-3 py-2 text-xs text-white">
                {activeSlide.file.name}
              </span>
            </>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex flex-col items-center gap-4 p-8 text-center"
            >
              <span className="flex h-20 w-20 items-center justify-center rounded-3xl bg-violet-500/15 text-4xl text-violet-300">
                +
              </span>

              <span className="text-lg font-semibold">
                Add your first slide
              </span>

              <span className="text-sm text-white/50">
                Choose photos or videos from your device.
              </span>
            </button>
          )}
        </div>

        {slides.length > 1 && (
          <div className="flex max-w-full gap-2 overflow-x-auto pb-2">
            {slides.map((slide, index) => (
              <button
                key={slide.id}
                type="button"
                onClick={() => setActiveIndex(index)}
                className={`h-16 w-12 shrink-0 overflow-hidden rounded-lg border-2 ${
                  index === activeIndex
                    ? "border-violet-400"
                    : "border-white/20"
                }`}
                aria-label={`Select slide ${index + 1}`}
              >
                {slide.type === "image" ? (
                  <img
                    src={slide.url}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <video
                    src={slide.url}
                    muted
                    className="h-full w-full object-cover"
                  />
                )}
              </button>
            ))}
          </div>
        )}

        {activeSlide && (
          <div className="w-full max-w-[380px]">
            <label className="mb-2 block text-sm font-medium text-white/80">
              Add text to this slide
            </label>

            <textarea
              value={activeSlide.text}
              onChange={(event) =>
                updateActiveText(event.target.value)
              }
              placeholder="Write something..."
              rows={2}
              maxLength={200}
              className="w-full resize-none rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/35 focus:border-violet-400"
            />

            <p className="mt-1 text-right text-xs text-white/40">
              {activeSlide.text.length}/200
            </p>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
          multiple
          onChange={handleFileSelect}
          className="hidden"
        />

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={publishing || slides.length >= MAX_SLIDES}
          className="w-full max-w-[380px] rounded-xl border border-dashed border-white/20 bg-white/5 px-4 py-3 text-sm text-white/80 transition hover:border-violet-400 hover:bg-violet-500/10 disabled:cursor-not-allowed disabled:opacity-40"
        >
          + Add Photos or Videos
        </button>

        <p className="max-w-[380px] text-center text-xs text-white/40">
          JPG, PNG, WEBP up to 10 MB · MP4 and WEBM up to 100 MB · Maximum 10 slides
        </p>
      </main>

      <footer className="border-t border-white/10 bg-[#101019] px-4 py-4 sm:px-8">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-1">
            <label
              htmlFor="story-audience"
              className="text-xs font-medium text-white/50"
            >
              Story audience
            </label>

            <select
              id="story-audience"
              value={audience}
              onChange={(event) =>
                setAudience(event.target.value as StoryAudience)
              }
              disabled={publishing}
              className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white outline-none focus:border-violet-400"
            >
              <option value="everyone" className="bg-slate-900">
                Everyone
              </option>

              <option value="followers" className="bg-slate-900">
                Followers
              </option>

              <option value="close-friends" className="bg-slate-900">
                Close Friends
              </option>
            </select>
          </div>

          <button
            type="button"
            onClick={handlePublish}
            disabled={publishing || slides.length === 0}
            className="rounded-xl bg-violet-600 px-8 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-950/30 transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {publishing ? "Publishing..." : "Share Story"}
          </button>
        </div>

        {error && (
          <p className="mx-auto mt-3 max-w-3xl whitespace-pre-line text-sm text-red-400">
            {error}
          </p>
        )}
      </footer>
    </div>
  );
}

export default StoryCreator;

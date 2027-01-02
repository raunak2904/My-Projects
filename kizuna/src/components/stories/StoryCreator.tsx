
import { useEffect, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { useNavigate } from "react-router-dom";
import type { StoryAudience, StorySlide } from "../../types/story";
import { createStory } from "../../services/storyService";
import {
  saveMediaFile,
  deleteMediaFile,
} from "../../services/mediaStorage";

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
const SETTINGS_KEY = "kizunaStorySettings";

const IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const VIDEO_TYPES = new Set([
  "video/mp4",
  "video/webm",
]);

function getStoryPreferences(username: string): {
  audience: StoryAudience;
  hiddenFrom: string[];
} {
  try {
    const settings = JSON.parse(
      localStorage.getItem(SETTINGS_KEY) || "{}"
    ) as Record<string, StoryPreferences>;

    const preferences = settings[username] || {};
    const savedAudience = preferences.storyAudience;

    const audience: StoryAudience =
      savedAudience === "followers"
        ? "followers"
        : savedAudience === "close_friends" ||
            savedAudience === "close-friends"
          ? "close-friends"
          : "everyone";

    const hiddenFrom = Array.isArray(preferences.hiddenFrom)
      ? preferences.hiddenFrom
          .filter((name): name is string => typeof name === "string")
          .map((name) => name.trim().toLowerCase())
          .filter(Boolean)
      : [];

    return { audience, hiddenFrom };
  } catch {
    return { audience: "everyone", hiddenFrom: [] };
  }
}

function getCurrentUser(): SessionUser | null {
  try {
    const storedUser = sessionStorage.getItem("kizunaUser");
    return storedUser ? (JSON.parse(storedUser) as SessionUser) : null;
  } catch {
    return null;
  }
}

function StoryCreator({ onClose, onPublished }: StoryCreatorProps) {
  const navigate = useNavigate();

  const [slides, setSlides] = useState<SelectedSlide[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);

  const [audience, setAudience] = useState<StoryAudience>(() => {
    const username = getCurrentUser()?.username?.trim().toLowerCase();

    return username
      ? getStoryPreferences(username).audience
      : "everyone";
  });

  const [error, setError] = useState("");
  const [publishing, setPublishing] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const slidesRef = useRef<SelectedSlide[]>([]);
  const publishingRef = useRef(false);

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

  function openStorySettings() {
    if (publishing) return;

    onClose();
    navigate("/settings/story");
  }

  function handleFileSelect(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files || []);
    const accepted: SelectedSlide[] = [];
    const errors: string[] = [];

    let remaining = Math.max(0, MAX_SLIDES - slides.length);

    for (const file of files) {
      if (remaining <= 0) {
        errors.push("A story can contain a maximum of 10 slides.");
        break;
      }

      const isImage = IMAGE_TYPES.has(file.type);
      const isVideo = VIDEO_TYPES.has(file.type);

      if (!isImage && !isVideo) {
        errors.push(
          `${file.name}: Only JPG, PNG, WEBP, MP4 and WEBM are supported.`
        );
        continue;
      }

      if (isImage && file.size > MAX_IMAGE_SIZE) {
        errors.push(`${file.name}: Image size cannot exceed 10 MB.`);
        continue;
      }

      if (isVideo && file.size > MAX_VIDEO_SIZE) {
        errors.push(`${file.name}: Video size cannot exceed 100 MB.`);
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

    if (accepted.length) {
      setSlides((previous) => [...previous, ...accepted]);
      setActiveIndex((previous) =>
        slides.length === 0 ? 0 : previous
      );
    }

    setError(errors.join("\n"));
    event.target.value = "";
  }

  function updateActiveText(text: string) {
    setSlides((previous) =>
      previous.map((slide, index) =>
        index === activeIndex ? { ...slide, text } : slide
      )
    );
  }

  function removeSlide(id: string) {
    const removed = slides.find((slide) => slide.id === id);

    if (!removed || publishing) return;

    URL.revokeObjectURL(removed.url);

    const remaining = slides.filter((slide) => slide.id !== id);

    setSlides(remaining);
    setActiveIndex((index) =>
      Math.min(index, Math.max(remaining.length - 1, 0))
    );
    setError("");
  }

  async function handlePublish() {
    if (publishingRef.current) return;

    if (!slides.length) {
      setError("Add at least one photo or video first.");
      return;
    }

    publishingRef.current = true;
    setPublishing(true);
    setError("");

    const savedMediaIds: string[] = [];

    try {
      const user = getCurrentUser();
      const username = user?.username?.trim().toLowerCase();

      if (!username) {
        throw new Error("Please log in before publishing a story.");
      }

      const preferences = getStoryPreferences(username);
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
          fullName: user?.fullName?.trim() || username,
          ...(user?.profileImage
            ? { profileImage: user.profileImage }
            : {}),
        },
        slides: storySlides,
        audience,
        hiddenFrom: preferences.hiddenFrom,
      });

      onPublished?.();
      onClose();
    } catch (publishError) {
      await Promise.all(
        savedMediaIds.map((id) =>
          deleteMediaFile(id).catch((cleanupError) => {
            console.error("Story media cleanup failed:", cleanupError);
          })
        )
      );

      setError(
        publishError instanceof Error
          ? publishError.message
          : "Unable to publish your story. Please try again."
      );
    } finally {
      publishingRef.current = false;
      setPublishing(false);
    }
  }

  return (
    <div className="kizuna-story-creator">
      <header className="ksc-header">
        <button
          type="button"
          onClick={onClose}
          disabled={publishing}
          className="ksc-close"
        >
          <span aria-hidden="true">×</span>
          <span className="ksc-close-label">Close</span>
        </button>

        <h2>Create Story</h2>

        <div className="ksc-header-actions">
          <span className="ksc-count">
            {slides.length}/{MAX_SLIDES}
          </span>

          <button
            type="button"
            onClick={openStorySettings}
            disabled={publishing}
            className="ksc-settings"
            aria-label="Story settings"
            title="Story settings"
          >
            <span aria-hidden="true">⚙</span>
            <span className="ksc-settings-label">Settings</span>
          </button>
        </div>
      </header>

      <main className="ksc-main">
        <section className="ksc-editor">
          <div className="ksc-preview">
            {activeSlide ? (
              <>
                {activeSlide.type === "image" ? (
                  <img
                    src={activeSlide.url}
                    alt={activeSlide.file.name}
                    className="ksc-preview-media"
                  />
                ) : (
                  <video
                    key={activeSlide.id}
                    src={activeSlide.url}
                    controls
                    playsInline
                    className="ksc-preview-media"
                  />
                )}

                {activeSlide.text && (
                  <div className="ksc-preview-text">
                    <span>{activeSlide.text}</span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => removeSlide(activeSlide.id)}
                  disabled={publishing}
                  className="ksc-remove"
                  aria-label="Remove current slide"
                >
                  Remove ×
                </button>

                <span className="ksc-filename">
                  {activeSlide.file.name}
                </span>
              </>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="ksc-empty"
              >
                <span className="ksc-add-icon">+</span>
                <strong>Add your first slide</strong>
                <span>
                  Choose photos or videos from your device.
                </span>
              </button>
            )}
          </div>

          {slides.length > 1 && (
            <div className="ksc-thumbnails" aria-label="Story slides">
              {slides.map((slide, index) => (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => setActiveIndex(index)}
                  disabled={publishing}
                  className={`ksc-thumbnail ${
                    index === activeIndex ? "active" : ""
                  }`}
                  aria-label={`Select slide ${index + 1}`}
                  aria-pressed={index === activeIndex}
                >
                  {slide.type === "image" ? (
                    <img src={slide.url} alt="" />
                  ) : (
                    <video src={slide.url} muted playsInline />
                  )}
                  <span>{index + 1}</span>
                </button>
              ))}
            </div>
          )}

          {activeSlide && (
            <div className="ksc-text-editor">
              <div className="ksc-field-heading">
                <label htmlFor="story-slide-text">
                  Add text to this slide
                </label>
                <span>{activeSlide.text.length}/200</span>
              </div>

              <textarea
                id="story-slide-text"
                value={activeSlide.text}
                onChange={(event) => updateActiveText(event.target.value)}
                placeholder="Write something..."
                rows={2}
                maxLength={200}
                disabled={publishing}
              />
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
            multiple
            onChange={handleFileSelect}
            className="ksc-hidden-input"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={publishing || slides.length >= MAX_SLIDES}
            className="ksc-add-button"
          >
            <span aria-hidden="true">+</span>
            Add Photos or Videos
          </button>

          <p className="ksc-guidance">
            JPG, PNG, WEBP up to 10 MB · MP4 and WEBM up to 100 MB ·
            Maximum 10 slides
          </p>
        </section>
      </main>

      <footer className="ksc-footer">
        <div className="ksc-footer-inner">
          <div className="ksc-audience">
            <label htmlFor="story-audience">Story audience</label>
            <select
              id="story-audience"
              value={audience}
              onChange={(event) =>
                setAudience(event.target.value as StoryAudience)
              }
              disabled={publishing}
            >
              <option value="everyone">Everyone</option>
              <option value="followers">Followers</option>
              <option value="close-friends">Close Friends</option>
            </select>
          </div>

          <button
            type="button"
            onClick={handlePublish}
            disabled={publishing || slides.length === 0}
            className="ksc-publish"
          >
            {publishing ? (
              <>
                <span className="ksc-spinner" />
                Publishing...
              </>
            ) : (
              "Share Story"
            )}
          </button>
        </div>

        {error && (
          <p className="ksc-error" role="alert">
            {error}
          </p>
        )}
      </footer>

      <style>{`
        .kizuna-story-creator {
          --ksc-bg: #070B14;
          --ksc-surface: #101827;
          --ksc-card: #111D2D;
          --ksc-cyan: #35D8F2;
          --ksc-cyan-soft: rgba(53,216,242,.12);
          --ksc-border: rgba(53,216,242,.16);
          --ksc-text: #F4F8FC;
          --ksc-muted: #9BAABA;

          position: fixed;
          inset: 0;
          z-index: 100;
          display: flex;
          flex-direction: column;
          overflow: hidden;
          color: var(--ksc-text);
          background: var(--ksc-bg);
          font-family: inherit;
        }

        .kizuna-story-creator *,
        .kizuna-story-creator *::before,
        .kizuna-story-creator *::after {
          box-sizing: border-box;
        }

        .ksc-header {
          min-height: 66px;
          display: grid;
          grid-template-columns: 1fr auto 1fr;
          align-items: center;
          gap: 12px;
          padding: 11px 22px;
          border-bottom: 1px solid var(--ksc-border);
          background: var(--ksc-surface);
        }

        .ksc-header h2 {
          margin: 0;
          font-size: 17px;
          font-weight: 700;
          letter-spacing: -.02em;
        }

        .ksc-close {
          justify-self: start;
          display: inline-flex;
          align-items: center;
          gap: 7px;
          min-height: 40px;
          padding: 8px 12px;
          border: 1px solid var(--ksc-border);
          border-radius: 12px;
          color: var(--ksc-muted);
          background: var(--ksc-card);
          font-size: 13px;
          cursor: pointer;
        }

        .ksc-close > span:first-child {
          font-size: 20px;
          line-height: 1;
        }

        .ksc-header-actions {
          justify-self: end;
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .ksc-count {
          color: var(--ksc-cyan);
          font-size: 13px;
          font-weight: 700;
          font-variant-numeric: tabular-nums;
        }

        .ksc-settings {
          min-height: 38px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          padding: 7px 11px;
          border: 1px solid var(--ksc-border);
          border-radius: 11px;
          color: var(--ksc-cyan);
          background: var(--ksc-cyan-soft);
          font-size: 12px;
          font-weight: 650;
          cursor: pointer;
          transition: background 160ms ease, border-color 160ms ease;
        }

        .ksc-settings:hover:not(:disabled) {
          border-color: rgba(53,216,242,.4);
          background: rgba(53,216,242,.18);
        }

        .ksc-settings > span:first-child {
          font-size: 16px;
          line-height: 1;
        }

        .ksc-main {
          min-height: 0;
          flex: 1;
          overflow-y: auto;
          overscroll-behavior: contain;
          padding: 22px 18px;
        }

        .ksc-editor {
          width: 100%;
          max-width: 440px;
          margin: 0 auto;
          display: flex;
          flex-direction: column;
          gap: 15px;
        }

        .ksc-preview {
          position: relative;
          width: 100%;
          aspect-ratio: 9 / 16;
          max-height: min(65vh, 650px);
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          border: 1px solid var(--ksc-border);
          border-radius: 22px;
          background: #03070E;
          box-shadow: 0 16px 42px rgba(0,0,0,.3);
        }

        .ksc-preview-media {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          object-fit: contain;
        }

        .ksc-preview-text {
          position: absolute;
          inset: 0 16px;
          display: flex;
          align-items: center;
          justify-content: center;
          pointer-events: none;
          text-align: center;
        }

        .ksc-preview-text span {
          max-width: 100%;
          padding: 12px 16px;
          border-radius: 14px;
          color: white;
          background: rgba(0,0,0,.55);
          font-size: 23px;
          font-weight: 750;
          overflow-wrap: anywhere;
          white-space: pre-wrap;
          text-shadow: 0 2px 12px #000;
        }

        .ksc-remove {
          position: absolute;
          top: 12px;
          right: 12px;
          min-height: 38px;
          padding: 8px 12px;
          border: 1px solid rgba(255,255,255,.16);
          border-radius: 12px;
          color: white;
          background: rgba(12,17,24,.8);
          font-size: 12px;
          backdrop-filter: blur(12px);
          cursor: pointer;
        }

        .ksc-remove:hover {
          background: #9D454F;
        }

        .ksc-filename {
          position: absolute;
          bottom: 12px;
          left: 12px;
          max-width: 75%;
          overflow: hidden;
          padding: 7px 10px;
          border: 1px solid rgba(255,255,255,.1);
          border-radius: 9px;
          color: white;
          background: rgba(12,17,24,.78);
          font-size: 11px;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .ksc-empty {
          width: 100%;
          height: 100%;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 13px;
          padding: 28px;
          border: 0;
          color: var(--ksc-text);
          background: transparent;
          text-align: center;
          cursor: pointer;
        }

        .ksc-add-icon {
          width: 68px;
          height: 68px;
          display: grid;
          place-items: center;
          border: 1px solid rgba(53,216,242,.3);
          border-radius: 22px;
          color: var(--ksc-cyan);
          background: var(--ksc-cyan-soft);
          font-size: 36px;
          box-shadow: 0 0 24px rgba(53,216,242,.08);
        }

        .ksc-empty strong {
          font-size: 17px;
        }

        .ksc-empty > span:last-child {
          color: var(--ksc-muted);
          font-size: 13px;
          line-height: 1.5;
        }

        .ksc-thumbnails {
          display: flex;
          gap: 10px;
          overflow-x: auto;
          padding: 3px 2px 9px;
          scrollbar-width: thin;
          scrollbar-color: var(--ksc-cyan) transparent;
        }

        .ksc-thumbnail {
          position: relative;
          width: 58px;
          height: 76px;
          flex: 0 0 auto;
          overflow: hidden;
          padding: 0;
          border: 2px solid rgba(255,255,255,.12);
          border-radius: 11px;
          background: var(--ksc-card);
          cursor: pointer;
        }

        .ksc-thumbnail.active {
          border-color: var(--ksc-cyan);
          box-shadow: 0 0 0 2px rgba(53,216,242,.13);
        }

        .ksc-thumbnail img,
        .ksc-thumbnail video {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .ksc-thumbnail > span {
          position: absolute;
          right: 4px;
          bottom: 4px;
          min-width: 19px;
          padding: 2px 4px;
          border-radius: 6px;
          color: white;
          background: rgba(0,0,0,.72);
          font-size: 10px;
          text-align: center;
        }

        .ksc-text-editor {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .ksc-field-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          color: var(--ksc-text);
          font-size: 13px;
          font-weight: 600;
        }

        .ksc-field-heading span {
          color: var(--ksc-muted);
          font-size: 11px;
          font-weight: 400;
          font-variant-numeric: tabular-nums;
        }

        .ksc-text-editor textarea {
          width: 100%;
          min-height: 76px;
          resize: vertical;
          padding: 12px 14px;
          border: 1px solid var(--ksc-border);
          border-radius: 13px;
          outline: none;
          color: var(--ksc-text);
          background: var(--ksc-card);
          font: inherit;
          font-size: 14px;
        }

        .ksc-text-editor textarea::placeholder {
          color: var(--ksc-muted);
          opacity: .75;
        }

        .ksc-text-editor textarea:focus,
        .ksc-audience select:focus {
          border-color: var(--ksc-cyan);
          box-shadow: 0 0 0 3px rgba(53,216,242,.08);
        }

        .ksc-add-button {
          min-height: 46px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          padding: 11px 16px;
          border: 1px dashed rgba(53,216,242,.55);
          border-radius: 13px;
          color: var(--ksc-cyan);
          background: var(--ksc-cyan-soft);
          font-size: 13px;
          font-weight: 650;
          cursor: pointer;
        }

        .ksc-add-button:hover:not(:disabled) {
          background: rgba(53,216,242,.19);
        }

        .ksc-add-button > span {
          font-size: 20px;
          line-height: 1;
        }

        .ksc-guidance {
          margin: -5px 0 0;
          color: var(--ksc-muted);
          font-size: 11px;
          line-height: 1.6;
          text-align: center;
        }

        .ksc-hidden-input {
          display: none;
        }

        .ksc-footer {
          flex-shrink: 0;
          padding: 14px 22px calc(14px + env(safe-area-inset-bottom));
          border-top: 1px solid var(--ksc-border);
          background: var(--ksc-surface);
        }

        .ksc-footer-inner {
          width: 100%;
          max-width: 900px;
          margin: 0 auto;
          display: flex;
          align-items: end;
          justify-content: space-between;
          gap: 18px;
        }

        .ksc-audience {
          min-width: 170px;
          display: flex;
          flex-direction: column;
          gap: 7px;
        }

        .ksc-audience label {
          color: var(--ksc-muted);
          font-size: 11px;
          font-weight: 600;
        }

        .ksc-audience select {
          min-height: 43px;
          padding: 9px 32px 9px 12px;
          border: 1px solid var(--ksc-border);
          border-radius: 11px;
          outline: none;
          color: var(--ksc-text);
          background: var(--ksc-card);
          font: inherit;
          font-size: 13px;
          color-scheme: dark;
        }

        .ksc-publish {
          min-width: 165px;
          min-height: 46px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          padding: 11px 22px;
          border: 1px solid rgba(53,216,242,.3);
          border-radius: 13px;
          color: #03151B;
          background: var(--ksc-cyan);
          font-size: 13px;
          font-weight: 750;
          box-shadow: 0 6px 20px rgba(53,216,242,.16);
          transition: transform 160ms ease, opacity 160ms ease;
          cursor: pointer;
        }

        .ksc-publish:hover:not(:disabled) {
          transform: translateY(-1px);
          box-shadow: 0 8px 24px rgba(53,216,242,.24);
        }

        .ksc-publish:disabled,
        .ksc-close:disabled,
        .ksc-settings:disabled,
        .ksc-remove:disabled,
        .ksc-add-button:disabled {
          cursor: not-allowed;
          opacity: .45;
        }

        .ksc-spinner {
          width: 15px;
          height: 15px;
          border: 2px solid rgba(3,21,27,.25);
          border-top-color: #03151B;
          border-radius: 50%;
          animation: ksc-spin 700ms linear infinite;
        }

        .ksc-error {
          width: 100%;
          max-width: 900px;
          margin: 11px auto 0;
          color: #F0A5A5;
          font-size: 12px;
          line-height: 1.6;
          white-space: pre-line;
        }

        .kizuna-story-creator button:focus-visible,
        .kizuna-story-creator select:focus-visible,
        .kizuna-story-creator textarea:focus-visible {
          outline: 2px solid var(--ksc-cyan);
          outline-offset: 3px;
        }

        @keyframes ksc-spin {
          to {
            transform: rotate(360deg);
          }
        }

        /* Mobile layout */
        @media (max-width: 640px) {
          .ksc-header {
            min-height: 58px;
            grid-template-columns: auto 1fr auto;
            gap: 8px;
            padding: 8px 12px;
          }

          .ksc-header h2 {
            font-size: 15px;
            text-align: center;
            white-space: nowrap;
          }

          .ksc-close {
            min-height: 37px;
            gap: 4px;
            padding: 6px 9px;
            font-size: 12px;
          }

          .ksc-close > span:first-child {
            font-size: 18px;
          }

          .ksc-header-actions {
            gap: 8px;
          }

          .ksc-count {
            font-size: 11px;
          }

          .ksc-settings {
            width: 37px;
            min-height: 37px;
            padding: 0;
            border-radius: 11px;
          }

          .ksc-settings > span:first-child {
            font-size: 17px;
          }

          .ksc-settings-label {
            display: none;
          }

          .ksc-main {
            padding: 14px 13px 18px;
          }

          .ksc-editor {
            max-width: 390px;
            gap: 13px;
          }

          .ksc-preview {
            width: min(100%, 350px);
            max-height: min(54dvh, 510px);
            margin: 0 auto;
            border-radius: 19px;
          }

          .ksc-preview-text span {
            padding: 10px 13px;
            font-size: 20px;
          }

          .ksc-remove {
            top: 9px;
            right: 9px;
            min-height: 35px;
            padding: 7px 10px;
          }

          .ksc-filename {
            bottom: 9px;
            left: 9px;
            font-size: 10px;
          }

          .ksc-thumbnails {
            gap: 8px;
            padding: 2px 1px 7px;
            scrollbar-width: none;
            -webkit-overflow-scrolling: touch;
          }

          .ksc-thumbnails::-webkit-scrollbar {
            display: none;
          }

          .ksc-thumbnail {
            width: 53px;
            height: 70px;
            border-radius: 10px;
          }

          .ksc-text-editor {
            gap: 7px;
          }

          .ksc-text-editor textarea {
            min-height: 68px;
            padding: 11px 12px;
            font-size: 14px;
          }

          .ksc-add-button {
            min-height: 44px;
            border-radius: 12px;
          }

          .ksc-guidance {
            max-width: 320px;
            margin: -4px auto 0;
            font-size: 10px;
          }

          .ksc-footer {
            padding: 10px 13px calc(10px + env(safe-area-inset-bottom));
          }

          .ksc-footer-inner {
            align-items: end;
            flex-direction: row;
            gap: 10px;
          }

          .ksc-audience {
            min-width: 0;
            flex: 1;
            gap: 5px;
          }

          .ksc-audience label {
            font-size: 10px;
          }

          .ksc-audience select {
            width: 100%;
            min-height: 44px;
            padding: 8px 25px 8px 9px;
            font-size: 12px;
          }

          .ksc-publish {
            min-width: 0;
            min-height: 44px;
            flex: 1;
            padding: 10px 12px;
            border-radius: 11px;
            font-size: 12px;
          }

          .ksc-error {
            margin-top: 8px;
            font-size: 11px;
          }
        }

        @media (max-width: 380px) {
          .ksc-header {
            gap: 5px;
            padding-inline: 9px;
          }

          .ksc-header h2 {
            font-size: 14px;
          }

          .ksc-close {
            padding-inline: 7px;
          }

          .ksc-close-label {
            display: none;
          }

          .ksc-header-actions {
            gap: 6px;
          }

          .ksc-main {
            padding-inline: 10px;
          }

          .ksc-preview {
            max-height: min(50dvh, 440px);
            border-radius: 16px;
          }

          .ksc-footer {
            padding-inline: 10px;
          }

          .ksc-footer-inner {
            gap: 8px;
          }

          .ksc-publish {
            padding-inline: 8px;
          }
        }

        @media (max-height: 700px) and (max-width: 640px) {
          .ksc-main {
            padding-top: 9px;
            padding-bottom: 12px;
          }

          .ksc-editor {
            gap: 10px;
          }

          .ksc-preview {
            max-height: 43dvh;
          }

          .ksc-footer {
            padding-top: 8px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .kizuna-story-creator *,
          .kizuna-story-creator *::before,
          .kizuna-story-creator *::after {
            scroll-behavior: auto !important;
            animation-duration: .01ms !important;
            transition-duration: .01ms !important;
          }
        }
      `}</style>
    </div>
  );
}

export default StoryCreator;

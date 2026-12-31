
import { useEffect, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import type { PostMedia } from "../types/post";
import { getMediaUrl } from "../services/mediaStorage";

type MediaUploaderProps = {
  existingMedia?: PostMedia[];
  onMediaChange: (media: PostMedia[], files: File[]) => void;
};

type SelectedMedia = {
  id: string;
  type: "image" | "video";
  name: string;
  url: string;
  file: File;
};

const EMPTY_MEDIA: PostMedia[] = [];

const MAX_IMAGES = 10;
const MAX_VIDEOS = 2;

const MAX_IMAGE_SIZE = 10 * 1024 * 1024;
const MAX_VIDEO_SIZE = 100 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

const ALLOWED_VIDEO_TYPES = [
  "video/mp4",
  "video/webm",
];

function MediaUploader({
  existingMedia: existingMediaProp,
  onMediaChange,
}: MediaUploaderProps) {
  const existingMedia = existingMediaProp ?? EMPTY_MEDIA;

  const [newMedia, setNewMedia] = useState<SelectedMedia[]>([]);
  const [removedMediaIds, setRemovedMediaIds] = useState<string[]>([]);
  const [error, setError] = useState("");

  const [resolvedUrls, setResolvedUrls] = useState<
    Record<string, string>
  >({});

  const [loadingMedia, setLoadingMedia] = useState(true);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewUrlsRef = useRef<Map<string, string>>(new Map());

  const existingMediaRef = useRef(existingMedia);
  const onMediaChangeRef = useRef(onMediaChange);

  existingMediaRef.current = existingMedia;
  onMediaChangeRef.current = onMediaChange;

  const existingMediaKey = JSON.stringify(
    existingMedia.map((item) => ({
      id: item.id,
      type: item.type,
      name: item.name,
      url: item.url,
    }))
  );

  const visibleExistingMedia = existingMedia.filter(
    (item) => !removedMediaIds.includes(item.id)
  );

  const imageCount =
    visibleExistingMedia.filter((item) => item.type === "image").length +
    newMedia.filter((item) => item.type === "image").length;

  const videoCount =
    visibleExistingMedia.filter((item) => item.type === "video").length +
    newMedia.filter((item) => item.type === "video").length;

  const visibleMediaCount = imageCount + videoCount;

  // Load existing IndexedDB media previews.
  useEffect(() => {
    let cancelled = false;

    const mediaItems = existingMediaRef.current;

    async function loadExistingMedia() {
      setLoadingMedia(true);

      const urls: Record<string, string> = {};
      const createdUrls: string[] = [];

      try {
        for (const item of mediaItems) {
          if (item.url.startsWith("indexeddb:")) {
            const mediaId = item.url.replace("indexeddb:", "");
            const url = await getMediaUrl(mediaId);

            if (url) {
              if (cancelled) {
                URL.revokeObjectURL(url);
                return;
              }

              urls[item.id] = url;
              createdUrls.push(url);
            }
          } else {
            urls[item.id] = item.url;
          }
        }

        if (cancelled) {
          createdUrls.forEach((url) => URL.revokeObjectURL(url));
          return;
        }

        setResolvedUrls(urls);

        createdUrls.forEach((url) => {
          const mediaItem = mediaItems.find(
            (item) =>
              item.url.startsWith("indexeddb:") &&
              urls[item.id] === url
          );

          if (mediaItem) {
            previewUrlsRef.current.set(mediaItem.id, url);
          }
        });
      } catch (loadError) {
        console.error("Unable to load existing media:", loadError);
        setError("Some existing media could not be loaded.");
      } finally {
        if (!cancelled) {
          setLoadingMedia(false);
        }
      }
    }

    loadExistingMedia();

    return () => {
      cancelled = true;

      mediaItems.forEach((item) => {
        const url = previewUrlsRef.current.get(item.id);

        if (url) {
          URL.revokeObjectURL(url);
          previewUrlsRef.current.delete(item.id);
        }
      });
    };
  }, [existingMediaKey]);

  // Synchronize updated media with the parent.
  useEffect(() => {
    const currentExistingMedia = existingMediaRef.current;

    const updatedMedia: PostMedia[] = [
      ...currentExistingMedia.filter(
        (item) => !removedMediaIds.includes(item.id)
      ),
      ...newMedia.map((item) => ({
        id: item.id,
        type: item.type,
        name: item.name,
        url: item.url,
      })),
    ];

    const selectedFiles = newMedia.map((item) => item.file);

    onMediaChangeRef.current(updatedMedia, selectedFiles);
  }, [newMedia, removedMediaIds, existingMediaKey]);

  // Clean up preview URLs on unmount.
  useEffect(() => {
    return () => {
      previewUrlsRef.current.forEach((url) => {
        URL.revokeObjectURL(url);
      });

      previewUrlsRef.current.clear();
    };
  }, []);

  function handleFileSelect(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);

    const acceptedFiles: SelectedMedia[] = [];
    const errors: string[] = [];

    let currentImages = imageCount;
    let currentVideos = videoCount;

    for (const file of files) {
      const isImage = ALLOWED_IMAGE_TYPES.includes(file.type);
      const isVideo = ALLOWED_VIDEO_TYPES.includes(file.type);

      if (!isImage && !isVideo) {
        errors.push(
          `${file.name}: Only JPG, PNG, WEBP, MP4 and WEBM files are allowed.`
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

      if (isImage && currentImages >= MAX_IMAGES) {
        errors.push("You can upload a maximum of 10 photos.");
        continue;
      }

      if (isVideo && currentVideos >= MAX_VIDEOS) {
        errors.push("You can upload a maximum of 2 videos.");
        continue;
      }

      if (isImage) currentImages++;
      if (isVideo) currentVideos++;

      const id = crypto.randomUUID();
      const url = URL.createObjectURL(file);

      previewUrlsRef.current.set(id, url);

      acceptedFiles.push({
        id,
        type: isImage ? "image" : "video",
        name: file.name,
        url,
        file,
      });
    }

    setNewMedia((previous) => [...previous, ...acceptedFiles]);
    setError(errors.join("\n"));

    event.target.value = "";
  }

  function removeExistingMedia(id: string) {
    setRemovedMediaIds((previous) =>
      previous.includes(id) ? previous : [...previous, id]
    );
  }

  function removeNewMedia(id: string) {
    const url = previewUrlsRef.current.get(id);

    if (url) {
      URL.revokeObjectURL(url);
      previewUrlsRef.current.delete(id);
    }

    setNewMedia((previous) =>
      previous.filter((item) => item.id !== id)
    );
  }

  function openFilePicker() {
    fileInputRef.current?.click();
  }

  return (
    <section className="kizuna-media-uploader">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h3
            className="text-sm font-semibold sm:text-base"
            style={{ color: "var(--text-primary)" }}
          >
            Photos & Videos
          </h3>

          <p
            className="mt-1 text-xs"
            style={{ color: "var(--text-secondary)" }}
          >
            Add photos or videos to your post.
          </p>
        </div>

        <div
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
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
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="3" y="4" width="18" height="16" rx="2" />
            <circle cx="8.5" cy="9" r="1.5" />
            <path d="m21 15-5-5L5 20" />
          </svg>
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
        multiple
        onChange={handleFileSelect}
        className="sr-only"
        aria-label="Select photos or videos"
      />

      {visibleMediaCount > 0 && (
        <div className="mb-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3">
          {/* Existing Media */}
          {visibleExistingMedia.map((item) => {
            const mediaUrl = resolvedUrls[item.id];

            return (
              <div
                key={item.id}
                className="kizuna-media-card group relative aspect-square overflow-hidden rounded-xl border"
                style={{
                  borderColor: "var(--border)",
                  backgroundColor: "var(--bg-secondary)",
                }}
              >
                {mediaUrl ? (
                  item.type === "image" ? (
                    <img
                      src={mediaUrl}
                      alt={item.name}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <video
                      src={mediaUrl}
                      controls
                      playsInline
                      preload="metadata"
                      className="h-full w-full object-cover"
                    />
                  )
                ) : (
                  <div
                    className="flex h-full flex-col items-center justify-center gap-2 p-3 text-center"
                    style={{ color: "var(--text-muted)" }}
                  >
                    {loadingMedia ? (
                      <span className="h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent" />
                    ) : (
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        className="h-7 w-7"
                        stroke="currentColor"
                        strokeWidth="1.6"
                      >
                        <rect x="3" y="4" width="18" height="16" rx="2" />
                        <path d="M8 10h8m-8 4h5" />
                      </svg>
                    )}

                    <span className="text-xs">
                      {loadingMedia ? "Loading media..." : "Media unavailable"}
                    </span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => removeExistingMedia(item.id)}
                  className="kizuna-media-remove absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full text-white shadow-lg transition hover:scale-105"
                  style={{ backgroundColor: "rgba(20,25,31,0.78)" }}
                  aria-label={`Remove ${item.name}`}
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    className="h-4 w-4"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="m7 7 10 10M17 7 7 17" />
                  </svg>
                </button>

                {item.type === "video" && (
                  <span className="absolute bottom-2 left-2 rounded-md bg-black/65 px-2 py-1 text-[10px] font-semibold text-white">
                    VIDEO
                  </span>
                )}
              </div>
            );
          })}

          {/* Newly Selected Media */}
          {newMedia.map((item) => (
            <div
              key={item.id}
              className="kizuna-media-card group relative aspect-square overflow-hidden rounded-xl border"
              style={{
                borderColor: "var(--accent)",
                backgroundColor: "var(--bg-secondary)",
              }}
            >
              {item.type === "image" ? (
                <img
                  src={item.url}
                  alt={item.name}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              ) : (
                <video
                  src={item.url}
                  controls
                  playsInline
                  preload="metadata"
                  className="h-full w-full object-cover"
                />
              )}

              <button
                type="button"
                onClick={() => removeNewMedia(item.id)}
                className="kizuna-media-remove absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full text-white shadow-lg transition hover:scale-105"
                style={{ backgroundColor: "rgba(20,25,31,0.78)" }}
                aria-label={`Remove ${item.name}`}
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  className="h-4 w-4"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="m7 7 10 10M17 7 7 17" />
                </svg>
              </button>

              <span
                className="absolute bottom-2 left-2 rounded-md px-2 py-1 text-[10px] font-bold"
                style={{
                  backgroundColor: "var(--accent)",
                  color: "#071514",
                }}
              >
                NEW
              </span>

              {item.type === "video" && (
                <span className="absolute bottom-2 right-2 rounded-md bg-black/65 px-2 py-1 text-[10px] font-semibold text-white">
                  VIDEO
                </span>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Upload Area */}
      <button
        type="button"
        onClick={openFilePicker}
        className="kizuna-media-upload flex min-h-28 w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed px-4 py-5 text-center transition sm:min-h-32"
        style={{
          borderColor: "var(--accent)",
          backgroundColor: "rgba(120,170,163,0.055)",
          color: "var(--text-secondary)",
        }}
      >
        <span
          className="flex h-10 w-10 items-center justify-center rounded-xl"
          style={{
            backgroundColor: "rgba(120,170,163,0.15)",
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
          >
            <path d="M12 16V4m-4 4 4-4 4 4" />
            <path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
          </svg>
        </span>

        <span
          className="text-sm font-semibold"
          style={{ color: "var(--text-primary)" }}
        >
          Add Photos or Videos
        </span>

        <span className="text-xs" style={{ color: "var(--text-muted)" }}>
          Tap to browse your device
        </span>
      </button>

      {/* Media Counters */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span
          className="rounded-lg px-3 py-1.5 text-xs font-medium"
          style={{
            backgroundColor: "var(--bg-secondary)",
            color: "var(--text-secondary)",
          }}
        >
          Photos: <strong style={{ color: "var(--text-primary)" }}>{imageCount}/{MAX_IMAGES}</strong>
        </span>

        <span
          className="rounded-lg px-3 py-1.5 text-xs font-medium"
          style={{
            backgroundColor: "var(--bg-secondary)",
            color: "var(--text-secondary)",
          }}
        >
          Videos: <strong style={{ color: "var(--text-primary)" }}>{videoCount}/{MAX_VIDEOS}</strong>
        </span>
      </div>

      <p
        className="mt-2 text-[11px] leading-relaxed sm:text-xs"
        style={{ color: "var(--text-muted)" }}
      >
        JPG, PNG, WEBP up to 10 MB each. MP4 and WEBM videos up to 100 MB each.
      </p>

      {error && (
        <div
          role="alert"
          className="mt-3 rounded-xl border border-red-500/25 bg-red-500/10 p-3 text-xs leading-relaxed text-red-400"
        >
          <div className="mb-1 flex items-center gap-2 font-semibold">
            <span aria-hidden="true">!</span>
            Upload notice
          </div>
          <p className="whitespace-pre-line">{error}</p>
        </div>
      )}

      {visibleMediaCount === 0 && !error && (
        <p
          className="mt-3 text-center text-xs"
          style={{ color: "var(--text-muted)" }}
        >
          No photos or videos selected yet.
        </p>
      )}

      <style>{`
        .kizuna-media-upload:hover {
          background-color: rgba(120,170,163,0.10) !important;
        }

        .kizuna-media-upload:focus-visible,
        .kizuna-media-remove:focus-visible {
          outline: 2px solid var(--accent);
          outline-offset: 3px;
        }

        @media (hover: hover) and (pointer: fine) {
          .kizuna-media-card .kizuna-media-remove {
            opacity: 0.82;
          }

          .kizuna-media-card:hover .kizuna-media-remove {
            opacity: 1;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .kizuna-media-uploader *,
          .kizuna-media-uploader *::before,
          .kizuna-media-uploader *::after {
            animation-duration: 0.01ms !important;
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>
    </section>
  );
}

export default MediaUploader;

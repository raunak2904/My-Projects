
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

  const visibleMediaCount =
    visibleExistingMedia.length + newMedia.length;

  const imageCount =
    visibleExistingMedia.filter((item) => item.type === "image").length +
    newMedia.filter((item) => item.type === "image").length;

  const videoCount =
    visibleExistingMedia.filter((item) => item.type === "video").length +
    newMedia.filter((item) => item.type === "video").length;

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
    <div className="mt-4">
      <h3
        className="mb-3 font-medium"
        style={{ color: "var(--text-primary)" }}
      >
        Photos & Videos
      </h3>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
        multiple
        onChange={handleFileSelect}
        className="hidden"
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {/* Existing Media */}
        {visibleExistingMedia.map((item) => {
          const mediaUrl = resolvedUrls[item.id];

          return (
            <div
              key={item.id}
              className="relative overflow-hidden rounded-xl border"
              style={{ borderColor: "var(--border)" }}
            >
              {mediaUrl ? (
                item.type === "image" ? (
                  <img
                    src={mediaUrl}
                    alt={item.name}
                    className="h-36 w-full object-cover"
                  />
                ) : (
                  <video
                    src={mediaUrl}
                    controls
                    className="h-36 w-full object-cover"
                  />
                )
              ) : (
                <div
                  className="flex h-36 items-center justify-center text-xs"
                  style={{
                    backgroundColor: "var(--bg-secondary)",
                    color: "var(--text-muted)",
                  }}
                >
                  {loadingMedia ? "Loading media..." : "Media unavailable"}
                </div>
              )}

              <button
                type="button"
                onClick={() => removeExistingMedia(item.id)}
                className="absolute right-2 top-2 rounded-full bg-red-600 px-3 py-1 text-sm text-white hover:bg-red-500"
                aria-label={`Remove ${item.name}`}
              >
                ✕
              </button>
            </div>
          );
        })}

        {/* Newly Selected Media */}
        {newMedia.map((item) => (
          <div
            key={item.id}
            className="relative overflow-hidden rounded-xl border border-violet-500"
          >
            {item.type === "image" ? (
              <img
                src={item.url}
                alt={item.name}
                className="h-36 w-full object-cover"
              />
            ) : (
              <video
                src={item.url}
                controls
                className="h-36 w-full object-cover"
              />
            )}

            <button
              type="button"
              onClick={() => removeNewMedia(item.id)}
              className="absolute right-2 top-2 rounded-full bg-red-600 px-3 py-1 text-sm text-white hover:bg-red-500"
              aria-label={`Remove ${item.name}`}
            >
              ✕
            </button>

            <span className="absolute bottom-2 left-2 rounded bg-violet-600 px-2 py-1 text-xs text-white">
              New
            </span>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={openFilePicker}
        className="mt-4 w-full rounded-xl border border-dashed px-4 py-4 text-sm transition hover:border-violet-500"
        style={{
          borderColor: "var(--border)",
          color: "var(--text-secondary)",
          backgroundColor: "var(--bg-secondary)",
        }}
      >
        + Add Photos or Videos
      </button>

      <p
        className="mt-2 text-xs"
        style={{ color: "var(--text-muted)" }}
      >
        {imageCount}/{MAX_IMAGES} photos · {videoCount}/{MAX_VIDEOS} videos
      </p>

      <p
        className="mt-1 text-xs"
        style={{ color: "var(--text-muted)" }}
      >
        Photos: JPG, PNG, WEBP (10 MB each).
        Videos: MP4, WEBM (100 MB each).
      </p>

      {error && (
        <p className="mt-2 whitespace-pre-line text-sm text-red-500">
          {error}
        </p>
      )}

      {visibleMediaCount === 0 && (
        <p
          className="mt-3 text-center text-sm"
          style={{ color: "var(--text-muted)" }}
        >
          No photos or videos selected.
        </p>
      )}
    </div>
  );
}

export default MediaUploader;

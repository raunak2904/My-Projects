
import { useCallback, useState } from "react";
import type { Post, PostMedia } from "../types/post";
import MediaUploader from "./MediaUploader";
import CaptionEditor from "./CaptionEditor";

type PostEditorProps = {
  post: Post;
  onSave: (updatedPost: {
    content: string;
    media: PostMedia[];
    hashtags: string[];
    files: File[];
  }) => void;
  onCancel: () => void;
};

function PostEditor({
  post,
  onSave,
  onCancel,
}: PostEditorProps) {
  const [caption, setCaption] = useState(post.content);

  const [hashtags, setHashtags] = useState<string[]>(
    post.hashtags ?? []
  );

  const [media, setMedia] = useState<PostMedia[]>(
    post.media ?? []
  );

  const [files, setFiles] = useState<File[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  const handleMediaChange = useCallback(
    (updatedMedia: PostMedia[], selectedFiles: File[]) => {
      setMedia(updatedMedia);
      setFiles(selectedFiles);
    },
    []
  );

  function handleSave() {
    const cleanedCaption = caption.trim();

    if (!cleanedCaption && media.length === 0) {
      alert("Please add a caption, photo or video before saving.");
      return;
    }

    setIsSaving(true);

    try {
      onSave({
        content: cleanedCaption,
        media,
        hashtags,
        files,
      });
    } catch (error) {
      console.error("Failed to save post:", error);
      setIsSaving(false);
    }
  }

  return (
    <div className="kizuna-post-editor mt-4 rounded-2xl border p-4 sm:p-5">
      {/* Header */}
      <div className="mb-5 flex items-center gap-3">
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
          style={{
            backgroundColor: "rgba(120,170,163,0.14)",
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
            <path d="m14 5 5 5M4 20l4.5-1 11-11a2.12 2.12 0 0 0-3-3l-11 11L4 20Z" />
          </svg>
        </div>

        <div className="min-w-0">
          <h3
            className="text-base font-semibold"
            style={{ color: "var(--text-primary)" }}
          >
            Edit Post
          </h3>

          <p
            className="mt-0.5 text-xs"
            style={{ color: "var(--text-muted)" }}
          >
            Update your caption, hashtags and media.
          </p>
        </div>
      </div>

      {/* Caption and Hashtags */}
      <CaptionEditor
        caption={caption}
        hashtags={hashtags}
        onCaptionChange={setCaption}
        onHashtagsChange={setHashtags}
      />

      {/* Photos and Videos */}
      <div className="mt-6">
        <MediaUploader
          existingMedia={post.media ?? []}
          onMediaChange={handleMediaChange}
        />
      </div>

      {/* Save and Cancel */}
      <div className="kizuna-post-editor-actions mt-7 flex justify-end gap-3 border-t pt-5">
        <button
          type="button"
          onClick={onCancel}
          disabled={isSaving}
          className="min-h-11 rounded-xl border px-5 py-2.5 text-sm font-medium transition hover:bg-[var(--bg-secondary)] disabled:cursor-not-allowed disabled:opacity-50"
          style={{
            borderColor: "var(--border)",
            color: "var(--text-secondary)",
          }}
        >
          Cancel
        </button>

        <button
          type="button"
          onClick={handleSave}
          disabled={isSaving}
          className="flex min-h-11 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
          style={{
            backgroundColor: "var(--accent)",
            color: "#071514",
          }}
        >
          {isSaving ? (
            <>
              <svg
                className="h-4 w-4 animate-spin"
                viewBox="0 0 24 24"
                fill="none"
              >
                <circle
                  cx="12"
                  cy="12"
                  r="9"
                  stroke="currentColor"
                  strokeWidth="3"
                  opacity="0.25"
                />
                <path
                  d="M21 12a9 9 0 0 0-9-9"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              </svg>
              Saving...
            </>
          ) : (
            "Save Changes"
          )}
        </button>
      </div>

      <style>{`
        .kizuna-post-editor {
          background: var(--bg-card);
          border-color: var(--border);
          color: var(--text-primary);
        }

        .kizuna-post-editor button:focus-visible {
          outline: 2px solid var(--accent);
          outline-offset: 3px;
        }

        @media (max-width: 640px) {
          .kizuna-post-editor {
            border-radius: 18px;
            padding: 15px;
          }

          .kizuna-post-editor-actions {
            display: flex;
            flex-direction: column-reverse;
            gap: 10px;
          }

          .kizuna-post-editor-actions button {
            width: 100%;
            min-height: 46px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .kizuna-post-editor *,
          .kizuna-post-editor *::before,
          .kizuna-post-editor *::after {
            transition-duration: 0.01ms !important;
            animation-duration: 0.01ms !important;
          }
        }
      `}</style>
    </div>
  );
}

export default PostEditor;

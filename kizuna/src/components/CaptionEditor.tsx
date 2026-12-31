
import { useState } from "react";

type CaptionEditorProps = {
  caption: string;
  hashtags: string[];
  onCaptionChange: (caption: string) => void;
  onHashtagsChange: (hashtags: string[]) => void;
};

const POPULAR_HASHTAGS = [
  "Kizuna",
  "Photography",
  "Nature",
  "Travel",
  "Food",
  "Technology",
  "Programming",
  "React",
  "JavaScript",
  "WebDevelopment",
  "Friends",
  "Memories",
  "Entertainment",
  "Music",
  "Movies",
  "Gaming",
  "Lifestyle",
  "Fitness",
  "Art",
  "Trending",
];

const KEYWORD_SUGGESTIONS: Record<string, string[]> = {
  photo: ["Photography", "Memories", "Art"],
  picture: ["Photography", "Memories", "Art"],
  camera: ["Photography", "Art"],
  nature: ["Nature", "Photography", "Travel"],
  travel: ["Travel", "Adventure", "Memories"],
  trip: ["Travel", "Adventure", "Friends"],
  food: ["Food", "Foodie", "Lifestyle"],
  coffee: ["Coffee", "Lifestyle", "Photography"],
  code: ["Programming", "JavaScript", "WebDevelopment"],
  coding: ["Programming", "JavaScript", "WebDevelopment"],
  react: ["React", "JavaScript", "WebDevelopment"],
  javascript: ["JavaScript", "Programming", "WebDevelopment"],
  friends: ["Friends", "Memories", "Lifestyle"],
  music: ["Music", "Entertainment", "Lifestyle"],
  movie: ["Movies", "Entertainment", "Friends"],
  gaming: ["Gaming", "Entertainment"],
  fitness: ["Fitness", "Lifestyle", "Health"],
  art: ["Art", "Photography", "Creativity"],
};

function CaptionEditor({
  caption,
  hashtags,
  onCaptionChange,
  onHashtagsChange,
}: CaptionEditorProps) {
  const [hashtagInput, setHashtagInput] = useState("");

  function addHashtag(value: string) {
    const cleanedHashtag = value
      .trim()
      .replace(/^#+/, "")
      .replace(/\s+/g, "");

    if (!cleanedHashtag) return;

    const alreadyExists = hashtags.some(
      (hashtag) =>
        hashtag.toLowerCase() === cleanedHashtag.toLowerCase()
    );

    if (alreadyExists) {
      setHashtagInput("");
      return;
    }

    onHashtagsChange([...hashtags, cleanedHashtag]);
    setHashtagInput("");
  }

  function removeHashtag(hashtagToRemove: string) {
    onHashtagsChange(
      hashtags.filter((hashtag) => hashtag !== hashtagToRemove)
    );
  }

  const captionWords = caption.toLowerCase().match(/[a-z0-9]+/g) ?? [];

  const allSuggestions = [
    ...captionWords.flatMap(
      (word) => KEYWORD_SUGGESTIONS[word] ?? []
    ),
    ...POPULAR_HASHTAGS,
  ];

  const uniqueSuggestions = allSuggestions.filter(
    (suggestion, index, array) =>
      array.findIndex(
        (item) => item.toLowerCase() === suggestion.toLowerCase()
      ) === index
  );

  const suggestedHashtags = uniqueSuggestions
    .filter(
      (suggestion) =>
        !hashtags.some(
          (hashtag) =>
            hashtag.toLowerCase() === suggestion.toLowerCase()
        )
    )
    .slice(0, 8);

  return (
    <div
      className="kizuna-caption-editor space-y-6"
      style={{ color: "var(--text-primary)" }}
    >
      {/* Caption */}
      <section>
        <div className="mb-2 flex items-center justify-between gap-3">
          <label
            htmlFor="kizuna-post-caption"
            className="text-sm font-semibold"
          >
            Caption
          </label>

          <span
            className="text-xs tabular-nums"
            style={{ color: "var(--text-muted)" }}
          >
            {caption.length}/2000
          </span>
        </div>

        <textarea
          id="kizuna-post-caption"
          value={caption}
          onChange={(event) => onCaptionChange(event.target.value)}
          placeholder="What's on your mind?"
          rows={4}
          maxLength={2000}
          className="kizuna-caption-input w-full resize-none rounded-2xl border px-4 py-3.5 text-sm leading-relaxed outline-none transition"
          style={{
            backgroundColor: "var(--bg-secondary)",
            borderColor: "var(--border)",
            color: "var(--text-primary)",
          }}
        />

        <p
          className="mt-2 text-xs"
          style={{ color: "var(--text-muted)" }}
        >
          Share a thought, a memory or something worth talking about.
        </p>
      </section>

      {/* Hashtag Input */}
      <section>
        <div className="mb-3">
          <h3 className="text-sm font-semibold">Add Hashtags</h3>
          <p
            className="mt-1 text-xs"
            style={{ color: "var(--text-secondary)" }}
          >
            Help people discover your post.
          </p>
        </div>

        <div className="flex gap-2">
          <div
            className="flex min-h-12 min-w-0 flex-1 items-center rounded-xl border px-3"
            style={{
              backgroundColor: "var(--bg-secondary)",
              borderColor: "var(--border)",
            }}
          >
            <span
              className="mr-1 text-sm font-semibold"
              style={{ color: "var(--accent)" }}
            >
              #
            </span>

            <input
              type="text"
              value={hashtagInput}
              onChange={(event) => setHashtagInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  addHashtag(hashtagInput);
                }
              }}
              placeholder="Enter a hashtag"
              maxLength={50}
              autoComplete="off"
              className="min-w-0 flex-1 bg-transparent py-3 text-sm outline-none"
              style={{ color: "var(--text-primary)" }}
              aria-label="Enter a hashtag"
            />
          </div>

          <button
            type="button"
            onClick={() => addHashtag(hashtagInput)}
            disabled={!hashtagInput.trim()}
            className="min-h-12 shrink-0 rounded-xl px-5 text-sm font-semibold transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-40"
            style={{
              backgroundColor: "var(--accent)",
              color: "#071514",
            }}
          >
            Add
          </button>
        </div>

        <p
          className="mt-2 text-xs"
          style={{ color: "var(--text-muted)" }}
        >
          Press Enter or tap Add to include a hashtag.
        </p>
      </section>

      {/* Selected Hashtags */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold">Selected Hashtags</h3>

          <span
            className="text-xs"
            style={{ color: "var(--text-muted)" }}
          >
            {hashtags.length} added
          </span>
        </div>

        {hashtags.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {hashtags.map((hashtag) => (
              <span
                key={hashtag}
                className="inline-flex min-h-9 items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium"
                style={{
                  backgroundColor: "rgba(120,170,163,0.12)",
                  borderColor: "rgba(120,170,163,0.28)",
                  color: "var(--accent)",
                }}
              >
                #{hashtag}

                <button
                  type="button"
                  onClick={() => removeHashtag(hashtag)}
                  className="flex h-5 w-5 items-center justify-center rounded-full transition hover:bg-red-500/15 hover:text-red-400"
                  aria-label={`Remove hashtag ${hashtag}`}
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    className="h-3.5 w-3.5"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="m7 7 10 10M17 7 7 17" />
                  </svg>
                </button>
              </span>
            ))}
          </div>
        ) : (
          <div
            className="rounded-xl border border-dashed px-4 py-4 text-center"
            style={{
              borderColor: "var(--border)",
              backgroundColor: "var(--bg-secondary)",
            }}
          >
            <p
              className="text-xs"
              style={{ color: "var(--text-muted)" }}
            >
              Your selected hashtags will appear here.
            </p>
          </div>
        )}
      </section>

      {/* Suggested Hashtags */}
      <section>
        <div className="mb-3 flex items-center gap-2">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            className="h-4 w-4"
            stroke="var(--accent)"
            strokeWidth="1.8"
          >
            <path d="M12 3 14.5 9.5 21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3Z" />
          </svg>

          <h3 className="text-sm font-semibold">
            Suggested Hashtags
          </h3>
        </div>

        <p
          className="mb-3 text-xs"
          style={{ color: "var(--text-secondary)" }}
        >
          Suggestions based on your caption and popular topics.
        </p>

        <div className="flex flex-wrap gap-2">
          {suggestedHashtags.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => addHashtag(suggestion)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-medium transition hover:bg-[rgba(120,170,163,0.10)]"
              style={{
                borderColor: "var(--border)",
                color: "var(--text-secondary)",
              }}
            >
              <span style={{ color: "var(--accent)" }}>+</span>
              #{suggestion}
            </button>
          ))}
        </div>
      </section>

      <style>{`
        .kizuna-caption-editor .kizuna-caption-input:focus,
        .kizuna-caption-editor input:focus {
          border-color: var(--accent);
          box-shadow: 0 0 0 3px rgba(120,170,163,0.12);
        }

        .kizuna-caption-editor textarea::placeholder,
        .kizuna-caption-editor input::placeholder {
          color: var(--text-muted);
          opacity: 0.85;
        }

        .kizuna-caption-editor button:focus-visible {
          outline: 2px solid var(--accent);
          outline-offset: 3px;
        }

        @media (prefers-reduced-motion: reduce) {
          .kizuna-caption-editor *,
          .kizuna-caption-editor *::before,
          .kizuna-caption-editor *::after {
            transition-duration: 0.01ms !important;
            animation-duration: 0.01ms !important;
          }
        }
      `}</style>
    </div>
  );
}

export default CaptionEditor;

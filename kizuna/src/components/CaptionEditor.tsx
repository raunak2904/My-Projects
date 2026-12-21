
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
      hashtags.filter(
        (hashtag) => hashtag !== hashtagToRemove
      )
    );
  }

  const captionWords = caption
    .toLowerCase()
    .match(/[a-z0-9]+/g) ?? [];

  // Collect suggestions based on caption keywords and popular hashtags
  const allSuggestions = [
    ...captionWords.flatMap(
      (word) => KEYWORD_SUGGESTIONS[word] ?? []
    ),
    ...POPULAR_HASHTAGS,
  ];

  // Remove duplicate suggestions regardless of capitalization
  const uniqueSuggestions = allSuggestions.filter(
    (suggestion, index, array) =>
      array.findIndex(
        (item) =>
          item.toLowerCase() === suggestion.toLowerCase()
      ) === index
  );

  // Hide hashtags already selected by the user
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
    <div className="mt-6 space-y-5">

      {/* Caption */}
      <div>
        <label className="mb-2 block font-medium text-white">
          Caption
        </label>

        <textarea
          value={caption}
          onChange={(event) =>
            onCaptionChange(event.target.value)
          }
          placeholder="What's on your mind?"
          rows={4}
          maxLength={2000}
          className="w-full resize-none rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-white outline-none transition placeholder:text-gray-500 focus:border-violet-500"
        />

        <p className="mt-1 text-right text-xs text-gray-500">
          {caption.length}/2000 characters
        </p>
      </div>

      {/* Hashtag Input */}
      <div>
        <label className="mb-2 block font-medium text-white">
          Hashtags
        </label>

        <div className="flex gap-2">
          <input
            type="text"
            value={hashtagInput}
            onChange={(event) =>
              setHashtagInput(event.target.value)
            }
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                addHashtag(hashtagInput);
              }
            }}
            placeholder="Enter a hashtag"
            className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-white outline-none transition placeholder:text-gray-500 focus:border-violet-500"
          />

          <button
            type="button"
            onClick={() => addHashtag(hashtagInput)}
            className="rounded-xl bg-violet-600 px-5 py-3 font-medium text-white transition hover:bg-violet-500"
          >
            Add
          </button>
        </div>

        <p className="mt-2 text-xs text-gray-500">
          Type a hashtag and press Enter or click Add.
        </p>
      </div>

      {/* Selected Hashtags */}
      <div>
        <p className="mb-3 text-sm font-medium text-white">
          Selected Hashtags
        </p>

        {hashtags.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {hashtags.map((hashtag) => (
              <span
                key={hashtag}
                className="flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/10 px-3 py-2 text-sm text-violet-300"
              >
                #{hashtag}

                <button
                  type="button"
                  onClick={() => removeHashtag(hashtag)}
                  className="text-violet-300 transition hover:text-red-400"
                  aria-label={`Remove hashtag ${hashtag}`}
                >
                  ✕
                </button>
              </span>
            ))}
          </div>
        ) : (
          <p className="text-sm text-gray-500">
            No hashtags added yet.
          </p>
        )}
      </div>

      {/* Suggested Hashtags */}
      <div>
        <p className="mb-3 text-sm font-medium text-white">
          Suggested Hashtags
        </p>

        <div className="flex flex-wrap gap-2">
          {suggestedHashtags.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => addHashtag(suggestion)}
              className="rounded-full border border-slate-700 px-3 py-2 text-sm text-gray-300 transition hover:border-violet-500 hover:bg-violet-500/10 hover:text-violet-300"
            >
              + #{suggestion}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export default CaptionEditor;

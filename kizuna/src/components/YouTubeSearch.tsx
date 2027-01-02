
import { useState } from "react";
import type { FormEvent } from "react";
import type { YouTubeSearchResult } from "../types/watchPartyQueue";

type YouTubeSearchProps = {
  results: YouTubeSearchResult[];
  isSearching: boolean;
  error: string;
  onSearch: (query: string) => void;
  onAddToQueue: (video: YouTubeSearchResult) => void;
};

function getYouTubeVideoId(urlValue: string): string | null {
  try {
    const url = new URL(urlValue.trim());
    const hostname = url.hostname.toLowerCase();

    const isYouTube =
      hostname === "youtube.com" ||
      hostname.endsWith(".youtube.com") ||
      hostname === "youtu.be" ||
      hostname.endsWith(".youtu.be");

    if (!isYouTube) return null;

    let videoId: string | null = null;

    if (hostname === "youtu.be" || hostname.endsWith(".youtu.be")) {
      videoId = url.pathname.split("/").filter(Boolean)[0] ?? null;
    } else if (url.pathname === "/watch") {
      videoId = url.searchParams.get("v");
    } else {
      const pathParts = url.pathname.split("/").filter(Boolean);

      if (["shorts", "embed", "live"].includes(pathParts[0] ?? "")) {
        videoId = pathParts[1] ?? null;
      }
    }

    if (!videoId || !/^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
      return null;
    }

    return videoId;
  } catch {
    return null;
  }
}

function YouTubeSearch({
  results,
  isSearching,
  error,
  onSearch,
  onAddToQueue,
}: YouTubeSearchProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [linkMessage, setLinkMessage] = useState("");
  const [linkError, setLinkError] = useState(false);

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const query = searchQuery.trim();

    if (!query) return;

    onSearch(query);
  }

  function handleSuggestVideo(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const videoId = getYouTubeVideoId(videoUrl);

    if (!videoId) {
      setLinkError(true);
      setLinkMessage("Please enter a valid YouTube video link.");
      return;
    }

    const video: YouTubeSearchResult = {
      videoId,
      title: "YouTube video suggestion",
      channelTitle: "Added using video link",
      thumbnailUrl: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
    };

    onAddToQueue(video);

    setVideoUrl("");
    setLinkError(false);
    setLinkMessage("Video suggestion submitted for host approval!");
  }

  const inputStyle = {
    backgroundColor: "var(--bg-secondary)",
    borderColor: "var(--border)",
    color: "var(--text-primary)",
  };

  return (
    <section className="kys-container">
      <style>{`
        .kys-container {
          min-width: 0;
          padding: 20px;
          border: 1px solid var(--border);
          border-radius: 20px;
          background: var(--bg-card);
          color: var(--text-primary);
        }

        .kys-input {
          width: 100%;
          min-width: 0;
          min-height: 46px;
          border: 1px solid var(--border);
          border-radius: 12px;
          padding: 11px 14px;
          background: var(--bg-secondary);
          color: var(--text-primary);
          font-size: 13px;
          outline: none;
          transition: border-color 160ms ease, box-shadow 160ms ease;
        }

        .kys-input::placeholder {
          color: var(--text-muted);
        }

        .kys-input:focus {
          border-color: var(--accent);
          box-shadow: 0 0 0 3px rgba(120,170,163,0.13);
        }

        .kys-button {
          display: inline-flex;
          min-height: 44px;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding: 0 19px;
          border: 1px solid transparent;
          border-radius: 12px;
          background: var(--accent);
          color: #071514;
          font-size: 12px;
          font-weight: 750;
          transition: filter 150ms ease, opacity 150ms ease;
        }

        .kys-button:hover:not(:disabled) {
          filter: brightness(1.08);
        }

        .kys-button:disabled {
          cursor: not-allowed;
          opacity: 0.45;
        }

        .kys-button:focus-visible {
          outline: 2px solid var(--accent);
          outline-offset: 3px;
        }

        .kys-result {
          display: flex;
          min-width: 0;
          align-items: center;
          gap: 14px;
          padding: 12px;
          border: 1px solid var(--border);
          border-radius: 15px;
          background: var(--bg-secondary);
          transition: border-color 150ms ease;
        }

        .kys-result:hover {
          border-color: var(--accent);
        }

        .kys-thumbnail {
          width: 144px;
          aspect-ratio: 16 / 9;
          flex-shrink: 0;
          border-radius: 10px;
          background: var(--bg-card);
          object-fit: cover;
        }

        .kys-empty {
          display: flex;
          min-height: 150px;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 20px;
          border: 1px dashed var(--border);
          border-radius: 15px;
          background: var(--bg-secondary);
          text-align: center;
        }

        .kys-empty-icon {
          display: flex;
          width: 43px;
          height: 43px;
          align-items: center;
          justify-content: center;
          border-radius: 14px;
          background: rgba(120,170,163,0.13);
          color: var(--accent);
        }

        .kys-message {
          margin-top: 11px;
          font-size: 12px;
          line-height: 1.5;
        }

        @media (max-width: 640px) {
          .kys-container {
            padding: 15px;
            border-radius: 17px;
          }

          .kys-result {
            align-items: stretch;
            flex-direction: column;
            gap: 11px;
          }

          .kys-thumbnail {
            width: 100%;
          }

          .kys-result .kys-button {
            width: 100%;
          }

          .kys-container form > .kys-button {
            width: 100%;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .kys-container *,
          .kys-container *::before,
          .kys-container *::after {
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>

      {/* Header */}
      <div>
        <div className="flex items-center gap-2">
          <span
            className="flex h-9 w-9 items-center justify-center rounded-xl"
            style={{
              background: "rgba(120,170,163,0.13)",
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
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-4-4" />
              <path d="m10 8 4 3-4 3V8Z" />
            </svg>
          </span>

          <h2 className="text-lg font-bold sm:text-xl">
            Discover YouTube
          </h2>
        </div>

        <p
          className="mt-3 text-xs leading-relaxed sm:text-sm"
          style={{ color: "var(--text-secondary)" }}
        >
          Search for videos without interrupting the current playback.
        </p>
      </div>

      {/* Search Form */}
      <form
        onSubmit={handleSearch}
        className="mt-5 flex flex-col gap-3 sm:flex-row"
      >
        <input
          type="search"
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
          placeholder="Search songs, movies, videos..."
          aria-label="Search YouTube videos"
          className="kys-input flex-1"
        />

        <button
          type="submit"
          disabled={!searchQuery.trim() || isSearching}
          className="kys-button sm:min-w-[115px]"
        >
          {isSearching ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
              Searching...
            </>
          ) : (
            <>
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="h-4 w-4"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-4-4" />
              </svg>
              Search
            </>
          )}
        </button>
      </form>

      {/* Search Error */}
      {error && (
        <p role="alert" className="kys-message text-red-400">
          {error}
        </p>
      )}

      {/* Search Results */}
      {results.length > 0 && (
        <div className="mt-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-bold">
              Search Results
            </h3>

            <span
              className="text-xs"
              style={{ color: "var(--text-secondary)" }}
            >
              {results.length} videos
            </span>
          </div>

          {results.map((video) => (
            <article key={video.videoId} className="kys-result">
              <img
                src={video.thumbnailUrl}
                alt={video.title}
                loading="lazy"
                className="kys-thumbnail"
              />

              <div className="min-w-0 flex-1">
                <h4 className="line-clamp-2 text-sm font-bold">
                  {video.title}
                </h4>

                <p
                  className="mt-2 truncate text-xs"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {video.channelTitle}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onAddToQueue(video)}
                className="kys-button shrink-0"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  className="h-4 w-4"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                >
                  <path d="M12 5v14M5 12h14" />
                </svg>
                Add to Queue
              </button>
            </article>
          ))}
        </div>
      )}

      {/* Empty Search State */}
      {!isSearching && !error && results.length === 0 && (
        <div className="kys-empty mt-6">
          <span className="kys-empty-icon">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="h-6 w-6"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-4-4" />
              <path d="m10 8 4 3-4 3V8Z" />
            </svg>
          </span>

          <p className="mt-3 text-sm font-semibold">
            Find something to watch together
          </p>

          <p
            className="mt-2 max-w-xs text-xs leading-relaxed"
            style={{ color: "var(--text-secondary)" }}
          >
            Search YouTube and suggest videos to your party.
          </p>
        </div>
      )}

      {/* Suggest Video by Link */}
      <div
        className="mt-6 border-t pt-6"
        style={{ borderColor: "var(--border)" }}
      >
        <div className="flex items-center gap-2">
          <span style={{ color: "var(--accent)" }}>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="h-5 w-5"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M10 13a5 5 0 0 0 7.07 0l3-3A5 5 0 0 0 13 2.93l-1.72 1.71" />
              <path d="M14 11a5 5 0 0 0-7.07 0l-3 3A5 5 0 0 0 11 21.07l1.72-1.71" />
            </svg>
          </span>

          <h3 className="text-sm font-bold">
            Suggest Video by Link
          </h3>
        </div>

        <p
          className="mt-2 text-xs leading-relaxed"
          style={{ color: "var(--text-secondary)" }}
        >
          Paste a YouTube video link to suggest it directly to your party.
        </p>

        <form
          onSubmit={handleSuggestVideo}
          className="mt-4 flex flex-col gap-3 sm:flex-row"
        >
          <input
            type="url"
            value={videoUrl}
            onChange={(event) => {
              setVideoUrl(event.target.value);
              setLinkMessage("");
              setLinkError(false);
            }}
            placeholder="https://www.youtube.com/watch?v=..."
            aria-label="YouTube video link"
            className="kys-input flex-1"
          />

          <button
            type="submit"
            disabled={!videoUrl.trim()}
            className="kys-button"
          >
            Suggest for Approval
          </button>
        </form>

        {linkMessage && (
          <p
            role={linkError ? "alert" : "status"}
            className={`kys-message ${
              linkError ? "text-red-400" : ""
            }`}
            style={!linkError ? { color: "var(--accent)" } : undefined}
          >
            {linkMessage}
          </p>
        )}
      </div>

      {/* Footer Note */}
      <p
        className="mt-5 text-xs leading-relaxed"
        style={{ color: "var(--text-secondary)" }}
      >
        Adding a video sends it for host approval. It won't interrupt
        the currently playing video.
      </p>
    </section>
  );
}

export default YouTubeSearch;

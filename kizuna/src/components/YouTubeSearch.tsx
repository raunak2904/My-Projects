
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

      if (
        ["shorts", "embed", "live"].includes(pathParts[0] ?? "")
      ) {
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

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
      <div>
        <h2 className="text-xl font-bold text-white">
          Discover YouTube
        </h2>

        <p className="mt-2 text-sm text-gray-400">
          Search for videos without interrupting the current playback.
        </p>
      </div>

      <form
        onSubmit={handleSearch}
        className="mt-5 flex flex-col gap-3 sm:flex-row"
      >
        <input
          type="search"
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
          placeholder="Search songs, movies, videos..."
          className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-sm text-white outline-none transition placeholder:text-gray-500 focus:border-violet-500"
        />

        <button
          type="submit"
          disabled={!searchQuery.trim() || isSearching}
          className="rounded-xl bg-violet-600 px-6 py-3 font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSearching ? "Searching..." : "Search"}
        </button>
      </form>

      {error && (
        <p className="mt-4 text-sm text-red-400">
          {error}
        </p>
      )}

      {results.length > 0 && (
        <div className="mt-6 space-y-4">
          <h3 className="font-semibold text-white">
            Search Results
          </h3>

          {results.map((video) => (
            <div
              key={video.videoId}
              className="flex flex-col gap-4 rounded-xl border border-slate-800 bg-slate-800/60 p-3 sm:flex-row sm:items-center"
            >
              <img
                src={video.thumbnailUrl}
                alt={video.title}
                className="aspect-video w-full rounded-lg object-cover sm:w-36"
              />

              <div className="min-w-0 flex-1">
                <h4 className="font-semibold text-white">
                  {video.title}
                </h4>

                <p className="mt-1 text-sm text-gray-400">
                  {video.channelTitle}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onAddToQueue(video)}
                className="shrink-0 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-500"
              >
                + Add to Queue
              </button>
            </div>
          ))}
        </div>
      )}

      {!isSearching &&
        !error &&
        results.length === 0 && (
          <div className="mt-6 rounded-xl border border-dashed border-slate-700 p-6 text-center">
            <p className="text-3xl">🔎</p>

            <p className="mt-3 font-medium text-gray-300">
              Find something to watch together
            </p>

            <p className="mt-1 text-sm text-gray-500">
              Search YouTube and suggest videos to your party.
            </p>
          </div>
        )}

      <div className="mt-6 border-t border-slate-800 pt-6">
        <h3 className="font-semibold text-white">
          Suggest YouTube Video by Link
        </h3>

        <p className="mt-2 text-sm text-gray-400">
          Can't search yet? Paste a YouTube video link to suggest it
          directly to your party.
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
            }}
            placeholder="https://www.youtube.com/watch?v=..."
            className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-sm text-white outline-none transition placeholder:text-gray-500 focus:border-violet-500"
          />

          <button
            type="submit"
            disabled={!videoUrl.trim()}
            className="rounded-xl bg-emerald-600 px-5 py-3 font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Suggest for Approval
          </button>
        </form>

        {linkMessage && (
          <p
            className={`mt-3 text-sm ${
              linkError ? "text-red-400" : "text-emerald-400"
            }`}
          >
            {linkMessage}
          </p>
        )}
      </div>

      <p className="mt-5 text-xs text-gray-500">
        Adding a video sends it for host approval. It won't interrupt
        the currently playing video.
      </p>
    </div>
  );
}

export default YouTubeSearch;

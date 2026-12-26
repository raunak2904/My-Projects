import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getWatchPartyById } from "../services/watchPartyService";
import {
  getPlaybackState,
  savePlaybackState,
} from "../services/watchPartyPlaybackService";
import type {
  WatchPartyPlaybackState,
} from "../services/watchPartyPlaybackService";
import {
  getWatchPartyQueue,
  addVideoToQueue,
  approveQueueVideo,
  rejectQueueVideo,
  removeVideoFromQueue,
} from "../services/watchPartyQueueService";
import {
  getCurrentPartyVideo,
  saveCurrentPartyVideo,
} from "../services/watchPartyCurrentVideoService";
import type {
  WatchPartyCurrentVideo,
} from "../services/watchPartyCurrentVideoService";
import {
  getWatchPartyHistory,
  recordNewVideoInHistory,
  goToPreviousVideo,
  goToNextVideo,
} from "../services/watchPartyHistoryService";
import type {
  WatchPartyHistoryState,
} from "../services/watchPartyHistoryService";
import type {
  YouTubeQueueItem,
  YouTubeSearchResult,
} from "../types/watchPartyQueue";
import YouTubeSyncPlayer from "../components/YouTubeSyncPlayer";
import YouTubeSearch from "../components/YouTubeSearch";
import WatchPartyQueue from "../components/WatchPartyQueue";

// Extract a YouTube video ID.
function getYouTubeVideoId(videoUrl: string): string | null {
  try {
    const url = new URL(videoUrl);

    const allowedHosts = [
      "youtube.com",
      "www.youtube.com",
      "m.youtube.com",
      "music.youtube.com",
      "youtu.be",
      "www.youtu.be",
    ];

    if (!allowedHosts.includes(url.hostname)) return null;

    let videoId: string | null = null;

    if (url.hostname.includes("youtu.be")) {
      videoId = url.pathname.split("/").filter(Boolean)[0] ?? null;
    } else {
      videoId = url.searchParams.get("v");

      if (!videoId) {
        const pathParts = url.pathname.split("/").filter(Boolean);
        const firstPathPart = pathParts[0];

        if (
          firstPathPart &&
          ["shorts", "embed", "live"].includes(firstPathPart)
        ) {
          videoId = pathParts[1] ?? null;
        }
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

// Extract a Google Drive file ID.
function getGoogleDriveFileId(videoUrl: string): string | null {
  try {
    const url = new URL(videoUrl);

    if (
      url.hostname !== "drive.google.com" &&
      url.hostname !== "www.drive.google.com"
    ) {
      return null;
    }

    let fileId: string | null = url.searchParams.get("id");

    if (!fileId) {
      const pathParts = url.pathname.split("/").filter(Boolean);
      const fileIndex = pathParts.indexOf("d");

      if (fileIndex !== -1) {
        fileId = pathParts[fileIndex + 1] ?? null;
      }
    }

    if (!fileId || !/^[a-zA-Z0-9_-]+$/.test(fileId)) {
      return null;
    }

    return fileId;
  } catch {
    return null;
  }
}

// Only allow safe HTTP or HTTPS links.
function getSafeExternalUrl(videoUrl: string): string | null {
  try {
    const url = new URL(videoUrl);

    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return null;
    }

    return url.href;
  } catch {
    return null;
  }
}

// Check whether a website URL points directly to a supported video file.
function getDirectVideoUrl(videoUrl: string): string | null {
  const safeUrl = getSafeExternalUrl(videoUrl);

  if (!safeUrl) return null;

  try {
    const url = new URL(safeUrl);

    const supportedVideoExtensions = [
      ".mp4",
      ".webm",
      ".ogg",
      ".ogv",
    ];

    return supportedVideoExtensions.some((extension) =>
      url.pathname.toLowerCase().endsWith(extension)
    )
      ? safeUrl
      : null;
  } catch {
    return null;
  }
}

// Get the currently logged-in user.
type LoggedInUser = {
  fullName: string;
  username: string;
};

function getLoggedInUser(): LoggedInUser | null {
  try {
    const savedUser =
      localStorage.getItem("kizunaUser") ||
      sessionStorage.getItem("kizunaUser");

    if (!savedUser) return null;

    const user = JSON.parse(savedUser) as Partial<LoggedInUser>;

    if (
      typeof user.fullName !== "string" ||
      typeof user.username !== "string"
    ) {
      return null;
    }

    return {
      fullName: user.fullName,
      username: user.username,
    };
  } catch {
    return null;
  }
}

type Participant = {
  name: string;
  username: string;
  role: "Host" | "Viewer";
};

type ChatMessage = {
  id: string;
  senderName: string;
  senderUsername: string;
  message: string;
  createdAt: string;
};

function getPartyMessages(partyId: string): ChatMessage[] {
  try {
    const savedMessages = localStorage.getItem(
      `kizunaWatchPartyChat_${partyId}`
    );

    if (!savedMessages) return [];

    const parsedMessages: unknown = JSON.parse(savedMessages);

    return Array.isArray(parsedMessages)
      ? (parsedMessages as ChatMessage[])
      : [];
  } catch {
    return [];
  }
}

function WatchPartyRoom() {
  const { partyId } = useParams();
  const navigate = useNavigate();

  const party = partyId
    ? getWatchPartyById(partyId)
    : undefined;

  const loggedInUser = getLoggedInUser();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [messageText, setMessageText] = useState("");
  const [queue, setQueue] = useState<YouTubeQueueItem[]>([]);
  const [currentVideo, setCurrentVideo] =
    useState<WatchPartyCurrentVideo | null>(null);

  // Auto-play Next is enabled by default and saved separately for each party.
  const [autoPlayNext, setAutoPlayNext] = useState(true);

  // Stores the video ID selected by an automatic transition.
  const [autoPlayVideoId, setAutoPlayVideoId] =
    useState<string | null>(null);

  const [history, setHistory] = useState<WatchPartyHistoryState>({
    back: [],
    forward: [],
  });

  // YouTube search state.
  const [searchResults, setSearchResults] =
    useState<YouTubeSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState("");

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const isApplyingRemotePlayback = useRef(false);
  const lastPlaybackSaveAt = useRef(0);

  const isHost =
    Boolean(party && loggedInUser) &&
    loggedInUser?.username.toLowerCase() ===
      party?.hostUsername.toLowerCase();

  // Reset playback whenever the host changes the selected video.
  function resetPlaybackState() {
    if (!partyId || !party || !loggedInUser) return;

    savePlaybackState(partyId, {
      isPlaying: false,
      currentTime: 0,
      updatedAt: Date.now(),
      updatedBy: loggedInUser.username,
    });
  }

  // Save the selected video, including the original-video marker.
  function selectVideo(
    video: WatchPartyCurrentVideo | null
  ) {
    if (!partyId || !party || !loggedInUser) return;

    resetPlaybackState();

    if (video) {
      saveCurrentPartyVideo(
        partyId,
        {
          videoId: video.videoId,
          title: video.title,
          channelTitle: video.channelTitle,
          thumbnailUrl: video.thumbnailUrl,
        },
        loggedInUser.username
      );
    } else {
      localStorage.setItem(
        `kizunaWatchPartyCurrentVideo_${partyId}`,
        JSON.stringify(null)
      );
    }

    setCurrentVideo(video);
  }

  // Apply playback state to direct HTML video.
  function applyPlaybackState(state: WatchPartyPlaybackState) {
    const video = videoRef.current;

    if (!video || state.updatedAt === 0) return;

    isApplyingRemotePlayback.current = true;

    if (Math.abs(video.currentTime - state.currentTime) > 1.5) {
      video.currentTime = state.currentTime;
    }

    if (state.isPlaying && video.paused) {
      void video.play().catch(() => {});
    } else if (!state.isPlaying && !video.paused) {
      video.pause();
    }

    window.setTimeout(() => {
      isApplyingRemotePlayback.current = false;
    }, 300);
  }

  function updatePlaybackState(
    isPlaying: boolean,
    currentTime: number
  ) {
    if (!partyId || !party) return;

    const newState: WatchPartyPlaybackState = {
      isPlaying,
      currentTime,
      updatedAt: Date.now(),
      updatedBy: loggedInUser?.username ?? party.hostUsername,
    };

    savePlaybackState(partyId, newState);
  }

  // Load party data when entering the room.
  useEffect(() => {
    if (!partyId || !party) {
      setMessages([]);
      setQueue([]);
      setCurrentVideo(null);
      setHistory({ back: [], forward: [] });
      setSearchResults([]);
      return;
    }

    const currentPartyId = partyId;

    setMessages(getPartyMessages(currentPartyId));
    setQueue(getWatchPartyQueue(currentPartyId));
    setCurrentVideo(getCurrentPartyVideo(currentPartyId));
    setHistory(getWatchPartyHistory(currentPartyId));
  }, [partyId, party?.id]);

  // Load this party's Auto-play Next preference and sync it across browser tabs.
  useEffect(() => {
    if (!partyId) {
      setAutoPlayNext(true);
      return;
    }

    const storageKey = `kizunaWatchPartyAutoPlay_${partyId}`;
    const savedPreference = localStorage.getItem(storageKey);

    setAutoPlayNext(
      savedPreference === null ? true : savedPreference === "true"
    );

    function handleAutoPlayStorageChange(event: StorageEvent) {
      if (event.key !== storageKey) return;

      setAutoPlayNext(
        event.newValue === null ? true : event.newValue === "true"
      );
    }

    window.addEventListener("storage", handleAutoPlayStorageChange);

    return () => {
      window.removeEventListener("storage", handleAutoPlayStorageChange);
    };
  }, [partyId]);

  function handleToggleAutoPlayNext() {
    if (!partyId || !isHost) return;

    const nextValue = !autoPlayNext;

    setAutoPlayNext(nextValue);

    if (!nextValue) {
      setAutoPlayVideoId(null);
    }

    localStorage.setItem(
      `kizunaWatchPartyAutoPlay_${partyId}`,
      String(nextValue)
    );
  }

  // Listen for queue changes from other browser tabs.
  useEffect(() => {
    if (!partyId) return;

    const currentPartyId = partyId;
    const queueStorageKey =
      `kizunaWatchPartyQueue_${currentPartyId}`;

    function handleQueueStorageChange(event: StorageEvent) {
      if (event.key !== queueStorageKey) return;

      setQueue(getWatchPartyQueue(currentPartyId));
    }

    window.addEventListener("storage", handleQueueStorageChange);

    return () => {
      window.removeEventListener("storage", handleQueueStorageChange);
    };
  }, [partyId]);

  // Listen for current-video changes from other browser tabs.
  useEffect(() => {
    if (!partyId) return;

    const currentPartyId = partyId;
    const currentVideoStorageKey =
      `kizunaWatchPartyCurrentVideo_${currentPartyId}`;

    function handleCurrentVideoChange(event: StorageEvent) {
      if (event.key !== currentVideoStorageKey) return;

      setCurrentVideo(getCurrentPartyVideo(currentPartyId));
    }

    window.addEventListener("storage", handleCurrentVideoChange);

    return () => {
      window.removeEventListener("storage", handleCurrentVideoChange);
    };
  }, [partyId]);

  // Listen for history changes from other browser tabs.
  useEffect(() => {
    if (!partyId) return;

    const currentPartyId = partyId;
    const historyStorageKey =
      `kizunaWatchPartyHistory_${currentPartyId}`;

    function handleHistoryStorageChange(event: StorageEvent) {
      if (event.key !== historyStorageKey) return;

      setHistory(getWatchPartyHistory(currentPartyId));
    }

    window.addEventListener("storage", handleHistoryStorageChange);

    return () => {
      window.removeEventListener("storage", handleHistoryStorageChange);
    };
  }, [partyId]);

  function handleVideoLoaded() {
    if (!partyId || !party) return;

    applyPlaybackState(getPlaybackState(party.id));
  }

  function handleVideoPlay() {
    if (isApplyingRemotePlayback.current || !videoRef.current) return;

    updatePlaybackState(true, videoRef.current.currentTime);
  }

  function handleVideoPause() {
    if (isApplyingRemotePlayback.current || !videoRef.current) return;

    updatePlaybackState(false, videoRef.current.currentTime);
  }

  function handleVideoSeeked() {
    if (isApplyingRemotePlayback.current || !videoRef.current) return;

    updatePlaybackState(
      !videoRef.current.paused,
      videoRef.current.currentTime
    );
  }

  function handleVideoTimeUpdate() {
    const video = videoRef.current;

    if (
      !video ||
      video.paused ||
      isApplyingRemotePlayback.current
    ) {
      return;
    }

    const now = Date.now();

    if (now - lastPlaybackSaveAt.current < 1000) return;

    lastPlaybackSaveAt.current = now;

    updatePlaybackState(true, video.currentTime);
  }

  // Search YouTube.
  // Real search will be connected to the backend and YouTube Data API later.
  function handleSearchYouTube(query: string) {
    if (!query.trim()) return;

    setSearchResults([]);
    setIsSearching(false);
    setSearchError(
      "Live YouTube search is not connected yet. We'll enable real YouTube results when the backend and YouTube Data API are integrated."
    );
  }

  // Add a suggested YouTube video to the party queue.
  function handleAddToQueue(video: YouTubeSearchResult) {
    if (!partyId || !party || !loggedInUser) {
      setSearchError(
        "You must be logged in to suggest a video to this party."
      );
      return;
    }

    addVideoToQueue(partyId, {
      videoId: video.videoId,
      title: video.title,
      channelTitle: video.channelTitle,
      thumbnailUrl: video.thumbnailUrl,
      addedByUsername: loggedInUser.username,
      addedByName: loggedInUser.fullName,
      addedAt: new Date().toISOString(),
    });

    setQueue(getWatchPartyQueue(partyId));
    setSearchError("");
  }

  // Host approves a suggested video.
  function handleApproveVideo(itemId: string) {
    if (!partyId || !isHost || !loggedInUser) return;

    const updatedQueue = approveQueueVideo(
      partyId,
      itemId,
      loggedInUser.username
    );

    setQueue(updatedQueue);
  }

  // Host rejects a suggested video.
  function handleRejectVideo(itemId: string) {
    if (!partyId || !isHost || !loggedInUser) return;

    const updatedQueue = rejectQueueVideo(
      partyId,
      itemId,
      loggedInUser.username
    );

    setQueue(updatedQueue);
  }

  // Host can remove any video.
  // A member can remove only their own suggestion.
  function handleRemoveVideo(itemId: string) {
    if (!partyId || !loggedInUser) return;

    const item = queue.find((entry) => entry.id === itemId);

    if (!item) return;

    const isOriginalSuggester =
      item.addedByUsername.toLowerCase() ===
      loggedInUser.username.toLowerCase();

    const canRemove = isHost || isOriginalSuggester;

    if (!canRemove) return;

    const updatedQueue = removeVideoFromQueue(partyId, itemId);

    setQueue(updatedQueue);
  }

  // Host selects an approved video to play.
  // Automatic transitions explicitly request autoplay.
  function handlePlayNext(
    item: YouTubeQueueItem,
    shouldAutoPlay = false
  ) {
    if (!partyId || !party || !isHost || !loggedInUser) return;

    if (item.status !== "approved") return;

    const videoData: YouTubeSearchResult = {
      videoId: item.videoId,
      title: item.title,
      channelTitle: item.channelTitle,
      thumbnailUrl: item.thumbnailUrl,
    };

    setAutoPlayVideoId(
      shouldAutoPlay ? item.videoId : null
    );

    const updatedHistory = recordNewVideoInHistory(
      partyId,
      currentVideo
    );

    setHistory(updatedHistory);

    const savedVideo = saveCurrentPartyVideo(
      partyId,
      videoData,
      loggedInUser.username
    );

    resetPlaybackState();
    setCurrentVideo(savedVideo);

    const updatedQueue = removeVideoFromQueue(
      partyId,
      item.id
    );

    setQueue(updatedQueue);
  }

  // When a video ends, play the next approved item automatically.
  function handleVideoEnded() {
    if (!isHost || !autoPlayNext) return;

    const nextApprovedVideo = queue.find(
      (item) => item.status === "approved"
    );

    if (!nextApprovedVideo) return;

    handlePlayNext(nextApprovedVideo, true);
  }

  // Host navigates backward through playback history.
  function handlePlayPrevious() {
    if (!partyId || !party || !isHost) return;

    const navigation = goToPreviousVideo(
      partyId,
      currentVideo
    );

    if (!navigation) return;

    setAutoPlayVideoId(null);
    setHistory(navigation.history);
    selectVideo(navigation.video);
  }

  // Host navigates forward through playback history.
  function handlePlayForward() {
    if (!partyId || !party || !isHost) return;

    const navigation = goToNextVideo(
      partyId,
      currentVideo
    );

    if (!navigation) return;

    setAutoPlayVideoId(null);
    setHistory(navigation.history);
    selectVideo(navigation.video);
  }

  if (!party) {
    return (
      <section className="flex min-h-screen items-center justify-center px-6">
        <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center">
          <div className="text-5xl">🎬</div>

          <h1 className="mt-5 text-2xl font-bold text-white">
            Watch Party Not Found
          </h1>

          <p className="mt-3 text-gray-400">
            This party may no longer exist or the invitation link may be invalid.
          </p>

          <button
            onClick={() => navigate("/watch")}
            className="mt-6 rounded-xl bg-violet-600 px-6 py-3 font-semibold text-white transition hover:bg-violet-500"
          >
            Back to Watch Party
          </button>
        </div>
      </section>
    );
  }

  const activeVideoUrl =
    currentVideo
      ? `https://www.youtube.com/watch?v=${currentVideo.videoId}`
      : party.videoUrl;

  const activeVideoSource =
    currentVideo ? "youtube" : party.videoSource;

  const youtubeVideoId =
    activeVideoSource === "youtube"
      ? currentVideo?.videoId ?? getYouTubeVideoId(activeVideoUrl)
      : null;

  const googleDriveFileId =
    activeVideoSource === "google-drive"
      ? getGoogleDriveFileId(activeVideoUrl)
      : null;

  const directVideoUrl =
    activeVideoSource === "website"
      ? getDirectVideoUrl(activeVideoUrl)
      : null;

  const safeExternalUrl = getSafeExternalUrl(activeVideoUrl);

  const isValidYouTube =
    activeVideoSource === "youtube" && youtubeVideoId !== null;

  const isValidGoogleDrive =
    activeVideoSource === "google-drive" &&
    googleDriveFileId !== null;

  const isDirectWebsiteVideo =
    activeVideoSource === "website" &&
    directVideoUrl !== null;

  const participants: Participant[] = [
    {
      name: party.hostName,
      username: party.hostUsername,
      role: "Host",
    },
  ];

  if (
    loggedInUser &&
    loggedInUser.username.toLowerCase() !==
      party.hostUsername.toLowerCase()
  ) {
    participants.push({
      name: loggedInUser.fullName,
      username: loggedInUser.username,
      role: "Viewer",
    });
  }

  function handleSendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedMessage = messageText.trim();

    if (!trimmedMessage || !partyId || !party) return;

    const newMessage: ChatMessage = {
      id: crypto.randomUUID(),
      senderName: loggedInUser?.fullName ?? party.hostName,
      senderUsername: loggedInUser?.username ?? party.hostUsername,
      message: trimmedMessage,
      createdAt: new Date().toISOString(),
    };

    const updatedMessages = [...messages, newMessage];

    try {
      localStorage.setItem(
        `kizunaWatchPartyChat_${partyId}`,
        JSON.stringify(updatedMessages)
      );
    } catch {
      // Keep the message visible if storage is unavailable.
    }

    setMessages(updatedMessages);
    setMessageText("");
  }

  return (
    <section className="watch-party-room min-h-screen px-6 py-12">
      <div className="mx-auto max-w-7xl">

        {/* Room Header */}
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-violet-400">
              Kizuna Watch Party
            </p>

            <h1 className="mt-2 text-3xl font-bold text-white">
              Watch Together
            </h1>

            <p className="mt-2 text-sm text-gray-400">
              Hosted by {party.hostName}
            </p>
          </div>

          <div className="rounded-xl border border-slate-700 bg-slate-900 px-5 py-3">
            <p className="text-xs text-gray-400">
              Invitation Code
            </p>

            <p className="mt-1 text-xl font-bold tracking-widest text-violet-400">
              {party.inviteCode}
            </p>
          </div>
        </div>

        {/* Main Room Layout */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">

          {/* Video Section */}
          <div className="space-y-6 lg:col-span-2">
            <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">

              {/* YouTube Synchronized Player */}
              {isValidYouTube && youtubeVideoId && (
                <YouTubeSyncPlayer
                  key={youtubeVideoId}
                  videoId={youtubeVideoId}
                  partyId={party.id}
                  username={
                    loggedInUser?.username ?? party.hostUsername
                  }
                  onVideoEnded={handleVideoEnded}
                  autoPlay={autoPlayVideoId === youtubeVideoId}
                />
              )}

              {/* Google Drive Player */}
              {isValidGoogleDrive && googleDriveFileId && (
                <div className="aspect-video bg-black">
                  <iframe
                    className="h-full w-full"
                    src={`https://drive.google.com/file/d/${googleDriveFileId}/preview`}
                    title="Kizuna Watch Party Google Drive Player"
                    allow="autoplay"
                    allowFullScreen
                  />
                </div>
              )}

              {/* Direct Website Video Player */}
              {isDirectWebsiteVideo && directVideoUrl && (
                <div className="aspect-video bg-black">
                  <video
                    ref={videoRef}
                    className="h-full w-full"
                    controls
                    playsInline
                    preload="metadata"
                    onLoadedMetadata={handleVideoLoaded}
                    onPlay={handleVideoPlay}
                    onPause={handleVideoPause}
                    onSeeked={handleVideoSeeked}
                    onTimeUpdate={handleVideoTimeUpdate}
                    onEnded={handleVideoEnded}
                  >
                    <source src={directVideoUrl} />
                    Your browser does not support HTML video playback.
                  </video>
                </div>
              )}

              {/* Invalid Link or Unsupported Website */}
              {!isValidYouTube &&
                !isValidGoogleDrive &&
                !isDirectWebsiteVideo && (
                  <div className="flex aspect-video items-center justify-center bg-black p-6">
                    <div className="max-w-md text-center">
                      <div className="text-6xl">🎬</div>

                      <h2 className="mt-5 text-xl font-semibold text-white">
                        {activeVideoSource === "website"
                          ? "Website Playback Not Supported"
                          : "Invalid Video Link"}
                      </h2>

                      <p className="mt-2 text-sm text-gray-400">
                        {activeVideoSource === "website"
                          ? "This link doesn't appear to be a direct video file. Some websites also prevent their content from being embedded in Kizuna."
                          : "We couldn't recognize this video link. Please check the URL."}
                      </p>

                      {safeExternalUrl && (
                        <a
                          href={safeExternalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-5 inline-block rounded-xl bg-violet-600 px-5 py-3 font-semibold text-white transition hover:bg-violet-500"
                        >
                          Open Original Website
                        </a>
                      )}
                    </div>
                  </div>
                )}

              <div className="p-5">
                <p className="text-sm text-gray-400">
                  Currently Playing
                </p>

                <p className="mt-1 font-semibold text-white">
                  {currentVideo?.title ?? "Original Party Video"}
                </p>

                <p className="mt-3 text-sm text-gray-400">
                  Video Source
                </p>

                <p className="mt-1 font-semibold capitalize text-white">
                  {activeVideoSource.replace("-", " ")}
                </p>

                <p className="mt-3 break-all text-sm text-violet-400">
                  {activeVideoUrl}
                </p>

                {isValidYouTube && (
                  <p className="mt-3 text-xs text-gray-500">
                    YouTube playback synchronization is currently a
                    local-browser prototype. If playback is blocked,
                    interact with the player in that tab first.
                  </p>
                )}

                {isValidGoogleDrive && (
                  <p className="mt-3 text-xs text-gray-500">
                    The Google Drive video must be shared with viewers
                    who have permission to access it. If it doesn't
                    play, check its sharing settings.
                  </p>
                )}

                {isDirectWebsiteVideo && (
                  <p className="mt-3 text-xs text-gray-500">
                    Direct video playback is synchronized between
                    supported Kizuna tabs in this browser.
                  </p>
                )}

                {safeExternalUrl && (
                  <a
                    href={safeExternalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-block text-sm font-semibold text-violet-400 hover:text-violet-300"
                  >
                    Open Original Video ↗
                  </a>
                )}
              </div>
            </div>

            {/* Auto-play Next Setting */}
            {isHost && (
              <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h2 className="font-bold text-white">
                      Auto-play Next
                    </h2>
                    <p className="mt-1 text-xs text-gray-400">
                      Automatically play the next approved video when the
                      current video finishes.
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={autoPlayNext}
                    onClick={handleToggleAutoPlayNext}
                    className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition ${
                      autoPlayNext ? "bg-violet-600" : "bg-slate-700"
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 rounded-full bg-white transition-transform ${
                        autoPlayNext ? "translate-x-6" : "translate-x-1"
                      }`}
                    />
                  </button>
                </div>

                <p className="mt-3 text-xs font-medium text-gray-400">
                  Auto-play is {autoPlayNext ? "ON" : "OFF"}.
                  {autoPlayNext
                    ? " The next approved video will start automatically."
                    : " The host must select Play Next manually."}
                </p>
              </div>
            )}

            {/* Playback History Controls */}
            {isHost && (
              <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="font-bold text-white">
                      Playback Navigation
                    </h2>

                    <p className="mt-1 text-xs text-gray-400">
                      Move through previously played videos.
                    </p>
                  </div>

                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={handlePlayPrevious}
                      disabled={history.back.length === 0}
                      className="flex-1 rounded-xl border border-slate-700 px-5 py-3 font-semibold text-gray-200 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40 sm:flex-none"
                    >
                      ⏮ Previous
                    </button>

                    <button
                      type="button"
                      onClick={handlePlayForward}
                      disabled={history.forward.length === 0}
                      className="flex-1 rounded-xl bg-violet-600 px-5 py-3 font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-40 sm:flex-none"
                    >
                      Next ⏭
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* YouTube Search */}
            <YouTubeSearch
              results={searchResults}
              isSearching={isSearching}
              error={searchError}
              onSearch={handleSearchYouTube}
              onAddToQueue={handleAddToQueue}
            />

            {/* Watch Party Queue */}
            <WatchPartyQueue
              queue={queue}
              isHost={Boolean(isHost)}
              currentUsername={loggedInUser?.username ?? ""}
              onApprove={handleApproveVideo}
              onReject={handleRejectVideo}
              onRemove={handleRemoveVideo}
              onPlayNext={handlePlayNext}
            />
          </div>

          {/* Party Information */}
          <div className="space-y-6">

            {/* Party Details */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
              <h2 className="text-xl font-bold text-white">
                Party Details
              </h2>

              <div className="mt-5 space-y-4 text-sm">
                <div className="flex justify-between gap-3">
                  <span className="text-gray-400">Host</span>
                  <span className="font-medium text-white">
                    {party.hostName}
                  </span>
                </div>

                <div className="flex justify-between gap-3">
                  <span className="text-gray-400">Status</span>
                  <span className="font-medium capitalize text-yellow-400">
                    {party.status}
                  </span>
                </div>

                <div className="flex justify-between gap-3">
                  <span className="text-gray-400">Source</span>
                  <span className="font-medium capitalize text-white">
                    {activeVideoSource.replace("-", " ")}
                  </span>
                </div>
              </div>
            </div>

            {/* Participants */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-xl font-bold text-white">
                  Participants
                </h2>

                <span className="rounded-full bg-violet-600/20 px-3 py-1 text-sm font-semibold text-violet-400">
                  {participants.length}
                </span>
              </div>

              <p className="mt-2 text-sm text-gray-400">
                {participants.length}{" "}
                {participants.length === 1 ? "person" : "people"} in this party
              </p>

              <div className="mt-5 space-y-3">
                {participants.map((participant) => (
                  <div
                    key={participant.username}
                    className="flex items-center gap-3 rounded-xl bg-slate-800 p-4"
                  >
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-violet-600 font-bold text-white">
                      {participant.name.charAt(0).toUpperCase()}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-white">
                        {participant.name}
                      </p>

                      <p className="text-xs text-gray-400">
                        @{participant.username}
                      </p>

                      <p className="mt-1 text-xs font-medium text-violet-400">
                        {participant.role}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full bg-green-500" />
                      <span className="text-xs text-green-400">
                        Online
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {participants.length === 1 && (
                <p className="mt-4 text-xs text-gray-500">
                  Waiting for other people to join this party.
                  Share your invitation code with friends!
                </p>
              )}
            </div>

            {/* Watch Party Chat */}
            <div className="flex flex-col overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">
              <div className="border-b border-slate-800 p-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold text-white">
                    Party Chat
                  </h2>

                  <span className="rounded-full bg-violet-600/20 px-3 py-1 text-xs font-semibold text-violet-400">
                    {messages.length} messages
                  </span>
                </div>

                <p className="mt-1 text-xs text-gray-400">
                  Chat with people watching together.
                </p>
              </div>

              {/* Messages */}
              <div className="max-h-80 min-h-40 space-y-4 overflow-y-auto p-5">
                {messages.length === 0 ? (
                  <div className="flex min-h-32 flex-col items-center justify-center text-center">
                    <span className="text-4xl">💬</span>

                    <p className="mt-3 font-medium text-gray-300">
                      No messages yet
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                      Start the conversation!
                    </p>
                  </div>
                ) : (
                  messages.map((chatMessage) => {
                    const isOwnMessage =
                      chatMessage.senderUsername.toLowerCase() ===
                      loggedInUser?.username.toLowerCase();

                    return (
                      <div
                        key={chatMessage.id}
                        className={`flex ${
                          isOwnMessage ? "justify-end" : "justify-start"
                        }`}
                      >
                        <div
                          className={`max-w-[90%] rounded-2xl px-4 py-3 ${
                            isOwnMessage
                              ? "rounded-br-sm bg-violet-600"
                              : "rounded-bl-sm bg-slate-800"
                          }`}
                        >
                          <p className="text-xs font-semibold text-violet-200">
                            {isOwnMessage ? "You" : chatMessage.senderName}
                          </p>

                          <p className="mt-1 whitespace-pre-wrap break-words text-sm text-white">
                            {chatMessage.message}
                          </p>

                          <p className="mt-2 text-right text-[10px] text-gray-300">
                            {new Date(chatMessage.createdAt).toLocaleTimeString(
                              [],
                              {
                                hour: "2-digit",
                                minute: "2-digit",
                              }
                            )}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Message Input */}
              <form
                onSubmit={handleSendMessage}
                className="border-t border-slate-800 p-4"
              >
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={messageText}
                    onChange={(event) => setMessageText(event.target.value)}
                    placeholder="Type a message..."
                    maxLength={1000}
                    className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-sm text-white outline-none transition placeholder:text-gray-500 focus:border-violet-500"
                  />

                  <button
                    type="submit"
                    disabled={!messageText.trim()}
                    className="shrink-0 rounded-xl bg-violet-600 px-4 py-3 font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Send
                  </button>
                </div>

                <p className="mt-2 text-[11px] text-gray-500">
                  Messages are saved in this browser for this party.
                </p>
              </form>
            </div>
          </div>
        </div>

        {/* Back Button */}
        <button
          onClick={() => navigate("/watch")}
          className="mt-8 rounded-xl border border-slate-700 px-5 py-3 font-medium text-gray-300 transition hover:bg-slate-800 hover:text-white"
        >
          ← Back to Watch Party
        </button>
      </div>
    </section>
  );
}

export default WatchPartyRoom;

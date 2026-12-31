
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
    const savedUser = sessionStorage.getItem("kizunaUser");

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

  const [autoPlayNext, setAutoPlayNext] = useState(true);

  const [autoPlayVideoId, setAutoPlayVideoId] =
    useState<string | null>(null);

  const [history, setHistory] = useState<WatchPartyHistoryState>({
    back: [],
    forward: [],
  });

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

  function resetPlaybackState() {
    if (!partyId || !party || !loggedInUser) return;

    savePlaybackState(partyId, {
      isPlaying: false,
      currentTime: 0,
      updatedAt: Date.now(),
      updatedBy: loggedInUser.username,
    });
  }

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

  function handleSearchYouTube(query: string) {
    if (!query.trim()) return;

    setSearchResults([]);
    setIsSearching(false);
    setSearchError(
      "Live YouTube search is not connected yet. We'll enable real YouTube results when the backend and YouTube Data API are integrated."
    );
  }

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

  function handleApproveVideo(itemId: string) {
    if (!partyId || !isHost || !loggedInUser) return;

    const updatedQueue = approveQueueVideo(
      partyId,
      itemId,
      loggedInUser.username
    );

    setQueue(updatedQueue);
  }

  function handleRejectVideo(itemId: string) {
    if (!partyId || !isHost || !loggedInUser) return;

    const updatedQueue = rejectQueueVideo(
      partyId,
      itemId,
      loggedInUser.username
    );

    setQueue(updatedQueue);
  }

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

  function handleVideoEnded() {
    if (!isHost || !autoPlayNext) return;

    const nextApprovedVideo = queue.find(
      (item) => item.status === "approved"
    );

    if (!nextApprovedVideo) return;

    handlePlayNext(nextApprovedVideo, true);
  }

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
      <section className="watch-party-room flex min-h-screen items-center justify-center px-6">
        <style>{`
          @media (max-width: 767px) {
            .watch-party-room .not-found-card {
              border-radius: 1.5rem;
              padding: 1.5rem;
            }
          }
        `}</style>

        <div className="not-found-card w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center">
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
      <style>{`
        .watch-party-room {
          --watch-accent: #78aaa3;
          --watch-accent-light: #a3c4b5;
          --watch-accent-soft: rgba(120, 170, 163, 0.12);
          --watch-accent-border: rgba(120, 170, 163, 0.25);
        }

        @media (max-width: 767px) {
          .watch-party-room {
            min-height: 100dvh;
            padding: 1.125rem 0.875rem calc(2rem + env(safe-area-inset-bottom));
            background: #0b0d17;
            color: #f5f5fa;
          }

          .watch-party-room > div {
            width: 100%;
            max-width: 100%;
          }

          /* Room heading */
          .watch-party-room .room-heading {
            margin-bottom: 1.25rem;
          }

          .watch-party-room .room-heading h1 {
            font-size: clamp(1.8rem, 7vw, 2.25rem);
            line-height: 1.15;
            letter-spacing: -0.04em;
          }

          .watch-party-room .room-heading .room-eyebrow {
            color: var(--watch-accent-light) !important;
            font-size: 0.68rem;
            letter-spacing: 0.16em;
          }

          .watch-party-room .room-invite {
            width: 100%;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 1rem;
            padding: 0.875rem 1rem;
            border-color: var(--watch-accent-border);
            background: rgba(120, 170, 163, 0.07);
            border-radius: 1rem;
          }

          .watch-party-room .room-invite p:last-child {
            margin-top: 0;
            color: var(--watch-accent-light);
            font-size: 1rem;
          }

          /* Main room layout */
          .watch-party-room .room-layout {
            display: flex;
            flex-direction: column;
            gap: 1rem;
          }

          .watch-party-room .room-video-column,
          .watch-party-room .room-info-column {
            width: 100%;
            min-width: 0;
            gap: 1rem;
          }

          /* Video player */
          .watch-party-room .room-player-card {
            overflow: hidden;
            border-radius: 1.25rem;
            border-color: rgba(120, 170, 163, 0.17);
            background: #131627;
            box-shadow: 0 12px 35px rgba(0, 0, 0, 0.2);
          }

          .watch-party-room .room-player-card > div:first-child {
            width: 100%;
          }

          .watch-party-room .room-player-card .aspect-video {
            width: 100%;
            aspect-ratio: 16 / 9;
          }

          .watch-party-room .room-player-details {
            padding: 1rem;
          }

          .watch-party-room .room-player-details > p {
            overflow-wrap: anywhere;
          }

          .watch-party-room .room-player-details .video-title {
            font-size: 1rem;
            line-height: 1.5;
          }

          /* General cards */
          .watch-party-room .room-card {
            padding: 1rem;
            border-radius: 1.25rem;
            border-color: rgba(120, 170, 163, 0.16);
            background: #131627;
          }

          .watch-party-room .room-card h2 {
            font-size: 1.05rem;
            letter-spacing: -0.02em;
          }

          /* Sea Glass accent replacements */
          .watch-party-room [class*="text-violet-"] {
            color: var(--watch-accent-light) !important;
          }

          .watch-party-room [class*="bg-violet-600"] {
            background-color: #659b91 !important;
          }

          .watch-party-room [class*="bg-violet-500"] {
            background-color: #78aaa3 !important;
          }

          .watch-party-room [class*="bg-violet-600/"] {
            background-color: rgba(120, 170, 163, 0.15) !important;
          }

          .watch-party-room [class*="border-violet-"] {
            border-color: var(--watch-accent-border) !important;
          }

          .watch-party-room [class*="focus:border-violet-"]:focus {
            border-color: var(--watch-accent) !important;
          }

          .watch-party-room [class*="focus:ring-violet-"]:focus {
            --tw-ring-color: rgba(120, 170, 163, 0.2) !important;
          }

          /* Buttons and touch targets */
          .watch-party-room button,
          .watch-party-room a {
            -webkit-tap-highlight-color: transparent;
          }

          .watch-party-room button {
            min-height: 42px;
          }

          .watch-party-room button:focus-visible,
          .watch-party-room a:focus-visible {
            outline: 2px solid var(--watch-accent);
            outline-offset: 3px;
          }

          /* Auto-play */
          .watch-party-room .room-autoplay {
            border-radius: 1.25rem;
            padding: 1rem;
            border-color: rgba(120, 170, 163, 0.16);
            background: #131627;
          }

          .watch-party-room .room-autoplay p {
            line-height: 1.5;
          }

          /* History controls */
          .watch-party-room .room-history {
            border-radius: 1.25rem;
            padding: 1rem;
            border-color: rgba(120, 170, 163, 0.16);
            background: #131627;
          }

          .watch-party-room .room-history-actions {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 0.625rem;
          }

          .watch-party-room .room-history-actions button {
            width: 100%;
            min-width: 0;
            padding-left: 0.75rem;
            padding-right: 0.75rem;
            font-size: 0.8rem;
          }

          /* Search and queue wrappers */
          .watch-party-room .room-search,
          .watch-party-room .room-queue {
            min-width: 0;
            overflow: hidden;
            border-radius: 1.25rem;
          }

          .watch-party-room .room-search > *,
          .watch-party-room .room-queue > * {
            max-width: 100%;
          }

          .watch-party-room .room-search input,
          .watch-party-room .room-queue input {
            min-width: 0;
            max-width: 100%;
            font-size: 16px;
          }

          /* Details and participants */
          .watch-party-room .room-details,
          .watch-party-room .room-participants {
            border-radius: 1.25rem;
            padding: 1rem;
            border-color: rgba(120, 170, 163, 0.16);
            background: #131627;
          }

          .watch-party-room .room-details h2,
          .watch-party-room .room-participants h2 {
            font-size: 1.05rem;
          }

          .watch-party-room .room-participant {
            padding: 0.75rem;
            border: 1px solid rgba(120, 170, 163, 0.08);
            border-radius: 1rem;
            background: rgba(255, 255, 255, 0.025);
          }

          /* Party chat */
          .watch-party-room .room-chat {
            border-radius: 1.25rem;
            border-color: rgba(120, 170, 163, 0.16);
            background: #131627;
          }

          .watch-party-room .room-chat-header {
            padding: 1rem;
            border-color: rgba(120, 170, 163, 0.14);
          }

          .watch-party-room .room-chat-messages {
            min-height: 220px;
            max-height: min(42vh, 360px);
            padding: 1rem;
            overscroll-behavior: contain;
          }

          .watch-party-room .room-chat-bubble {
            max-width: 88%;
            border: 1px solid rgba(120, 170, 163, 0.08);
            overflow-wrap: anywhere;
          }

          .watch-party-room .room-chat-bubble.own-message {
            border-color: rgba(120, 170, 163, 0.2);
            background: #456f69 !important;
          }

          .watch-party-room .room-chat-bubble.other-message {
            background: #20263a !important;
          }

          .watch-party-room .room-chat-bubble p:first-child {
            color: #c1ded4;
          }

          .watch-party-room .room-chat-form {
            padding: 0.875rem;
            border-color: rgba(120, 170, 163, 0.14);
          }

          .watch-party-room .room-chat-form input {
            min-width: 0;
            min-height: 46px;
            border-color: rgba(120, 170, 163, 0.2);
            background: #0b0d17;
            font-size: 16px;
          }

          .watch-party-room .room-chat-form button {
            min-height: 46px;
            padding-left: 1rem;
            padding-right: 1rem;
          }

          .watch-party-room .room-back-button {
            width: 100%;
            justify-content: center;
            margin-top: 1rem;
            border-color: rgba(120, 170, 163, 0.2);
            border-radius: 1rem;
          }

          /* Keep the not-found screen consistent */
          .watch-party-room .not-found-card {
            border-color: rgba(120, 170, 163, 0.2);
            border-radius: 1.5rem;
            background: #131627;
          }

          .watch-party-room .not-found-card h1 {
            color: #f5f5fa;
          }

          .watch-party-room .not-found-card p {
            color: #a1a1b5;
          }
        }

        @media (max-width: 380px) {
          .watch-party-room {
            padding-left: 0.7rem;
            padding-right: 0.7rem;
          }

          .watch-party-room .room-heading h1 {
            font-size: 1.75rem;
          }

          .watch-party-room .room-invite {
            align-items: flex-start;
            flex-direction: column;
            gap: 0.35rem;
          }

          .watch-party-room .room-chat-form {
            padding: 0.7rem;
          }

          .watch-party-room .room-chat-form button {
            padding-left: 0.8rem;
            padding-right: 0.8rem;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .watch-party-room *,
          .watch-party-room *::before,
          .watch-party-room *::after {
            scroll-behavior: auto !important;
            animation-duration: 0.01ms !important;
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>

      <div className="mx-auto max-w-7xl">

        {/* Room Header */}
        <div className="room-heading mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="room-eyebrow text-sm font-semibold uppercase tracking-wider text-violet-400">
              Kizuna Watch Party
            </p>

            <h1 className="mt-2 text-3xl font-bold text-white">
              Watch Together
            </h1>

            <p className="mt-2 text-sm text-gray-400">
              Hosted by {party.hostName}
            </p>
          </div>

          <div className="room-invite rounded-xl border border-slate-700 bg-slate-900 px-5 py-3">
            <p className="text-xs text-gray-400">
              Invitation Code
            </p>

            <p className="mt-1 text-xl font-bold tracking-widest text-violet-400">
              {party.inviteCode}
            </p>
          </div>
        </div>

        {/* Main Room Layout */}
        <div className="room-layout grid grid-cols-1 gap-6 lg:grid-cols-3">

          {/* Video Section */}
          <div className="room-video-column space-y-6 lg:col-span-2">
            <div className="room-player-card overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">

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

              <div className="room-player-details p-5">
                <p className="text-sm text-gray-400">
                  Currently Playing
                </p>

                <p className="video-title mt-1 font-semibold text-white">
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
              <div className="room-autoplay rounded-2xl border border-slate-800 bg-slate-900 p-5">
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
              <div className="room-history rounded-2xl border border-slate-800 bg-slate-900 p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="font-bold text-white">
                      Playback Navigation
                    </h2>

                    <p className="mt-1 text-xs text-gray-400">
                      Move through previously played videos.
                    </p>
                  </div>

                  <div className="room-history-actions flex gap-3">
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
            <div className="room-search">
              <YouTubeSearch
                results={searchResults}
                isSearching={isSearching}
                error={searchError}
                onSearch={handleSearchYouTube}
                onAddToQueue={handleAddToQueue}
              />
            </div>

            {/* Watch Party Queue */}
            <div className="room-queue">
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
          </div>

          {/* Party Information */}
          <div className="room-info-column space-y-6">

            {/* Party Details */}
            <div className="room-details rounded-2xl border border-slate-800 bg-slate-900 p-6">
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
            <div className="room-participants rounded-2xl border border-slate-800 bg-slate-900 p-6">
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
                    className="room-participant flex items-center gap-3 rounded-xl bg-slate-800 p-4"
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
            <div className="room-chat flex flex-col overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">
              <div className="room-chat-header border-b border-slate-800 p-5">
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

              <div className="room-chat-messages max-h-80 min-h-40 space-y-4 overflow-y-auto p-5">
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
                          className={`room-chat-bubble max-w-[90%] rounded-2xl px-4 py-3 ${
                            isOwnMessage
                              ? "own-message rounded-br-sm bg-violet-600"
                              : "other-message rounded-bl-sm bg-slate-800"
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

              <form
                onSubmit={handleSendMessage}
                className="room-chat-form border-t border-slate-800 p-4"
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

        <button
          onClick={() => navigate("/watch")}
          className="room-back-button mt-8 rounded-xl border border-slate-700 px-5 py-3 font-medium text-gray-300 transition hover:bg-slate-800 hover:text-white"
        >
          ← Back to Watch Party
        </button>
      </div>
    </section>
  );
}

export default WatchPartyRoom;

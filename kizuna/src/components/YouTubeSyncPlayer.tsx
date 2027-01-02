
import { useEffect, useRef } from "react";
import {
  getPlaybackState,
  savePlaybackState,
} from "../services/watchPartyPlaybackService";
import type {
  WatchPartyPlaybackState,
} from "../services/watchPartyPlaybackService";

declare global {
  namespace YT {
    class Player {
      constructor(
        element: HTMLElement,
        options: {
          videoId: string;
          playerVars?: Record<string, number>;
          events?: {
            onReady?: (event: { target: Player }) => void;
            onStateChange?: (event: {
              target: Player;
              data: number;
            }) => void;
          };
        }
      );

      playVideo(): void;
      pauseVideo(): void;
      seekTo(seconds: number, allowSeekAhead: boolean): void;
      getCurrentTime(): number;
      getPlayerState(): number;
      mute(): void;
      unMute(): void;
      destroy(): void;
    }

    const PlayerState: {
      PLAYING: number;
      PAUSED: number;
      ENDED: number;
    };
  }

  interface Window {
    YT?: {
      Player: typeof YT.Player;
      PlayerState: typeof YT.PlayerState;
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

let youtubeApiPromise: Promise<void> | null = null;

function loadYouTubeAPI(): Promise<void> {
  if (window.YT?.Player) {
    return Promise.resolve();
  }

  if (youtubeApiPromise) {
    return youtubeApiPromise;
  }

  youtubeApiPromise = new Promise<void>((resolve, reject) => {
    const scriptUrl = "https://www.youtube.com/iframe_api";

    let settled = false;

    const existingScript = document.querySelector<HTMLScriptElement>(
      `script[src="${scriptUrl}"]`
    );

    const previousCallback = window.onYouTubeIframeAPIReady;

    const cleanup = () => {
      if (existingScript) {
        existingScript.removeEventListener("error", handleError);
      }
    };

    const handleError = () => {
      if (settled) return;

      settled = true;
      cleanup();
      youtubeApiPromise = null;

      reject(new Error("Unable to load YouTube Player API."));
    };

    window.onYouTubeIframeAPIReady = () => {
      try {
        previousCallback?.();
      } finally {
        if (!settled) {
          settled = true;
          cleanup();
          resolve();
        }
      }
    };

    if (existingScript) {
      existingScript.addEventListener("error", handleError);
    } else {
      const script = document.createElement("script");

      script.src = scriptUrl;
      script.async = true;
      script.onerror = handleError;

      document.head.appendChild(script);
    }
  });

  return youtubeApiPromise;
}

type YouTubeSyncPlayerProps = {
  videoId: string;
  partyId: string;
  username: string;
  onVideoEnded: () => void;
  autoPlay?: boolean;
};

function YouTubeSyncPlayer({
  videoId,
  partyId,
  username,
  onVideoEnded,
  autoPlay = false,
}: YouTubeSyncPlayerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YT.Player | null>(null);

  const isApplyingRemotePlayback = useRef(false);
  const remotePlaybackTimeoutRef = useRef<number | undefined>(
    undefined
  );

  const lastSaveAt = useRef(0);

  const onVideoEndedRef = useRef(onVideoEnded);
  onVideoEndedRef.current = onVideoEnded;

  function applyPlaybackState(state: WatchPartyPlaybackState) {
    const player = playerRef.current;

    if (!player || state.updatedAt === 0) {
      return;
    }

    isApplyingRemotePlayback.current = true;

    if (remotePlaybackTimeoutRef.current !== undefined) {
      window.clearTimeout(remotePlaybackTimeoutRef.current);
    }

    const currentTime = player.getCurrentTime();

    if (Math.abs(currentTime - state.currentTime) > 1.5) {
      player.seekTo(state.currentTime, true);
    }

    const playerState = player.getPlayerState();

    if (
      state.isPlaying &&
      playerState !== window.YT?.PlayerState.PLAYING
    ) {
      player.playVideo();
    } else if (
      !state.isPlaying &&
      playerState === window.YT?.PlayerState.PLAYING
    ) {
      player.pauseVideo();
    }

    remotePlaybackTimeoutRef.current = window.setTimeout(() => {
      isApplyingRemotePlayback.current = false;
      remotePlaybackTimeoutRef.current = undefined;
    }, 650);
  }

  function updatePlaybackState(isPlaying: boolean) {
    const player = playerRef.current;

    if (!player || isApplyingRemotePlayback.current) {
      return;
    }

    savePlaybackState(partyId, {
      isPlaying,
      currentTime: player.getCurrentTime(),
      updatedAt: Date.now(),
      updatedBy: username,
    });
  }

  useEffect(() => {
    let cancelled = false;
    let syncInterval: number | undefined;

    async function initializePlayer() {
      try {
        await loadYouTubeAPI();

        if (cancelled || !containerRef.current || !window.YT) {
          return;
        }

        const player = new window.YT.Player(containerRef.current, {
          videoId,
          playerVars: {
            enablejsapi: 1,
            playsinline: 1,
            autoplay: autoPlay ? 1 : 0,
            rel: 0,
          },
          events: {
            onReady: (event) => {
              if (cancelled) {
                event.target.destroy();
                return;
              }

              playerRef.current = event.target;

              if (autoPlay) {
                // Muted autoplay is more likely to be permitted.
                event.target.mute();
                event.target.playVideo();
              } else {
                // Restore saved playback state for normal video loading.
                applyPlaybackState(getPlaybackState(partyId));
              }

              syncInterval = window.setInterval(() => {
                const currentPlayer = playerRef.current;

                if (
                  !currentPlayer ||
                  currentPlayer.getPlayerState() !==
                    window.YT?.PlayerState.PLAYING ||
                  isApplyingRemotePlayback.current
                ) {
                  return;
                }

                const now = Date.now();

                if (now - lastSaveAt.current < 1000) {
                  return;
                }

                lastSaveAt.current = now;
                updatePlaybackState(true);
              }, 500);
            },

            onStateChange: (event) => {
              if (
                event.data === window.YT?.PlayerState.ENDED
              ) {
                if (!isApplyingRemotePlayback.current) {
                  updatePlaybackState(false);
                  onVideoEndedRef.current();
                }

                return;
              }

              if (isApplyingRemotePlayback.current) {
                return;
              }

              if (
                event.data === window.YT?.PlayerState.PLAYING
              ) {
                updatePlaybackState(true);
              }

              if (
                event.data === window.YT?.PlayerState.PAUSED
              ) {
                updatePlaybackState(false);
              }
            },
          },
        });

        playerRef.current = player;
      } catch (error) {
        if (!cancelled) {
          console.error(
            "YouTube player initialization failed:",
            error
          );
        }
      }
    }

    void initializePlayer();

    return () => {
      cancelled = true;

      if (syncInterval !== undefined) {
        window.clearInterval(syncInterval);
      }

      if (remotePlaybackTimeoutRef.current !== undefined) {
        window.clearTimeout(remotePlaybackTimeoutRef.current);
        remotePlaybackTimeoutRef.current = undefined;
      }

      isApplyingRemotePlayback.current = false;

      playerRef.current?.destroy();
      playerRef.current = null;
    };
  }, [videoId, partyId, username, autoPlay]);

  useEffect(() => {
    function handleStorageChange(event: StorageEvent) {
      if (
        event.key !== `kizunaWatchPartyPlayback_${partyId}`
      ) {
        return;
      }

      applyPlaybackState(getPlaybackState(partyId));
    }

    window.addEventListener("storage", handleStorageChange);

    return () => {
      window.removeEventListener("storage", handleStorageChange);
    };
  }, [partyId]);

  return (
    <div className="kizuna-youtube-player">
      <div
        ref={containerRef}
        className="kizuna-youtube-player-frame"
      />

      <style>{`
        .kizuna-youtube-player {
          position: relative;
          width: 100%;
          aspect-ratio: 16 / 9;
          overflow: hidden;
          border: 1px solid var(--border);
          border-radius: 16px;
          background: #000;
          box-shadow: 0 12px 35px rgba(0,0,0,0.18);
        }

        .kizuna-youtube-player-frame {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          overflow: hidden;
          background: #000;
        }

        .kizuna-youtube-player-frame iframe {
          display: block;
          width: 100%;
          height: 100%;
          border: 0;
        }

        @media (max-width: 640px) {
          .kizuna-youtube-player {
            border-radius: 12px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .kizuna-youtube-player {
            scroll-behavior: auto;
          }
        }
      `}</style>
    </div>
  );
}

export default YouTubeSyncPlayer;

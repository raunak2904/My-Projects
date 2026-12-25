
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

  youtubeApiPromise = new Promise((resolve, reject) => {
    const existingScript = document.querySelector(
      'script[src="https://www.youtube.com/iframe_api"]'
    );

    const previousCallback = window.onYouTubeIframeAPIReady;

    window.onYouTubeIframeAPIReady = () => {
      previousCallback?.();
      resolve();
    };

    if (!existingScript) {
      const script = document.createElement("script");

      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;

      script.onerror = () => {
        youtubeApiPromise = null;
        reject(new Error("Unable to load YouTube Player API."));
      };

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
  const lastSaveAt = useRef(0);

  const onVideoEndedRef = useRef(onVideoEnded);
  onVideoEndedRef.current = onVideoEnded;

  function applyPlaybackState(state: WatchPartyPlaybackState) {
    const player = playerRef.current;

    if (!player || state.updatedAt === 0) {
      return;
    }

    isApplyingRemotePlayback.current = true;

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

    window.setTimeout(() => {
      isApplyingRemotePlayback.current = false;
    }, 500);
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
          },
          events: {
            onReady: (event) => {
              if (cancelled) {
                return;
              }

              playerRef.current = event.target;

              if (autoPlay) {
                // Browsers are more likely to permit muted autoplay.
                // Do not restore the previous video's paused state here.
                event.target.mute();
                event.target.playVideo();
              } else {
                // Restore the saved party playback state only for
                // normal video loading, not automatic transitions.
                applyPlaybackState(getPlaybackState(partyId));
              }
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
      } catch (error) {
        console.error(
          "YouTube player initialization failed:",
          error
        );
      }
    }

    void initializePlayer();

    return () => {
      cancelled = true;

      if (syncInterval !== undefined) {
        window.clearInterval(syncInterval);
      }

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
    <div className="aspect-video bg-black">
      <div
        ref={containerRef}
        className="h-full w-full"
      />
    </div>
  );
}

export default YouTubeSyncPlayer;


export type WatchPartyPlaybackState = {
  isPlaying: boolean;
  currentTime: number;
  updatedAt: number;
  updatedBy: string;
};

// Generate a separate storage key for every party.
function getPlaybackStorageKey(partyId: string): string {
  return `kizunaWatchPartyPlayback_${partyId}`;
}

// Get the saved playback state.
export function getPlaybackState(
  partyId: string
): WatchPartyPlaybackState {
  try {
    const savedState = localStorage.getItem(
      getPlaybackStorageKey(partyId)
    );

    if (!savedState) {
      return {
        isPlaying: false,
        currentTime: 0,
        updatedAt: 0,
        updatedBy: "",
      };
    }

    const parsedState: unknown = JSON.parse(savedState);

    if (
      typeof parsedState !== "object" ||
      parsedState === null
    ) {
      throw new Error("Invalid playback state");
    }

    const state = parsedState as Partial<WatchPartyPlaybackState>;

    if (
      typeof state.isPlaying !== "boolean" ||
      typeof state.currentTime !== "number" ||
      typeof state.updatedAt !== "number" ||
      typeof state.updatedBy !== "string"
    ) {
      throw new Error("Invalid playback state properties");
    }

    return {
      isPlaying: state.isPlaying,
      currentTime: state.currentTime,
      updatedAt: state.updatedAt,
      updatedBy: state.updatedBy,
    };
  } catch {
    return {
      isPlaying: false,
      currentTime: 0,
      updatedAt: 0,
      updatedBy: "",
    };
  }
}

// Save the latest playback state.
export function savePlaybackState(
  partyId: string,
  state: WatchPartyPlaybackState
): void {
  localStorage.setItem(
    getPlaybackStorageKey(partyId),
    JSON.stringify(state)
  );
}

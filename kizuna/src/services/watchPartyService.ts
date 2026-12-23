
import type { WatchParty } from "../types/watchParty";

const WATCH_PARTIES_KEY = "kizunaWatchParties";

// Get all watch parties
export function getWatchParties(): WatchParty[] {
  try {
    const savedParties = localStorage.getItem(WATCH_PARTIES_KEY);

    return savedParties
      ? (JSON.parse(savedParties) as WatchParty[])
      : [];
  } catch {
    return [];
  }
}

// Save all watch parties
export function saveWatchParties(
  parties: WatchParty[]
): void {
  localStorage.setItem(
    WATCH_PARTIES_KEY,
    JSON.stringify(parties)
  );
}

// Generate a unique party ID
function generatePartyId(): string {
  return crypto.randomUUID();
}

// Generate an invitation code
function generateInviteCode(): string {
  return crypto.randomUUID()
    .replace(/-/g, "")
    .slice(0, 8)
    .toUpperCase();
}

// Create a new watch party
export function createWatchParty(
  partyData: Omit<WatchParty, "id" | "inviteCode">
): WatchParty {
  const existingParties = getWatchParties();

  let inviteCode = generateInviteCode();

  while (
    existingParties.some(
      (party) => party.inviteCode === inviteCode
    )
  ) {
    inviteCode = generateInviteCode();
  }

  const newParty: WatchParty = {
    ...partyData,
    id: generatePartyId(),
    inviteCode,
  };

  saveWatchParties([newParty, ...existingParties]);

  return newParty;
}

// Find a party using its invitation code
export function getWatchPartyByCode(
  inviteCode: string
): WatchParty | undefined {
  const normalizedCode = inviteCode.trim().toUpperCase();

  return getWatchParties().find(
    (party) => party.inviteCode === normalizedCode
  );
}

// Find a party using its ID
export function getWatchPartyById(
  partyId: string
): WatchParty | undefined {
  return getWatchParties().find(
    (party) => party.id === partyId
  );
}

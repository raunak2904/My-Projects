
export type UserProfile = {
  fullName: string;
  username: string;
  email: string;
  bio?: string;
  location?: string;
  interests?: string;
  profileImage?: string;
  coverImage?: string;
};

type StoredAccount = UserProfile & {
  passwordHash: string;
  passwordSalt: string;
};

const ACCOUNT_KEY = "kizunaAccount";
const USERS_KEY = "kizunaUsers";

// Generate a secure password hash using the browser's Web Crypto API.
async function hashPassword(
  password: string,
  salt: string
): Promise<string> {
  const encoder = new TextEncoder();

  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );

  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: encoder.encode(salt),
      iterations: 210000,
      hash: "SHA-256",
    },
    keyMaterial,
    256
  );

  return Array.from(new Uint8Array(derivedBits))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

// Convert a stored account into a public profile.
function toUserProfile(account: StoredAccount): UserProfile {
  return {
    fullName: account.fullName,
    username: account.username,
    email: account.email,
    ...(account.bio !== undefined && { bio: account.bio }),
    ...(account.location !== undefined && {
      location: account.location,
    }),
    ...(account.interests !== undefined && {
      interests: account.interests,
    }),
    ...(account.profileImage !== undefined && {
      profileImage: account.profileImage,
    }),
    ...(account.coverImage !== undefined && {
      coverImage: account.coverImage,
    }),
  };
}

// Read all registered accounts.
// Also supports migrating the old single-account storage.
function getStoredAccounts(): StoredAccount[] {
  let accounts: StoredAccount[] = [];

  try {
    accounts = JSON.parse(
      localStorage.getItem(USERS_KEY) || "[]"
    ) as StoredAccount[];

    if (!Array.isArray(accounts)) {
      accounts = [];
    }
  } catch {
    accounts = [];
  }

  try {
    const oldAccount = localStorage.getItem(ACCOUNT_KEY);

    if (oldAccount) {
      const account = JSON.parse(oldAccount) as StoredAccount;

      const alreadyExists = accounts.some(
        (item) =>
          item.email.toLowerCase() === account.email.toLowerCase()
      );

      if (!alreadyExists) {
        accounts.push(account);
      }
    }
  } catch {
    // Ignore invalid legacy account data.
  }

  return accounts;
}

// Get the public profiles of all registered users.
// Used by Kizuna's user search and messaging features.
export function getRegisteredUsers(): UserProfile[] {
  return getStoredAccounts().map(toUserProfile);
}

// Register a new account.
export async function registerAccount(
  profile: UserProfile,
  password: string
): Promise<void> {
  const accounts = getStoredAccounts();

  const email = profile.email.trim().toLowerCase();
  const username = profile.username.trim().replace(/^@/, "").toLowerCase();

  if (
    accounts.some(
      (account) => account.email.toLowerCase() === email
    )
  ) {
    throw new Error("An account with this email already exists.");
  }

  if (
    accounts.some(
      (account) => account.username.toLowerCase() === username
    )
  ) {
    throw new Error("This username is already taken.");
  }

  const saltArray = crypto.getRandomValues(new Uint8Array(16));

  const salt = Array.from(saltArray)
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");

  const passwordHash = await hashPassword(password, salt);

  const newAccount: StoredAccount = {
    ...profile,
    username,
    email,
    passwordHash,
    passwordSalt: salt,
  };

  accounts.push(newAccount);

  localStorage.setItem(USERS_KEY, JSON.stringify(accounts));

  // Keep the currently active account compatible with existing features.
  localStorage.setItem(ACCOUNT_KEY, JSON.stringify(newAccount));
}

// Authenticate an existing account.
export async function authenticateAccount(
  email: string,
  password: string
): Promise<UserProfile | null> {
  const accounts = getStoredAccounts();

  const account = accounts.find(
    (item) =>
      item.email.toLowerCase() === email.trim().toLowerCase()
  );

  if (!account || !account.passwordHash || !account.passwordSalt) {
    return null;
  }

  const passwordHash = await hashPassword(
    password,
    account.passwordSalt
  );

  if (passwordHash !== account.passwordHash) {
    return null;
  }

  // Save migrated accounts and update the active account.
  localStorage.setItem(USERS_KEY, JSON.stringify(accounts));
  localStorage.setItem(ACCOUNT_KEY, JSON.stringify(account));

  return toUserProfile(account);
}

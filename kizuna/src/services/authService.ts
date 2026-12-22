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

// Register a new account.
export async function registerAccount(
  profile: UserProfile,
  password: string
): Promise<void> {
  const existingAccount = localStorage.getItem(ACCOUNT_KEY);

  if (existingAccount) {
    const account = JSON.parse(existingAccount) as StoredAccount;

    if (account.email.toLowerCase() === profile.email.toLowerCase()) {
      throw new Error("An account with this email already exists.");
    }

    throw new Error(
      "An account already exists in this frontend demo."
    );
  }

  const saltArray = crypto.getRandomValues(new Uint8Array(16));

  const salt = Array.from(saltArray)
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");

  const passwordHash = await hashPassword(password, salt);

  const newAccount: StoredAccount = {
    ...profile,
    passwordHash,
    passwordSalt: salt,
  };

  localStorage.setItem(ACCOUNT_KEY, JSON.stringify(newAccount));
}

// Authenticate an existing account.
export async function authenticateAccount(
  email: string,
  password: string
): Promise<UserProfile | null> {
  const savedAccount = localStorage.getItem(ACCOUNT_KEY);

  if (!savedAccount) {
    return null;
  }

  const account = JSON.parse(savedAccount) as StoredAccount;

  if (email.trim().toLowerCase() !== account.email.toLowerCase()) {
    return null;
  }

  if (!account.passwordHash || !account.passwordSalt) {
    return null;
  }

  const passwordHash = await hashPassword(
    password,
    account.passwordSalt
  );

  if (passwordHash !== account.passwordHash) {
    return null;
  }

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

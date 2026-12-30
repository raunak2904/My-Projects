
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

type AccountType = "public" | "private" | "professional";

const STORAGE_KEY = "kizunaProfilePrivacy";

const accountOptions: {
  type: AccountType;
  title: string;
  subtitle: string;
  description: string;
  features: string[];
}[] = [
  {
    type: "public",
    title: "Public Account",
    subtitle: "Open to everyone",
    description:
      "Make your profile discoverable and allow anyone to view your public posts.",
    features: [
      "Anyone can discover your profile.",
      "Anyone can view your public posts.",
      "People can follow you directly.",
    ],
  },
  {
    type: "private",
    title: "Private Account",
    subtitle: "You control your audience",
    description:
      "Choose who gets access to your protected profile content by approving followers.",
    features: [
      "Only approved followers can view protected content.",
      "You control incoming follow requests.",
      "Your profile content stays limited to your audience.",
    ],
  },
  {
    type: "professional",
    title: "Professional Account",
    subtitle: "Built for creators and businesses",
    description:
      "Establish your professional presence and prepare your account for creator and business tools.",
    features: [
      "Designed for creators, brands and businesses.",
      "Professional profile and account tools.",
      "Analytics and audience insights planned.",
    ],
  },
];

function getCurrentUsername(): string {
  try {
    const user = sessionStorage.getItem("kizunaUser");

    if (!user) return "";

    return JSON.parse(user).username?.toLowerCase() || "";
  } catch {
    return "";
  }
}

function getSavedAccountType(username: string): AccountType {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    const value = saved[username];

    if (
      value === "private" ||
      value === "professional" ||
      value === "public"
    ) {
      return value;
    }

    return "public";
  } catch {
    return "public";
  }
}

function ProfilePrivacy() {
  const [username] = useState(getCurrentUsername);
  const [accountType, setAccountType] = useState<AccountType | null>(null);

  useEffect(() => {
    if (!username) return;

    setAccountType(getSavedAccountType(username));
  }, [username]);

  const handleAccountTypeChange = (value: AccountType) => {
    if (!username) return;

    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");

      saved[username] = value;

      localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
      setAccountType(value);
    } catch {
      // Preserve the current selection if browser storage is unavailable.
    }
  };

  if (!username) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-10">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Please log in to manage your account type.
        </p>
        <Link
          to="/login"
          className="mt-4 inline-block text-sm font-semibold text-violet-600 hover:text-violet-500"
        >
          Log in
        </Link>
      </main>
    );
  }

  if (!accountType) return null;

  return (
    <main className="min-h-[60vh] px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-2xl">
        <Link
          to="/settings"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-violet-600 dark:text-slate-400 dark:hover:text-violet-400"
        >
          <span aria-hidden="true">←</span>
          Back to Settings
        </Link>

        <div className="mt-8">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-violet-500">
            Account preferences
          </p>

          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            Account type and privacy
          </h1>

          <p className="mt-3 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
            Choose how you want to use Kizuna. Your account type determines
            your intended audience and the tools available to you.
          </p>
        </div>

        <div className="mt-8 space-y-4">
          {accountOptions.map((option) => {
            const selected = accountType === option.type;

            return (
              <button
                key={option.type}
                type="button"
                onClick={() => handleAccountTypeChange(option.type)}
                aria-pressed={selected}
                className={`w-full rounded-2xl border p-5 text-left transition duration-200 ${
                  selected
                    ? "border-violet-500 bg-violet-50/70 shadow-sm dark:bg-violet-500/10"
                    : "border-slate-200 bg-white hover:border-violet-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700 dark:hover:bg-slate-800/60"
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-bold text-slate-900 dark:text-white">
                        {option.title}
                      </h2>

                      {option.type === "professional" && (
                        <span className="rounded-full bg-violet-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">
                          Creator & Business
                        </span>
                      )}
                    </div>

                    <p className="mt-1 text-xs font-medium text-violet-600 dark:text-violet-400">
                      {option.subtitle}
                    </p>
                  </div>

                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition ${
                      selected
                        ? "border-violet-600 bg-violet-600 text-white"
                        : "border-slate-300 dark:border-slate-600"
                    }`}
                  >
                    {selected && (
                      <span className="text-xs font-bold">✓</span>
                    )}
                  </span>
                </div>

                <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {option.description}
                </p>

                <div className="mt-4 space-y-2">
                  {option.features.map((feature) => (
                    <div
                      key={feature}
                      className="flex items-start gap-2 text-xs text-slate-500 dark:text-slate-400"
                    >
                      <span className="mt-0.5 text-violet-500">✓</span>
                      <span>{feature}</span>
                    </div>
                  ))}
                </div>

                {selected && (
                  <div className="mt-4 border-t border-violet-200 pt-3 dark:border-violet-500/20">
                    <span className="text-xs font-semibold text-violet-700 dark:text-violet-300">
                      Currently selected
                    </span>
                  </div>
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900/60">
          <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            Account type preferences are currently saved locally in this
            browser. Private-profile access restrictions, professional
            analytics and creator tools will be connected during backend
            development.
          </p>
        </div>
      </div>
    </main>
  );
}

export default ProfilePrivacy;

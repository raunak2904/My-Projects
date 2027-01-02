
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  createWatchParty,
  getWatchPartyByCode,
} from "../services/watchPartyService";

import type {
  WatchParty as WatchPartyType,
  WatchPartyVideoSource,
} from "../types/watchParty";

type UserProfile = {
  fullName: string;
  username: string;
  email: string;
};

type PillPosition = {
  left: number;
  width: number;
  height: number;
  top: number;
};

function getLoggedInUser(): UserProfile | null {
  try {
    const savedUser = sessionStorage.getItem("kizunaUser");
    return savedUser ? (JSON.parse(savedUser) as UserProfile) : null;
  } catch {
    return null;
  }
}

const primaryTextStyle = { color: "var(--text-primary)" };
const secondaryTextStyle = { color: "var(--text-secondary)" };

const surfaceStyle = {
  backgroundColor: "var(--bg-secondary)",
  borderColor: "var(--border)",
};

const inputStyle = {
  backgroundColor: "var(--bg-primary)",
  color: "var(--text-primary)",
  borderColor: "var(--border)",
};

const emptyPillPosition: PillPosition = {
  left: 0,
  width: 0,
  height: 0,
  top: 0,
};

const sourceOptions: {
  value: WatchPartyVideoSource;
  icon: string;
  title: string;
  description: string;
  detail: string;
}[] = [
  {
    value: "youtube",
    icon: "▶",
    title: "YouTube",
    description: "Watch together",
    detail: "Videos, live streams and more",
  },
  {
    value: "google-drive",
    icon: "☁",
    title: "Google Drive",
    description: "Your personal videos",
    detail: "Share accessible Drive videos",
  },
  {
    value: "website",
    icon: "◎",
    title: "Other Website",
    description: "External video links",
    detail: "Supported video URLs",
  },
];

function WatchParty() {
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<"create" | "join">("create");
  const [videoSource, setVideoSource] =
    useState<WatchPartyVideoSource>("youtube");

  const [videoUrl, setVideoUrl] = useState("");
  const [partyCode, setPartyCode] = useState("");

  const [createdParty, setCreatedParty] =
    useState<WatchPartyType | null>(null);

  const [joinedParty, setJoinedParty] =
    useState<WatchPartyType | null>(null);

  const [errorMessage, setErrorMessage] = useState("");
  const [copied, setCopied] = useState(false);

  const tabContainerRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const sourceContainerRef = useRef<HTMLDivElement>(null);
  const sourceRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const [tabPill, setTabPill] =
    useState<PillPosition>(emptyPillPosition);

  const [sourcePill, setSourcePill] =
    useState<PillPosition>(emptyPillPosition);

  const getPillPosition = (
    element: HTMLElement | null | undefined,
    container: HTMLElement | null
  ): PillPosition | null => {
    if (!element || !container) return null;

    const containerRect = container.getBoundingClientRect();
    const elementRect = element.getBoundingClientRect();

    return {
      left: elementRect.left - containerRect.left,
      width: elementRect.width,
      height: elementRect.height,
      top: elementRect.top - containerRect.top,
    };
  };

  useEffect(() => {
    const update = () => {
      const position = getPillPosition(
        tabRefs.current[activeTab] ?? null,
        tabContainerRef.current
      );

      if (position) setTabPill(position);
    };

    const frame = requestAnimationFrame(update);
    window.addEventListener("resize", update);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", update);
    };
  }, [activeTab]);

  useEffect(() => {
    const update = () => {
      const position = getPillPosition(
        sourceRefs.current[videoSource] ?? null,
        sourceContainerRef.current
      );

      if (position) setSourcePill(position);
    };

    const frame = requestAnimationFrame(update);
    window.addEventListener("resize", update);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", update);
    };
  }, [videoSource]);

  const handleCreateParty = () => {
    setErrorMessage("");

    const user = getLoggedInUser();

    if (!user) {
      setErrorMessage("Please log in before creating a watch party.");
      return;
    }

    const trimmedUrl = videoUrl.trim();

    if (!trimmedUrl) {
      setErrorMessage("Please enter a video URL.");
      return;
    }

    try {
      const parsedUrl = new URL(trimmedUrl);

      if (
        parsedUrl.protocol !== "https:" &&
        parsedUrl.protocol !== "http:"
      ) {
        setErrorMessage("Please enter a valid video URL.");
        return;
      }
    } catch {
      setErrorMessage("Please enter a valid video URL.");
      return;
    }

    try {
      const newParty = createWatchParty({
        hostUsername: user.username,
        hostName: user.fullName,
        videoSource,
        videoUrl: trimmedUrl,
        status: "waiting",
        createdAt: new Date().toISOString(),
      });

      setCreatedParty(newParty);
      setVideoUrl("");
      setCopied(false);
    } catch {
      setErrorMessage(
        "Something went wrong while creating your party. Please try again."
      );
    }
  };

  const handleJoinParty = () => {
    setErrorMessage("");
    setJoinedParty(null);

    const user = getLoggedInUser();

    if (!user) {
      setErrorMessage("Please log in before joining a watch party.");
      return;
    }

    const trimmedCode = partyCode.trim();

    if (!trimmedCode) {
      setErrorMessage("Please enter a party invitation code.");
      return;
    }

    try {
      const party = getWatchPartyByCode(trimmedCode);

      if (!party) {
        setErrorMessage(
          "No watch party found with this invitation code."
        );
        return;
      }

      setJoinedParty(party);
    } catch {
      setErrorMessage(
        "Something went wrong while finding the party. Please try again."
      );
    }
  };

  const handleEnterPartyRoom = (party: WatchPartyType) => {
    navigate(`/watch/party/${party.id}`);
  };

  const handleTabChange = (tab: "create" | "join") => {
    setActiveTab(tab);
    setErrorMessage("");
    setJoinedParty(null);
  };

  const handleSourceChange = (source: WatchPartyVideoSource) => {
    setVideoSource(source);
    setErrorMessage("");
  };

  const handleCopyCode = async () => {
    if (!createdParty) return;

    try {
      await navigator.clipboard.writeText(createdParty.inviteCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setErrorMessage("Unable to copy the code. Please copy it manually.");
    }
  };

  const renderError = () =>
    errorMessage ? (
      <div
        role="alert"
        className="flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-500"
      >
        <span aria-hidden="true">!</span>
        <span>{errorMessage}</span>
      </div>
    ) : null;

  return (
    <section
      className="watch-party-lobby relative min-h-screen overflow-hidden px-4 py-12 transition-colors duration-300 sm:px-6 md:py-16"
      style={{
        backgroundColor: "var(--bg-primary)",
        color: "var(--text-primary)",
      }}
    >
      <style>{`
        .watch-party-lobby {
          --watch-accent: #78aaa3;
          --watch-accent-soft: rgba(120, 170, 163, 0.12);
          --watch-accent-border: rgba(120, 170, 163, 0.32);
        }

        .watch-party-lobby button {
          -webkit-tap-highlight-color: transparent;
        }

        .watch-party-lobby button:focus-visible,
        .watch-party-lobby input:focus-visible {
          outline: 2px solid var(--watch-accent);
          outline-offset: 3px;
        }

        @media (max-width: 767px) {
          .watch-party-lobby {
            padding: 1rem 0.875rem calc(6.5rem + env(safe-area-inset-bottom));
          }

          .watch-party-lobby header {
            margin-bottom: 1.25rem;
          }

          .watch-party-lobby header h1 {
            font-size: clamp(2rem, 8vw, 2.65rem);
            line-height: 1.12;
          }

          .watch-party-lobby header p {
            margin-top: 0.75rem;
            font-size: 0.85rem;
            line-height: 1.55;
          }

          .watch-party-lobby main {
            padding: 1rem;
            border-radius: 1.4rem;
            box-shadow: 0 12px 35px rgba(0, 0, 0, 0.14);
          }

          .watch-party-lobby main > div:first-child {
            margin-bottom: 1.25rem;
          }

          .watch-party-lobby main h2 {
            font-size: 1.35rem;
            line-height: 1.35;
          }

          .watch-party-lobby main button {
            min-height: 44px;
          }

          .watch-party-lobby input {
            min-width: 0;
            font-size: 16px;
          }

          .watch-party-lobby input::placeholder {
            opacity: 0.65;
          }

          .watch-party-lobby .watch-source-grid {
            grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: 0.5rem;
          }

          .watch-party-lobby .watch-source-card {
            min-width: 0;
            min-height: 84px;
            padding: 0.7rem 0.5rem;
            border-radius: 0.9rem;
            display: flex;
            flex-direction: column;
            align-items: flex-start;
            justify-content: center;
            gap: 0.45rem;
          }

          .watch-party-lobby .watch-source-card .watch-source-icon {
            width: 2rem;
            height: 2rem;
            border-radius: 0.65rem;
            font-size: 1rem;
          }

          .watch-party-lobby .watch-source-card .watch-source-title {
            margin: 0;
            font-size: 0.72rem;
            line-height: 1.25;
            overflow-wrap: anywhere;
          }

          .watch-party-lobby .watch-source-card .watch-source-description,
          .watch-party-lobby .watch-source-card .watch-source-detail {
            display: none;
          }

          .watch-party-lobby .watch-source-card .watch-source-check {
            position: absolute;
            top: 0.45rem;
            right: 0.45rem;
            width: 1rem;
            height: 1rem;
            font-size: 0.6rem;
          }

          .watch-party-lobby .watch-source-pill {
            border-radius: 0.9rem;
          }

          .watch-party-lobby .watch-tab-container {
            margin-bottom: 1.5rem;
            padding: 0.25rem;
            border-radius: 0.9rem;
          }

          .watch-party-lobby .watch-tab-button {
            min-width: 0;
            min-height: 42px;
            padding: 0.65rem 0.25rem;
            border-radius: 0.7rem;
            font-size: 0.78rem;
            white-space: nowrap;
          }

          .watch-party-lobby .watch-tab-button span {
            margin-right: 0.3rem;
          }

          .watch-party-lobby .watch-create-button {
            min-height: 48px;
            border-radius: 0.9rem;
            padding: 0.85rem 1rem;
            font-size: 0.9rem;
          }

          .watch-party-lobby .watch-url-field {
            border-radius: 0.9rem;
          }

          .watch-party-lobby .watch-url-field input {
            padding-top: 0.9rem;
            padding-bottom: 0.9rem;
          }

          .watch-party-lobby aside {
            display: none;
          }

          .watch-party-lobby .watch-footer {
            margin-top: 1.5rem;
          }

          .watch-party-lobby .watch-footer {
            font-size: 0.7rem;
          }

          .watch-party-lobby .watch-success-card {
            padding: 1rem;
            border-radius: 1rem;
          }
        }

        @media (max-width: 360px) {
          .watch-party-lobby {
            padding-right: 0.65rem;
            padding-left: 0.65rem;
          }

          .watch-party-lobby main {
            padding: 0.8rem;
          }

          .watch-party-lobby .watch-source-grid {
            gap: 0.35rem;
          }

          .watch-party-lobby .watch-source-card {
            padding: 0.6rem 0.35rem;
          }

          .watch-party-lobby .watch-source-card .watch-source-title {
            font-size: 0.66rem;
          }

          .watch-party-lobby .watch-tab-button {
            font-size: 0.72rem;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .watch-party-lobby *,
          .watch-party-lobby *::before,
          .watch-party-lobby *::after {
            scroll-behavior: auto !important;
            animation-duration: 0.01ms !important;
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full blur-[110px]"
        style={{ backgroundColor: "rgba(120,170,163,0.08)" }}
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-0 top-[35%] h-72 w-72 rounded-full blur-[100px]"
        style={{ backgroundColor: "rgba(131,184,194,0.04)" }}
      />

      <div className="relative mx-auto max-w-6xl">
        <header className="mb-12 text-center">
          <div
            className="mb-5 inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em]"
            style={{
              color: "var(--accent)",
              backgroundColor: "var(--bg-card)",
              borderColor: "var(--border)",
            }}
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: "var(--accent)" }}
            />
            Kizuna Watch Party
          </div>

          <h1
            className="text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl"
            style={primaryTextStyle}
          >
            Watch together.
            <span
              className="mt-2 block"
              style={{ color: "var(--accent)" }}
            >
              Feel closer.
            </span>
          </h1>

          <p
            className="mx-auto mt-5 max-w-xl text-sm leading-7 sm:text-base"
            style={secondaryTextStyle}
          >
            Bring your favourite people together. Create a room, share an
            invitation and enjoy videos together.
          </p>
        </header>

        <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[1fr_300px]">
          <main
            className="min-w-0 rounded-3xl border p-5 shadow-2xl shadow-black/5 transition-colors duration-300 sm:p-7 md:p-9"
            style={surfaceStyle}
          >
            <div
              ref={tabContainerRef}
              className="watch-tab-container relative mb-8 grid grid-cols-2 gap-1 rounded-2xl border p-1.5"
              style={{
                backgroundColor: "var(--bg-primary)",
                borderColor: "var(--border)",
              }}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute z-0 rounded-xl transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
                style={{
                  left: 0,
                  top: 0,
                  width: `${tabPill.width}px`,
                  height: `${tabPill.height}px`,
                  transform: `translate(${tabPill.left}px, ${tabPill.top}px)`,
                  backgroundColor: "var(--accent)",
                  boxShadow: "0 5px 18px rgba(120,170,163,0.16)",
                }}
              />

              <button
                ref={(element) => {
                  tabRefs.current.create = element;
                }}
                type="button"
                onClick={() => handleTabChange("create")}
                aria-pressed={activeTab === "create"}
                className="watch-tab-button relative z-10 rounded-xl py-3.5 text-sm font-semibold transition-colors motion-reduce:transition-none"
                style={{
                  color:
                    activeTab === "create"
                      ? "#ffffff"
                      : "var(--text-secondary)",
                }}
              >
                <span className="mr-2">＋</span>
                Create a room
              </button>

              <button
                ref={(element) => {
                  tabRefs.current.join = element;
                }}
                type="button"
                onClick={() => handleTabChange("join")}
                aria-pressed={activeTab === "join"}
                className="watch-tab-button relative z-10 rounded-xl py-3.5 text-sm font-semibold transition-colors motion-reduce:transition-none"
                style={{
                  color:
                    activeTab === "join"
                      ? "#ffffff"
                      : "var(--text-secondary)",
                }}
              >
                <span className="mr-2">↗</span>
                Join a room
              </button>
            </div>

            {activeTab === "create" && (
              <div className="space-y-7">
                <div>
                  <div
                    className="mb-2 text-xs font-semibold uppercase tracking-[0.16em]"
                    style={{ color: "var(--accent)" }}
                  >
                    Start something together
                  </div>

                  <h2 className="text-2xl font-bold" style={primaryTextStyle}>
                    Create your watch party
                  </h2>

                  <p className="mt-2 text-sm" style={secondaryTextStyle}>
                    Choose a video source and invite your friends.
                  </p>
                </div>

                <div>
                  <label
                    className="mb-3 block text-sm font-semibold"
                    style={primaryTextStyle}
                  >
                    Where is your video hosted?
                  </label>

                  <div
                    ref={sourceContainerRef}
                    className="watch-source-grid relative grid grid-cols-1 gap-3 sm:grid-cols-3"
                  >
                    <div
                      aria-hidden="true"
                      className="watch-source-pill pointer-events-none absolute z-0 rounded-2xl border transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
                      style={{
                        left: 0,
                        top: 0,
                        width: `${sourcePill.width}px`,
                        height: `${sourcePill.height}px`,
                        transform: `translate(${sourcePill.left}px, ${sourcePill.top}px)`,
                        borderColor: "var(--accent)",
                        backgroundColor: "var(--watch-accent-soft, rgba(120,170,163,0.10))",
                        boxShadow: "0 0 22px rgba(120,170,163,0.05)",
                      }}
                    />

                    {sourceOptions.map((source) => {
                      const selected = videoSource === source.value;

                      return (
                        <button
                          key={source.value}
                          ref={(element) => {
                            sourceRefs.current[source.value] = element;
                          }}
                          type="button"
                          onClick={() => handleSourceChange(source.value)}
                          aria-pressed={selected}
                          className="watch-source-card relative z-10 min-w-0 rounded-2xl border border-transparent p-4 text-left transition duration-300 hover:border-[var(--accent)]/30 focus-visible:outline-none motion-reduce:transition-none"
                          style={{
                            backgroundColor: selected
                              ? "transparent"
                              : "var(--bg-primary)",
                          }}
                        >
                          <div className="flex w-full items-center justify-between">
                            <span
                              className="watch-source-icon flex h-11 w-11 items-center justify-center rounded-xl text-2xl"
                              style={{
                                color: "var(--accent)",
                                backgroundColor: "var(--bg-card)",
                              }}
                            >
                              {source.icon}
                            </span>

                            {selected && (
                              <span
                                className="watch-source-check flex h-5 w-5 items-center justify-center rounded-full text-xs text-white"
                                style={{ backgroundColor: "var(--accent)" }}
                              >
                                ✓
                              </span>
                            )}
                          </div>

                          <p
                            className="watch-source-title mt-4 text-sm font-bold"
                            style={primaryTextStyle}
                          >
                            {source.title}
                          </p>

                          <p
                            className="watch-source-description mt-1 text-xs font-medium"
                            style={secondaryTextStyle}
                          >
                            {source.description}
                          </p>

                          <p
                            className="watch-source-detail mt-2 text-[11px] leading-5"
                            style={secondaryTextStyle}
                          >
                            {source.detail}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="videoUrl"
                    className="mb-3 block text-sm font-semibold"
                    style={primaryTextStyle}
                  >
                    Video link
                  </label>

                  <div
                    className="watch-url-field flex items-center gap-3 rounded-2xl border px-4 transition focus-within:ring-2"
                    style={{
                      ...inputStyle,
                      borderColor: "var(--border)",
                    }}
                  >
                    <span
                      className="text-lg"
                      style={{ color: "var(--accent)" }}
                    >
                      ↗
                    </span>

                    <input
                      id="videoUrl"
                      type="url"
                      value={videoUrl}
                      onChange={(event) => {
                        setVideoUrl(event.target.value);
                        setErrorMessage("");
                        setCreatedParty(null);
                      }}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") handleCreateParty();
                      }}
                      placeholder="Paste your video URL here..."
                      className="min-w-0 flex-1 bg-transparent py-4 text-sm outline-none placeholder:text-gray-400"
                    />
                  </div>

                  <p className="mt-2 text-xs" style={secondaryTextStyle}>
                    Make sure your video is accessible to everyone in the
                    party.
                  </p>
                </div>

                {renderError()}

                <button
                  type="button"
                  onClick={handleCreateParty}
                  disabled={!videoUrl.trim()}
                  className="watch-create-button group flex w-full items-center justify-center gap-3 rounded-2xl py-4 font-semibold text-white shadow-lg transition duration-300 hover:-translate-y-0.5 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0"
                  style={{
                    backgroundColor: "var(--accent)",
                    boxShadow: "0 8px 22px rgba(120,170,163,0.14)",
                  }}
                >
                  Create watch party
                  <span className="transition-transform duration-300 group-hover:translate-x-1">
                    →
                  </span>
                </button>

                {createdParty && (
                  <div className="watch-success-card animate-in fade-in slide-in-from-bottom-2 duration-300 rounded-2xl border p-5 sm:p-6"
                    style={{
                      borderColor: "var(--border)",
                      backgroundColor: "var(--bg-primary)",
                    }}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="flex h-10 w-10 items-center justify-center rounded-xl text-xl"
                        style={{
                          backgroundColor: "var(--bg-card)",
                          color: "var(--accent)",
                        }}
                      >
                        ✓
                      </span>

                      <div>
                        <h3 className="font-bold" style={primaryTextStyle}>
                          Your room is ready!
                        </h3>
                        <p className="text-xs" style={secondaryTextStyle}>
                          Share this code with your friends.
                        </p>
                      </div>
                    </div>

                    <div
                      className="mt-5 rounded-2xl border p-5 text-center"
                      style={{
                        backgroundColor: "var(--bg-secondary)",
                        borderColor: "var(--border)",
                      }}
                    >
                      <p
                        className="text-[11px] font-semibold uppercase tracking-[0.2em]"
                        style={secondaryTextStyle}
                      >
                        Invitation code
                      </p>

                      <p
                        className="mt-3 break-all text-3xl font-bold tracking-[0.18em]"
                        style={{ color: "var(--accent)" }}
                      >
                        {createdParty.inviteCode}
                      </p>

                      <button
                        type="button"
                        onClick={handleCopyCode}
                        className="mt-4 rounded-full border px-5 py-2 text-xs font-semibold transition"
                        style={{
                          borderColor: "var(--border)",
                          color: "var(--accent)",
                        }}
                      >
                        {copied ? "✓ Copied!" : "Copy invitation code"}
                      </button>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                      <div
                        className="rounded-xl p-3"
                        style={{ backgroundColor: "var(--bg-secondary)" }}
                      >
                        <p style={secondaryTextStyle}>Host</p>
                        <p
                          className="mt-1 font-semibold"
                          style={primaryTextStyle}
                        >
                          {createdParty.hostName}
                        </p>
                      </div>

                      <div
                        className="rounded-xl p-3"
                        style={{ backgroundColor: "var(--bg-secondary)" }}
                      >
                        <p style={secondaryTextStyle}>Status</p>
                        <p className="mt-1 font-semibold text-amber-500">
                          Waiting
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleEnterPartyRoom(createdParty)}
                      className="mt-5 w-full rounded-xl py-3.5 font-semibold text-white transition hover:brightness-110"
                      style={{ backgroundColor: "var(--accent)" }}
                    >
                      Enter watch party room →
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setCreatedParty(null);
                        setErrorMessage("");
                      }}
                      className="mt-3 w-full rounded-xl border py-3 text-sm font-medium transition hover:bg-black/5 dark:hover:bg-white/5"
                      style={{
                        borderColor: "var(--border)",
                        color: "var(--text-secondary)",
                      }}
                    >
                      Create another party
                    </button>
                  </div>
                )}
              </div>
            )}

            {activeTab === "join" && (
              <div className="space-y-7">
                <div>
                  <div
                    className="mb-2 text-xs font-semibold uppercase tracking-[0.16em]"
                    style={{ color: "var(--accent)" }}
                  >
                    Your friends are waiting
                  </div>

                  <h2 className="text-2xl font-bold" style={primaryTextStyle}>
                    Join a watch party
                  </h2>

                  <p className="mt-2 text-sm" style={secondaryTextStyle}>
                    Enter the invitation code your friend shared with you.
                  </p>
                </div>

                <div
                  className="rounded-2xl border p-5 sm:p-7"
                  style={{
                    backgroundColor: "var(--bg-primary)",
                    borderColor: "var(--border)",
                  }}
                >
                  <div
                    className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl text-2xl"
                    style={{
                      backgroundColor: "var(--bg-card)",
                      color: "var(--accent)",
                    }}
                  >
                    ↗
                  </div>

                  <label
                    htmlFor="partyCode"
                    className="mb-3 block text-sm font-semibold"
                    style={primaryTextStyle}
                  >
                    Invitation code
                  </label>

                  <input
                    id="partyCode"
                    type="text"
                    value={partyCode}
                    onChange={(event) => {
                      setPartyCode(event.target.value.toUpperCase());
                      setJoinedParty(null);
                      setErrorMessage("");
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") handleJoinParty();
                    }}
                    placeholder="Enter your party code"
                    autoComplete="off"
                    className="w-full rounded-xl border px-4 py-4 text-center text-lg font-bold uppercase tracking-[0.2em] outline-none transition placeholder:text-xs placeholder:font-normal placeholder:tracking-normal"
                    style={inputStyle}
                  />

                  <p className="mt-3 text-xs" style={secondaryTextStyle}>
                    Invitation codes are shared by the person hosting the
                    party.
                  </p>
                </div>

                {renderError()}

                <button
                  type="button"
                  onClick={handleJoinParty}
                  disabled={!partyCode.trim()}
                  className="group flex w-full items-center justify-center gap-3 rounded-2xl py-4 font-semibold text-white shadow-lg transition duration-300 hover:-translate-y-0.5 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0"
                  style={{
                    backgroundColor: "var(--accent)",
                    boxShadow: "0 8px 22px rgba(120,170,163,0.14)",
                  }}
                >
                  Find watch party
                  <span className="transition-transform duration-300 group-hover:translate-x-1">
                    →
                  </span>
                </button>

                {joinedParty && (
                  <div className="watch-success-card animate-in fade-in slide-in-from-bottom-2 duration-300 rounded-2xl border p-5 sm:p-6"
                    style={{
                      borderColor: "var(--border)",
                      backgroundColor: "var(--bg-primary)",
                    }}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="flex h-10 w-10 items-center justify-center rounded-xl text-xl"
                        style={{
                          backgroundColor: "var(--bg-card)",
                          color: "var(--accent)",
                        }}
                      >
                        ✓
                      </span>

                      <div>
                        <h3 className="font-bold" style={primaryTextStyle}>
                          Party found!
                        </h3>
                        <p className="text-xs" style={secondaryTextStyle}>
                          You're ready to enter the room.
                        </p>
                      </div>
                    </div>

                    <div
                      className="mt-5 space-y-4 rounded-xl border p-4 text-sm"
                      style={{
                        backgroundColor: "var(--bg-secondary)",
                        borderColor: "var(--border)",
                      }}
                    >
                      <div className="flex justify-between gap-3">
                        <span style={secondaryTextStyle}>Host</span>
                        <span
                          className="font-semibold"
                          style={primaryTextStyle}
                        >
                          {joinedParty.hostName}
                        </span>
                      </div>

                      <div className="flex justify-between gap-3">
                        <span style={secondaryTextStyle}>Invitation code</span>
                        <span
                          className="font-semibold tracking-wider"
                          style={primaryTextStyle}
                        >
                          {joinedParty.inviteCode}
                        </span>
                      </div>

                      <div className="flex justify-between gap-3">
                        <span style={secondaryTextStyle}>Video source</span>
                        <span
                          className="font-semibold"
                          style={primaryTextStyle}
                        >
                          {sourceOptions.find(
                            (source) => source.value === joinedParty.videoSource
                          )?.title ?? joinedParty.videoSource}
                        </span>
                      </div>

                      <div className="flex justify-between gap-3">
                        <span style={secondaryTextStyle}>Party status</span>
                        <span className="font-semibold capitalize text-amber-500">
                          {joinedParty.status}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleEnterPartyRoom(joinedParty)}
                      className="mt-5 w-full rounded-xl py-3.5 font-semibold text-white transition hover:brightness-110"
                      style={{ backgroundColor: "var(--accent)" }}
                    >
                      Enter watch party room →
                    </button>
                  </div>
                )}
              </div>
            )}
          </main>

          <aside className="space-y-5">
            <div
              className="overflow-hidden rounded-3xl border p-6"
              style={surfaceStyle}
            >
              <div
                className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl text-2xl"
                style={{
                  backgroundColor: "var(--bg-primary)",
                  color: "var(--accent)",
                }}
              >
                ◉
              </div>

              <h3 className="text-lg font-bold" style={primaryTextStyle}>
                Better together
              </h3>

              <p className="mt-2 text-sm leading-6" style={secondaryTextStyle}>
                Turn a simple video into a shared moment with the people who
                matter.
              </p>

              <div className="mt-6 space-y-4">
                {[
                  {
                    number: "01",
                    title: "Create your room",
                    description: "Choose a video and create a party.",
                  },
                  {
                    number: "02",
                    title: "Invite your people",
                    description: "Share your unique invitation code.",
                  },
                  {
                    number: "03",
                    title: "Enjoy together",
                    description: "Enter the room and start watching.",
                  },
                ].map((step) => (
                  <div key={step.number} className="flex gap-3">
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold"
                      style={{
                        backgroundColor: "var(--bg-primary)",
                        color: "var(--accent)",
                      }}
                    >
                      {step.number}
                    </span>

                    <div>
                      <p
                        className="text-sm font-semibold"
                        style={primaryTextStyle}
                      >
                        {step.title}
                      </p>

                      <p
                        className="mt-1 text-xs leading-5"
                        style={secondaryTextStyle}
                      >
                        {step.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div
              className="rounded-3xl border p-6"
              style={{
                borderColor: "var(--border)",
                backgroundColor: "var(--bg-card)",
              }}
            >
              <div
                className="flex items-center gap-2"
                style={{ color: "var(--accent)" }}
              >
                <span>✦</span>
                <span className="text-xs font-bold uppercase tracking-widest">
                  A little reminder
                </span>
              </div>

              <p className="mt-3 text-sm leading-6" style={primaryTextStyle}>
                Your videos stay on their original platforms. Kizuna brings
                everyone together.
              </p>
            </div>
          </aside>
        </div>

        <p
          className="watch-footer mt-10 text-center text-xs"
          style={secondaryTextStyle}
        >
          Made for moments worth sharing.{" "}
          <span style={{ color: "var(--accent)" }}>♥</span>
        </p>
      </div>
    </section>
  );
}

export default WatchParty;

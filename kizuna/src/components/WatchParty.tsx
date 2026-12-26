
import { useState } from "react";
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

function getLoggedInUser(): UserProfile | null {
  try {
    const savedUser =
      localStorage.getItem("kizunaUser") ||
      sessionStorage.getItem("kizunaUser");

    return savedUser
      ? (JSON.parse(savedUser) as UserProfile)
      : null;
  } catch {
    return null;
  }
}

const primaryTextStyle = {
  color: "var(--text-primary)",
};

const secondaryTextStyle = {
  color: "var(--text-secondary)",
};

const surfaceStyle = {
  backgroundColor: "var(--bg-secondary)",
  borderColor: "var(--border)",
};

const inputStyle = {
  backgroundColor: "var(--bg-primary)",
  color: "var(--text-primary)",
  borderColor: "var(--border)",
};

function WatchParty() {
  const navigate = useNavigate();

  const [activeTab, setActiveTab] =
    useState<"create" | "join">("create");

  const [videoSource, setVideoSource] =
    useState<WatchPartyVideoSource>("youtube");

  const [videoUrl, setVideoUrl] = useState("");
  const [partyCode, setPartyCode] = useState("");

  const [createdParty, setCreatedParty] =
  useState<WatchPartyType | null>(null);

  const [joinedParty, setJoinedParty] =
  useState<WatchPartyType | null>(null);

  const [errorMessage, setErrorMessage] = useState("");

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

  const sourceOptions: {
    value: WatchPartyVideoSource;
    icon: string;
    title: string;
    description: string;
  }[] = [
    {
      value: "youtube",
      icon: "▶️",
      title: "YouTube",
      description: "Watch videos",
    },
    {
      value: "google-drive",
      icon: "☁️",
      title: "Google Drive",
      description: "Personal videos",
    },
    {
      value: "website",
      icon: "🌐",
      title: "Other Website",
      description: "Supported links",
    },
  ];

  return (
    <section
      className="min-h-screen px-4 py-16 transition-colors duration-300 sm:px-6 md:py-20"
      style={{
        backgroundColor: "var(--bg-primary)",
        color: "var(--text-primary)",
      }}
    >
      <div className="mx-auto max-w-6xl">

        {/* Heading */}
        <div className="mb-12 text-center">
          <span className="text-sm font-semibold uppercase tracking-[0.2em] text-violet-500">
            Watch Together
          </span>

          <h1
            className="mt-4 text-4xl font-bold md:text-5xl"
            style={primaryTextStyle}
          >
            Every moment is better
            <span className="block text-violet-500">
              when shared.
            </span>
          </h1>

          <p
            className="mx-auto mt-5 max-w-2xl"
            style={secondaryTextStyle}
          >
            Create a watch party, invite your friends and
            enjoy your favourite videos together.
          </p>
        </div>

        {/* Main Container */}
        <div
          className="mx-auto max-w-3xl rounded-2xl border p-5 shadow-xl transition-colors duration-300 sm:p-6 md:p-8"
          style={surfaceStyle}
        >

          {/* Tabs */}
          <div className="mb-8 grid grid-cols-2 gap-3">
            <button
              onClick={() => {
                setActiveTab("create");
                setErrorMessage("");
              }}
              className={`rounded-xl py-3 font-semibold transition ${
                activeTab === "create"
                  ? "bg-violet-600 text-white shadow-lg shadow-violet-600/20"
                  : "hover:brightness-95"
              }`}
              style={
                activeTab === "create"
                  ? undefined
                  : {
                      backgroundColor: "var(--bg-primary)",
                      color: "var(--text-secondary)",
                    }
              }
            >
              Create Party
            </button>

            <button
              onClick={() => {
                setActiveTab("join");
                setErrorMessage("");
              }}
              className={`rounded-xl py-3 font-semibold transition ${
                activeTab === "join"
                  ? "bg-violet-600 text-white shadow-lg shadow-violet-600/20"
                  : "hover:brightness-95"
              }`}
              style={
                activeTab === "join"
                  ? undefined
                  : {
                      backgroundColor: "var(--bg-primary)",
                      color: "var(--text-secondary)",
                    }
              }
            >
              Join Party
            </button>
          </div>

          {/* Create Party */}
          {activeTab === "create" && (
            <div className="space-y-6">

              <div>
                <h2
                  className="text-2xl font-bold"
                  style={primaryTextStyle}
                >
                  Create a Watch Party
                </h2>

                <p
                  className="mt-2 text-sm"
                  style={secondaryTextStyle}
                >
                  Choose where your video is hosted.
                </p>
              </div>

              {/* Video Source */}
              <div>
                <label
                  className="mb-3 block text-sm font-medium"
                  style={secondaryTextStyle}
                >
                  Select video source
                </label>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {sourceOptions.map((source) => {
                    const isSelected =
                      videoSource === source.value;

                    return (
                      <button
                        key={source.value}
                        onClick={() => setVideoSource(source.value)}
                        className={`rounded-xl border p-4 text-left transition ${
                          isSelected
                            ? "border-violet-500 bg-violet-500/10"
                            : "hover:border-violet-400"
                        }`}
                        style={
                          isSelected
                            ? undefined
                            : {
                                backgroundColor: "var(--bg-primary)",
                                borderColor: "var(--border)",
                              }
                        }
                      >
                        <span className="text-2xl">
                          {source.icon}
                        </span>

                        <p
                          className="mt-3 font-semibold"
                          style={primaryTextStyle}
                        >
                          {source.title}
                        </p>

                        <p
                          className="mt-1 text-xs"
                          style={secondaryTextStyle}
                        >
                          {source.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Video URL */}
              <div>
                <label
                  htmlFor="videoUrl"
                  className="mb-2 block text-sm font-medium"
                  style={secondaryTextStyle}
                >
                  Video URL
                </label>

                <input
                  id="videoUrl"
                  type="url"
                  value={videoUrl}
                  onChange={(e) => {
                    setVideoUrl(e.target.value);
                    setErrorMessage("");
                  }}
                  placeholder="Paste your video link here..."
                  className="w-full rounded-xl border px-4 py-3 outline-none transition placeholder:text-gray-400 focus:border-violet-500"
                  style={inputStyle}
                />

                <p
                  className="mt-2 text-xs"
                  style={secondaryTextStyle}
                >
                  Make sure your video is accessible to your party members.
                </p>
              </div>

              {/* Create Error */}
              {errorMessage && (
                <p className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-500">
                  {errorMessage}
                </p>
              )}

              {/* Create Button */}
              <button
                onClick={handleCreateParty}
                disabled={!videoUrl.trim()}
                className="w-full rounded-xl bg-violet-600 py-3.5 font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Create Watch Party
              </button>

              {/* Created Party Details */}
              {createdParty && (
                <div className="rounded-xl border border-green-500/30 bg-green-500/10 p-5">
                  <h3 className="text-lg font-bold text-green-600 dark:text-green-400">
                    Watch Party Created Successfully!
                  </h3>

                  <p
                    className="mt-2 text-sm"
                    style={secondaryTextStyle}
                  >
                    Share this invitation code with your friends.
                  </p>

                  <div
                    className="mt-4 rounded-lg border p-4 text-center"
                    style={{
                      backgroundColor: "var(--bg-primary)",
                      borderColor: "var(--border)",
                    }}
                  >
                    <p
                      className="text-xs uppercase tracking-wider"
                      style={secondaryTextStyle}
                    >
                      Invitation Code
                    </p>

                    <p
                      className="mt-2 text-3xl font-bold tracking-[0.2em]"
                      style={primaryTextStyle}
                    >
                      {createdParty.inviteCode}
                    </p>
                  </div>

                  <div
                    className="mt-4 space-y-2 text-sm"
                    style={secondaryTextStyle}
                  >
                    <p>
                      Host:{" "}
                      <span
                        className="font-medium"
                        style={primaryTextStyle}
                      >
                        {createdParty.hostName}
                      </span>
                    </p>

                    <p>
                      Source:{" "}
                      <span
                        className="font-medium"
                        style={primaryTextStyle}
                      >
                        {createdParty.videoSource}
                      </span>
                    </p>

                    <p>
                      Status:{" "}
                      <span className="font-medium text-amber-500">
                        Waiting
                      </span>
                    </p>
                  </div>

                  <button
                    onClick={() => handleEnterPartyRoom(createdParty)}
                    className="mt-5 w-full rounded-xl bg-violet-600 py-3 font-semibold text-white transition hover:bg-violet-500"
                  >
                    Enter Watch Party Room →
                  </button>

                  <button
                    onClick={() => {
                      setCreatedParty(null);
                      setErrorMessage("");
                    }}
                    className="mt-3 w-full rounded-lg border py-2.5 text-sm font-medium transition hover:brightness-95"
                    style={{
                      borderColor: "var(--border)",
                      color: "var(--text-secondary)",
                    }}
                  >
                    Create Another Party
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Join Party */}
          {activeTab === "join" && (
            <div className="space-y-6">

              <div>
                <h2
                  className="text-2xl font-bold"
                  style={primaryTextStyle}
                >
                  Join a Watch Party
                </h2>

                <p
                  className="mt-2 text-sm"
                  style={secondaryTextStyle}
                >
                  Enter the invitation code shared by your friend.
                </p>
              </div>

              {/* Invitation Code */}
              <div>
                <label
                  htmlFor="partyCode"
                  className="mb-2 block text-sm font-medium"
                  style={secondaryTextStyle}
                >
                  Party invitation code
                </label>

                <input
                  id="partyCode"
                  type="text"
                  value={partyCode}
                  onChange={(e) => {
                    setPartyCode(e.target.value);
                    setJoinedParty(null);
                    setErrorMessage("");
                  }}
                  placeholder="Enter party code..."
                  className="w-full rounded-xl border px-4 py-3 outline-none transition placeholder:text-gray-400 focus:border-violet-500"
                  style={inputStyle}
                />
              </div>

              {/* Join Error */}
              {errorMessage && (
                <p className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-500">
                  {errorMessage}
                </p>
              )}

              {/* Join Button */}
              <button
                onClick={handleJoinParty}
                disabled={!partyCode.trim()}
                className="w-full rounded-xl bg-violet-600 py-3.5 font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Join Watch Party
              </button>

              {/* Found Party Details */}
              {joinedParty && (
                <div className="rounded-xl border border-green-500/30 bg-green-500/10 p-5">
                  <h3 className="text-lg font-bold text-green-600 dark:text-green-400">
                    Watch Party Found!
                  </h3>

                  <p
                    className="mt-2 text-sm"
                    style={secondaryTextStyle}
                  >
                    We found the party associated with this invitation code.
                  </p>

                  <div
                    className="mt-4 space-y-3 text-sm"
                    style={secondaryTextStyle}
                  >
                    <p>
                      Host:{" "}
                      <span
                        className="font-medium"
                        style={primaryTextStyle}
                      >
                        {joinedParty.hostName}
                      </span>
                    </p>

                    <p>
                      Invitation Code:{" "}
                      <span
                        className="font-semibold"
                        style={primaryTextStyle}
                      >
                        {joinedParty.inviteCode}
                      </span>
                    </p>

                    <p>
                      Video Source:{" "}
                      <span
                        className="font-medium"
                        style={primaryTextStyle}
                      >
                        {joinedParty.videoSource}
                      </span>
                    </p>

                    <p>
                      Party Status:{" "}
                      <span className="font-medium text-amber-500">
                        {joinedParty.status}
                      </span>
                    </p>
                  </div>

                  <button
                    onClick={() => handleEnterPartyRoom(joinedParty)}
                    className="mt-5 w-full rounded-xl bg-violet-600 py-3 font-semibold text-white transition hover:bg-violet-500"
                  >
                    Enter Watch Party Room →
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Information */}
        <p
          className="mt-8 text-center text-sm"
          style={secondaryTextStyle}
        >
          Your videos stay on their original platforms.
          Kizuna brings everyone together.
        </p>
      </div>
    </section>
  );
}

export default WatchParty;

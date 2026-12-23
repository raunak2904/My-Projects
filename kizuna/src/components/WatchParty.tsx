
import { useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  createWatchParty,
  getWatchPartyByCode,
} from "../services/watchPartyService";

import type {
  WatchParty,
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

function WatchParty() {
  const navigate = useNavigate();

  const [activeTab, setActiveTab] =
    useState<"create" | "join">("create");

  const [videoSource, setVideoSource] =
    useState<WatchPartyVideoSource>("youtube");

  const [videoUrl, setVideoUrl] = useState("");
  const [partyCode, setPartyCode] = useState("");

  const [createdParty, setCreatedParty] =
    useState<WatchParty | null>(null);

  const [joinedParty, setJoinedParty] =
    useState<WatchParty | null>(null);

  const [errorMessage, setErrorMessage] = useState("");

  // Create a new watch party.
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

  // Find a watch party using its invitation code.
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

  // Open the selected party room.
  const handleEnterPartyRoom = (party: WatchParty) => {
    navigate(`/watch/party/${party.id}`);
  };

  return (
    <section className="min-h-screen bg-slate-950 px-6 py-20">
      <div className="mx-auto max-w-6xl">

        {/* Heading */}
        <div className="mb-12 text-center">
          <span className="text-sm font-semibold uppercase tracking-wider text-violet-400">
            Watch Together
          </span>

          <h1 className="mt-4 text-4xl font-bold text-white md:text-5xl">
            Every moment is better
            <span className="block text-violet-400">
              when shared.
            </span>
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-gray-400">
            Create a watch party, invite your friends and
            enjoy your favourite videos together.
          </p>
        </div>

        {/* Main Container */}
        <div className="mx-auto max-w-3xl rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-xl md:p-8">

          {/* Tabs */}
          <div className="mb-8 grid grid-cols-2 gap-3">

            <button
              onClick={() => {
                setActiveTab("create");
                setErrorMessage("");
              }}
              className={`rounded-xl py-3 font-semibold transition ${
                activeTab === "create"
                  ? "bg-violet-600 text-white"
                  : "bg-slate-800 text-gray-400 hover:bg-slate-700"
              }`}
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
                  ? "bg-violet-600 text-white"
                  : "bg-slate-800 text-gray-400 hover:bg-slate-700"
              }`}
            >
              Join Party
            </button>

          </div>

          {/* Create Party */}
          {activeTab === "create" && (
            <div className="space-y-6">

              <div>
                <h2 className="text-2xl font-bold text-white">
                  Create a Watch Party
                </h2>

                <p className="mt-2 text-sm text-gray-400">
                  Choose where your video is hosted.
                </p>
              </div>

              {/* Video Source */}
              <div>
                <label className="mb-3 block text-sm font-medium text-gray-300">
                  Select video source
                </label>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">

                  <button
                    onClick={() => setVideoSource("youtube")}
                    className={`rounded-xl border p-4 text-left transition ${
                      videoSource === "youtube"
                        ? "border-violet-500 bg-violet-500/10"
                        : "border-slate-700 bg-slate-800 hover:border-slate-500"
                    }`}
                  >
                    <span className="text-2xl">▶️</span>
                    <p className="mt-3 font-semibold text-white">
                      YouTube
                    </p>
                    <p className="mt-1 text-xs text-gray-400">
                      Watch videos
                    </p>
                  </button>

                  <button
                    onClick={() => setVideoSource("google-drive")}
                    className={`rounded-xl border p-4 text-left transition ${
                      videoSource === "google-drive"
                        ? "border-violet-500 bg-violet-500/10"
                        : "border-slate-700 bg-slate-800 hover:border-slate-500"
                    }`}
                  >
                    <span className="text-2xl">☁️</span>
                    <p className="mt-3 font-semibold text-white">
                      Google Drive
                    </p>
                    <p className="mt-1 text-xs text-gray-400">
                      Personal videos
                    </p>
                  </button>

                  <button
                    onClick={() => setVideoSource("website")}
                    className={`rounded-xl border p-4 text-left transition ${
                      videoSource === "website"
                        ? "border-violet-500 bg-violet-500/10"
                        : "border-slate-700 bg-slate-800 hover:border-slate-500"
                    }`}
                  >
                    <span className="text-2xl">🌐</span>
                    <p className="mt-3 font-semibold text-white">
                      Other Website
                    </p>
                    <p className="mt-1 text-xs text-gray-400">
                      Supported links
                    </p>
                  </button>

                </div>
              </div>

              {/* Video URL */}
              <div>
                <label
                  htmlFor="videoUrl"
                  className="mb-2 block text-sm font-medium text-gray-300"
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
                  className="w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none transition placeholder:text-gray-500 focus:border-violet-500"
                />

                <p className="mt-2 text-xs text-gray-500">
                  Make sure your video is accessible to your party members.
                </p>
              </div>

              {/* Create Error */}
              {activeTab === "create" && errorMessage && (
                <p className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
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

                  <h3 className="text-lg font-bold text-green-400">
                    Watch Party Created Successfully!
                  </h3>

                  <p className="mt-2 text-sm text-gray-300">
                    Share this invitation code with your friends.
                  </p>

                  <div className="mt-4 rounded-lg border border-slate-700 bg-slate-950 p-4 text-center">
                    <p className="text-xs uppercase tracking-wider text-gray-400">
                      Invitation Code
                    </p>

                    <p className="mt-2 text-3xl font-bold tracking-[0.2em] text-white">
                      {createdParty.inviteCode}
                    </p>
                  </div>

                  <div className="mt-4 space-y-2 text-sm text-gray-400">
                    <p>
                      Host:{" "}
                      <span className="text-white">
                        {createdParty.hostName}
                      </span>
                    </p>

                    <p>
                      Source:{" "}
                      <span className="text-white">
                        {createdParty.videoSource}
                      </span>
                    </p>

                    <p>
                      Status:{" "}
                      <span className="text-yellow-400">
                        Waiting
                      </span>
                    </p>
                  </div>

                  {/* Enter Party Room */}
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
                    className="mt-3 w-full rounded-lg border border-slate-700 py-2.5 text-sm font-medium text-gray-300 transition hover:bg-slate-800 hover:text-white"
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
                <h2 className="text-2xl font-bold text-white">
                  Join a Watch Party
                </h2>

                <p className="mt-2 text-sm text-gray-400">
                  Enter the invitation code shared by your friend.
                </p>
              </div>

              {/* Invitation Code */}
              <div>
                <label
                  htmlFor="partyCode"
                  className="mb-2 block text-sm font-medium text-gray-300"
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
                  className="w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none transition placeholder:text-gray-500 focus:border-violet-500"
                />
              </div>

              {/* Join Error */}
              {errorMessage && (
                <p className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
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

                  <h3 className="text-lg font-bold text-green-400">
                    Watch Party Found!
                  </h3>

                  <p className="mt-2 text-sm text-gray-300">
                    We found the party associated with this invitation code.
                  </p>

                  <div className="mt-4 space-y-3 text-sm text-gray-400">

                    <p>
                      Host:{" "}
                      <span className="text-white">
                        {joinedParty.hostName}
                      </span>
                    </p>

                    <p>
                      Invitation Code:{" "}
                      <span className="font-semibold text-white">
                        {joinedParty.inviteCode}
                      </span>
                    </p>

                    <p>
                      Video Source:{" "}
                      <span className="text-white">
                        {joinedParty.videoSource}
                      </span>
                    </p>

                    <p>
                      Party Status:{" "}
                      <span className="text-yellow-400">
                        {joinedParty.status}
                      </span>
                    </p>

                  </div>

                  {/* Enter Party Room */}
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
        <p className="mt-8 text-center text-sm text-gray-500">
          Your videos stay on their original platforms.
          Kizuna brings everyone together.
        </p>

      </div>
    </section>
  );
}

export default WatchParty;


import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import type { Story } from "../../types/story";

import {
  getMyStories,
  getVisibleStories,
} from "../../services/storyService";

import StoryCreator from "./StoryCreator";
import StoryViewer from "./StoryViewer";

type StoryTrayProps = {
  currentUsername?: string;
};

type StoryGroup = {
  username: string;
  fullName: string;
  profileImage?: string;
  stories: Story[];
};

function normalizeUsername(username: string) {
  return username.trim().toLowerCase();
}

function StoryTray({ currentUsername }: StoryTrayProps) {
  const navigate = useNavigate();

  const [stories, setStories] = useState<Story[]>([]);
  const [creatorOpen, setCreatorOpen] = useState(false);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [selectedStoryId, setSelectedStoryId] = useState("");

  const username = normalizeUsername(
    currentUsername ||
      (() => {
        try {
          return JSON.parse(
            sessionStorage.getItem("kizunaUser") || "{}"
          ).username || "";
        } catch {
          return "";
        }
      })()
  );

  const refreshStories = useCallback(() => {
    if (!username) {
      setStories([]);
      return;
    }

    const visibleStories = getVisibleStories(username);
    const ownStories = getMyStories(username);

    const combined = [
      ...ownStories,
      ...visibleStories.filter(
        (story) =>
          normalizeUsername(story.author.username) !== username
      ),
    ];

    setStories(combined);
  }, [username]);

  useEffect(() => {
    refreshStories();

    const updateEvents = [
      "kizunaStoriesUpdated",
      "kizunaFollowsUpdated",
      "kizunaCloseFriendsUpdated",
    ];

    updateEvents.forEach((eventName) => {
      window.addEventListener(eventName, refreshStories);
    });

    window.addEventListener("storage", refreshStories);

    return () => {
      updateEvents.forEach((eventName) => {
        window.removeEventListener(eventName, refreshStories);
      });

      window.removeEventListener("storage", refreshStories);
    };
  }, [refreshStories]);

  const groups: StoryGroup[] = Object.values(
    stories.reduce<Record<string, StoryGroup>>(
      (result, story) => {
        const owner = normalizeUsername(story.author.username);

        let group = result[owner];

        if (!group) {
          group = {
            username: owner,
            fullName: story.author.fullName,
            stories: [],
            ...(story.author.profileImage
              ? { profileImage: story.author.profileImage }
              : {}),
          };

          result[owner] = group;
        }

        group.stories.push(story);

        return result;
      },
      {}
    )
  );

  groups.forEach((group) => {
    group.stories.sort(
      (a, b) =>
        new Date(a.createdAt).getTime() -
        new Date(b.createdAt).getTime()
    );
  });

  const ownStories = groups.find(
    (group) => group.username === username
  );

  const otherGroups = groups
    .filter((group) => group.username !== username)
    .sort((a, b) => {
      const aUnseen = a.stories.some((story) =>
        !story.viewedBy.some(
          (viewer) => normalizeUsername(viewer) === username
        )
      );

      const bUnseen = b.stories.some((story) =>
        !story.viewedBy.some(
          (viewer) => normalizeUsername(viewer) === username
        )
      );

      if (aUnseen !== bUnseen) {
        return aUnseen ? -1 : 1;
      }

      const aLatestStory = a.stories[a.stories.length - 1];
      const bLatestStory = b.stories[b.stories.length - 1];

      const aLatestTime = aLatestStory
        ? new Date(aLatestStory.createdAt).getTime()
        : 0;

      const bLatestTime = bLatestStory
        ? new Date(bLatestStory.createdAt).getTime()
        : 0;

      return bLatestTime - aLatestTime;
    });

  function openGroup(group: StoryGroup) {
    const firstUnseen = group.stories.find(
      (story) =>
        !story.viewedBy.some(
          (viewer) => normalizeUsername(viewer) === username
        )
    );

    const selected = firstUnseen || group.stories[0];

    if (!selected) return;

    setSelectedStoryId(selected.id);
    setViewerOpen(true);
  }

  return (
    <>
      <section
        className="overflow-hidden rounded-[1.4rem] border p-4 shadow-[0_8px_30px_rgba(0,0,0,0.12)] sm:rounded-2xl sm:p-4"
        style={{
          backgroundColor: "var(--bg-secondary)",
          borderColor: "var(--border)",
        }}
      >
        {/* Header */}
        <div className="mb-5 flex items-center justify-between gap-3 sm:mb-4">
          <div className="min-w-0">
            <h2
              className="text-base font-bold tracking-tight"
              style={{ color: "var(--text-primary)" }}
            >
              Stories
            </h2>

            <p
              className="mt-1 text-xs"
              style={{ color: "var(--text-muted)" }}
            >
              Little moments from your people
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setCreatorOpen(true)}
              disabled={!username}
              className="inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition duration-200 hover:brightness-110 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 sm:h-9"
              style={{
                backgroundColor: "#78AAA3",
                color: "#0B1118",
                boxShadow: "0 4px 15px rgba(120,170,163,0.20)",
              }}
            >
              <span className="text-lg leading-none">+</span>
              <span>Add Story</span>
            </button>

            <button
              type="button"
              onClick={() => navigate("/settings/story")}
              className="flex h-9 w-9 items-center justify-center rounded-full border transition duration-200 hover:bg-[#78AAA3]/10 active:scale-95"
              style={{
                borderColor: "var(--border)",
                color: "var(--text-secondary)",
              }}
              title="Story Settings"
              aria-label="Story Settings"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-1.7 2.9-.2-.1a1.7 1.7 0 0 0-1.8.3l-.1.1h-3.4l-.1-.2a1.7 1.7 0 0 0-1.8-.3l-.2.1-1.7-2.9.1-.1a1.7 1.7 0 0 0 .3-1.9l-.1-.2-1.7-2.9.2-.1a1.7 1.7 0 0 0 1.1-1.5l.1-.2h3.4l.1.2a1.7 1.7 0 0 0 1.8.3l.1-.1 1.7 2.9-.1.1a1.7 1.7 0 0 0-.3 1.9Z" />
              </svg>
            </button>
          </div>
        </div>

        {/* Story List */}
        <div
          className="flex gap-4 overflow-x-auto overscroll-x-contain pb-2 pt-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-4"
          style={{ WebkitOverflowScrolling: "touch" }}
        >
          {/* Your Story */}
          <button
            type="button"
            onClick={() => {
              if (ownStories) {
                openGroup(ownStories);
              } else {
                setCreatorOpen(true);
              }
            }}
            className="group flex w-[72px] shrink-0 flex-col items-center gap-2 sm:w-[68px]"
          >
            <div
              className="relative h-[70px] w-[70px] rounded-full border-2 border-dashed p-[3px] transition duration-200 group-hover:scale-105 group-active:scale-95 sm:h-[66px] sm:w-[66px]"
              style={{ borderColor: "#78AAA3" }}
            >
              {ownStories?.profileImage ? (
                <img
                  src={ownStories.profileImage}
                  alt=""
                  className="h-full w-full rounded-full object-cover"
                />
              ) : (
                <div
                  className="flex h-full w-full items-center justify-center rounded-full text-2xl font-semibold"
                  style={{
                    backgroundColor: "rgba(120,170,163,0.14)",
                    color: "#A3C4B5",
                  }}
                >
                  {username.charAt(0).toUpperCase() || "Y"}
                </div>
              )}

              <span
                className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full border-[3px] text-lg font-medium leading-none shadow-lg"
                style={{
                  backgroundColor: "#78AAA3",
                  borderColor: "var(--bg-secondary)",
                  color: "#0B1118",
                  boxShadow: "0 4px 12px rgba(120,170,163,0.25)",
                }}
              >
                +
              </span>
            </div>

            <span
              className="w-full truncate text-center text-[11px] font-medium sm:text-xs"
              style={{ color: "var(--text-primary)" }}
            >
              Your Story
            </span>
          </button>

          {/* Other Stories */}
          {otherGroups.map((group) => {
            const unseen = group.stories.some((story) =>
              !story.viewedBy.some(
                (viewer) =>
                  normalizeUsername(viewer) === username
              )
            );

            return (
              <button
                key={group.username}
                type="button"
                onClick={() => openGroup(group)}
                className="group flex w-[72px] shrink-0 flex-col items-center gap-2 sm:w-[68px]"
              >
                <div
                  className="h-[70px] w-[70px] rounded-full p-[3px] transition duration-200 group-hover:scale-105 group-active:scale-95 sm:h-[66px] sm:w-[66px]"
                  style={
                    unseen
                      ? {
                          background:
                            "linear-gradient(135deg, #78AAA3, #A3C4B5, #83B8C2)",
                          boxShadow:
                            "0 0 16px rgba(120,170,163,0.22)",
                        }
                      : {
                          border: "2px solid rgba(120,170,163,0.35)",
                        }
                  }
                >
                  <div
                    className="h-full w-full rounded-full border-[3px] p-0.5"
                    style={{
                      backgroundColor: "var(--bg-secondary)",
                      borderColor: "var(--bg-secondary)",
                    }}
                  >
                    {group.profileImage ? (
                      <img
                        src={group.profileImage}
                        alt=""
                        className="h-full w-full rounded-full object-cover"
                      />
                    ) : (
                      <div
                        className="flex h-full w-full items-center justify-center rounded-full text-xl font-semibold"
                        style={{
                          backgroundColor: "rgba(120,170,163,0.14)",
                          color: "#A3C4B5",
                        }}
                      >
                        {group.fullName.charAt(0).toUpperCase()}
                      </div>
                    )}
                  </div>
                </div>

                <span
                  className="w-full truncate text-center text-[11px] font-medium sm:text-xs"
                  style={{ color: "var(--text-primary)" }}
                >
                  {group.fullName}
                </span>
              </button>
            );
          })}
        </div>

        {/* Empty Stories */}
        {groups.length === 0 && (
          <p
            className="mt-3 text-center text-xs"
            style={{ color: "var(--text-muted)" }}
          >
            No stories yet. Share your first moment!
          </p>
        )}
      </section>

      {/* Story Creator */}
      {creatorOpen && (
        <StoryCreator
          onClose={() => setCreatorOpen(false)}
          onPublished={() => {
            setCreatorOpen(false);
            refreshStories();
          }}
        />
      )}

      {/* Story Viewer */}
      {viewerOpen && (
        <StoryViewer
          stories={
            groups.find((group) =>
              group.stories.some(
                (story) => story.id === selectedStoryId
              )
            )?.stories || []
          }
          initialStoryId={selectedStoryId}
          onClose={() => {
            setViewerOpen(false);
            refreshStories();
          }}
        />
      )}
    </>
  );
}

export default StoryTray;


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
        className="rounded-2xl border p-4"
        style={{
          backgroundColor: "var(--bg-secondary)",
          borderColor: "var(--border)",
        }}
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2
              className="text-base font-semibold"
              style={{ color: "var(--text-primary)" }}
            >
              Stories
            </h2>

            <p
              className="mt-0.5 text-xs"
              style={{ color: "var(--text-muted)" }}
            >
              Moments from your people
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setCreatorOpen(true)}
              disabled={!username}
              className="inline-flex items-center gap-1.5 rounded-full bg-violet-600 px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span className="text-base leading-none">+</span>
              Add Story
            </button>

            <button
              type="button"
              onClick={() => navigate("/settings/story")}
              className="rounded-full p-2 transition hover:bg-white/10"
              style={{ color: "var(--text-secondary)" }}
              title="Story Settings"
              aria-label="Story Settings"
            >
              <svg
                width="20"
                height="20"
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

        <div className="flex gap-4 overflow-x-auto pb-2">
          <button
            type="button"
            onClick={() => {
              if (ownStories) {
                openGroup(ownStories);
              } else {
                setCreatorOpen(true);
              }
            }}
            className="flex w-[68px] shrink-0 flex-col items-center gap-2"
          >
            <div className="relative h-[66px] w-[66px] rounded-full border-2 border-dashed border-violet-500 p-[3px]">
              {ownStories?.profileImage ? (
                <img
                  src={ownStories.profileImage}
                  alt=""
                  className="h-full w-full rounded-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center rounded-full bg-violet-500/20 text-2xl text-violet-300">
                  {username.charAt(0).toUpperCase() || "Y"}
                </div>
              )}

              <span
                className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full border-2 bg-violet-600 text-lg text-white"
                style={{ borderColor: "var(--bg-secondary)" }}
              >
                +
              </span>
            </div>

            <span
              className="w-full truncate text-center text-xs"
              style={{ color: "var(--text-primary)" }}
            >
              Your Story
            </span>
          </button>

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
                className="flex w-[68px] shrink-0 flex-col items-center gap-2"
              >
                <div
                  className={`h-[66px] w-[66px] rounded-full p-[3px] ${
                    unseen
                      ? "bg-gradient-to-tr from-fuchsia-500 via-violet-500 to-amber-400"
                      : "border-2 border-slate-500"
                  }`}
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
                      <div className="flex h-full w-full items-center justify-center rounded-full bg-violet-500/20 text-xl font-semibold text-violet-300">
                        {group.fullName.charAt(0).toUpperCase()}
                      </div>
                    )}
                  </div>
                </div>

                <span
                  className="w-full truncate text-center text-xs"
                  style={{ color: "var(--text-primary)" }}
                >
                  {group.fullName}
                </span>
              </button>
            );
          })}
        </div>

        {groups.length === 0 && (
          <p
            className="mt-2 text-center text-xs"
            style={{ color: "var(--text-muted)" }}
          >
            No stories yet. Share your first moment!
          </p>
        )}
      </section>

      {creatorOpen && (
        <StoryCreator
          onClose={() => setCreatorOpen(false)}
          onPublished={() => {
            setCreatorOpen(false);
            refreshStories();
          }}
        />
      )}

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

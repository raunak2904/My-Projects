
import { useCallback, useEffect, useState } from "react";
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

const CYAN = "#35D8F2";

const normalize = (value: string) => value.trim().toLowerCase();

function getUsername() {
  try {
    return JSON.parse(sessionStorage.getItem("kizunaUser") || "{}")
      .username?.trim().toLowerCase() || "";
  } catch {
    return "";
  }
}

function StoryTray({ currentUsername }: StoryTrayProps) {
  const username = normalize(currentUsername || getUsername());

  const [stories, setStories] = useState<Story[]>([]);
  const [creatorOpen, setCreatorOpen] = useState(false);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [selectedStoryId, setSelectedStoryId] = useState("");

  const refreshStories = useCallback(() => {
    if (!username) {
      setStories([]);
      return;
    }

    const own = getMyStories(username);
    const visible = getVisibleStories(username).filter(
      (story) => normalize(story.author.username) !== username
    );

    setStories([...own, ...visible]);
  }, [username]);

  useEffect(() => {
    refreshStories();

    const events = [
      "kizunaStoriesUpdated",
      "kizunaFollowsUpdated",
      "kizunaCloseFriendsUpdated",
    ];

    events.forEach((event) =>
      window.addEventListener(event, refreshStories)
    );

    window.addEventListener("storage", refreshStories);

    return () => {
      events.forEach((event) =>
        window.removeEventListener(event, refreshStories)
      );

      window.removeEventListener("storage", refreshStories);
    };
  }, [refreshStories]);

  const groups: StoryGroup[] = Object.values(
    stories.reduce<Record<string, StoryGroup>>((result, story) => {
      const owner = normalize(story.author.username);

      if (!result[owner]) {
        result[owner] = {
          username: owner,
          fullName: story.author.fullName,
          stories: [],
          ...(story.author.profileImage
            ? { profileImage: story.author.profileImage }
            : {}),
        };
      }

      result[owner].stories.push(story);
      return result;
    }, {})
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
      const unseenA = a.stories.some(
        (story) =>
          !story.viewedBy.some(
            (viewer) => normalize(viewer) === username
          )
      );

      const unseenB = b.stories.some(
        (story) =>
          !story.viewedBy.some(
            (viewer) => normalize(viewer) === username
          )
      );

      if (unseenA !== unseenB) return unseenA ? -1 : 1;

      return (
        new Date(b.stories[b.stories.length - 1]?.createdAt || 0)
          .getTime() -
        new Date(a.stories[a.stories.length - 1]?.createdAt || 0)
          .getTime()
      );
    });

  function openGroup(group: StoryGroup) {
    const selected =
      group.stories.find(
        (story) =>
          !story.viewedBy.some(
            (viewer) => normalize(viewer) === username
          )
      ) || group.stories[0];

    if (!selected) return;

    setSelectedStoryId(selected.id);
    setViewerOpen(true);
  }

  function renderAvatar(group?: StoryGroup) {
    const image = group?.profileImage;
    const initial =
      group?.fullName?.charAt(0) || username.charAt(0) || "Y";

    return image ? (
      <img
        src={image}
        alt=""
        className="story-tray-avatar"
      />
    ) : (
      <div className="story-tray-avatar story-tray-fallback">
        {initial.toUpperCase()}
      </div>
    );
  }

  return (
    <>
      <section className="story-tray">
        <header className="story-tray-header">
          <h2>Stories</h2>
          <span>Moments from your people</span>
        </header>

        <div className="story-tray-list">
          <button
            type="button"
            className="story-tray-item"
            onClick={() =>
              ownStories ? openGroup(ownStories) : setCreatorOpen(true)
            }
            disabled={!username}
            aria-label={
              ownStories ? "View your stories" : "Create a story"
            }
          >
            <div className="story-tray-ring own">
              {renderAvatar(ownStories)}

              <span
                className="story-tray-add"
                aria-hidden="true"
              >
                +
              </span>
            </div>

            <span className="story-tray-name">
              Your story
            </span>
          </button>

          {otherGroups.map((group) => {
            const unseen = group.stories.some(
              (story) =>
                !story.viewedBy.some(
                  (viewer) => normalize(viewer) === username
                )
            );

            return (
              <button
                type="button"
                key={group.username}
                className="story-tray-item"
                onClick={() => openGroup(group)}
                aria-label={`View ${group.fullName}'s stories`}
              >
                <div
                  className={`story-tray-ring ${
                    unseen ? "unseen" : "seen"
                  }`}
                >
                  {renderAvatar(group)}
                </div>

                <span className="story-tray-name">
                  {group.fullName}
                </span>
              </button>
            );
          })}
        </div>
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

      <style>{`
        .story-tray {
          width: 100%;
          min-width: 0;
          padding: 4px 0 10px;
          overflow: hidden;
          background: transparent;
          border: 0;
          border-radius: 0;
          box-shadow: none;
        }

        .story-tray-header {
          display: flex;
          flex-direction: column;
          gap: 3px;
          margin-bottom: 15px;
        }

        .story-tray-header h2 {
          margin: 0;
          color: var(--text-primary, #F4F8FC);
          font-size: 16px;
          font-weight: 750;
          letter-spacing: -.3px;
        }

        .story-tray-header span {
          color: var(--text-secondary, #8999AC);
          font-size: 11px;
        }

        .story-tray-list {
          display: flex;
          align-items: flex-start;
          gap: 16px;
          padding: 2px 1px 5px;
          overflow-x: auto;
          overscroll-behavior-x: contain;
          scrollbar-width: none;
          -webkit-overflow-scrolling: touch;
        }

        .story-tray-list::-webkit-scrollbar {
          display: none;
        }

        .story-tray-item {
          display: flex;
          width: 66px;
          flex: 0 0 66px;
          flex-direction: column;
          align-items: center;
          gap: 7px;
          padding: 0;
          border: 0;
          background: transparent;
          cursor: pointer;
          -webkit-tap-highlight-color: transparent;
        }

        .story-tray-item:disabled {
          cursor: not-allowed;
          opacity: .55;
        }

        .story-tray-ring {
          position: relative;
          display: grid;
          width: 62px;
          height: 62px;
          flex-shrink: 0;
          place-items: center;
          padding: 3px;
          border-radius: 50%;
          transition: transform .2s ease;
        }

        .story-tray-ring.unseen {
          background: conic-gradient(
            from 20deg,
            #35D8F2,
            #7CEBFF,
            #168BAE,
            #35D8F2
          );
          box-shadow: 0 0 13px rgba(53,216,242,.17);
        }

        .story-tray-ring.seen {
          border: 1.5px solid rgba(53,216,242,.35);
        }

        .story-tray-ring.own {
          border: 1.5px dashed ${CYAN};
        }

        .story-tray-avatar {
          display: block;
          width: 100%;
          height: 100%;
          border: 2.5px solid var(--bg-primary, #101827);
          border-radius: 50%;
          object-fit: cover;
          background: #17283A;
        }

        .story-tray-fallback {
          display: grid;
          place-items: center;
          color: ${CYAN};
          font-size: 20px;
          font-weight: 700;
          background: #17283A;
        }

        .story-tray-add {
          position: absolute;
          right: -2px;
          bottom: -2px;
          display: grid;
          width: 22px;
          height: 22px;
          place-items: center;
          border: 2px solid var(--bg-primary, #101827);
          border-radius: 50%;
          color: #06121B;
          background: ${CYAN};
          font-size: 17px;
          font-weight: 700;
          line-height: 1;
          box-shadow: 0 0 10px rgba(53,216,242,.25);
        }

        .story-tray-name {
          width: 100%;
          overflow: hidden;
          color: var(--text-secondary, #C8D3E0);
          font-size: 10px;
          font-weight: 550;
          text-align: center;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .story-tray-item:active .story-tray-ring {
          transform: scale(.95);
        }

        .story-tray button:focus-visible {
          outline: 2px solid ${CYAN};
          outline-offset: 4px;
          border-radius: 10px;
        }

        @media (max-width: 380px) {
          .story-tray-list {
            gap: 13px;
          }

          .story-tray-item {
            width: 62px;
            flex-basis: 62px;
          }

          .story-tray-ring {
            width: 58px;
            height: 58px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .story-tray * {
            transition: none !important;
          }
        }
      `}</style>
    </>
  );
}

export default StoryTray;

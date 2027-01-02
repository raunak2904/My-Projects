
import type { YouTubeQueueItem } from "../types/watchPartyQueue";

type WatchPartyQueueProps = {
  queue: YouTubeQueueItem[];
  isHost: boolean;
  currentUsername?: string;
  onApprove: (itemId: string) => void;
  onReject: (itemId: string) => void;
  onRemove: (itemId: string) => void;
  onPlayNext: (item: YouTubeQueueItem) => void;
};

function WatchPartyQueue({
  queue,
  isHost,
  currentUsername = "",
  onApprove,
  onReject,
  onRemove,
  onPlayNext,
}: WatchPartyQueueProps) {
  const pendingVideos = queue.filter(
    (item) => item.status === "pending"
  );

  const approvedVideos = queue.filter(
    (item) => item.status === "approved"
  );

  const rejectedVideos = queue.filter(
    (item) => item.status === "rejected"
  );

  function getStatusStyle(status: YouTubeQueueItem["status"]) {
    switch (status) {
      case "approved":
        return {
          background: "rgba(120,170,163,0.14)",
          color: "var(--accent)",
          label: "Approved",
        };

      case "rejected":
        return {
          background: "rgba(239,68,68,0.10)",
          color: "#f87171",
          label: "Rejected",
        };

      default:
        return {
          background: "rgba(245,158,11,0.10)",
          color: "#fbbf24",
          label: "Pending Approval",
        };
    }
  }

  function canRemoveVideo(item: YouTubeQueueItem): boolean {
    return (
      isHost ||
      (
        currentUsername.trim().length > 0 &&
        item.addedByUsername.toLowerCase() ===
          currentUsername.toLowerCase()
      )
    );
  }

  function renderVideo(item: YouTubeQueueItem) {
    const statusStyle = getStatusStyle(item.status);

    return (
      <article key={item.id} className="kwq-video-card">
        <div className="kwq-video-main">
          <img
            src={item.thumbnailUrl}
            alt={item.title}
            loading="lazy"
            className="kwq-thumbnail"
          />

          <div className="min-w-0 flex-1">
            <h4 className="kwq-video-title">
              {item.title}
            </h4>

            <p className="kwq-channel">
              {item.channelTitle}
            </p>

            <p className="kwq-added-by">
              Added by {item.addedByName}
            </p>

            <span
              className="kwq-status"
              style={{
                background: statusStyle.background,
                color: statusStyle.color,
              }}
            >
              <span className="kwq-status-dot" />
              {statusStyle.label}
            </span>
          </div>
        </div>

        <div className="kwq-actions">
          {isHost && item.status === "pending" && (
            <>
              <button
                type="button"
                onClick={() => onApprove(item.id)}
                className="kwq-action kwq-approve"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  className="h-4 w-4"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="m5 12 4 4L19 6" />
                </svg>
                Approve
              </button>

              <button
                type="button"
                onClick={() => onReject(item.id)}
                className="kwq-action kwq-reject"
              >
                Reject
              </button>
            </>
          )}

          {isHost && item.status === "approved" && (
            <button
              type="button"
              onClick={() => onPlayNext(item)}
              className="kwq-action kwq-play"
            >
              <svg
                viewBox="0 0 24 24"
                fill="currentColor"
                className="h-3.5 w-3.5"
              >
                <path d="M7 4.5a1 1 0 0 1 1.5-.86l11 6.5a1 1 0 0 1 0 1.72l-11 6.5A1 1 0 0 1 7 17.5v-13Z" />
              </svg>
              Play Next
            </button>
          )}

          {canRemoveVideo(item) && (
            <button
              type="button"
              onClick={() => onRemove(item.id)}
              className="kwq-action kwq-remove"
            >
              Remove
            </button>
          )}
        </div>
      </article>
    );
  }

  function renderEmpty(message: string) {
    return (
      <div className="kwq-empty">
        <span className="kwq-empty-icon">▶</span>
        <p>{message}</p>
      </div>
    );
  }

  return (
    <section className="kwq-container">
      {/* Header */}
      <div className="kwq-header">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="kwq-header-icon">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="h-5 w-5"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M4 6h16M4 12h16M4 18h10" />
              </svg>
            </span>

            <h2 className="text-lg font-bold sm:text-xl">
              Watch Party Queue
            </h2>
          </div>

          <p className="mt-2 text-xs sm:text-sm" style={{ color: "var(--text-secondary)" }}>
            Videos suggested by party members.
          </p>
        </div>

        <span className="kwq-count">
          {queue.length}
        </span>
      </div>

      {!isHost && (
        <div className="kwq-member-note">
          <span className="shrink-0 text-base">ⓘ</span>
          <p>
            You can suggest videos and remove your own suggestions.
            The host decides which videos get approved and played.
          </p>
        </div>
      )}

      {/* Approved Videos */}
      <section className="kwq-section">
        <div className="kwq-section-heading">
          <h3>Approved Videos</h3>
          <span className="kwq-section-count">{approvedVideos.length}</span>
        </div>

        {approvedVideos.length > 0 ? (
          <div className="space-y-3">
            {approvedVideos.map(renderVideo)}
          </div>
        ) : (
          renderEmpty("No approved videos yet.")
        )}
      </section>

      {/* Pending Videos */}
      <section className="kwq-section">
        <div className="kwq-section-heading">
          <h3>Awaiting Approval</h3>
          <span className="kwq-section-count">{pendingVideos.length}</span>
        </div>

        {pendingVideos.length > 0 ? (
          <div className="space-y-3">
            {pendingVideos.map(renderVideo)}
          </div>
        ) : (
          renderEmpty("No pending suggestions.")
        )}
      </section>

      {/* Rejected Videos */}
      {rejectedVideos.length > 0 && (
        <section className="kwq-section">
          <div className="kwq-section-heading">
            <h3>Rejected Videos</h3>
            <span className="kwq-section-count">{rejectedVideos.length}</span>
          </div>

          <div className="space-y-3">
            {rejectedVideos.map(renderVideo)}
          </div>
        </section>
      )}

      <style>{`
        .kwq-container {
          min-width: 0;
          padding: 20px;
          border: 1px solid var(--border);
          border-radius: 20px;
          background: var(--bg-card);
          color: var(--text-primary);
        }

        .kwq-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }

        .kwq-header-icon {
          display: flex;
          width: 37px;
          height: 37px;
          flex-shrink: 0;
          align-items: center;
          justify-content: center;
          border-radius: 11px;
          background: rgba(120,170,163,0.13);
          color: var(--accent);
        }

        .kwq-count {
          display: flex;
          min-width: 36px;
          height: 36px;
          align-items: center;
          justify-content: center;
          padding: 0 10px;
          border: 1px solid rgba(120,170,163,0.2);
          border-radius: 12px;
          background: rgba(120,170,163,0.12);
          color: var(--accent);
          font-size: 13px;
          font-weight: 750;
        }

        .kwq-member-note {
          display: flex;
          gap: 10px;
          margin-top: 17px;
          padding: 12px 14px;
          border: 1px solid rgba(120,170,163,0.16);
          border-radius: 13px;
          background: rgba(120,170,163,0.07);
          color: var(--accent);
          font-size: 12px;
          line-height: 1.6;
        }

        .kwq-section {
          margin-top: 25px;
        }

        .kwq-section-heading {
          display: flex;
          align-items: center;
          gap: 9px;
          margin-bottom: 12px;
        }

        .kwq-section-heading h3 {
          color: var(--text-primary);
          font-size: 13px;
          font-weight: 750;
        }

        .kwq-section-count {
          display: flex;
          min-width: 23px;
          height: 23px;
          align-items: center;
          justify-content: center;
          padding: 0 6px;
          border-radius: 8px;
          background: var(--bg-secondary);
          color: var(--text-secondary);
          font-size: 10px;
          font-weight: 700;
        }

        .kwq-video-card {
          min-width: 0;
          padding: 13px;
          border: 1px solid var(--border);
          border-radius: 15px;
          background: var(--bg-secondary);
          transition: border-color 160ms ease;
        }

        .kwq-video-card:hover {
          border-color: color-mix(in srgb, var(--accent) 45%, var(--border));
        }

        .kwq-video-main {
          display: flex;
          min-width: 0;
          gap: 13px;
        }

        .kwq-thumbnail {
          width: 128px;
          aspect-ratio: 16 / 9;
          flex-shrink: 0;
          border-radius: 10px;
          background: var(--bg-card);
          object-fit: cover;
        }

        .kwq-video-title {
          display: -webkit-box;
          overflow: hidden;
          color: var(--text-primary);
          font-size: 13px;
          font-weight: 700;
          line-height: 1.5;
          -webkit-box-orient: vertical;
          -webkit-line-clamp: 2;
        }

        .kwq-channel {
          overflow: hidden;
          margin-top: 4px;
          color: var(--text-secondary);
          font-size: 11px;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .kwq-added-by {
          margin-top: 7px;
          color: var(--text-muted);
          font-size: 10px;
        }

        .kwq-status {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          margin-top: 9px;
          padding: 5px 9px;
          border-radius: 999px;
          font-size: 10px;
          font-weight: 700;
        }

        .kwq-status-dot {
          width: 5px;
          height: 5px;
          border-radius: 50%;
          background: currentColor;
        }

        .kwq-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-top: 13px;
        }

        .kwq-action {
          display: inline-flex;
          min-height: 37px;
          align-items: center;
          justify-content: center;
          gap: 7px;
          padding: 0 13px;
          border: 1px solid transparent;
          border-radius: 10px;
          font-size: 11px;
          font-weight: 700;
          transition: filter 150ms ease, background 150ms ease;
        }

        .kwq-action:hover {
          filter: brightness(1.1);
        }

        .kwq-approve {
          background: rgba(120,170,163,0.17);
          color: var(--accent);
        }

        .kwq-reject {
          background: rgba(239,68,68,0.11);
          color: #f87171;
        }

        .kwq-play {
          background: var(--accent);
          color: #071514;
        }

        .kwq-remove {
          border-color: var(--border);
          background: transparent;
          color: var(--text-secondary);
        }

        .kwq-remove:hover {
          background: var(--bg-hover);
        }

        .kwq-empty {
          display: flex;
          min-height: 95px;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 9px;
          border: 1px dashed var(--border);
          border-radius: 13px;
          background: var(--bg-secondary);
          color: var(--text-muted);
          font-size: 12px;
        }

        .kwq-empty-icon {
          display: flex;
          width: 31px;
          height: 31px;
          align-items: center;
          justify-content: center;
          border-radius: 10px;
          background: rgba(120,170,163,0.12);
          color: var(--accent);
        }

        .kwq-container button:focus-visible {
          outline: 2px solid var(--accent);
          outline-offset: 3px;
        }

        @media (max-width: 640px) {
          .kwq-container {
            padding: 15px;
            border-radius: 17px;
          }

          .kwq-video-card {
            padding: 11px;
          }

          .kwq-video-main {
            gap: 10px;
          }

          .kwq-thumbnail {
            width: 108px;
          }

          .kwq-actions {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .kwq-action {
            min-height: 42px;
            padding: 0 9px;
          }
        }

        @media (max-width: 380px) {
          .kwq-video-main {
            flex-direction: column;
          }

          .kwq-thumbnail {
            width: 100%;
            aspect-ratio: 16 / 9;
          }

          .kwq-actions {
            grid-template-columns: 1fr 1fr;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .kwq-container *,
          .kwq-container *::before,
          .kwq-container *::after {
            transition-duration: 0.01ms !important;
            animation-duration: 0.01ms !important;
          }
        }
      `}</style>
    </section>
  );
}

export default WatchPartyQueue;

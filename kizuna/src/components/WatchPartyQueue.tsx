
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
        return "bg-green-500/10 text-green-400";

      case "rejected":
        return "bg-red-500/10 text-red-400";

      default:
        return "bg-yellow-500/10 text-yellow-400";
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
    return (
      <div
        key={item.id}
        className="rounded-xl border border-slate-800 bg-slate-800/60 p-3"
      >
        <div className="flex flex-col gap-3 sm:flex-row">
          <img
            src={item.thumbnailUrl}
            alt={item.title}
            className="aspect-video w-full rounded-lg object-cover sm:w-32"
          />

          <div className="min-w-0 flex-1">
            <h4 className="font-semibold text-white">
              {item.title}
            </h4>

            <p className="mt-1 text-sm text-gray-400">
              {item.channelTitle}
            </p>

            <p className="mt-2 text-xs text-gray-500">
              Added by {item.addedByName}
            </p>

            <span
              className={`mt-2 inline-block rounded-full px-3 py-1 text-xs font-semibold capitalize ${getStatusStyle(item.status)}`}
            >
              {item.status === "pending"
                ? "Pending Approval"
                : item.status}
            </span>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {isHost && item.status === "pending" && (
            <>
              <button
                type="button"
                onClick={() => onApprove(item.id)}
                className="rounded-lg bg-green-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-green-500"
              >
                Approve
              </button>

              <button
                type="button"
                onClick={() => onReject(item.id)}
                className="rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-red-500"
              >
                Reject
              </button>
            </>
          )}

          {isHost && item.status === "approved" && (
            <button
              type="button"
              onClick={() => onPlayNext(item)}
              className="rounded-lg bg-violet-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-violet-500"
            >
              ▶ Play Next
            </button>
          )}

          {canRemoveVideo(item) && (
            <button
              type="button"
              onClick={() => onRemove(item.id)}
              className="rounded-lg border border-slate-700 px-3 py-2 text-xs font-semibold text-gray-300 transition hover:bg-slate-700"
            >
              Remove
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white">
            Watch Party Queue
          </h2>

          <p className="mt-1 text-sm text-gray-400">
            Videos suggested by party members.
          </p>
        </div>

        <span className="rounded-full bg-violet-600/20 px-3 py-1 text-sm font-semibold text-violet-400">
          {queue.length}
        </span>
      </div>

      {!isHost && (
        <p className="mt-4 rounded-xl bg-violet-600/10 p-3 text-xs text-violet-300">
          You can suggest videos and remove your own suggestions.
          The host decides which videos get approved and played.
        </p>
      )}

      {/* Approved Videos */}
      <div className="mt-6">
        <h3 className="mb-3 font-semibold text-white">
          Approved Videos ({approvedVideos.length})
        </h3>

        {approvedVideos.length > 0 ? (
          <div className="space-y-3">
            {approvedVideos.map(renderVideo)}
          </div>
        ) : (
          <p className="rounded-xl bg-slate-800/50 p-4 text-sm text-gray-500">
            No approved videos yet.
          </p>
        )}
      </div>

      {/* Pending Videos */}
      <div className="mt-6">
        <h3 className="mb-3 font-semibold text-white">
          Awaiting Approval ({pendingVideos.length})
        </h3>

        {pendingVideos.length > 0 ? (
          <div className="space-y-3">
            {pendingVideos.map(renderVideo)}
          </div>
        ) : (
          <p className="rounded-xl bg-slate-800/50 p-4 text-sm text-gray-500">
            No pending suggestions.
          </p>
        )}
      </div>

      {/* Rejected Videos */}
      {rejectedVideos.length > 0 && (
        <div className="mt-6">
          <h3 className="mb-3 font-semibold text-white">
            Rejected Videos ({rejectedVideos.length})
          </h3>

          <div className="space-y-3">
            {rejectedVideos.map(renderVideo)}
          </div>
        </div>
      )}
    </div>
  );
}

export default WatchPartyQueue;

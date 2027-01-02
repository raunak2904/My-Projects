
import { useMemo, useState } from "react";

export type ModerationDiscussion = {
  id: string;
  title: string;
  content: string;
  author: string;
  createdAt: string;
  isPinned: boolean;
  isLocked: boolean;
  reports: number;
  reportReason?: string;
};

type DiscussionModerationProps = {
  discussions: ModerationDiscussion[];
  onTogglePin: (discussionId: string) => void;
  onToggleLock: (discussionId: string) => void;
  onDelete: (discussionId: string) => void;
  onResolveReports: (discussionId: string) => void;
};

type FilterType = "all" | "reported" | "pinned" | "locked";

function DiscussionModeration({
  discussions,
  onTogglePin,
  onToggleLock,
  onDelete,
  onResolveReports,
}: DiscussionModerationProps) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterType>("all");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [selectedDiscussion, setSelectedDiscussion] =
    useState<ModerationDiscussion | null>(null);

  const filteredDiscussions = useMemo(() => {
    return discussions.filter((discussion) => {
      const query = search.toLowerCase();

      const matchesSearch =
        discussion.title.toLowerCase().includes(query) ||
        discussion.content.toLowerCase().includes(query) ||
        discussion.author.toLowerCase().includes(query);

      const matchesFilter =
        filter === "all" ||
        (filter === "reported" && discussion.reports > 0) ||
        (filter === "pinned" && discussion.isPinned) ||
        (filter === "locked" && discussion.isLocked);

      return matchesSearch && matchesFilter;
    });
  }, [discussions, search, filter]);

  const reportedCount = discussions.filter(
    (discussion) => discussion.reports > 0
  ).length;

  const handleDelete = () => {
    if (!deletingId) return;

    onDelete(deletingId);
    setDeletingId(null);
    setSelectedDiscussion(null);
  };

  return (
    <div className="discussion-moderation space-y-6">
      <style>{`
        .discussion-moderation input:focus {
          border-color: #35D8F2;
          outline: none;
          box-shadow: 0 0 0 2px rgba(53,216,242,.12);
        }

        .discussion-moderation .moderation-scroll {
          scrollbar-width: none;
        }

        .discussion-moderation .moderation-scroll::-webkit-scrollbar {
          display: none;
        }

        @media (max-width: 639px) {
          .discussion-moderation {
            display: flex;
            flex-direction: column;
            gap: 19px;
          }

          .discussion-moderation .moderation-heading h2 {
            font-size: 17px;
            line-height: 1.4;
          }

          .discussion-moderation .moderation-heading p {
            margin-top: 5px;
            font-size: 11px;
            line-height: 1.6;
          }

          .discussion-moderation .moderation-stats {
            gap: 8px;
          }

          .discussion-moderation .moderation-stat-card {
            padding: 11px 10px;
            border: none;
            border-radius: 0;
            background: transparent;
            box-shadow: none;
          }

          .discussion-moderation .moderation-stat-label {
            font-size: 9px;
            line-height: 1.5;
          }

          .discussion-moderation .moderation-stat-value {
            margin-top: 5px;
            font-size: 19px;
          }

          .discussion-moderation .moderation-search-card {
            padding: 13px 0;
            border: none;
            border-top: 1px solid rgba(148, 163, 184, 0.13);
            border-bottom: 1px solid rgba(148, 163, 184, 0.13);
            border-radius: 0;
            background: transparent;
            box-shadow: none;
          }

          .discussion-moderation .moderation-search-label {
            margin-bottom: 7px;
            font-size: 11px;
          }

          .discussion-moderation .moderation-search-input {
            min-height: 42px;
            padding: 10px 12px;
            border-radius: 10px;
            font-size: 12px;
          }

          .discussion-moderation .moderation-filter-list {
            gap: 7px;
            margin-top: 12px;
          }

          .discussion-moderation .moderation-filter {
            padding: 7px 12px;
            border-radius: 20px;
            font-size: 10px;
          }

          .discussion-moderation .moderation-list-card {
            overflow: visible;
            border: none;
            border-radius: 0;
            background: transparent;
            box-shadow: none;
          }

          .discussion-moderation .moderation-list-heading {
            padding: 12px 0;
            border-bottom: 1px solid rgba(148, 163, 184, 0.13);
          }

          .discussion-moderation .moderation-list-heading h3 {
            font-size: 13px;
          }

          .discussion-moderation .moderation-list-heading p {
            margin-top: 4px;
            font-size: 10px;
          }

          .discussion-moderation .moderation-empty {
            padding: 28px 10px;
          }

          .discussion-moderation .moderation-empty-icon {
            font-size: 30px;
          }

          .discussion-moderation .moderation-empty h3 {
            margin-top: 9px;
            font-size: 12px;
          }

          .discussion-moderation .moderation-empty p {
            font-size: 10px;
          }

          .discussion-moderation .moderation-discussion-list {
            border: none;
          }

          .discussion-moderation .moderation-discussion-item {
            gap: 11px;
            padding: 14px 0;
            border-bottom: 1px solid rgba(148, 163, 184, 0.13);
          }

          .discussion-moderation .moderation-status {
            padding: 5px 8px;
            font-size: 9px;
          }

          .discussion-moderation .moderation-discussion-title {
            font-size: 12px;
            line-height: 1.5;
          }

          .discussion-moderation .moderation-discussion-content {
            margin-top: 5px;
            font-size: 10px;
            line-height: 1.6;
          }

          .discussion-moderation .moderation-discussion-meta {
            margin-top: 7px;
            font-size: 9px;
            line-height: 1.5;
          }

          .discussion-moderation .moderation-report-box {
            padding: 10px 0;
            border-radius: 0;
            background: transparent;
            border-top: 1px solid rgba(148, 163, 184, 0.13);
            border-bottom: 1px solid rgba(148, 163, 184, 0.13);
          }

          .discussion-moderation .moderation-report-title {
            font-size: 10px;
          }

          .discussion-moderation .moderation-report-text {
            margin-top: 4px;
            font-size: 10px;
            line-height: 1.5;
          }

          .discussion-moderation .moderation-actions {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 7px;
          }

          .discussion-moderation .moderation-action-button {
            min-height: 36px;
            padding: 8px 7px;
            border-radius: 9px;
            font-size: 10px;
          }

          .discussion-moderation .moderation-modal {
            width: calc(100vw - 32px);
            max-width: 380px;
            padding: 19px;
            border-radius: 16px;
          }

          .discussion-moderation .moderation-modal h3 {
            font-size: 15px;
          }

          .discussion-moderation .moderation-modal p {
            font-size: 11px;
            line-height: 1.6;
          }

          .discussion-moderation .moderation-modal-actions {
            gap: 8px;
            margin-top: 19px;
          }

          .discussion-moderation .moderation-modal-actions button {
            min-height: 39px;
            padding: 9px 12px;
            border-radius: 9px;
            font-size: 10px;
          }
        }

        @media (max-width: 360px) {
          .discussion-moderation .moderation-stat-card {
            padding: 9px 8px;
          }

          .discussion-moderation .moderation-stat-label {
            font-size: 8px;
          }

          .discussion-moderation .moderation-action-button {
            font-size: 9px;
          }
        }
      `}</style>

      {/* Header */}
      <div className="moderation-heading">
        <h2 className="text-xl font-bold">
          Discussion Moderation
        </h2>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Review discussions and manage community content.
        </p>
      </div>

      {/* Statistics */}
      <div className="moderation-stats grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          {
            title: "Total Discussions",
            value: discussions.length,
            color: "text-cyan-500",
          },
          {
            title: "Reported",
            value: reportedCount,
            color: "text-red-500",
          },
          {
            title: "Pinned",
            value: discussions.filter((item) => item.isPinned).length,
            color: "text-amber-500",
          },
          {
            title: "Locked",
            value: discussions.filter((item) => item.isLocked).length,
            color: "text-orange-500",
          },
        ].map((item) => (
          <div
            key={item.title}
            className="moderation-stat-card rounded-2xl p-4"
          >
            <p className="moderation-stat-label text-xs text-[var(--text-secondary)]">
              {item.title}
            </p>
            <p className={`moderation-stat-value mt-2 text-2xl font-bold ${item.color}`}>
              {item.value}
            </p>
          </div>
        ))}
      </div>

      {/* Search and Filters */}
      <div className="moderation-search-card rounded-2xl p-4 sm:p-5">
        <label
          htmlFor="moderation-search"
          className="moderation-search-label mb-2 block text-sm font-semibold"
        >
          Search Discussions
        </label>

        <input
          id="moderation-search"
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search title, content or author..."
          className="moderation-search-input w-full rounded-xl border px-4 py-3 text-sm"
          style={{
            backgroundColor: "var(--bg-secondary)",
            borderColor: "var(--border)",
            color: "var(--text-primary)",
          }}
        />

        <div className="moderation-filter-list moderation-scroll mt-4 flex gap-2 overflow-x-auto">
          {[
            { id: "all", label: "All" },
            { id: "reported", label: "Reported" },
            { id: "pinned", label: "Pinned" },
            { id: "locked", label: "Locked" },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id as FilterType)}
              className={`moderation-filter flex-shrink-0 rounded-full border px-4 py-2 text-xs font-semibold transition ${
                filter === item.id
                  ? "border-cyan-500 text-cyan-500"
                  : "hover:border-cyan-500"
              }`}
              style={{ borderColor: filter === item.id ? "#35D8F2" : "var(--border)" }}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Discussion List */}
      <div className="moderation-list-card overflow-hidden rounded-2xl">
        <div
          className="moderation-list-heading border-b p-4 sm:p-5"
          style={{ borderColor: "var(--border)" }}
        >
          <h3 className="font-semibold">
            Community Discussions
          </h3>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            {filteredDiscussions.length} discussions found
          </p>
        </div>

        {filteredDiscussions.length === 0 ? (
          <div className="moderation-empty p-8 text-center">
            <p className="moderation-empty-icon text-4xl">💬</p>
            <h3 className="mt-3 font-semibold">
              No discussions found
            </h3>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Try changing your search or filter.
            </p>
          </div>
        ) : (
          <div
            className="moderation-discussion-list divide-y"
            style={{ borderColor: "var(--border)" }}
          >
            {filteredDiscussions.map((discussion) => (
              <div
                key={discussion.id}
                className="moderation-discussion-item space-y-4 p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-center gap-2">
                  {discussion.isPinned && (
                    <span className="moderation-status rounded-full bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-500">
                      📌 Pinned
                    </span>
                  )}

                  {discussion.isLocked && (
                    <span className="moderation-status rounded-full bg-orange-500/10 px-3 py-1 text-xs font-semibold text-orange-500">
                      🔒 Locked
                    </span>
                  )}

                  {discussion.reports > 0 && (
                    <span className="moderation-status rounded-full bg-red-500/10 px-3 py-1 text-xs font-semibold text-red-500">
                      {discussion.reports} Reports
                    </span>
                  )}
                </div>

                <div>
                  <h4 className="moderation-discussion-title font-semibold">
                    {discussion.title}
                  </h4>

                  <p className="moderation-discussion-content mt-2 line-clamp-3 whitespace-pre-wrap text-sm text-[var(--text-secondary)]">
                    {discussion.content}
                  </p>

                  <p className="moderation-discussion-meta mt-2 text-xs text-[var(--text-secondary)]">
                    Posted by @{discussion.author} ·{" "}
                    {new Date(discussion.createdAt).toLocaleDateString()}
                  </p>
                </div>

                {discussion.reports > 0 && (
                  <div className="moderation-report-box rounded-xl p-3">
                    <p className="moderation-report-title text-xs font-semibold text-red-500">
                      Report Information
                    </p>
                    <p className="moderation-report-text mt-1 text-sm text-[var(--text-secondary)]">
                      {discussion.reportReason ||
                        "Members have reported this discussion."}
                    </p>
                  </div>
                )}

                <div className="moderation-actions flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onTogglePin(discussion.id)}
                    className="moderation-action-button rounded-lg border px-3 py-2 text-xs font-semibold transition hover:border-cyan-500 hover:text-cyan-500"
                    style={{ borderColor: "var(--border)" }}
                  >
                    {discussion.isPinned ? "Unpin" : "Pin"}
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleLock(discussion.id)}
                    className="moderation-action-button rounded-lg border px-3 py-2 text-xs font-semibold transition hover:border-orange-500 hover:text-orange-500"
                    style={{ borderColor: "var(--border)" }}
                  >
                    {discussion.isLocked ? "Unlock" : "Lock"}
                  </button>

                  {discussion.reports > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedDiscussion(discussion)}
                      className="moderation-action-button rounded-lg border px-3 py-2 text-xs font-semibold transition hover:border-emerald-500 hover:text-emerald-500"
                      style={{ borderColor: "var(--border)" }}
                    >
                      Review Reports
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setDeletingId(discussion.id)}
                    className="moderation-action-button rounded-lg border border-red-500/30 px-3 py-2 text-xs font-semibold text-red-500 transition hover:bg-red-500/10"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Report Review Modal */}
      {selectedDiscussion && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4"
          onClick={() => setSelectedDiscussion(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="report-review-title"
            className="moderation-modal w-full max-w-md rounded-2xl border p-6 shadow-2xl"
            style={{
              backgroundColor: "var(--bg-card)",
              borderColor: "var(--border)",
            }}
            onClick={(event) => event.stopPropagation()}
          >
            <h3
              id="report-review-title"
              className="text-lg font-bold"
            >
              Review Reports
            </h3>

            <p className="mt-3 font-semibold">
              {selectedDiscussion.title}
            </p>

            <p className="mt-2 text-sm text-[var(--text-secondary)]">
              {selectedDiscussion.reportReason ||
                "Members have reported this discussion."}
            </p>

            <p className="mt-3 text-sm text-red-500">
              {selectedDiscussion.reports} report(s)
            </p>

            <div className="moderation-modal-actions mt-6 flex flex-wrap justify-end gap-3">
              <button
                type="button"
                onClick={() => setSelectedDiscussion(null)}
                className="rounded-xl border px-4 py-2.5 text-sm font-semibold"
                style={{ borderColor: "var(--border)" }}
              >
                Close
              </button>

              <button
                type="button"
                onClick={() => {
                  onResolveReports(selectedDiscussion.id);
                  setSelectedDiscussion(null);
                }}
                className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                Mark Reviewed
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {deletingId && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4"
          onClick={() => setDeletingId(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-discussion-title"
            className="moderation-modal w-full max-w-md rounded-2xl border p-6 shadow-2xl"
            style={{
              backgroundColor: "var(--bg-card)",
              borderColor: "var(--border)",
            }}
            onClick={(event) => event.stopPropagation()}
          >
            <h3
              id="delete-discussion-title"
              className="text-lg font-bold"
            >
              Delete Discussion?
            </h3>

            <p className="mt-3 text-sm text-[var(--text-secondary)]">
              This discussion will be permanently removed from the community.
            </p>

            <div className="moderation-modal-actions mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeletingId(null)}
                className="rounded-xl border px-4 py-2.5 text-sm font-semibold"
                style={{ borderColor: "var(--border)" }}
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleDelete}
                className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default DiscussionModeration;

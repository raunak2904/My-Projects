
import { useMemo, useState } from "react";

export type ModerationHistoryEntry = {
  id: string;
  action:
    | "member_removed"
    | "member_muted"
    | "member_unmuted"
    | "member_suspended"
    | "member_restored"
    | "discussion_deleted"
    | "discussion_pinned"
    | "discussion_unpinned"
    | "discussion_locked"
    | "discussion_unlocked"
    | "report_resolved"
    | "guideline_created"
    | "guideline_updated"
    | "guideline_deleted"
    | "role_updated";
  moderator: string;
  target: string;
  reason?: string;
  createdAt: string;
};

type ModerationHistoryProps = {
  history: ModerationHistoryEntry[];
};

type HistoryFilter =
  | "all"
  | "members"
  | "discussions"
  | "reports"
  | "settings";

const actionLabels: Record<
  ModerationHistoryEntry["action"],
  string
> = {
  member_removed: "Member Removed",
  member_muted: "Member Muted",
  member_unmuted: "Member Unmuted",
  member_suspended: "Member Suspended",
  member_restored: "Member Restored",
  discussion_deleted: "Discussion Deleted",
  discussion_pinned: "Discussion Pinned",
  discussion_unpinned: "Discussion Unpinned",
  discussion_locked: "Discussion Locked",
  discussion_unlocked: "Discussion Unlocked",
  report_resolved: "Report Resolved",
  guideline_created: "Guideline Created",
  guideline_updated: "Guideline Updated",
  guideline_deleted: "Guideline Deleted",
  role_updated: "Role Updated",
};

const filterGroups: Record<
  Exclude<HistoryFilter, "all">,
  ModerationHistoryEntry["action"][]
> = {
  members: [
    "member_removed",
    "member_muted",
    "member_unmuted",
    "member_suspended",
    "member_restored",
    "role_updated",
  ],
  discussions: [
    "discussion_deleted",
    "discussion_pinned",
    "discussion_unpinned",
    "discussion_locked",
    "discussion_unlocked",
  ],
  reports: ["report_resolved"],
  settings: [
    "guideline_created",
    "guideline_updated",
    "guideline_deleted",
  ],
};

function getActionIcon(action: ModerationHistoryEntry["action"]) {
  if (action.startsWith("member_")) return "👤";
  if (action.startsWith("discussion_")) return "💬";
  if (action === "report_resolved") return "🛡️";
  if (action.startsWith("guideline_")) return "📋";
  return "⚙️";
}

function getActionColor(action: ModerationHistoryEntry["action"]) {
  if (
    action === "member_removed" ||
    action === "member_suspended" ||
    action === "discussion_deleted" ||
    action === "guideline_deleted"
  ) {
    return "text-red-500 bg-red-500/10";
  }

  if (
    action === "member_muted" ||
    action === "discussion_locked"
  ) {
    return "text-amber-500 bg-amber-500/10";
  }

  if (
    action === "member_restored" ||
    action === "member_unmuted" ||
    action === "report_resolved"
  ) {
    return "text-emerald-500 bg-emerald-500/10";
  }

  return "text-cyan-500 bg-cyan-500/10";
}

function ModerationHistory({
  history,
}: ModerationHistoryProps) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<HistoryFilter>("all");

  const filteredHistory = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return [...history]
      .filter((entry) => {
        if (filter === "all") return true;
        return filterGroups[filter].includes(entry.action);
      })
      .filter((entry) => {
        if (!normalizedSearch) return true;

        return [
          actionLabels[entry.action],
          entry.moderator,
          entry.target,
          entry.reason ?? "",
        ]
          .join(" ")
          .toLowerCase()
          .includes(normalizedSearch);
      })
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() -
          new Date(a.createdAt).getTime()
      );
  }, [history, search, filter]);

  const filters: { label: string; value: HistoryFilter }[] = [
    { label: "All Activity", value: "all" },
    { label: "Members", value: "members" },
    { label: "Discussions", value: "discussions" },
    { label: "Reports", value: "reports" },
    { label: "Guidelines & Settings", value: "settings" },
  ];

  return (
    <div className="moderation-history space-y-6">
      <style>{`
        .moderation-history input:focus {
          outline: none;
          border-color: #35D8F2;
        }

        .moderation-history button:focus-visible {
          outline: 2px solid #35D8F2;
          outline-offset: 3px;
        }

        @media(max-width:639px) {
          .moderation-history {
            gap: 1rem;
          }

          .moderation-history > div:first-of-type h2 {
            font-size: 1.05rem;
            line-height: 1.5rem;
          }

          .moderation-history > div:first-of-type p {
            margin-top: 0.2rem;
            font-size: 0.75rem;
            line-height: 1.2rem;
          }

          .moderation-history > div:nth-of-type(2) {
            padding: 0.85rem 0 !important;
            border: 0 !important;
            border-radius: 0 !important;
            border-bottom: 1px solid var(--border) !important;
            background: transparent !important;
          }

          .moderation-history > div:nth-of-type(2) p:first-child {
            font-size: 0.7rem;
          }

          .moderation-history > div:nth-of-type(2) p:nth-child(2) {
            margin-top: 0.25rem;
            font-size: 1.5rem;
          }

          .moderation-history > div:nth-of-type(2) p:last-child {
            margin-top: 0.4rem;
            font-size: 0.65rem;
          }

          .moderation-history > div:nth-of-type(2) > div > div:last-child {
            width: 2.25rem;
            height: 2.25rem;
            border-radius: 0.75rem;
            font-size: 1.1rem;
          }

          .moderation-history > div:nth-of-type(3) label {
            margin-bottom: 0.35rem;
            font-size: 0.75rem;
          }

          .moderation-history > div:nth-of-type(3) input {
            min-height: 2.6rem;
            padding: 0.65rem 0.8rem;
            border-radius: 0.7rem;
            font-size: 0.75rem;
          }

          .moderation-history > div:nth-of-type(4) {
            gap: 0.4rem;
            padding-bottom: 0.5rem;
            scrollbar-width: none;
          }

          .moderation-history > div:nth-of-type(4)::-webkit-scrollbar {
            display: none;
          }

          .moderation-history .history-filter {
            flex: 0 0 auto;
            padding: 0.45rem 0.75rem;
            font-size: 0.68rem;
          }

          .moderation-history > section {
            border: 0 !important;
            border-radius: 0 !important;
            background: transparent !important;
            overflow: visible;
          }

          .moderation-history > section > div:first-child {
            padding: 0.75rem 0;
            border-bottom: 1px solid var(--border);
          }

          .moderation-history > section > div:first-child h3 {
            font-size: 0.85rem;
          }

          .moderation-history > section > div:first-child span {
            font-size: 0.65rem;
          }

          .moderation-history > section article {
            gap: 0.65rem;
            padding: 0.85rem 0;
          }

          .moderation-history > section article > div:first-child {
            width: 2rem;
            height: 2rem;
            border-radius: 0.65rem;
            font-size: 0.9rem;
            background: var(--bg-secondary);
          }

          .moderation-history > section article h4 {
            font-size: 0.78rem;
            line-height: 1.15rem;
          }

          .moderation-history > section article span {
            padding: 0.2rem 0.45rem;
            font-size: 0.58rem;
          }

          .moderation-history > section article p {
            font-size: 0.7rem;
            line-height: 1.2rem;
          }

          .moderation-history > section article p.mt-3 {
            margin-top: 0.45rem;
            font-size: 0.65rem;
          }

          .moderation-history > section article > div > div {
            margin-top: 0.55rem;
            padding: 0.55rem 0.65rem;
            border-radius: 0.55rem;
          }

          .moderation-history > section article > div > div p:first-child {
            font-size: 0.58rem;
          }

          .moderation-history > section article > div > div p:last-child {
            margin-top: 0.2rem;
            font-size: 0.68rem;
          }

          .moderation-history > section > div:nth-child(2) > div {
            padding: 2rem 0.5rem;
          }

          .moderation-history > section > div:nth-child(2) > div > div {
            font-size: 1.8rem;
          }

          .moderation-history > section > div:nth-child(2) h4 {
            margin-top: 0.6rem;
            font-size: 0.85rem;
          }

          .moderation-history > section > div:nth-child(2) p {
            font-size: 0.7rem;
            line-height: 1.2rem;
          }

          .moderation-history > section > div:nth-child(2) button {
            margin-top: 0.8rem;
            font-size: 0.72rem;
          }

          .moderation-history > p:last-child {
            font-size: 0.65rem;
            line-height: 1.2rem;
          }
        }
      `}</style>

      {/* Header */}
      <div>
        <h2 className="text-xl font-bold">
          Moderation History
        </h2>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Review actions taken by community administrators and moderators.
        </p>
      </div>

      {/* Summary */}
      <div className="rounded-2xl p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm text-[var(--text-secondary)]">
              Total Recorded Activities
            </p>
            <p className="mt-2 text-3xl font-bold tabular-nums">
              {history.length}
            </p>
          </div>

          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-500/10 text-2xl">
            🛡️
          </div>
        </div>

        <p className="mt-3 text-xs text-[var(--text-secondary)]">
          Activity records are displayed with the newest actions first.
        </p>
      </div>

      {/* Search */}
      <div>
        <label
          htmlFor="moderation-history-search"
          className="mb-2 block text-sm font-medium"
        >
          Search Activity
        </label>

        <input
          id="moderation-history-search"
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search moderator, member, action or reason..."
          className="w-full rounded-xl border px-4 py-3 text-sm"
          style={{
            backgroundColor: "var(--bg-secondary)",
            borderColor: "var(--border)",
            color: "var(--text-primary)",
          }}
        />
      </div>

      {/* Filters */}
      <div
        className="flex gap-2 overflow-x-auto pb-2"
        aria-label="Filter moderation history"
      >
        {filters.map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => setFilter(item.value)}
            aria-pressed={filter === item.value}
            className={`history-filter whitespace-nowrap rounded-full border px-4 py-2.5 text-xs font-semibold transition ${
              filter === item.value
                ? "border-cyan-500 text-cyan-500"
                : "hover:border-cyan-500"
            }`}
            style={{
              borderColor:
                filter === item.value
                  ? "#06b6d4"
                  : "var(--border)",
            }}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* History List */}
      <section className="overflow-hidden rounded-2xl">
        <div
          className="border-b px-5 py-4"
          style={{ borderColor: "var(--border)" }}
        >
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-semibold">
              Activity Log
            </h3>

            <span className="text-xs text-[var(--text-secondary)]">
              {filteredHistory.length}{" "}
              {filteredHistory.length === 1 ? "record" : "records"}
            </span>
          </div>
        </div>

        {filteredHistory.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <div className="text-4xl">📭</div>

            <h4 className="mt-3 font-semibold">
              No activity found
            </h4>

            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              {history.length === 0
                ? "Moderation actions will appear here when they are recorded."
                : "Try changing your search or selected filter."}
            </p>

            {(search || filter !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setFilter("all");
                }}
                className="mt-4 text-sm font-semibold text-cyan-500 hover:underline"
              >
                Clear Filters
              </button>
            )}
          </div>
        ) : (
          <div>
            {filteredHistory.map((entry, index) => (
              <article
                key={entry.id}
                className="flex gap-3 p-4 sm:gap-4 sm:p-5"
                style={{
                  borderBottom:
                    index !== filteredHistory.length - 1
                      ? "1px solid var(--border)"
                      : undefined,
                }}
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-secondary)] text-lg">
                  {getActionIcon(entry.action)}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-sm font-semibold">
                      {actionLabels[entry.action]}
                    </h4>

                    <span
                      className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${getActionColor(
                        entry.action
                      )}`}
                    >
                      {entry.action.split("_")[0]}
                    </span>
                  </div>

                  <p className="mt-2 break-words text-sm text-[var(--text-secondary)]">
                    <span className="font-semibold text-[var(--text-primary)]">
                      @{entry.moderator}
                    </span>{" "}
                    performed this action on{" "}
                    <span className="font-semibold text-[var(--text-primary)]">
                      {entry.target}
                    </span>
                  </p>

                  {entry.reason && (
                    <div
                      className="mt-3 rounded-lg p-3"
                      style={{
                        backgroundColor: "var(--bg-secondary)",
                      }}
                    >
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                        Reason
                      </p>
                      <p className="mt-1 break-words text-xs">
                        {entry.reason}
                      </p>
                    </div>
                  )}

                  <p className="mt-3 text-xs text-[var(--text-secondary)]">
                    {new Date(entry.createdAt).toLocaleString()}
                  </p>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
        Moderation history is read-only in this section. Only recorded
        activities supplied by the community settings system are displayed.
      </p>
    </div>
  );
}

export default ModerationHistory;

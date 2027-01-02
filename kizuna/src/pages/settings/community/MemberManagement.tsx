
import { useMemo, useState } from "react";

type MemberManagementProps = {
  members: string[];
  currentUsername: string;
  createdBy: string;
  mutedMembers: string[];
  suspendedMembers: string[];
  onRemoveMember: (username: string) => void;
  onMuteMember: (username: string) => void;
  onSuspendMember: (username: string) => void;
};

function MemberManagement({
  members,
  currentUsername,
  createdBy,
  mutedMembers,
  suspendedMembers,
  onRemoveMember,
  onMuteMember,
  onSuspendMember,
}: MemberManagementProps) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<
    "all" | "muted" | "suspended"
  >("all");

  const [selectedMember, setSelectedMember] = useState("");
  const [action, setAction] = useState<
    "remove" | "mute" | "suspend" | null
  >(null);

  const filteredMembers = useMemo(() => {
    return members.filter((username) => {
      const matchesSearch = username
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesFilter =
        filter === "all" ||
        (filter === "muted" && mutedMembers.includes(username)) ||
        (filter === "suspended" &&
          suspendedMembers.includes(username));

      return matchesSearch && matchesFilter;
    });
  }, [members, search, filter, mutedMembers, suspendedMembers]);

  const handleAction = () => {
    if (!selectedMember || !action) return;

    if (action === "remove") {
      onRemoveMember(selectedMember);
    } else if (action === "mute") {
      onMuteMember(selectedMember);
    } else {
      onSuspendMember(selectedMember);
    }

    setSelectedMember("");
    setAction(null);
  };

  const openAction = (
    username: string,
    selectedAction: "remove" | "mute" | "suspend"
  ) => {
    setSelectedMember(username);
    setAction(selectedAction);
  };

  return (
    <div className="member-management space-y-6">
      <style>{`
        .member-management .member-scroll::-webkit-scrollbar {
          display: none;
        }

        .member-management .member-scroll {
          scrollbar-width: none;
        }

        @media (max-width: 639px) {
          .member-management {
            display: flex;
            flex-direction: column;
            gap: 21px;
          }

          .member-management .member-heading h2 {
            font-size: 17px;
            line-height: 1.4;
          }

          .member-management .member-heading p {
            margin-top: 5px;
            font-size: 11px;
            line-height: 1.6;
          }

          .member-management .member-statistics {
            gap: 8px;
          }

          .member-management .member-stat-card {
            padding: 9px 7px;
            border: none;
            border-radius: 0;
            background: transparent;
            box-shadow: none;
          }

          .member-management .member-stat-label {
            font-size: 9px;
            line-height: 1.4;
          }

          .member-management .member-stat-value {
            margin-top: 5px;
            font-size: 19px;
            line-height: 1.2;
          }

          .member-management .member-search-card {
            padding: 0;
            border: none;
            border-radius: 0;
            background: transparent;
            box-shadow: none;
          }

          .member-management .member-search-label {
            margin-bottom: 7px;
            font-size: 11px;
          }

          .member-management .member-search-input {
            min-height: 42px;
            padding: 10px 12px;
            border-color: rgba(148, 163, 184, 0.18);
            border-radius: 11px;
            background: rgba(19, 27, 39, 0.65);
            font-size: 12px;
          }

          .member-management .member-filter-list {
            gap: 7px;
            margin-top: 12px;
          }

          .member-management .member-filter {
            padding: 7px 12px;
            border-radius: 9px;
            font-size: 10px;
            white-space: nowrap;
          }

          .member-management .member-filter:not(.member-filter-active) {
            border-color: rgba(148, 163, 184, 0.16);
          }

          .member-management .member-list-card {
            overflow: visible;
            border: none;
            border-radius: 0;
            background: transparent;
            box-shadow: none;
          }

          .member-management .member-list-heading {
            padding: 13px 2px;
            border-top: 1px solid rgba(148, 163, 184, 0.12);
            border-bottom: 1px solid rgba(148, 163, 184, 0.12);
          }

          .member-management .member-list-heading h3 {
            font-size: 13px;
          }

          .member-management .member-list-heading p {
            margin-top: 4px;
            font-size: 10px;
          }

          .member-management .member-list-items {
            border: none;
          }

          .member-management .member-row {
            gap: 11px;
            padding: 14px 2px;
            border-bottom: 1px solid rgba(148, 163, 184, 0.1);
          }

          .member-management .member-avatar {
            width: 36px;
            height: 36px;
            font-size: 13px;
          }

          .member-management .member-username {
            font-size: 12px;
            line-height: 1.4;
          }

          .member-management .member-you {
            margin-left: 4px;
            font-size: 10px;
          }

          .member-management .member-statuses {
            gap: 7px;
            margin-top: 4px;
          }

          .member-management .member-statuses span {
            font-size: 9px;
          }

          .member-management .member-actions {
            display: flex;
            grid-template-columns: none;
            flex-wrap: wrap;
            gap: 6px;
            padding-left: 47px;
          }

          .member-management .member-action-button {
            min-height: 30px;
            padding: 6px 10px;
            border-radius: 8px;
            font-size: 10px;
          }

          .member-management .member-empty {
            padding: 30px 12px;
          }

          .member-management .member-empty > p:first-child {
            font-size: 25px;
          }

          .member-management .member-empty-title {
            margin-top: 9px;
            font-size: 12px;
          }

          .member-management .member-empty-description {
            font-size: 10px;
          }

          .member-management .member-modal {
            width: calc(100vw - 32px);
            max-width: 360px;
            padding: 20px;
            border-radius: 17px;
          }

          .member-management .member-modal-title {
            font-size: 16px;
          }

          .member-management .member-modal-description {
            margin-top: 10px;
            font-size: 12px;
            line-height: 1.6;
          }

          .member-management .member-modal-actions {
            gap: 8px;
            margin-top: 20px;
          }

          .member-management .member-modal-actions button {
            min-height: 39px;
            padding: 9px 13px;
            border-radius: 10px;
            font-size: 11px;
          }
        }

        @media (max-width: 360px) {
          .member-management .member-statistics {
            gap: 5px;
          }

          .member-management .member-stat-card {
            padding: 8px 5px;
          }

          .member-management .member-stat-label {
            font-size: 8px;
          }

          .member-management .member-actions {
            padding-left: 0;
          }
        }
      `}</style>

      {/* Header */}
      <div className="member-heading">
        <h2 className="text-xl font-bold">
          Member Management
        </h2>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Search, manage and moderate your community members.
        </p>
      </div>

      {/* Statistics */}
      <div className="member-statistics grid grid-cols-3 gap-3">
        <div className="member-stat-card rounded-2xl p-4">
          <p className="member-stat-label text-xs text-[var(--text-secondary)]">
            Total Members
          </p>
          <p className="member-stat-value mt-2 text-2xl font-bold">
            {members.length}
          </p>
        </div>

        <div className="member-stat-card rounded-2xl p-4">
          <p className="member-stat-label text-xs text-[var(--text-secondary)]">
            Muted
          </p>
          <p className="member-stat-value mt-2 text-2xl font-bold text-amber-500">
            {mutedMembers.length}
          </p>
        </div>

        <div className="member-stat-card rounded-2xl p-4">
          <p className="member-stat-label text-xs text-[var(--text-secondary)]">
            Suspended
          </p>
          <p className="member-stat-value mt-2 text-2xl font-bold text-red-500">
            {suspendedMembers.length}
          </p>
        </div>
      </div>

      {/* Search */}
      <div className="member-search-card rounded-2xl p-4 sm:p-5">
        <label
          htmlFor="member-search"
          className="member-search-label mb-2 block text-sm font-semibold"
        >
          Search Members
        </label>

        <input
          id="member-search"
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search by username..."
          className="member-search-input w-full rounded-xl border px-4 py-3 text-sm outline-none focus:border-cyan-500"
          style={{
            backgroundColor: "var(--bg-secondary)",
            borderColor: "var(--border)",
            color: "var(--text-primary)",
          }}
        />

        {/* Filters */}
        <div className="member-filter-list member-scroll mt-4 flex gap-2 overflow-x-auto">
          {[
            { id: "all", label: "All Members" },
            { id: "muted", label: "Muted" },
            { id: "suspended", label: "Suspended" },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() =>
                setFilter(item.id as typeof filter)
              }
              className={`member-filter rounded-full border px-4 py-2 text-xs font-semibold transition ${
                filter === item.id
                  ? "member-filter-active border-cyan-500 text-cyan-500"
                  : "hover:border-cyan-500"
              }`}
              style={
                filter === item.id
                  ? undefined
                  : { borderColor: "var(--border)" }
              }
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Member List */}
      <div className="member-list-card overflow-hidden rounded-2xl">
        <div
          className="member-list-heading border-b p-4 sm:p-5"
          style={{ borderColor: "var(--border)" }}
        >
          <h3 className="font-semibold">
            Community Members
          </h3>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            {filteredMembers.length} members found
          </p>
        </div>

        {filteredMembers.length === 0 ? (
          <div className="member-empty p-8 text-center">
            <p className="text-3xl">👥</p>
            <p className="member-empty-title mt-3 font-semibold">
              No members found
            </p>
            <p className="member-empty-description mt-1 text-sm text-[var(--text-secondary)]">
              Try changing your search or filter.
            </p>
          </div>
        ) : (
          <div
            className="member-list-items divide-y"
            style={{ borderColor: "var(--border)" }}
          >
            {filteredMembers.map((username) => {
              const isCreator = username === createdBy;
              const isCurrentUser = username === currentUsername;
              const isMuted = mutedMembers.includes(username);
              const isSuspended =
                suspendedMembers.includes(username);

              return (
                <div
                  key={username}
                  className="member-row flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="member-avatar flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-cyan-500/10 font-bold text-cyan-500">
                      {username.charAt(0).toUpperCase()}
                    </div>

                    <div className="min-w-0">
                      <p className="member-username truncate text-sm font-semibold">
                        @{username}
                        {isCurrentUser && (
                          <span className="member-you ml-2 text-xs text-[var(--text-secondary)]">
                            (You)
                          </span>
                        )}
                      </p>

                      <div className="member-statuses mt-1 flex flex-wrap gap-2">
                        {isCreator && (
                          <span className="text-xs font-semibold text-cyan-500">
                            Creator
                          </span>
                        )}

                        {isMuted && (
                          <span className="text-xs font-semibold text-amber-500">
                            Muted
                          </span>
                        )}

                        {isSuspended && (
                          <span className="text-xs font-semibold text-red-500">
                            Suspended
                          </span>
                        )}

                        {!isCreator && !isMuted && !isSuspended && (
                          <span className="text-xs text-[var(--text-secondary)]">
                            Member
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {!isCreator && !isCurrentUser && (
                    <div className="member-actions flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => openAction(username, "mute")}
                        className="member-action-button rounded-lg border px-3 py-2 text-xs font-semibold transition hover:border-amber-500 hover:text-amber-500"
                        style={{ borderColor: "var(--border)" }}
                      >
                        {isMuted ? "Unmute" : "Mute"}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          openAction(username, "suspend")
                        }
                        className="member-action-button rounded-lg border px-3 py-2 text-xs font-semibold transition hover:border-orange-500 hover:text-orange-500"
                        style={{ borderColor: "var(--border)" }}
                      >
                        {isSuspended ? "Restore" : "Suspend"}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          openAction(username, "remove")
                        }
                        className="member-action-button rounded-lg border border-red-500/30 px-3 py-2 text-xs font-semibold text-red-500 transition hover:bg-red-500/10"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Confirmation Modal */}
      {action && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4"
          onClick={() => {
            setAction(null);
            setSelectedMember("");
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="member-action-title"
            className="member-modal w-full max-w-md rounded-2xl border p-6 shadow-2xl"
            style={{
              backgroundColor: "var(--bg-card)",
              borderColor: "var(--border)",
            }}
            onClick={(event) => event.stopPropagation()}
          >
            <h3
              id="member-action-title"
              className="member-modal-title text-lg font-bold"
            >
              {action === "remove"
                ? "Remove Member?"
                : action === "mute"
                  ? mutedMembers.includes(selectedMember)
                    ? "Unmute Member?"
                    : "Mute Member?"
                  : suspendedMembers.includes(selectedMember)
                    ? "Restore Member?"
                    : "Suspend Member?"}
            </h3>

            <p className="member-modal-description mt-3 text-sm text-[var(--text-secondary)]">
              {action === "remove"
                ? `Are you sure you want to remove @${selectedMember} from this community?`
                : action === "mute"
                  ? `Change the mute status of @${selectedMember}?`
                  : `Change the suspension status of @${selectedMember}?`}
            </p>

            <div className="member-modal-actions mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setAction(null);
                  setSelectedMember("");
                }}
                className="rounded-xl border px-4 py-2.5 text-sm font-semibold"
                style={{ borderColor: "var(--border)" }}
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleAction}
                className={`rounded-xl px-4 py-2.5 text-sm font-semibold text-white ${
                  action === "remove"
                    ? "bg-red-600 hover:bg-red-700"
                    : "bg-cyan-600 hover:bg-cyan-700"
                }`}
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default MemberManagement;

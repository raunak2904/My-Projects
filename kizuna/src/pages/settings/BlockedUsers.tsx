
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { getRegisteredUsers, type UserProfile } from "../../services/authService";
import {
  getBlockedUsers,
  unblockUser,
} from "../../services/blockedUserService";

function getCurrentUsername(): string {
  try {
    const user = JSON.parse(
      sessionStorage.getItem("kizunaUser") || "null"
    );

    return typeof user?.username === "string"
      ? user.username.trim().toLowerCase()
      : "";
  } catch {
    return "";
  }
}

function BlockedUsers() {
  const username = getCurrentUsername();

  const [blockedProfiles, setBlockedProfiles] = useState<UserProfile[]>([]);
  const [search, setSearch] = useState("");
  const [version, setVersion] = useState(0);

  const loadBlockedUsers = useCallback(() => {
    if (!username) {
      setBlockedProfiles([]);
      return;
    }

    const blockedUsernames = getBlockedUsers(username);

    const profiles = getRegisteredUsers().filter((user) =>
      blockedUsernames.includes(user.username.trim().toLowerCase())
    );

    setBlockedProfiles(profiles);
  }, [username]);

  useEffect(() => {
    loadBlockedUsers();
  }, [loadBlockedUsers, version]);

  useEffect(() => {
    const handleBlockedUpdate = () => {
      setVersion((current) => current + 1);
    };

    window.addEventListener(
      "kizunaBlockedUsersUpdated",
      handleBlockedUpdate
    );

    window.addEventListener("storage", handleBlockedUpdate);

    return () => {
      window.removeEventListener(
        "kizunaBlockedUsersUpdated",
        handleBlockedUpdate
      );

      window.removeEventListener("storage", handleBlockedUpdate);
    };
  }, []);

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return blockedProfiles;

    return blockedProfiles.filter(
      (user) =>
        user.fullName.toLowerCase().includes(query) ||
        user.username.toLowerCase().includes(query)
    );
  }, [blockedProfiles, search]);

  const handleUnblock = (blockedUsername: string) => {
    const confirmed = window.confirm(
      `Are you sure you want to unblock @${blockedUsername}?`
    );

    if (!confirmed) return;

    const success = unblockUser(username, blockedUsername);

    if (success) {
      loadBlockedUsers();
    }
  };

  return (
    <section
      className="min-h-[60vh] px-4 py-8 sm:px-8"
      style={{
        background: "var(--bg-primary)",
        color: "var(--text-primary)",
      }}
    >
      <div className="mx-auto max-w-2xl">
        <Link
          to="/settings"
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium transition hover:opacity-70"
          style={{ color: "var(--text-secondary)" }}
        >
          <span aria-hidden="true">←</span>
          Back to Settings
        </Link>

        <div className="mb-7">
          <h1 className="text-2xl font-bold tracking-tight">
            Blocked users
          </h1>

          <p
            className="mt-2 text-sm leading-6"
            style={{ color: "var(--text-secondary)" }}
          >
            Manage the accounts you've blocked. They won't be notified
            when you unblock them.
          </p>
        </div>

        <div
          className="mb-5 rounded-2xl border p-4"
          style={{
            background: "var(--bg-card)",
            borderColor: "var(--border)",
          }}
        >
          <p className="text-sm font-semibold">
            {blockedProfiles.length}{" "}
            {blockedProfiles.length === 1 ? "blocked account" : "blocked accounts"}
          </p>

          <p
            className="mt-1 text-xs leading-5"
            style={{ color: "var(--text-secondary)" }}
          >
            Blocking is specific to your account. Other Kizuna users
            manage their own blocked lists.
          </p>
        </div>

        {blockedProfiles.length > 0 && (
          <div className="mb-5">
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search blocked users..."
              className="w-full rounded-xl border px-4 py-3 text-sm outline-none transition focus:ring-2 focus:ring-violet-500/40"
              style={{
                background: "var(--bg-card)",
                borderColor: "var(--border)",
                color: "var(--text-primary)",
              }}
            />
          </div>
        )}

        <div className="space-y-3">
          {filteredUsers.map((user) => (
            <div
              key={user.username}
              className="flex items-center justify-between gap-3 rounded-2xl border p-4"
              style={{
                background: "var(--bg-card)",
                borderColor: "var(--border)",
              }}
            >
              <Link
                to={`/profile/${encodeURIComponent(user.username)}`}
                className="flex min-w-0 items-center gap-3"
              >
                {user.profileImage ? (
                  <img
                    src={user.profileImage}
                    alt={user.fullName}
                    className="h-12 w-12 shrink-0 rounded-full object-cover"
                  />
                ) : (
                  <div
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-lg font-bold"
                    style={{
                      background: "var(--bg-secondary)",
                      color: "var(--text-secondary)",
                    }}
                  >
                    {user.fullName.charAt(0).toUpperCase()}
                  </div>
                )}

                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">
                    {user.fullName}
                  </p>
                  <p
                    className="truncate text-xs"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    @{user.username}
                  </p>
                </div>
              </Link>

              <button
                type="button"
                onClick={() => handleUnblock(user.username)}
                className="shrink-0 rounded-xl border px-4 py-2 text-xs font-semibold transition hover:bg-violet-500/10"
                style={{
                  borderColor: "var(--border)",
                  color: "var(--text-primary)",
                }}
              >
                Unblock
              </button>
            </div>
          ))}

          {blockedProfiles.length === 0 && (
            <div
              className="rounded-2xl border px-6 py-12 text-center"
              style={{
                background: "var(--bg-card)",
                borderColor: "var(--border)",
              }}
            >
              <div className="mb-3 text-3xl">🛡️</div>
              <h2 className="text-base font-semibold">
                No blocked users
              </h2>
              <p
                className="mx-auto mt-2 max-w-sm text-sm leading-6"
                style={{ color: "var(--text-secondary)" }}
              >
                Accounts you block will appear here. You can manage
                them whenever you want.
              </p>
            </div>
          )}

          {blockedProfiles.length > 0 && filteredUsers.length === 0 && (
            <p
              className="py-8 text-center text-sm"
              style={{ color: "var(--text-secondary)" }}
            >
              No blocked users match your search.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

export default BlockedUsers;

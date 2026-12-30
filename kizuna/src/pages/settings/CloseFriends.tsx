
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { getRegisteredUsers } from "../../services/authService";
import { getFollowing } from "../../services/followService";
import type { UserProfile } from "../../services/authService";

const STORAGE_KEY = "kizunaCloseFriends";

function getCurrentUsername(): string {
  try {
    const user = sessionStorage.getItem("kizunaUser");

    if (!user) return "";

    return JSON.parse(user).username?.toLowerCase() || "";
  } catch {
    return "";
  }
}

function getSavedCloseFriends(username: string): string[] {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    const list = saved[username];

    return Array.isArray(list)
      ? list.map((name: string) => name.toLowerCase())
      : [];
  } catch {
    return [];
  }
}

function saveCloseFriends(username: string, list: string[]) {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");

  saved[username] = list;

  localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));

  window.dispatchEvent(
    new CustomEvent("kizunaCloseFriendsUpdated")
  );
}

function CloseFriends() {
  const [username] = useState(getCurrentUsername);
  const [following, setFollowing] = useState<string[]>([]);
  const [closeFriends, setCloseFriends] = useState<string[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [search, setSearch] = useState("");

  const refreshData = useCallback(() => {
    if (!username) return;

    const currentFollowing = getFollowing(username).map((name) =>
      name.toLowerCase()
    );

    const savedCloseFriends = getSavedCloseFriends(username);

    // Keep only people the current account still follows.
    const validCloseFriends = savedCloseFriends.filter((name) =>
      currentFollowing.includes(name)
    );

    setFollowing(currentFollowing);
    setCloseFriends(validCloseFriends);
    setUsers(getRegisteredUsers());

    if (
      validCloseFriends.length !== savedCloseFriends.length
    ) {
      saveCloseFriends(username, validCloseFriends);
    }
  }, [username]);

  useEffect(() => {
    refreshData();

    window.addEventListener("kizunaFollowsUpdated", refreshData);
    window.addEventListener("storage", refreshData);

    return () => {
      window.removeEventListener("kizunaFollowsUpdated", refreshData);
      window.removeEventListener("storage", refreshData);
    };
  }, [refreshData]);

  const eligibleUsers = useMemo(() => {
    return users.filter(
      (user) =>
        following.includes(user.username.toLowerCase()) &&
        user.username.toLowerCase() !== username
    );
  }, [users, following, username]);

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return eligibleUsers;

    return eligibleUsers.filter(
      (user) =>
        user.username.toLowerCase().includes(query) ||
        (user.fullName || "").toLowerCase().includes(query)
    );
  }, [eligibleUsers, search]);

  const selectedUsers = useMemo(() => {
    return eligibleUsers.filter((user) =>
      closeFriends.includes(user.username.toLowerCase())
    );
  }, [eligibleUsers, closeFriends]);

  const toggleCloseFriend = (selectedUsername: string) => {
    const normalized = selectedUsername.toLowerCase();

    // Never allow someone outside the Following list.
    if (!following.includes(normalized)) return;

    const updated = closeFriends.includes(normalized)
      ? closeFriends.filter((name) => name !== normalized)
      : [...closeFriends, normalized];

    setCloseFriends(updated);
    saveCloseFriends(username, updated);
  };

  if (!username) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-10">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Please log in to manage your Close Friends list.
        </p>
        <Link
          to="/login"
          className="mt-4 inline-block text-sm font-semibold text-violet-600 hover:text-violet-500"
        >
          Log in
        </Link>
      </main>
    );
  }

  return (
    <main className="min-h-[60vh] px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-2xl">
        <Link
          to="/settings"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-violet-600 dark:text-slate-400 dark:hover:text-violet-400"
        >
          <span aria-hidden="true">←</span>
          Back to Settings
        </Link>

        <div className="mt-8">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-violet-500">
            Your private circle
          </p>

          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            Close Friends
          </h1>

          <p className="mt-3 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
            Create a smaller circle for sharing personal moments with people
            you trust.
          </p>
        </div>

        <div className="mt-7 rounded-2xl border border-violet-200 bg-violet-50/70 p-5 dark:border-violet-500/20 dark:bg-violet-500/10">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-violet-100 text-xl dark:bg-violet-500/20">
              ✦
            </div>

            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Your Close Friends
              </h2>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                {closeFriends.length}{" "}
                {closeFriends.length === 1 ? "person" : "people"} selected
              </p>
            </div>
          </div>

          <p className="mt-4 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            Only people you follow can be added. Your list is private, and
            people are not notified when you add or remove them.
          </p>
        </div>

        {selectedUsers.length > 0 && (
          <section className="mt-8">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Your selected people
            </h2>

            <div className="mt-3 space-y-2">
              {selectedUsers.map((user) => (
                <div
                  key={user.username}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {user.profileImage ? (
                      <img
                        src={user.profileImage}
                        alt=""
                        className="h-10 w-10 rounded-full object-cover"
                      />
                    ) : (
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-violet-100 font-bold text-violet-700 dark:bg-violet-500/20 dark:text-violet-300">
                        {user.username.charAt(0).toUpperCase()}
                      </div>
                    )}

                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                        {user.fullName || user.username}
                      </p>
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                        @{user.username}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleCloseFriend(user.username)}
                    className="shrink-0 rounded-lg px-3 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="mt-8">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              People you follow
            </h2>

            <span className="text-xs text-slate-400">
              {eligibleUsers.length} available
            </span>
          </div>

          <div className="mt-4">
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search your following..."
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-violet-500 focus:ring-2 focus:ring-violet-500/10 dark:border-slate-800 dark:bg-slate-900 dark:text-white"
            />
          </div>

          <div className="mt-4 space-y-2">
            {filteredUsers.length > 0 ? (
              filteredUsers.map((user) => {
                const selected = closeFriends.includes(
                  user.username.toLowerCase()
                );

                return (
                  <div
                    key={user.username}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      {user.profileImage ? (
                        <img
                          src={user.profileImage}
                          alt=""
                          className="h-10 w-10 rounded-full object-cover"
                        />
                      ) : (
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          {user.username.charAt(0).toUpperCase()}
                        </div>
                      )}

                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                          {user.fullName || user.username}
                        </p>
                        <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                          @{user.username}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleCloseFriend(user.username)}
                      className={`shrink-0 rounded-lg px-4 py-2 text-xs font-semibold transition ${
                        selected
                          ? "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                          : "bg-violet-600 text-white hover:bg-violet-700"
                      }`}
                    >
                      {selected ? "Added" : "Add"}
                    </button>
                  </div>
                );
              })
            ) : (
              <div className="rounded-xl border border-dashed border-slate-300 px-5 py-10 text-center dark:border-slate-700">
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                  {eligibleUsers.length === 0
                    ? "Your Following list is empty"
                    : "No matching people found"}
                </p>
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  {eligibleUsers.length === 0
                    ? "Follow someone first to add them to Close Friends."
                    : "Try searching with a different name or username."}
                </p>
              </div>
            )}
          </div>
        </section>

        <p className="mt-6 text-xs leading-relaxed text-slate-400">
          Your Close Friends list is currently stored locally in this browser.
          It will be connected to Kizuna's backend later.
        </p>
      </div>
    </main>
  );
}

export default CloseFriends;

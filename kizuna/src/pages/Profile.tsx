
import { useState } from "react";
import { Link } from "react-router-dom";

type UserProfile = {
  fullName: string;
  username: string;
  email: string;
  bio?: string;
  location?: string;
  interests?: string;
};

function Profile() {
  const [user] = useState<UserProfile | null>(() => {
    try {
      const savedUser = localStorage.getItem("kizunaUser");

      return savedUser
        ? (JSON.parse(savedUser) as UserProfile)
        : null;
    } catch {
      return null;
    }
  });

  const displayName = user?.fullName || "Your Name";
  const username = user?.username || "yourusername";
  const avatarInitial = displayName.charAt(0).toUpperCase();

  return (
    <main className="min-h-screen px-6 py-12">
      <div className="mx-auto max-w-6xl">

        {/* Cover Photo */}
        <div className="relative h-56 overflow-hidden rounded-2xl border border-slate-800 bg-linear-to-r from-violet-950 via-purple-900 to-slate-900 md:h-72">
          <div className="absolute inset-0 bg-linear-to-t from-slate-950/50 to-transparent" />
        </div>

        {/* Profile Information */}
        <div className="relative px-4 pb-8 md:px-8">

          <div className="-mt-16 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">

            {/* Avatar */}
            <div className="flex h-32 w-32 items-center justify-center rounded-full border-4 border-slate-950 bg-violet-600 text-5xl font-bold text-white">
              {avatarInitial}
            </div>

            {/* Profile Actions */}
            <div className="flex gap-3 md:mb-2">
              {user && (
                <Link
                  to="/edit-profile"
                  className="rounded-xl bg-violet-600 px-6 py-3 font-semibold text-white transition hover:bg-violet-500"
                >
                  Edit Profile
                </Link>
              )}

              <button className="rounded-xl border border-slate-700 px-6 py-3 font-semibold text-white transition hover:bg-slate-800">
                Share Profile
              </button>
            </div>
          </div>

          {/* User Details */}
          <div className="mt-6">

            <h1 className="text-3xl font-bold text-white">
              {displayName}
            </h1>

            <p className="mt-1 text-gray-400">
              @{username}
            </p>

            {/* Bio */}
            <p className="mt-5 max-w-2xl whitespace-pre-wrap leading-relaxed text-gray-300">
              {user?.bio ||
                (user
                  ? "No bio added yet. Tell people a little about yourself!"
                  : "Your bio will appear here. Create an account to get started.")}
            </p>

            {/* Location */}
            {user?.location && (
              <p className="mt-4 flex items-center gap-2 text-sm text-gray-400">
                <span>📍</span>
                {user.location}
              </p>
            )}

            {/* Interests */}
            {user?.interests && (
              <div className="mt-5">
                <p className="mb-3 text-sm font-medium text-gray-400">
                  Interests
                </p>

                <div className="flex flex-wrap gap-2">
                  {user.interests.split(",").filter((interest) => interest.trim()).map((interest, index) => (
                    <span
                      key={index}
                      className="rounded-full border border-violet-500/30 bg-violet-500/10 px-4 py-2 text-sm text-violet-300"
                    >
                      {interest.trim()}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Followers */}
            <div className="mt-7 flex gap-8">
              <div>
                <p className="text-xl font-bold text-white">0</p>
                <p className="text-sm text-gray-400">Posts</p>
              </div>

              <div>
                <p className="text-xl font-bold text-white">0</p>
                <p className="text-sm text-gray-400">Followers</p>
              </div>

              <div>
                <p className="text-xl font-bold text-white">0</p>
                <p className="text-sm text-gray-400">Following</p>
              </div>
            </div>
          </div>
        </div>

        {/* Profile Tabs */}
        <div className="mt-8 border-b border-slate-800">
          <div className="flex gap-8 overflow-x-auto">

            <button className="border-b-2 border-violet-500 px-2 py-4 font-semibold text-violet-400">
              Posts
            </button>

            <button className="px-2 py-4 text-gray-400 transition hover:text-white">
              Photos
            </button>

            <button className="px-2 py-4 text-gray-400 transition hover:text-white">
              Videos
            </button>

            <button className="px-2 py-4 text-gray-400 transition hover:text-white">
              About
            </button>

          </div>
        </div>

        {/* Posts Placeholder */}
        <div className="py-20 text-center">
          <div className="mb-4 text-5xl">📝</div>

          <h2 className="text-xl font-semibold text-white">
            Your posts will appear here
          </h2>

          <p className="mt-3 text-gray-400">
            Share your moments and let people discover your world.
          </p>
        </div>

      </div>
    </main>
  );
}

export default Profile;

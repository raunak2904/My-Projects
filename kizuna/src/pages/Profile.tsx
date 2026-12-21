
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import CreatePost from "../components/CreatePost";
import PostComponent from "../components/Post";
import type { Post as PostType } from "../types/post";
import { getPosts } from "../services/postService";

type UserProfile = {
  fullName: string;
  username: string;
  email: string;
  bio?: string;
  location?: string;
  interests?: string;
  profileImage?: string;
  coverImage?: string;
};

type ProfileTab = "Posts" | "Photos" | "Videos" | "About";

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

  // Posts State
  const [posts, setPosts] = useState<PostType[]>([]);

  // Load Posts
  useEffect(() => {
    const loadPosts = () => {
      setPosts(getPosts());
    };

    loadPosts();

    window.addEventListener("kizunaPostsUpdated", loadPosts);

    return () => {
      window.removeEventListener("kizunaPostsUpdated", loadPosts);
    };
  }, []);

  // Posts created by the logged-in user
  const userPosts = posts.filter(
    (post) => post.author.username === user?.username
  );

  const [activeTab, setActiveTab] = useState<ProfileTab>("Posts");

  const tabs: ProfileTab[] = ["Posts", "Photos", "Videos", "About"];

  const displayName = user?.fullName || "Your Name";
  const username = user?.username || "yourusername";
  const avatarInitial = displayName.charAt(0).toUpperCase();

  const interests = user?.interests
    ?.split(",")
    .map((interest) => interest.trim())
    .filter(Boolean);

  return (
    <main className="min-h-screen px-6 py-12">
      <div className="mx-auto max-w-6xl">

        {/* Cover Photo */}
        <div className="relative h-56 overflow-hidden rounded-2xl border border-slate-800 bg-linear-to-r from-violet-950 via-purple-900 to-slate-900 md:h-72">
          {user?.coverImage && (
            <img
              src={user.coverImage}
              alt="Profile cover"
              className="h-full w-full object-cover"
            />
          )}

          <div className="absolute inset-0 bg-linear-to-t from-slate-950/50 to-transparent" />
        </div>

        {/* Profile Information */}
        <div className="relative px-4 pb-8 md:px-8">
          <div className="-mt-16 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">

            {/* Avatar */}
            <div className="flex h-32 w-32 items-center justify-center overflow-hidden rounded-full border-4 border-slate-950 bg-violet-600 text-5xl font-bold text-white">
              {user?.profileImage ? (
                <img
                  src={user.profileImage}
                  alt={displayName}
                  className="h-full w-full object-cover"
                />
              ) : (
                avatarInitial
              )}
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
            {interests && interests.length > 0 && (
              <div className="mt-5">
                <p className="mb-3 text-sm font-medium text-gray-400">
                  Interests
                </p>

                <div className="flex flex-wrap gap-2">
                  {interests.map((interest, index) => (
                    <span
                      key={index}
                      className="rounded-full border border-violet-500/30 bg-violet-500/10 px-4 py-2 text-sm text-violet-300"
                    >
                      {interest}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Profile Statistics */}
            <div className="mt-7 flex gap-8">
              <div>
                <p className="text-xl font-bold text-white">
                  {userPosts.length}
                </p>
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

        {/* Create Post */}
        {user && <CreatePost />}

        {/* Profile Tabs */}
        <div className="mt-8 border-b border-slate-800">
          <div className="flex gap-8 overflow-x-auto">
            {tabs.map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`shrink-0 border-b-2 px-2 py-4 font-semibold transition ${
                  activeTab === tab
                    ? "border-violet-500 text-violet-400"
                    : "border-transparent text-gray-400 hover:text-white"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {/* Tab Content */}
        <div className="min-h-[300px]">

          {/* Posts Tab */}
          {activeTab === "Posts" && (
            <div className="space-y-5 py-8">
              {userPosts.length > 0 ? (
                userPosts.map((post) => (
                  <PostComponent key={post.id} post={post} />
                ))
              ) : (
                <div className="py-20 text-center">
                  <div className="mb-4 text-5xl">📝</div>

                  <h2 className="text-xl font-semibold text-white">
                    No posts yet
                  </h2>

                  <p className="mt-3 text-gray-400">
                    Share your moments and let people discover your world.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Photos Tab */}
          {activeTab === "Photos" && (
            <div className="py-20 text-center">
              <div className="mb-4 text-5xl">📸</div>

              <h2 className="text-xl font-semibold text-white">
                No photos shared yet
              </h2>

              <p className="mt-3 text-gray-400">
                Photos you share on Kizuna will appear here.
              </p>
            </div>
          )}

          {/* Videos Tab */}
          {activeTab === "Videos" && (
            <div className="py-20 text-center">
              <div className="mb-4 text-5xl">🎬</div>

              <h2 className="text-xl font-semibold text-white">
                No videos shared yet
              </h2>

              <p className="mt-3 text-gray-400">
                Your shared videos will appear here.
              </p>
            </div>
          )}

          {/* About Tab */}
          {activeTab === "About" && (
            <div className="py-10">
              <h2 className="mb-6 text-2xl font-bold text-white">
                About {displayName}
              </h2>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">

                <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                  <p className="text-sm text-gray-400">
                    Full Name
                  </p>
                  <p className="mt-2 font-medium text-white">
                    {user?.fullName || "Not provided"}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                  <p className="text-sm text-gray-400">
                    Username
                  </p>
                  <p className="mt-2 font-medium text-white">
                    @{username}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                  <p className="text-sm text-gray-400">
                    Email Address
                  </p>
                  <p className="mt-2 break-all font-medium text-white">
                    {user?.email || "Not provided"}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                  <p className="text-sm text-gray-400">
                    Location
                  </p>
                  <p className="mt-2 font-medium text-white">
                    {user?.location || "Not provided"}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-900 p-5 md:col-span-2">
                  <p className="text-sm text-gray-400">
                    Bio
                  </p>
                  <p className="mt-2 whitespace-pre-wrap leading-relaxed text-white">
                    {user?.bio || "No bio added yet."}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-900 p-5 md:col-span-2">
                  <p className="text-sm text-gray-400">
                    Interests
                  </p>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {interests && interests.length > 0 ? (
                      interests.map((interest, index) => (
                        <span
                          key={index}
                          className="rounded-full border border-violet-500/30 bg-violet-500/10 px-4 py-2 text-sm text-violet-300"
                        >
                          {interest}
                        </span>
                      ))
                    ) : (
                      <p className="text-white">
                        No interests added yet.
                      </p>
                    )}
                  </div>
                </div>

              </div>
            </div>
          )}

        </div>
      </div>
    </main>
  );
}

export default Profile;

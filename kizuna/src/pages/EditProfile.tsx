
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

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

function EditProfile() {
  const navigate = useNavigate();

  const [user] = useState<UserProfile | null>(() => {
    try {
      const savedUser =
        localStorage.getItem("kizunaUser") ||
        sessionStorage.getItem("kizunaUser");

      return savedUser
        ? (JSON.parse(savedUser) as UserProfile)
        : null;
    } catch {
      return null;
    }
  });

  const [formData, setFormData] = useState({
    fullName: user?.fullName || "",
    username: user?.username || "",
    bio: user?.bio || "",
    location: user?.location || "",
    interests: user?.interests || "",
  });

  const [error, setError] = useState("");

  const [profileImage, setProfileImage] = useState(
    user?.profileImage || ""
  );

  const [coverImage, setCoverImage] = useState(
    user?.coverImage || ""
  );

  const handleChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setFormData({
      ...formData,
      [event.target.name]: event.target.value,
    });
  };

  // Handle image uploads
  const handleImageChange = (
    event: React.ChangeEvent<HTMLInputElement>,
    imageType: "profile" | "cover"
  ) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file.");
      event.target.value = "";
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setError("Image size must be less than 2 MB.");
      event.target.value = "";
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      const imageData = reader.result as string;

      if (imageType === "profile") {
        setProfileImage(imageData);
      } else {
        setCoverImage(imageData);
      }

      setError("");
    };

    reader.onerror = () => {
      setError("Unable to read the selected image.");
    };

    reader.readAsDataURL(file);
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (!user) {
      setError("Please log in before editing your profile.");
      return;
    }

    const updatedUser: UserProfile = {
      ...user,
      fullName: formData.fullName.trim(),
      username: formData.username.trim().replace(/^@/, ""),
      bio: formData.bio.trim(),
      location: formData.location.trim(),
      interests: formData.interests.trim(),
      profileImage,
      coverImage,
    };

    if (!updatedUser.fullName || !updatedUser.username) {
      setError("Full name and username are required.");
      return;
    }

    try {
      const updatedUserData = JSON.stringify(updatedUser);

      // Update the same storage used by the active login.
      if (localStorage.getItem("kizunaUser")) {
        localStorage.setItem("kizunaUser", updatedUserData);
      } else if (sessionStorage.getItem("kizunaUser")) {
        sessionStorage.setItem("kizunaUser", updatedUserData);
      } else {
        setError("Your login session has expired. Please log in again.");
        return;
      }

      // Update account profile details without deleting password data.
      const savedAccount = localStorage.getItem("kizunaAccount");

      if (savedAccount) {
        const account = JSON.parse(savedAccount) as Record<string, unknown>;

        const updatedAccount = {
          ...account,
          ...updatedUser,
        };

        localStorage.setItem(
          "kizunaAccount",
          JSON.stringify(updatedAccount)
        );
      }

      navigate("/profile");
    } catch {
      setError(
        "Unable to save changes. Your browser may not have enough storage space."
      );
    }
  };

  if (!user) {
    return (
      <main className="flex min-h-screen items-center justify-center px-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-white">
            Please log in first
          </h1>

          <Link
            to="/login"
            className="mt-5 inline-block text-violet-400"
          >
            Go to Login →
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen px-6 py-16">
      <div className="mx-auto max-w-2xl">

        {/* Heading */}
        <div className="mb-10">
          <Link
            to="/profile"
            className="text-sm text-violet-400 hover:text-violet-300"
          >
            ← Back to Profile
          </Link>

          <h1 className="mt-5 text-3xl font-bold text-white">
            Edit Profile
          </h1>

          <p className="mt-3 text-gray-400">
            Tell people a little more about yourself.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-7 md:p-9">

          <form onSubmit={handleSubmit}>

            {/* Profile Picture */}
            <div>
              <label className="mb-3 block text-sm font-medium text-gray-300">
                Profile Picture
              </label>

              <div className="flex flex-wrap items-center gap-5">
                <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border-2 border-violet-500 bg-violet-600 text-3xl font-bold text-white">
                  {profileImage ? (
                    <img
                      src={profileImage}
                      alt="Profile preview"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    user.fullName.charAt(0).toUpperCase()
                  )}
                </div>

                <div className="flex flex-wrap gap-3">
                  <label className="cursor-pointer rounded-lg border border-slate-700 px-4 py-2 text-sm text-gray-300 transition hover:bg-slate-800">
                    Upload Picture

                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(event) =>
                        handleImageChange(event, "profile")
                      }
                    />
                  </label>

                  {profileImage && (
                    <button
                      type="button"
                      onClick={() => setProfileImage("")}
                      className="rounded-lg border border-red-500/30 px-4 py-2 text-sm text-red-400 transition hover:bg-red-500/10"
                    >
                      Remove Picture
                    </button>
                  )}
                </div>
              </div>

              <p className="mt-2 text-xs text-gray-500">
                Maximum image size: 2 MB.
              </p>
            </div>

            {/* Cover Photo */}
            <div className="mt-8">
              <label className="mb-3 block text-sm font-medium text-gray-300">
                Cover Photo
              </label>

              <div className="relative h-40 overflow-hidden rounded-xl border border-slate-700 bg-linear-to-r from-violet-950 via-purple-900 to-slate-900">
                {coverImage && (
                  <img
                    src={coverImage}
                    alt="Cover preview"
                    className="h-full w-full object-cover"
                  />
                )}
              </div>

              <div className="mt-3 flex flex-wrap gap-3">
                <label className="cursor-pointer rounded-lg border border-slate-700 px-4 py-2 text-sm text-gray-300 transition hover:bg-slate-800">
                  Upload Cover Photo

                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(event) =>
                      handleImageChange(event, "cover")
                    }
                  />
                </label>

                {coverImage && (
                  <button
                    type="button"
                    onClick={() => setCoverImage("")}
                    className="rounded-lg border border-red-500/30 px-4 py-2 text-sm text-red-400 transition hover:bg-red-500/10"
                  >
                    Remove Cover Photo
                  </button>
                )}
              </div>

              <p className="mt-2 text-xs text-gray-500">
                Maximum image size: 2 MB.
              </p>
            </div>

            {/* Full Name */}
            <div className="mt-8">
              <label className="mb-2 block text-sm font-medium text-gray-300">
                Full Name
              </label>

              <input
                type="text"
                name="fullName"
                value={formData.fullName}
                onChange={handleChange}
                required
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-violet-500"
                placeholder="Your full name"
              />
            </div>

            {/* Username */}
            <div className="mt-6">
              <label className="mb-2 block text-sm font-medium text-gray-300">
                Username
              </label>

              <input
                type="text"
                name="username"
                value={formData.username}
                onChange={handleChange}
                required
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-violet-500"
                placeholder="Your username"
              />
            </div>

            {/* Email */}
            <div className="mt-6">
              <label className="mb-2 block text-sm font-medium text-gray-300">
                Email Address
              </label>

              <input
                type="email"
                value={user.email}
                disabled
                className="w-full cursor-not-allowed rounded-xl border border-slate-800 bg-slate-950 px-4 py-3 text-gray-500"
              />

              <p className="mt-2 text-xs text-gray-500">
                Email cannot be changed here.
              </p>
            </div>

            {/* Bio */}
            <div className="mt-6">
              <label className="mb-2 block text-sm font-medium text-gray-300">
                Bio
              </label>

              <textarea
                name="bio"
                value={formData.bio}
                onChange={handleChange}
                rows={4}
                maxLength={250}
                placeholder="Tell people about yourself..."
                className="w-full resize-none rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-violet-500"
              />

              <p className="mt-2 text-right text-xs text-gray-500">
                {formData.bio.length}/250
              </p>
            </div>

            {/* Location */}
            <div className="mt-6">
              <label className="mb-2 block text-sm font-medium text-gray-300">
                Location
              </label>

              <input
                type="text"
                name="location"
                value={formData.location}
                onChange={handleChange}
                placeholder="Your city or country"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-violet-500"
              />
            </div>

            {/* Interests */}
            <div className="mt-6">
              <label className="mb-2 block text-sm font-medium text-gray-300">
                Interests
              </label>

              <input
                type="text"
                name="interests"
                value={formData.interests}
                onChange={handleChange}
                placeholder="Technology, Gaming, Music..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-violet-500"
              />

              <p className="mt-2 text-xs text-gray-500">
                Separate your interests with commas.
              </p>
            </div>

            {/* Error */}
            {error && (
              <p className="mt-6 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
                {error}
              </p>
            )}

            {/* Actions */}
            <div className="mt-8 flex flex-wrap gap-4">
              <button
                type="submit"
                className="rounded-xl bg-violet-600 px-7 py-3 font-semibold text-white transition hover:bg-violet-500"
              >
                Save Changes
              </button>

              <Link
                to="/profile"
                className="rounded-xl border border-slate-700 px-7 py-3 font-semibold text-gray-300 transition hover:bg-slate-800"
              >
                Cancel
              </Link>
            </div>

          </form>
        </div>
      </div>
    </main>
  );
}

export default EditProfile;

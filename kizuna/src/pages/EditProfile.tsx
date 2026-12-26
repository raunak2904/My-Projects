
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

      if (localStorage.getItem("kizunaUser")) {
        localStorage.setItem("kizunaUser", updatedUserData);
      } else if (sessionStorage.getItem("kizunaUser")) {
        sessionStorage.setItem("kizunaUser", updatedUserData);
      } else {
        setError("Your login session has expired. Please log in again.");
        return;
      }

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

  const inputStyle =
    "w-full rounded-xl border px-4 py-3 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/15";

  const inputThemeStyle: React.CSSProperties = {
    backgroundColor: "var(--bg-secondary)",
    borderColor: "var(--border)",
    color: "var(--text-primary)",
  };

  const labelStyle: React.CSSProperties = {
    color: "var(--text-secondary)",
  };

  const uploadStyle: React.CSSProperties = {
    borderColor: "var(--border)",
    color: "var(--text-primary)",
  };

  if (!user) {
    return (
      <main
        className="flex min-h-screen items-center justify-center px-6"
        style={{
          backgroundColor: "var(--bg-primary)",
          color: "var(--text-primary)",
        }}
      >
        <div className="text-center">
          <h1 className="text-2xl font-bold">
            Please log in first
          </h1>

          <Link
            to="/login"
            className="mt-5 inline-block text-violet-500 hover:text-violet-400"
          >
            Go to Login →
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main
      className="min-h-screen px-6 py-16"
      style={{
        backgroundColor: "var(--bg-primary)",
        color: "var(--text-primary)",
      }}
    >
      <div className="mx-auto max-w-2xl">
        {/* Heading */}
        <div className="mb-10">
          <Link
            to="/profile"
            className="text-sm text-violet-500 transition hover:text-violet-400"
          >
            ← Back to Profile
          </Link>

          <h1 className="mt-5 text-3xl font-bold">
            Edit Profile
          </h1>

          <p
            className="mt-3"
            style={{ color: "var(--text-secondary)" }}
          >
            Tell people a little more about yourself.
          </p>
        </div>

        <div
          className="rounded-2xl border p-7 shadow-xl md:p-9"
          style={{
            backgroundColor: "var(--bg-card)",
            borderColor: "var(--border)",
          }}
        >
          <form onSubmit={handleSubmit}>
            {/* Profile Picture */}
            <div>
              <label
                className="mb-3 block text-sm font-medium"
                style={labelStyle}
              >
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
                  <label
                    className="cursor-pointer rounded-lg border px-4 py-2 text-sm transition hover:border-violet-500 hover:bg-violet-500/10"
                    style={uploadStyle}
                  >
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
                      className="rounded-lg border border-red-500/30 px-4 py-2 text-sm text-red-500 transition hover:bg-red-500/10"
                    >
                      Remove Picture
                    </button>
                  )}
                </div>
              </div>

              <p
                className="mt-2 text-xs"
                style={{ color: "var(--text-muted)" }}
              >
                Maximum image size: 2 MB.
              </p>
            </div>

            {/* Cover Photo */}
            <div className="mt-8">
              <label
                className="mb-3 block text-sm font-medium"
                style={labelStyle}
              >
                Cover Photo
              </label>

              <div className="relative h-40 overflow-hidden rounded-xl border bg-linear-to-r from-violet-950 via-purple-900 to-slate-900"
                style={{ borderColor: "var(--border)" }}
              >
                {coverImage && (
                  <img
                    src={coverImage}
                    alt="Cover preview"
                    className="h-full w-full object-cover"
                  />
                )}

                {!coverImage && (
                  <div className="flex h-full items-center justify-center text-sm text-white/70">
                    Your cover photo preview
                  </div>
                )}
              </div>

              <div className="mt-3 flex flex-wrap gap-3">
                <label
                  className="cursor-pointer rounded-lg border px-4 py-2 text-sm transition hover:border-violet-500 hover:bg-violet-500/10"
                  style={uploadStyle}
                >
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
                    className="rounded-lg border border-red-500/30 px-4 py-2 text-sm text-red-500 transition hover:bg-red-500/10"
                  >
                    Remove Cover Photo
                  </button>
                )}
              </div>

              <p
                className="mt-2 text-xs"
                style={{ color: "var(--text-muted)" }}
              >
                Maximum image size: 2 MB.
              </p>
            </div>

            {/* Full Name */}
            <div className="mt-8">
              <label
                className="mb-2 block text-sm font-medium"
                style={labelStyle}
              >
                Full Name
              </label>

              <input
                type="text"
                name="fullName"
                value={formData.fullName}
                onChange={handleChange}
                required
                className={inputStyle}
                style={inputThemeStyle}
                placeholder="Your full name"
              />
            </div>

            {/* Username */}
            <div className="mt-6">
              <label
                className="mb-2 block text-sm font-medium"
                style={labelStyle}
              >
                Username
              </label>

              <input
                type="text"
                name="username"
                value={formData.username}
                onChange={handleChange}
                required
                className={inputStyle}
                style={inputThemeStyle}
                placeholder="Your username"
              />
            </div>

            {/* Email */}
            <div className="mt-6">
              <label
                className="mb-2 block text-sm font-medium"
                style={labelStyle}
              >
                Email Address
              </label>

              <input
                type="email"
                value={user.email}
                disabled
                className={`${inputStyle} cursor-not-allowed opacity-60`}
                style={inputThemeStyle}
              />

              <p
                className="mt-2 text-xs"
                style={{ color: "var(--text-muted)" }}
              >
                Email cannot be changed here.
              </p>
            </div>

            {/* Bio */}
            <div className="mt-6">
              <label
                className="mb-2 block text-sm font-medium"
                style={labelStyle}
              >
                Bio
              </label>

              <textarea
                name="bio"
                value={formData.bio}
                onChange={handleChange}
                rows={4}
                maxLength={250}
                placeholder="Tell people about yourself..."
                className={`${inputStyle} resize-none`}
                style={inputThemeStyle}
              />

              <p
                className="mt-2 text-right text-xs"
                style={{ color: "var(--text-muted)" }}
              >
                {formData.bio.length}/250
              </p>
            </div>

            {/* Location */}
            <div className="mt-6">
              <label
                className="mb-2 block text-sm font-medium"
                style={labelStyle}
              >
                Location
              </label>

              <input
                type="text"
                name="location"
                value={formData.location}
                onChange={handleChange}
                placeholder="Your city or country"
                className={inputStyle}
                style={inputThemeStyle}
              />
            </div>

            {/* Interests */}
            <div className="mt-6">
              <label
                className="mb-2 block text-sm font-medium"
                style={labelStyle}
              >
                Interests
              </label>

              <input
                type="text"
                name="interests"
                value={formData.interests}
                onChange={handleChange}
                placeholder="Technology, Gaming, Music..."
                className={inputStyle}
                style={inputThemeStyle}
              />

              <p
                className="mt-2 text-xs"
                style={{ color: "var(--text-muted)" }}
              >
                Separate your interests with commas.
              </p>
            </div>

            {/* Error */}
            {error && (
              <p className="mt-6 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-500">
                {error}
              </p>
            )}

            {/* Actions */}
            <div className="mt-8 flex flex-wrap gap-4">
              <button
                type="submit"
                className="rounded-xl bg-violet-600 px-7 py-3 font-semibold text-white transition hover:bg-violet-500 hover:shadow-lg hover:shadow-violet-500/20"
              >
                Save Changes
              </button>

              <Link
                to="/profile"
                className="rounded-xl border px-7 py-3 font-semibold transition hover:bg-violet-500/10"
                style={{
                  borderColor: "var(--border)",
                  color: "var(--text-secondary)",
                }}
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

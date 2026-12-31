
import { useState } from "react";
import type { ChangeEvent, FormEvent, CSSProperties } from "react";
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
      const savedUser = sessionStorage.getItem("kizunaUser");
      return savedUser ? (JSON.parse(savedUser) as UserProfile) : null;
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
  const [profileImage, setProfileImage] = useState(user?.profileImage || "");
  const [coverImage, setCoverImage] = useState(user?.coverImage || "");

  const handleChange = (
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleImageChange = (
    event: ChangeEvent<HTMLInputElement>,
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
    event.target.value = "";
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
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
      if (!sessionStorage.getItem("kizunaUser")) {
        setError("Your login session has expired. Please log in again.");
        return;
      }

      sessionStorage.setItem("kizunaUser", JSON.stringify(updatedUser));
      navigate("/profile");
    } catch {
      setError(
        "Unable to save changes. Your browser may not have enough storage space."
      );
    }
  };

  const inputStyle =
    "kizuna-edit-input w-full rounded-xl border px-4 py-3.5 text-sm outline-none transition";

  const inputThemeStyle: CSSProperties = {
    backgroundColor: "var(--bg-secondary)",
    borderColor: "var(--border)",
    color: "var(--text-primary)",
  };

  const labelStyle: CSSProperties = {
    color: "var(--text-primary)",
  };

  const uploadStyle: CSSProperties = {
    borderColor: "var(--border)",
    color: "var(--text-primary)",
  };

  if (!user) {
    return (
      <main
        className="flex min-h-screen items-center justify-center px-5"
        style={{
          backgroundColor: "var(--bg-primary)",
          color: "var(--text-primary)",
        }}
      >
        <div
          className="w-full max-w-sm rounded-3xl border p-8 text-center"
          style={{
            backgroundColor: "var(--bg-card)",
            borderColor: "var(--border)",
          }}
        >
          <div
            className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl"
            style={{
              backgroundColor: "var(--accent-soft, rgba(120,170,163,0.14))",
              color: "var(--accent)",
            }}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="h-7 w-7"
              stroke="currentColor"
              strokeWidth="1.8"
            >
              <path d="M12 3 4 7v5c0 5 3.5 8 8 9 4.5-1 8-4 8-9V7l-8-4Z" />
              <path d="m9 12 2 2 4-4" />
            </svg>
          </div>

          <h1 className="text-xl font-bold">Please log in first</h1>

          <p
            className="mt-2 text-sm"
            style={{ color: "var(--text-secondary)" }}
          >
            Sign in to make changes to your profile.
          </p>

          <Link
            to="/login"
            className="mt-6 inline-flex min-h-11 items-center justify-center rounded-xl px-6 text-sm font-semibold"
            style={{
              backgroundColor: "var(--accent)",
              color: "#071514",
            }}
          >
            Go to Login
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main
      className="kizuna-edit-profile min-h-screen px-4 pb-28 pt-6 sm:px-6 sm:pb-12 sm:pt-10"
      style={{
        backgroundColor: "var(--bg-primary)",
        color: "var(--text-primary)",
      }}
    >
      <div className="mx-auto max-w-2xl">
        <header className="mb-7 sm:mb-9">
          <Link
            to="/profile"
            className="inline-flex min-h-10 items-center gap-2 text-sm font-medium transition"
            style={{ color: "var(--accent)" }}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="h-4 w-4"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="m15 18-6-6 6-6" />
            </svg>
            Back to Profile
          </Link>

          <div className="mt-5">
            <p
              className="text-xs font-semibold uppercase tracking-[0.18em]"
              style={{ color: "var(--accent)" }}
            >
              Your personal space
            </p>

            <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
              Edit Profile
            </h1>

            <p
              className="mt-2 text-sm leading-relaxed sm:text-base"
              style={{ color: "var(--text-secondary)" }}
            >
              Update your details and let people know a little more about you.
            </p>
          </div>
        </header>

        <form
          onSubmit={handleSubmit}
          className="overflow-hidden rounded-2xl border sm:rounded-3xl"
          style={{
            backgroundColor: "var(--bg-card)",
            borderColor: "var(--border)",
          }}
        >
          <div className="space-y-8 p-4 sm:space-y-9 sm:p-8">
            {/* Profile picture */}
            <section>
              <div className="mb-4">
                <h2 className="text-base font-semibold">Profile Picture</h2>
                <p
                  className="mt-1 text-xs"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Choose a picture people will recognize you by.
                </p>
              </div>

              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <div
                  className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 text-3xl font-bold"
                  style={{
                    borderColor: "var(--accent)",
                    backgroundColor: "var(--bg-secondary)",
                    color: "var(--accent)",
                    boxShadow: "0 0 22px rgba(120,170,163,0.12)",
                  }}
                >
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

                <div className="flex flex-wrap gap-2">
                  <label
                    className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl border px-4 text-sm font-semibold transition hover:bg-[var(--bg-secondary)]"
                    style={uploadStyle}
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      className="mr-2 h-4 w-4"
                      stroke="currentColor"
                      strokeWidth="1.8"
                    >
                      <path d="M12 16V4m-4 4 4-4 4 4" />
                      <path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
                    </svg>
                    Upload Picture

                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(event) =>
                        handleImageChange(event, "profile")
                      }
                    />
                  </label>

                  {profileImage && (
                    <button
                      type="button"
                      onClick={() => setProfileImage("")}
                      className="inline-flex min-h-11 items-center justify-center rounded-xl border border-red-500/30 px-4 text-sm font-medium text-red-400 transition hover:bg-red-500/10"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>

              <p
                className="mt-3 text-xs"
                style={{ color: "var(--text-muted)" }}
              >
                JPG, PNG or other image formats · Maximum 2 MB.
              </p>
            </section>

            <div
              className="h-px"
              style={{ backgroundColor: "var(--border)" }}
            />

            {/* Cover photo */}
            <section>
              <div className="mb-4">
                <h2 className="text-base font-semibold">Cover Photo</h2>
                <p
                  className="mt-1 text-xs"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Add a cover image to personalize your profile.
                </p>
              </div>

              <div
                className="relative h-36 overflow-hidden rounded-2xl border sm:h-48"
                style={{
                  borderColor: "var(--border)",
                  background:
                    "linear-gradient(130deg, #142b30 0%, #1b3438 50%, #243b42 100%)",
                }}
              >
                {coverImage ? (
                  <img
                    src={coverImage}
                    alt="Cover preview"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full flex-col items-center justify-center gap-2">
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      className="h-8 w-8 text-white/60"
                      stroke="currentColor"
                      strokeWidth="1.5"
                    >
                      <rect x="3" y="4" width="18" height="16" rx="2" />
                      <circle cx="8.5" cy="9" r="1.5" />
                      <path d="m21 15-5-5L5 20" />
                    </svg>
                    <span className="text-sm text-white/65">
                      Your cover photo preview
                    </span>
                  </div>
                )}
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                <label
                  className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl border px-4 text-sm font-semibold transition hover:bg-[var(--bg-secondary)]"
                  style={uploadStyle}
                >
                  Upload Cover Photo

                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(event) =>
                      handleImageChange(event, "cover")
                    }
                  />
                </label>

                {coverImage && (
                  <button
                    type="button"
                    onClick={() => setCoverImage("")}
                    className="inline-flex min-h-11 items-center justify-center rounded-xl border border-red-500/30 px-4 text-sm font-medium text-red-400 transition hover:bg-red-500/10"
                  >
                    Remove Cover
                  </button>
                )}
              </div>

              <p
                className="mt-3 text-xs"
                style={{ color: "var(--text-muted)" }}
              >
                Maximum image size: 2 MB.
              </p>
            </section>

            <div
              className="h-px"
              style={{ backgroundColor: "var(--border)" }}
            />

            {/* Personal information */}
            <section>
              <div className="mb-5">
                <h2 className="text-base font-semibold">Personal Information</h2>
                <p
                  className="mt-1 text-xs"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Keep your profile information up to date.
                </p>
              </div>

              <div className="space-y-5">
                <div>
                  <label
                    htmlFor="edit-full-name"
                    className="mb-2 block text-sm font-medium"
                    style={labelStyle}
                  >
                    Full Name <span style={{ color: "var(--accent)" }}>*</span>
                  </label>

                  <input
                    id="edit-full-name"
                    type="text"
                    name="fullName"
                    value={formData.fullName}
                    onChange={handleChange}
                    required
                    maxLength={80}
                    autoComplete="name"
                    className={inputStyle}
                    style={inputThemeStyle}
                    placeholder="Your full name"
                  />
                </div>

                <div>
                  <label
                    htmlFor="edit-username"
                    className="mb-2 block text-sm font-medium"
                    style={labelStyle}
                  >
                    Username <span style={{ color: "var(--accent)" }}>*</span>
                  </label>

                  <div
                    className="flex items-center overflow-hidden rounded-xl border"
                    style={{
                      backgroundColor: "var(--bg-secondary)",
                      borderColor: "var(--border)",
                    }}
                  >
                    <span
                      className="pl-4 text-sm"
                      style={{ color: "var(--text-muted)" }}
                    >
                      @
                    </span>

                    <input
                      id="edit-username"
                      type="text"
                      name="username"
                      value={formData.username}
                      onChange={handleChange}
                      required
                      maxLength={30}
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      className="min-w-0 flex-1 bg-transparent px-2 py-3.5 text-sm outline-none"
                      style={{ color: "var(--text-primary)" }}
                      placeholder="yourusername"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="edit-email"
                    className="mb-2 block text-sm font-medium"
                    style={labelStyle}
                  >
                    Email Address
                  </label>

                  <input
                    id="edit-email"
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
                    Your email address cannot be changed here.
                  </p>
                </div>
              </div>
            </section>

            <div
              className="h-px"
              style={{ backgroundColor: "var(--border)" }}
            />

            {/* About */}
            <section>
              <div className="mb-5">
                <h2 className="text-base font-semibold">About You</h2>
                <p
                  className="mt-1 text-xs"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Share your interests, location and a little about yourself.
                </p>
              </div>

              <div className="space-y-5">
                <div>
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <label
                      htmlFor="edit-bio"
                      className="text-sm font-medium"
                      style={labelStyle}
                    >
                      Bio
                    </label>

                    <span
                      className="text-xs tabular-nums"
                      style={{ color: "var(--text-muted)" }}
                    >
                      {formData.bio.length}/250
                    </span>
                  </div>

                  <textarea
                    id="edit-bio"
                    name="bio"
                    value={formData.bio}
                    onChange={handleChange}
                    rows={4}
                    maxLength={250}
                    placeholder="Tell people about yourself..."
                    className={`${inputStyle} resize-none leading-relaxed`}
                    style={inputThemeStyle}
                  />
                </div>

                <div>
                  <label
                    htmlFor="edit-location"
                    className="mb-2 block text-sm font-medium"
                    style={labelStyle}
                  >
                    Location
                  </label>

                  <input
                    id="edit-location"
                    type="text"
                    name="location"
                    value={formData.location}
                    onChange={handleChange}
                    maxLength={100}
                    autoComplete="address-level2"
                    placeholder="Your city or country"
                    className={inputStyle}
                    style={inputThemeStyle}
                  />
                </div>

                <div>
                  <label
                    htmlFor="edit-interests"
                    className="mb-2 block text-sm font-medium"
                    style={labelStyle}
                  >
                    Interests
                  </label>

                  <input
                    id="edit-interests"
                    type="text"
                    name="interests"
                    value={formData.interests}
                    onChange={handleChange}
                    maxLength={200}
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
              </div>
            </section>

            {/* Error */}
            {error && (
              <p
                role="alert"
                className="rounded-xl border border-red-500/30 bg-red-500/10 p-3.5 text-sm leading-relaxed text-red-400"
              >
                {error}
              </p>
            )}
          </div>

          {/* Actions */}
          <div
            className="flex flex-col-reverse gap-3 border-t p-4 sm:flex-row sm:justify-end sm:px-8 sm:py-5"
            style={{
              borderColor: "var(--border)",
              backgroundColor: "var(--bg-secondary)",
            }}
          >
            <Link
              to="/profile"
              className="inline-flex min-h-12 items-center justify-center rounded-xl border px-6 text-sm font-semibold transition hover:bg-[var(--bg-card)]"
              style={{
                borderColor: "var(--border)",
                color: "var(--text-secondary)",
              }}
            >
              Cancel
            </Link>

            <button
              type="submit"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-7 text-sm font-semibold transition hover:brightness-105"
              style={{
                backgroundColor: "var(--accent)",
                color: "#071514",
                boxShadow: "0 5px 18px rgba(120,170,163,0.16)",
              }}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="h-4 w-4"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M5 12.5 9.5 17 19 7.5" />
              </svg>
              Save Changes
            </button>
          </div>
        </form>
      </div>

      <style>{`
        .kizuna-edit-profile .kizuna-edit-input:focus {
          border-color: var(--accent);
          box-shadow: 0 0 0 3px rgba(120, 170, 163, 0.13);
        }

        .kizuna-edit-profile input::placeholder,
        .kizuna-edit-profile textarea::placeholder {
          color: var(--text-muted);
          opacity: 0.8;
        }

        .kizuna-edit-profile button:focus-visible,
        .kizuna-edit-profile a:focus-visible,
        .kizuna-edit-profile label:focus-within {
          outline: 2px solid var(--accent);
          outline-offset: 3px;
        }

        @media (max-width: 640px) {
          .kizuna-edit-profile {
            padding-top: 1.25rem;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .kizuna-edit-profile *,
          .kizuna-edit-profile *::before,
          .kizuna-edit-profile *::after {
            scroll-behavior: auto !important;
            transition-duration: 0.01ms !important;
            animation-duration: 0.01ms !important;
          }
        }
      `}</style>
    </main>
  );
}

export default EditProfile;

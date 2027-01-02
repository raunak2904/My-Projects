
import { useEffect, useState } from "react";
import type { ChangeEvent } from "react";
import type { CommunitySettingsCommunity } from "./CommunitySettings";

type GeneralSettingsProps = {
  community: CommunitySettingsCommunity;
  onUpdate: (updates: Partial<CommunitySettingsCommunity>) => void;
};

const categories = [
  "Gaming",
  "Movies & Entertainment",
  "Technology",
  "Music",
  "Sports",
  "Lifestyle",
];

function GeneralSettings({
  community,
  onUpdate,
}: GeneralSettingsProps) {
  const [name, setName] = useState(community.name);
  const [description, setDescription] = useState(
    community.description
  );
  const [category, setCategory] = useState(community.category);
  const [logo, setLogo] = useState(community.logo || "");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setName(community.name);
    setDescription(community.description);
    setCategory(community.category);
    setLogo(community.logo || "");
  }, [community]);

  const handleLogoChange = (
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image.");
      return;
    }

    if (file.size > 1024 * 1024) {
      setError("Community logo must be smaller than 1 MB.");
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result === "string") {
        setLogo(reader.result);
        setError("");
        setSuccess("");
      }
    };

    reader.onerror = () => {
      setError("Unable to read this image.");
    };

    reader.readAsDataURL(file);
  };

  const handleRemoveLogo = () => {
    setLogo("");
    setError("");
    setSuccess("");
  };

  const handleSave = () => {
    const trimmedName = name.trim();
    const trimmedDescription = description.trim();

    if (trimmedName.length < 3) {
      setError(
        "Community name must contain at least 3 characters."
      );
      return;
    }

    if (trimmedName.length > 40) {
      setError(
        "Community name cannot exceed 40 characters."
      );
      return;
    }

    if (!trimmedDescription) {
      setError("Please add a community description.");
      return;
    }

    if (trimmedDescription.length > 200) {
      setError(
        "Description cannot exceed 200 characters."
      );
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const updates: Partial<CommunitySettingsCommunity> = {
        name: trimmedName,
        description: trimmedDescription,
        category,
        logo,
      };

      onUpdate(updates);

      setName(trimmedName);
      setDescription(trimmedDescription);
      setSuccess("Community settings saved successfully.");
    } catch {
      setError("Unable to save community settings.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="general-settings space-y-7">
      <style>{`
        .general-settings input:focus,
        .general-settings textarea:focus,
        .general-settings select:focus {
          border-color: #35D8F2;
          outline: none;
          box-shadow: 0 0 0 2px rgba(53, 216, 242, 0.12);
        }

        .general-settings .general-save-button {
          background: #0891b2;
        }

        .general-settings .general-save-button:hover {
          background: #0e7490;
        }

        @media (max-width: 639px) {
          .general-settings {
            display: flex;
            flex-direction: column;
            gap: 24px;
          }

          .general-settings .general-heading h2 {
            font-size: 17px;
            line-height: 1.4;
          }

          .general-settings .general-heading p {
            margin-top: 5px;
            font-size: 11px;
            line-height: 1.6;
          }

          .general-settings .general-logo-card,
          .general-settings .general-form-card {
            padding: 0;
            border: none;
            border-radius: 0;
            background: transparent;
            box-shadow: none;
          }

          .general-settings .general-logo-card h3 {
            font-size: 13px;
          }

          .general-settings .general-logo-card > p {
            margin-top: 5px;
            font-size: 11px;
            line-height: 1.5;
          }

          .general-settings .general-logo-content {
            gap: 15px;
            margin-top: 15px;
          }

          .general-settings .general-logo-preview {
            width: 70px;
            height: 70px;
            border: 1px solid rgba(131, 184, 178, 0.15);
            border-radius: 16px;
            font-size: 25px;
          }

          .general-settings .general-logo-actions {
            display: flex;
            flex-direction: column;
            align-items: flex-start;
            gap: 8px;
          }

          .general-settings .general-logo-upload {
            padding: 8px 12px;
            border-color: rgba(131, 184, 178, 0.2);
            border-radius: 10px;
            color: #83b8b0;
            font-size: 11px;
          }

          .general-settings .general-logo-remove {
            font-size: 11px;
          }

          .general-settings .general-logo-hint {
            font-size: 10px;
            line-height: 1.5;
          }

          .general-settings .general-form-card {
            gap: 18px;
            padding-top: 19px;
            border-top: 1px solid rgba(148, 163, 184, 0.12);
          }

          .general-settings .general-field-label {
            margin-bottom: 7px;
            font-size: 12px;
          }

          .general-settings .general-field-input {
            min-height: 43px;
            padding: 11px 12px;
            border-color: rgba(148, 163, 184, 0.18);
            border-radius: 11px;
            background: rgba(19, 27, 39, 0.65);
            font-size: 12px;
          }

          .general-settings .general-field-input::placeholder {
            color: #77838c;
          }

          .general-settings .general-field-description {
            min-height: 100px;
            line-height: 1.6;
          }

          .general-settings .general-counter {
            margin-top: 5px;
            font-size: 10px;
            color: #929fa8;
          }

          .general-settings .general-message {
            padding: 10px 12px;
            border-radius: 10px;
            font-size: 11px;
            line-height: 1.5;
          }

          .general-settings .general-save-footer {
            padding-top: 15px;
            border-top: 1px solid rgba(148, 163, 184, 0.12);
          }

          .general-settings .general-save-button {
            width: 100%;
            min-height: 43px;
            padding: 11px 16px;
            border-radius: 11px;
            font-size: 12px;
          }
        }

        @media (max-width: 360px) {
          .general-settings .general-logo-content {
            gap: 12px;
          }

          .general-settings .general-logo-preview {
            width: 62px;
            height: 62px;
          }

          .general-settings .general-field-input {
            font-size: 11px;
          }
        }
      `}</style>

      {/* Heading */}
      <div className="general-heading">
        <h2 className="text-xl font-bold">
          General Settings
        </h2>

        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Manage your community identity and appearance.
        </p>
      </div>

      {/* Community Logo */}
      <div className="general-logo-card rounded-2xl p-5 sm:p-6">
        <h3 className="font-semibold">
          Community Logo
        </h3>

        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Upload an image that represents your community.
        </p>

        <div className="general-logo-content mt-5 flex flex-wrap items-center gap-5">
          <div
            className="general-logo-preview flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border text-3xl"
            style={{
              backgroundColor: "var(--bg-secondary)",
              borderColor: "var(--border)",
            }}
          >
            {logo ? (
              <img
                src={logo}
                alt="Community logo"
                className="h-full w-full object-cover"
              />
            ) : (
              "🌐"
            )}
          </div>

          <div className="general-logo-actions space-y-3">
            <label
              className="general-logo-upload inline-flex cursor-pointer items-center rounded-xl border px-4 py-2.5 text-sm font-semibold transition hover:border-cyan-500 hover:text-cyan-500"
              style={{
                borderColor: "var(--border)",
              }}
            >
              {logo ? "Change Logo" : "Upload Logo"}

              <input
                type="file"
                accept="image/*"
                onChange={handleLogoChange}
                className="hidden"
              />
            </label>

            {logo && (
              <button
                type="button"
                onClick={handleRemoveLogo}
                className="general-logo-remove block text-sm font-semibold text-red-500 transition hover:text-red-400"
              >
                Remove Logo
              </button>
            )}

            <p className="general-logo-hint text-xs text-[var(--text-secondary)]">
              Image formats · Maximum size 1 MB
            </p>
          </div>
        </div>
      </div>

      {/* Community Information */}
      <div className="general-form-card space-y-5 rounded-2xl p-5 sm:p-6">
        {/* Name */}
        <div>
          <label
            htmlFor="community-name"
            className="general-field-label mb-2 block text-sm font-semibold"
          >
            Community Name
          </label>

          <input
            id="community-name"
            type="text"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              setError("");
              setSuccess("");
            }}
            maxLength={40}
            placeholder="Enter community name"
            className="general-field-input w-full rounded-xl border px-4 py-3 text-sm"
            style={{
              backgroundColor: "var(--bg-secondary)",
              borderColor: "var(--border)",
              color: "var(--text-primary)",
            }}
          />

          <p className="general-counter mt-1 text-right text-xs text-[var(--text-secondary)]">
            {name.length}/40
          </p>
        </div>

        {/* Description */}
        <div>
          <label
            htmlFor="community-description"
            className="general-field-label mb-2 block text-sm font-semibold"
          >
            Description
          </label>

          <textarea
            id="community-description"
            value={description}
            onChange={(event) => {
              setDescription(event.target.value);
              setError("");
              setSuccess("");
            }}
            maxLength={200}
            rows={4}
            placeholder="Describe what your community is about..."
            className="general-field-input general-field-description w-full resize-y rounded-xl border px-4 py-3 text-sm"
            style={{
              backgroundColor: "var(--bg-secondary)",
              borderColor: "var(--border)",
              color: "var(--text-primary)",
            }}
          />

          <p className="general-counter mt-1 text-right text-xs text-[var(--text-secondary)]">
            {description.length}/200
          </p>
        </div>

        {/* Category */}
        <div>
          <label
            htmlFor="community-category"
            className="general-field-label mb-2 block text-sm font-semibold"
          >
            Category
          </label>

          <select
            id="community-category"
            value={category}
            onChange={(event) => {
              setCategory(event.target.value);
              setError("");
              setSuccess("");
            }}
            className="general-field-input w-full rounded-xl border px-4 py-3 text-sm"
            style={{
              backgroundColor: "var(--bg-secondary)",
              borderColor: "var(--border)",
              color: "var(--text-primary)",
            }}
          >
            {categories.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        {/* Error */}
        {error && (
          <p
            role="alert"
            className="general-message rounded-xl bg-red-500/10 p-3 text-sm text-red-500"
          >
            {error}
          </p>
        )}

        {/* Success */}
        {success && (
          <p
            role="status"
            className="general-message rounded-xl bg-emerald-500/10 p-3 text-sm text-emerald-500"
          >
            {success}
          </p>
        )}

        {/* Save Button */}
        <div
          className="general-save-footer flex justify-end border-t pt-5"
          style={{
            borderColor: "var(--border)",
          }}
        >
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="general-save-button rounded-xl px-5 py-3 text-sm font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default GeneralSettings;

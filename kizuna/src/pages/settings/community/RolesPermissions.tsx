
import { useMemo, useState } from "react";

export type CommunityRole = "admin" | "moderator" | "member";

export type CommunityRoleMember = {
  username: string;
  role: CommunityRole;
  permissions: {
    manageMembers: boolean;
    moderateDiscussions: boolean;
    manageGuidelines: boolean;
    manageJoinRequests: boolean;
  };
};

type RolesPermissionsProps = {
  createdBy: string;
  members: string[];
  roleMembers: CommunityRoleMember[];
  onUpdateRole: (
    username: string,
    role: CommunityRole,
    permissions: CommunityRoleMember["permissions"]
  ) => void;
};

const defaultPermissions: CommunityRoleMember["permissions"] = {
  manageMembers: false,
  moderateDiscussions: false,
  manageGuidelines: false,
  manageJoinRequests: false,
};

const permissionOptions: {
  id: keyof CommunityRoleMember["permissions"];
  title: string;
  description: string;
}[] = [
  {
    id: "manageMembers",
    title: "Manage Members",
    description: "Allow this role to mute, suspend and remove members.",
  },
  {
    id: "moderateDiscussions",
    title: "Moderate Discussions",
    description: "Allow this role to manage discussions and comments.",
  },
  {
    id: "manageGuidelines",
    title: "Manage Guidelines",
    description: "Allow this role to create and edit community guidelines.",
  },
  {
    id: "manageJoinRequests",
    title: "Manage Join Requests",
    description: "Allow this role to approve or reject membership requests.",
  },
];

function RolesPermissions({
  createdBy,
  members,
  roleMembers,
  onUpdateRole,
}: RolesPermissionsProps) {
  const [search, setSearch] = useState("");
  const [selectedUsername, setSelectedUsername] = useState("");
  const [selectedRole, setSelectedRole] =
    useState<CommunityRole>("member");
  const [permissions, setPermissions] =
    useState(defaultPermissions);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);

  const roleMap = useMemo(() => {
    return new Map(
      roleMembers.map((member) => [
        member.username,
        member,
      ])
    );
  }, [roleMembers]);

  const filteredMembers = useMemo(() => {
    return members.filter((username) =>
      username.toLowerCase().includes(search.toLowerCase())
    );
  }, [members, search]);

  const openEditor = (username: string) => {
    if (username === createdBy) return;

    const existing = roleMap.get(username);

    setSelectedUsername(username);
    setSelectedRole(existing?.role || "member");
    setPermissions(existing?.permissions || defaultPermissions);
    setError("");
    setSuccess("");
  };

  const handleSave = () => {
    if (!selectedUsername) {
      setError("Please select a community member.");
      return;
    }

    if (selectedUsername === createdBy) {
      setError("Creator permissions cannot be changed.");
      return;
    }

    if (
      selectedRole === "member" &&
      Object.values(permissions).some(Boolean)
    ) {
      setError(
        "Normal members cannot have moderation permissions."
      );
      return;
    }

    setConfirmOpen(true);
  };

  const confirmSave = () => {
    onUpdateRole(
      selectedUsername,
      selectedRole,
      selectedRole === "member"
        ? defaultPermissions
        : permissions
    );

    setConfirmOpen(false);
    setSuccess(`Role updated for @${selectedUsername}.`);
    setSelectedUsername("");
  };

  const roleLabel = (role: CommunityRole) => {
    if (role === "admin") return "Admin";
    if (role === "moderator") return "Moderator";
    return "Member";
  };

  return (
    <div className="roles-permissions space-y-6">
      <style>{`
        .roles-permissions input:focus {
          border-color: #35D8F2;
          outline: none;
          box-shadow: 0 0 0 2px rgba(53,216,242,.12);
        }

        @media (max-width: 639px) {
          .roles-permissions {
            display: flex;
            flex-direction: column;
            gap: 21px;
          }

          .roles-permissions .roles-heading h2 {
            font-size: 17px;
            line-height: 1.4;
          }

          .roles-permissions .roles-heading p {
            margin-top: 5px;
            font-size: 11px;
            line-height: 1.6;
          }

          .roles-permissions .role-overview {
            gap: 8px;
          }

          .roles-permissions .role-overview-card {
            padding: 10px 9px;
            border: none;
            border-radius: 0;
            background: transparent;
            box-shadow: none;
          }

          .roles-permissions .role-overview-icon {
            font-size: 17px;
          }

          .roles-permissions .role-overview-count {
            font-size: 19px;
          }

          .roles-permissions .role-overview-title {
            margin-top: 7px;
            font-size: 11px;
          }

          .roles-permissions .role-overview-description {
            margin-top: 3px;
            font-size: 9px;
            line-height: 1.4;
          }

          .roles-permissions .role-responsibilities {
            padding: 14px 0;
            border: none;
            border-top: 1px solid rgba(148, 163, 184, 0.13);
            border-bottom: 1px solid rgba(148, 163, 184, 0.13);
            border-radius: 0;
            background: transparent;
            box-shadow: none;
          }

          .roles-permissions .role-responsibilities h3 {
            font-size: 13px;
          }

          .roles-permissions .role-responsibility-list {
            gap: 14px;
            margin-top: 13px;
          }

          .roles-permissions .role-responsibility-title {
            font-size: 11px;
          }

          .roles-permissions .role-responsibility-description {
            margin-top: 4px;
            font-size: 10px;
            line-height: 1.6;
          }

          .roles-permissions .role-search-card {
            padding: 14px 0;
            border: none;
            border-top: 1px solid rgba(148, 163, 184, 0.13);
            border-radius: 0;
            background: transparent;
            box-shadow: none;
          }

          .roles-permissions .role-search-label {
            margin-bottom: 7px;
            font-size: 11px;
          }

          .roles-permissions .role-search-input {
            min-height: 42px;
            padding: 10px 12px;
            border-radius: 10px;
            font-size: 12px;
          }

          .roles-permissions .role-member-list {
            max-height: 300px;
            gap: 0;
            margin-top: 10px;
          }

          .roles-permissions .role-member-button {
            min-height: 53px;
            padding: 9px 2px;
            border: none;
            border-bottom: 1px solid rgba(148, 163, 184, 0.1);
            border-radius: 0;
            background: transparent;
          }

          .roles-permissions .role-member-button.selected {
            background: rgba(131, 184, 178, 0.07);
          }

          .roles-permissions .role-member-avatar {
            width: 34px;
            height: 34px;
            font-size: 12px;
          }

          .roles-permissions .role-member-name {
            font-size: 11px;
          }

          .roles-permissions .role-member-owner {
            margin-left: 4px;
            font-size: 9px;
          }

          .roles-permissions .role-member-badge {
            padding: 5px 8px;
            font-size: 9px;
          }

          .roles-permissions .role-member-empty {
            padding: 17px 0;
            font-size: 11px;
          }

          .roles-permissions .role-editor {
            gap: 17px;
            padding: 16px 0;
            border: none;
            border-top: 1px solid rgba(148, 163, 184, 0.13);
            border-bottom: 1px solid rgba(148, 163, 184, 0.13);
            border-radius: 0;
            background: transparent;
            box-shadow: none;
          }

          .roles-permissions .role-editor-heading h3 {
            font-size: 13px;
          }

          .roles-permissions .role-editor-heading p {
            margin-top: 4px;
            font-size: 10px;
          }

          .roles-permissions .role-editor-label {
            margin-bottom: 9px;
            font-size: 11px;
          }

          .roles-permissions .role-selector {
            gap: 6px;
          }

          .roles-permissions .role-selector button {
            min-height: 38px;
            padding: 8px 4px;
            border-radius: 9px;
            font-size: 10px;
          }

          .roles-permissions .role-permissions-heading {
            font-size: 12px;
          }

          .roles-permissions .role-permissions-description {
            margin-top: 4px;
            font-size: 10px;
            line-height: 1.5;
          }

          .roles-permissions .role-permission-list {
            gap: 0;
            margin-top: 10px;
          }

          .roles-permissions .role-permission-item {
            gap: 10px;
            padding: 12px 2px;
            border: none;
            border-bottom: 1px solid rgba(148, 163, 184, 0.1);
            border-radius: 0;
          }

          .roles-permissions .role-permission-checkbox {
            width: 15px;
            height: 15px;
          }

          .roles-permissions .role-permission-title {
            font-size: 11px;
          }

          .roles-permissions .role-permission-description {
            margin-top: 3px;
            font-size: 9px;
            line-height: 1.5;
          }

          .roles-permissions .role-editor-actions {
            display: flex;
            flex-direction: column-reverse;
            gap: 8px;
          }

          .roles-permissions .role-editor-actions button {
            width: 100%;
            min-height: 40px;
            padding: 9px 13px;
            border-radius: 10px;
            font-size: 11px;
          }

          .roles-permissions .role-message {
            padding: 9px 11px;
            border-radius: 9px;
            font-size: 11px;
          }

          .roles-permissions .role-confirm-modal {
            width: calc(100vw - 32px);
            max-width: 360px;
            padding: 20px;
            border-radius: 17px;
          }

          .roles-permissions .role-confirm-modal h3 {
            font-size: 16px;
          }

          .roles-permissions .role-confirm-modal p {
            margin-top: 10px;
            font-size: 12px;
            line-height: 1.6;
          }

          .roles-permissions .role-confirm-actions {
            gap: 8px;
            margin-top: 20px;
          }

          .roles-permissions .role-confirm-actions button {
            min-height: 39px;
            padding: 9px 13px;
            border-radius: 10px;
            font-size: 11px;
          }
        }

        @media (max-width: 360px) {
          .roles-permissions .role-overview-card {
            padding: 9px 7px;
          }

          .roles-permissions .role-overview-description {
            font-size: 8px;
          }
        }
      `}</style>

      {/* Header */}
      <div className="roles-heading">
        <h2 className="text-xl font-bold">
          Roles & Permissions
        </h2>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Assign roles and control what admins and moderators can do.
        </p>
      </div>

      {/* Role Overview */}
      <div className="role-overview grid gap-3 sm:grid-cols-3">
        {[
          {
            title: "Owner",
            description: "Full community control",
            icon: "👑",
            color: "text-amber-500",
            count: 1,
          },
          {
            title: "Admins",
            description: "Community management",
            icon: "🛡️",
            color: "text-cyan-500",
            count: roleMembers.filter(
              (member) => member.role === "admin"
            ).length,
          },
          {
            title: "Moderators",
            description: "Assigned moderation tasks",
            icon: "🔰",
            color: "text-emerald-500",
            count: roleMembers.filter(
              (member) => member.role === "moderator"
            ).length,
          },
        ].map((item) => (
          <div
            key={item.title}
            className="role-overview-card rounded-2xl p-5"
          >
            <div className="flex items-center justify-between">
              <span className="role-overview-icon text-2xl">
                {item.icon}
              </span>
              <span className={`role-overview-count text-2xl font-bold ${item.color}`}>
                {item.count}
              </span>
            </div>
            <h3 className="role-overview-title mt-3 font-semibold">
              {item.title}
            </h3>
            <p className="role-overview-description mt-1 text-xs text-[var(--text-secondary)]">
              {item.description}
            </p>
          </div>
        ))}
      </div>

      {/* Permissions Overview */}
      <div className="role-responsibilities rounded-2xl p-5 sm:p-6">
        <h3 className="font-semibold">
          Role Responsibilities
        </h3>

        <div className="role-responsibility-list mt-4 space-y-4">
          <div>
            <p className="role-responsibility-title font-semibold text-amber-500">
              👑 Creator / Owner
            </p>
            <p className="role-responsibility-description mt-1 text-sm text-[var(--text-secondary)]">
              Has complete control, including ownership transfer, admin assignment and community deletion.
            </p>
          </div>

          <div>
            <p className="role-responsibility-title font-semibold text-cyan-500">
              🛡️ Admin
            </p>
            <p className="role-responsibility-description mt-1 text-sm text-[var(--text-secondary)]">
              Can manage members, moderation and joining settings according to assigned permissions. Cannot transfer ownership or delete the community.
            </p>
          </div>

          <div>
            <p className="role-responsibility-title font-semibold text-emerald-500">
              🔰 Moderator
            </p>
            <p className="role-responsibility-description mt-1 text-sm text-[var(--text-secondary)]">
              Can perform only the moderation tasks assigned by the creator.
            </p>
          </div>
        </div>
      </div>

      {/* Member Search */}
      <div className="role-search-card rounded-2xl p-5">
        <label
          htmlFor="role-member-search"
          className="role-search-label mb-2 block text-sm font-semibold"
        >
          Find Community Member
        </label>

        <input
          id="role-member-search"
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search username..."
          className="role-search-input w-full rounded-xl border px-4 py-3 text-sm"
          style={{
            backgroundColor: "var(--bg-secondary)",
            borderColor: "var(--border)",
            color: "var(--text-primary)",
          }}
        />

        <div className="role-member-list mt-4 max-h-72 space-y-2 overflow-y-auto">
          {filteredMembers.map((username) => {
            const isOwner = username === createdBy;
            const currentRole = isOwner
              ? "owner"
              : roleMap.get(username)?.role || "member";

            return (
              <button
                key={username}
                type="button"
                disabled={isOwner}
                onClick={() => openEditor(username)}
                className={`role-member-button flex w-full items-center justify-between gap-3 rounded-xl p-3 text-left transition ${
                  selectedUsername === username
                    ? "selected border border-cyan-500"
                    : "border border-transparent hover:border-cyan-500"
                } disabled:cursor-not-allowed disabled:opacity-70`}
                style={{
                  backgroundColor:
                    selectedUsername === username
                      ? "rgba(53, 216, 242, 0.06)"
                      : "transparent",
                }}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="role-member-avatar flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-cyan-500/10 font-bold text-cyan-500">
                    {username.charAt(0).toUpperCase()}
                  </div>
                  <span className="role-member-name truncate text-sm font-semibold">
                    @{username}
                    {isOwner && (
                      <span className="role-member-owner ml-2 text-xs text-amber-500">
                        Owner
                      </span>
                    )}
                  </span>
                </div>

                <span className="role-member-badge shrink-0 rounded-full bg-cyan-500/10 px-3 py-1 text-xs font-semibold text-cyan-500">
                  {roleLabel(
                    currentRole === "owner"
                      ? "admin"
                      : currentRole
                  )}
                  {isOwner ? " · Owner" : ""}
                </span>
              </button>
            );
          })}

          {filteredMembers.length === 0 && (
            <p className="role-member-empty py-5 text-center text-sm text-[var(--text-secondary)]">
              No members found.
            </p>
          )}
        </div>
      </div>

      {/* Role Editor */}
      {selectedUsername && (
        <div className="role-editor space-y-5 rounded-2xl p-5 sm:p-6">
          <div className="role-editor-heading">
            <h3 className="font-semibold">
              Manage @{selectedUsername}
            </h3>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Select a role and configure its permissions.
            </p>
          </div>

          <div>
            <p className="role-editor-label mb-3 text-sm font-semibold">
              Assign Role
            </p>

            <div className="role-selector grid grid-cols-3 gap-2">
              {(
                ["member", "moderator", "admin"] as CommunityRole[]
              ).map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => {
                    setSelectedRole(role);
                    setError("");
                  }}
                  className={`rounded-xl border px-2 py-3 text-xs font-semibold transition sm:text-sm ${
                    selectedRole === role
                      ? "border-cyan-500 bg-cyan-500/10 text-cyan-500"
                      : "hover:border-cyan-500"
                  }`}
                  style={{
                    borderColor:
                      selectedRole === role
                        ? "#06b6d4"
                        : "var(--border)",
                  }}
                >
                  {roleLabel(role)}
                </button>
              ))}
            </div>
          </div>

          {selectedRole !== "member" && (
            <div>
              <h4 className="role-permissions-heading font-semibold">
                Permissions
              </h4>
              <p className="role-permissions-description mt-1 text-xs text-[var(--text-secondary)]">
                Enable only the actions this role should be allowed to perform.
              </p>

              <div className="role-permission-list mt-4 space-y-3">
                {permissionOptions.map((permission) => (
                  <label
                    key={permission.id}
                    className="role-permission-item flex cursor-pointer items-start gap-3 rounded-xl border p-4"
                    style={{ borderColor: "var(--border)" }}
                  >
                    <input
                      type="checkbox"
                      checked={permissions[permission.id]}
                      onChange={(event) => {
                        setPermissions((previous) => ({
                          ...previous,
                          [permission.id]: event.target.checked,
                        }));
                        setError("");
                      }}
                      className="role-permission-checkbox mt-1 h-4 w-4 accent-cyan-500"
                    />

                    <span>
                      <span className="role-permission-title block text-sm font-semibold">
                        {permission.title}
                      </span>
                      <span className="role-permission-description mt-1 block text-xs text-[var(--text-secondary)]">
                        {permission.description}
                      </span>
                    </span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {error && (
            <p
              role="alert"
              className="role-message rounded-xl bg-red-500/10 p-3 text-sm text-red-500"
            >
              {error}
            </p>
          )}

          <div className="role-editor-actions flex flex-wrap justify-end gap-3">
            <button
              type="button"
              onClick={() => {
                setSelectedUsername("");
                setError("");
              }}
              className="rounded-xl border px-5 py-3 text-sm font-semibold"
              style={{ borderColor: "var(--border)" }}
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={handleSave}
              className="role-save rounded-xl bg-cyan-600 px-5 py-3 text-sm font-semibold text-white hover:bg-cyan-700"
            >
              Save Role
            </button>
          </div>
        </div>
      )}

      {success && (
        <p
          role="status"
          className="role-message rounded-xl bg-emerald-500/10 p-3 text-sm text-emerald-500"
        >
          {success}
        </p>
      )}

      {/* Confirmation */}
      {confirmOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4"
          onClick={() => setConfirmOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="role-confirm-title"
            className="role-confirm-modal w-full max-w-md rounded-2xl border p-6 shadow-2xl"
            style={{
              backgroundColor: "var(--bg-card)",
              borderColor: "var(--border)",
            }}
            onClick={(event) => event.stopPropagation()}
          >
            <h3
              id="role-confirm-title"
              className="text-lg font-bold"
            >
              Confirm Role Change
            </h3>

            <p className="mt-3 text-sm text-[var(--text-secondary)]">
              Assign the {roleLabel(selectedRole)} role to @{selectedUsername}?
            </p>

            <div className="role-confirm-actions mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="rounded-xl border px-4 py-2.5 text-sm font-semibold"
                style={{ borderColor: "var(--border)" }}
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={confirmSave}
                className="rounded-xl bg-cyan-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-cyan-700"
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

export default RolesPermissions;

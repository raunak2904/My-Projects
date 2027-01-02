
import { useEffect, useState } from "react";

import GeneralSettings from "./GeneralSettings";
import MemberManagement from "./MemberManagement";
import CommunityGuidelines, {
  type CommunityGuideline,
} from "./CommunityGuidelines";
import RolesPermissions, {
  type CommunityRole,
  type CommunityRoleMember,
} from "./RolesPermissions";
import DiscussionModeration, {
  type ModerationDiscussion,
} from "./DiscussionModeration";
import JoinSettings, {
  type CommunityJoinRequest,
} from "./JoinSettings";
import ModerationHistory, {
  type ModerationHistoryEntry,
} from "./ModerationHistory";

export type CommunitySettingsCommunity = {
  id: string;
  name: string;
  description: string;
  category: string;
  createdBy: string;
  members: string[];
  createdAt: string;
  logo?: string;
};

type CommunitySettingsProps = {
  community: CommunitySettingsCommunity;
  onClose: () => void;
  onUpdate: (updates: Partial<CommunitySettingsCommunity>) => void;
};

type SettingsSection =
  | "general"
  | "members"
  | "guidelines"
  | "roles"
  | "moderation"
  | "joining"
  | "history";

type JoinSettingsData = {
  visibility: "public" | "private";
  allowNewMembers: boolean;
  requireApproval: boolean;
  inviteCode: string;
};

const settingsSections: {
  id: SettingsSection;
  title: string;
  description: string;
  icon: string;
}[] = [
  {
    id: "general",
    title: "General Settings",
    description: "Community name, description and appearance",
    icon: "⚙️",
  },
  {
    id: "members",
    title: "Member Management",
    description: "Manage members, mute, suspend and remove",
    icon: "👥",
  },
  {
    id: "guidelines",
    title: "Community Guidelines",
    description: "Create and manage community rules",
    icon: "📋",
  },
  {
    id: "roles",
    title: "Roles & Permissions",
    description: "Manage admins, moderators and permissions",
    icon: "🛡️",
  },
  {
    id: "moderation",
    title: "Discussion Moderation",
    description: "Manage discussions and reports",
    icon: "💬",
  },
  {
    id: "joining",
    title: "Member Joining Settings",
    description: "Control how people join your community",
    icon: "➕",
  },
  {
    id: "history",
    title: "Moderation History",
    description: "Review previous moderation actions",
    icon: "🕒",
  },
];

const defaultPermissions: CommunityRoleMember["permissions"] = {
  manageMembers: false,
  moderateDiscussions: false,
  manageGuidelines: false,
  manageJoinRequests: false,
};

function createInitialRoles(
  community: CommunitySettingsCommunity
): CommunityRoleMember[] {
  const usernames = Array.from(
    new Set([community.createdBy, ...community.members])
  );

  return usernames.map((username) => ({
    username,
    role: username === community.createdBy ? "admin" : "member",
    permissions:
      username === community.createdBy
        ? {
            manageMembers: true,
            moderateDiscussions: true,
            manageGuidelines: true,
            manageJoinRequests: true,
          }
        : { ...defaultPermissions },
  }));
}

function CommunitySettings({
  community,
  onClose,
  onUpdate,
}: CommunitySettingsProps) {
  const [activeSection, setActiveSection] =
    useState<SettingsSection>("general");

  const [mutedMembers, setMutedMembers] = useState<string[]>([]);
  const [suspendedMembers, setSuspendedMembers] = useState<string[]>([]);

  const [guidelines, setGuidelines] = useState<CommunityGuideline[]>([]);

  const [roleMembers, setRoleMembers] = useState<CommunityRoleMember[]>(
    () => createInitialRoles(community)
  );

  const [discussions, setDiscussions] = useState<
    ModerationDiscussion[]
  >([]);

  const [joinSettings, setJoinSettings] = useState<JoinSettingsData>({
    visibility: "public",
    allowNewMembers: true,
    requireApproval: false,
    inviteCode: "",
  });

  const [joinRequests, setJoinRequests] = useState<
    CommunityJoinRequest[]
  >([]);

  const [moderationHistory, setModerationHistory] = useState<
    ModerationHistoryEntry[]
  >([]);

  useEffect(() => {
    setRoleMembers((previous) => {
      const existing = new Map(
        previous.map((member) => [member.username, member])
      );

      const usernames = Array.from(
        new Set([community.createdBy, ...community.members])
      );

      return usernames.map((username) => {
        const saved = existing.get(username);

        if (saved) return saved;

        return {
          username,
          role: "member" as CommunityRole,
          permissions: { ...defaultPermissions },
        };
      });
    });

    setMutedMembers((previous) =>
      previous.filter((username) =>
        community.members.includes(username)
      )
    );

    setSuspendedMembers((previous) =>
      previous.filter((username) =>
        community.members.includes(username)
      )
    );
  }, [community.members, community.createdBy]);

  const addHistory = (
    entry: Omit<ModerationHistoryEntry, "id" | "createdAt">
  ) => {
    const newEntry: ModerationHistoryEntry = {
      ...entry,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      createdAt: new Date().toISOString(),
    };

    setModerationHistory((previous) => [
      newEntry,
      ...previous,
    ]);
  };

  const handleRemoveMember = (username: string) => {
    if (username === community.createdBy) return;

    const updatedMembers = community.members.filter(
      (member) => member !== username
    );

    onUpdate({ members: updatedMembers });

    setMutedMembers((previous) =>
      previous.filter((member) => member !== username)
    );

    setSuspendedMembers((previous) =>
      previous.filter((member) => member !== username)
    );

    setRoleMembers((previous) =>
      previous.filter((member) => member.username !== username)
    );

    addHistory({
      action: "member_removed",
      moderator: community.createdBy,
      target: username,
      reason: "Member removed from the community.",
    });
  };

  const handleMuteMember = (username: string) => {
    const isMuted = mutedMembers.includes(username);

    setMutedMembers((previous) =>
      isMuted
        ? previous.filter((member) => member !== username)
        : [...previous, username]
    );

    addHistory({
      action: isMuted ? "member_unmuted" : "member_muted",
      moderator: community.createdBy,
      target: username,
      reason: isMuted
        ? "Member mute status removed."
        : "Member muted by community management.",
    });
  };

  const handleSuspendMember = (username: string) => {
    const isSuspended = suspendedMembers.includes(username);

    setSuspendedMembers((previous) =>
      isSuspended
        ? previous.filter((member) => member !== username)
        : [...previous, username]
    );

    addHistory({
      action: isSuspended
        ? "member_restored"
        : "member_suspended",
      moderator: community.createdBy,
      target: username,
      reason: isSuspended
        ? "Member suspension lifted."
        : "Member suspended by community management.",
    });
  };

  const handleUpdateGuidelines = (
    updatedGuidelines: CommunityGuideline[]
  ) => {
    setGuidelines(updatedGuidelines);

    addHistory({
      action: "guideline_updated",
      moderator: community.createdBy,
      target: "Community guidelines",
      reason: "Community guidelines were updated.",
    });
  };

  const handleUpdateRole = (
    username: string,
    role: CommunityRole,
    permissions: CommunityRoleMember["permissions"]
  ) => {
    if (username === community.createdBy) return;

    setRoleMembers((previous) =>
      previous.map((member) =>
        member.username === username
          ? { ...member, role, permissions }
          : member
      )
    );

    addHistory({
      action: "role_updated",
      moderator: community.createdBy,
      target: username,
      reason: `Role updated to ${role}.`,
    });
  };

  const handleTogglePin = (discussionId: string) => {
    const discussion = discussions.find(
      (item) => item.id === discussionId
    );

    if (!discussion) return;

    setDiscussions((previous) =>
      previous.map((item) =>
        item.id === discussionId
          ? { ...item, isPinned: !item.isPinned }
          : item
      )
    );

    addHistory({
      action: discussion.isPinned
        ? "discussion_unpinned"
        : "discussion_pinned",
      moderator: community.createdBy,
      target: discussion.title,
    });
  };

  const handleToggleLock = (discussionId: string) => {
    const discussion = discussions.find(
      (item) => item.id === discussionId
    );

    if (!discussion) return;

    setDiscussions((previous) =>
      previous.map((item) =>
        item.id === discussionId
          ? { ...item, isLocked: !item.isLocked }
          : item
      )
    );

    addHistory({
      action: discussion.isLocked
        ? "discussion_unlocked"
        : "discussion_locked",
      moderator: community.createdBy,
      target: discussion.title,
    });
  };

  const handleDeleteDiscussion = (discussionId: string) => {
    const discussion = discussions.find(
      (item) => item.id === discussionId
    );

    if (!discussion) return;

    setDiscussions((previous) =>
      previous.filter((item) => item.id !== discussionId)
    );

    addHistory({
      action: "discussion_deleted",
      moderator: community.createdBy,
      target: discussion.title,
      reason: "Discussion deleted by community management.",
    });
  };

  const handleResolveReports = (discussionId: string) => {
    const discussion = discussions.find(
      (item) => item.id === discussionId
    );

    if (!discussion) return;

    setDiscussions((previous) =>
      previous.map((item) => {
        if (item.id !== discussionId) return item;

        const {
          reportReason: _reportReason,
          ...discussionWithoutReason
        } = item;

        return {
          ...discussionWithoutReason,
          reports: 0,
        };
      })
    );

    addHistory({
      action: "report_resolved",
      moderator: community.createdBy,
      target: discussion.title,
      reason: "Discussion reports marked as resolved.",
    });
  };

  const handleUpdateJoinSettings = (
    updates: Partial<JoinSettingsData>
  ) => {
    setJoinSettings((previous) => ({
      ...previous,
      ...updates,
    }));
  };

  const handleApproveJoinRequest = (requestId: string) => {
    const request = joinRequests.find(
      (item) => item.id === requestId
    );

    if (!request) return;

    if (!community.members.includes(request.username)) {
      onUpdate({
        members: [...community.members, request.username],
      });
    }

    setJoinRequests((previous) =>
      previous.filter((item) => item.id !== requestId)
    );

    addHistory({
      action: "role_updated",
      moderator: community.createdBy,
      target: request.username,
      reason: "Join request approved.",
    });
  };

  const handleRejectJoinRequest = (requestId: string) => {
    const request = joinRequests.find(
      (item) => item.id === requestId
    );

    if (!request) return;

    setJoinRequests((previous) =>
      previous.filter((item) => item.id !== requestId)
    );
  };

  const handleRegenerateInvite = () => {
    const inviteCode = `${Math.random()
      .toString(36)
      .slice(2, 8)}${Date.now().toString(36).slice(-4)}`.toUpperCase();

    setJoinSettings((previous) => ({
      ...previous,
      inviteCode,
    }));
  };

  const activeItem = settingsSections.find(
    (item) => item.id === activeSection
  );

  return (
    <main
      className="community-settings min-h-screen px-4 py-7 sm:px-6 sm:py-10"
      style={{
        backgroundColor: "var(--bg-primary)",
        color: "var(--text-primary)",
      }}
    >
      <style>{`
        .community-settings .settings-navigation {
          background: transparent !important;
          box-shadow: none !important;
        }

        .community-settings .settings-navigation button {
          background: transparent !important;
          box-shadow: none !important;
        }

        .community-settings .settings-navigation button[aria-current="page"] {
          color: #83b8b0;
          border-color: transparent;
          background: transparent !important;
        }

        .community-settings .settings-navigation button:hover {
          background: transparent !important;
          color: #83b8b0;
        }

        @media (max-width: 639px) {
          .community-settings {
            min-height: 100%;
            padding: 22px 16px 112px;
          }

          .community-settings .community-settings-back {
            margin-bottom: 22px;
            padding: 8px 0;
            border: none;
            border-radius: 0;
            background: transparent;
            color: var(--text-secondary, #a1a1b5);
            font-size: 12px;
          }

          .community-settings .community-settings-heading {
            margin-bottom: 25px;
            padding: 0 2px;
          }

          .community-settings .community-settings-eyebrow {
            color: #83b8b0;
            font-size: 10px;
            letter-spacing: 0.2em;
          }

          .community-settings .community-settings-title {
            margin-top: 9px;
            font-size: 27px;
            line-height: 1.2;
            letter-spacing: -0.035em;
          }

          .community-settings .community-settings-description {
            margin-top: 8px;
            color: var(--text-secondary, #a1a1b5);
            font-size: 12px;
            line-height: 1.6;
          }

          .community-settings .settings-layout {
            display: flex;
            flex-direction: column;
            gap: 20px;
          }

          .community-settings .settings-navigation {
            display: flex;
            width: 100%;
            gap: 5px;
            overflow-x: auto;
            overflow-y: hidden;
            padding: 0 0 11px;
            border: none !important;
            border-radius: 0;
            background: transparent !important;
            box-shadow: none !important;
            scrollbar-width: none;
            -webkit-overflow-scrolling: touch;
          }

          .community-settings .settings-navigation::-webkit-scrollbar {
            display: none;
          }

          .community-settings .settings-navigation button {
            display: flex;
            flex: 0 0 auto;
            width: auto;
            min-width: 0;
            min-height: 39px;
            align-items: center;
            justify-content: center;
            gap: 7px;
            padding: 9px 12px;
            border: 1px solid transparent;
            border-radius: 11px;
            background: transparent !important;
            color: var(--text-secondary, #a1a1b5);
            -webkit-tap-highlight-color: transparent;
          }

          .community-settings .settings-navigation button[aria-current="page"] {
            border-color: transparent !important;
            background: transparent !important;
            color: #83b8b0;
          }

          .community-settings .settings-navigation button:active {
            background: transparent !important;
          }

          .community-settings .settings-navigation button > div {
            display: flex;
            align-items: center;
            gap: 7px;
          }

          .community-settings .settings-navigation button > div > span {
            font-size: 14px;
            line-height: 1;
          }

          .community-settings .settings-navigation button > div > div {
            min-width: 0;
          }

          .community-settings .settings-navigation button p:first-child {
            font-size: 11px;
            font-weight: 600;
            line-height: 1.3;
            white-space: nowrap;
          }

          .community-settings .settings-navigation button p:last-child {
            display: none;
          }

          .community-settings .settings-main {
            min-width: 0;
            width: 100%;
          }

          .community-settings .settings-main > p:last-child {
            margin-top: 20px;
            padding-top: 12px;
            border-top: 1px solid rgba(148, 163, 184, 0.1);
            color: var(--text-secondary, #a1a1b5);
            font-size: 10px;
          }
        }

        @media (max-width: 360px) {
          .community-settings {
            padding-right: 12px;
            padding-left: 12px;
          }

          .community-settings .community-settings-title {
            font-size: 25px;
          }

          .community-settings .settings-navigation button {
            padding-right: 10px;
            padding-left: 10px;
          }
        }
      `}</style>

      <div className="mx-auto max-w-7xl">
        <button
          type="button"
          onClick={onClose}
          className="community-settings-back mb-6 rounded-xl border px-4 py-2.5 text-sm font-semibold transition hover:border-cyan-500 hover:text-cyan-500"
          style={{ borderColor: "var(--border)" }}
        >
          ← Back to Community
        </button>

        <div className="community-settings-heading mb-8">
          <p className="community-settings-eyebrow text-xs font-semibold uppercase tracking-[0.2em] text-cyan-500">
            Community Management
          </p>

          <h1 className="community-settings-title mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            Community Settings
          </h1>

          <p className="community-settings-description mt-2 text-sm text-[var(--text-secondary)]">
            Manage settings for {community.name}.
          </p>
        </div>

        <div className="settings-layout grid grid-cols-[260px_minmax(0,1fr)] gap-6 lg:gap-8">
          <aside
            className="settings-navigation h-fit space-y-2 rounded-2xl border p-3"
            style={{
              backgroundColor: "transparent",
              borderColor: "transparent",
            }}
          >
            {settingsSections.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveSection(item.id)}
                aria-current={
                  activeSection === item.id ? "page" : undefined
                }
                className={`w-full rounded-xl p-3 text-left transition ${
                  activeSection === item.id
                    ? "text-cyan-500"
                    : "hover:text-cyan-500"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-xl">{item.icon}</span>

                  <div className="min-w-0">
                    <p className="text-sm font-semibold">
                      {item.title}
                    </p>

                    <p className="mt-1 text-xs text-[var(--text-secondary)]">
                      {item.description}
                    </p>
                  </div>
                </div>
              </button>
            ))}
          </aside>

          <section className="settings-main min-w-0">
            {activeSection === "general" && (
              <GeneralSettings
                community={community}
                onUpdate={onUpdate}
              />
            )}

            {activeSection === "members" && (
              <MemberManagement
                members={community.members}
                currentUsername={community.createdBy}
                createdBy={community.createdBy}
                mutedMembers={mutedMembers}
                suspendedMembers={suspendedMembers}
                onRemoveMember={handleRemoveMember}
                onMuteMember={handleMuteMember}
                onSuspendMember={handleSuspendMember}
              />
            )}

            {activeSection === "guidelines" && (
              <CommunityGuidelines
                guidelines={guidelines}
                onUpdate={handleUpdateGuidelines}
              />
            )}

            {activeSection === "roles" && (
              <RolesPermissions
                createdBy={community.createdBy}
                members={community.members}
                roleMembers={roleMembers}
                onUpdateRole={handleUpdateRole}
              />
            )}

            {activeSection === "moderation" && (
              <DiscussionModeration
                discussions={discussions}
                onTogglePin={handleTogglePin}
                onToggleLock={handleToggleLock}
                onDelete={handleDeleteDiscussion}
                onResolveReports={handleResolveReports}
              />
            )}

            {activeSection === "joining" && (
              <JoinSettings
                settings={joinSettings}
                requests={joinRequests}
                onUpdateSettings={handleUpdateJoinSettings}
                onApproveRequest={handleApproveJoinRequest}
                onRejectRequest={handleRejectJoinRequest}
                onRegenerateInvite={handleRegenerateInvite}
              />
            )}

            {activeSection === "history" && (
              <ModerationHistory history={moderationHistory} />
            )}

            {activeItem && (
              <p className="mt-5 text-xs text-[var(--text-secondary)]">
                {activeItem.title} · {community.name}
              </p>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}

export default CommunitySettings;

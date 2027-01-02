
import { useState } from "react";

export type CommunityJoinRequest = {
  id: string;
  username: string;
  requestedAt: string;
};

type CommunityJoinSettingsData = {
  visibility: "public" | "private";
  allowNewMembers: boolean;
  requireApproval: boolean;
  inviteCode: string;
};

type JoinSettingsProps = {
  settings: CommunityJoinSettingsData;
  requests: CommunityJoinRequest[];
  onUpdateSettings: (
    updates: Partial<CommunityJoinSettingsData>
  ) => void;
  onApproveRequest: (requestId: string) => void;
  onRejectRequest: (requestId: string) => void;
  onRegenerateInvite: () => void;
};

function JoinSettings({
  settings,
  requests,
  onUpdateSettings,
  onApproveRequest,
  onRejectRequest,
  onRegenerateInvite,
}: JoinSettingsProps) {
  const [success, setSuccess] = useState("");
  const [copied, setCopied] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);

  const handleSettingChange = (
    updates: Partial<CommunityJoinSettingsData>
  ) => {
    onUpdateSettings(updates);
    setSuccess("Joining settings updated.");
  };

  const handleCopyInvite = async () => {
    if (!settings.inviteCode) return;

    const inviteUrl = `${window.location.origin}/communities?invite=${encodeURIComponent(
      settings.inviteCode
    )}`;

    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      setSuccess("Invitation link copied.");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setSuccess("Unable to copy the invitation link.");
    }
  };

  const handleRequestAction = (
    requestId: string,
    action: "approve" | "reject"
  ) => {
    setProcessingId(requestId);

    try {
      if (action === "approve") {
        onApproveRequest(requestId);
      } else {
        onRejectRequest(requestId);
      }

      setSuccess(
        action === "approve"
          ? "Join request approved."
          : "Join request rejected."
      );
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="join-settings space-y-6">
      <style>{`
        .join-settings input:focus {
          outline: none;
          border-color: #35D8F2;
        }

        .join-settings .join-switch {
          accent-color: #06b6d4;
        }

        @media (max-width: 639px) {
          .join-settings {
            display: flex;
            flex-direction: column;
            gap: 20px;
          }

          .join-settings .join-heading h2 {
            font-size: 17px;
            line-height: 1.4;
          }

          .join-settings .join-heading p {
            margin-top: 5px;
            font-size: 11px;
            line-height: 1.6;
          }

          .join-settings .join-card {
            gap: 15px;
            padding: 15px 0;
            border: none;
            border-top: 1px solid rgba(148, 163, 184, 0.13);
            border-bottom: 1px solid rgba(148, 163, 184, 0.13);
            border-radius: 0;
            background: transparent;
            box-shadow: none;
          }

          .join-settings .join-section-title {
            font-size: 13px;
          }

          .join-settings .join-section-description {
            margin-top: 4px;
            font-size: 10px;
            line-height: 1.6;
          }

          .join-settings .join-visibility-grid {
            gap: 8px;
          }

          .join-settings .join-visibility-option {
            padding: 11px;
            border-radius: 11px;
          }

          .join-settings .join-visibility-icon {
            font-size: 19px;
          }

          .join-settings .join-visibility-title {
            margin-top: 7px;
            font-size: 11px;
          }

          .join-settings .join-visibility-description {
            margin-top: 4px;
            font-size: 9px;
            line-height: 1.5;
          }

          .join-settings .join-control-row {
            gap: 12px;
          }

          .join-settings .join-control-title {
            font-size: 11px;
          }

          .join-settings .join-control-description {
            margin-top: 4px;
            font-size: 10px;
            line-height: 1.5;
          }

          .join-settings .join-switch {
            width: 17px;
            height: 17px;
          }

          .join-settings .join-notice {
            padding: 9px 11px;
            border-radius: 9px;
            font-size: 10px;
            line-height: 1.5;
          }

          .join-settings .join-invite-box {
            gap: 9px;
            padding: 10px;
            border-radius: 10px;
          }

          .join-settings .join-invite-url {
            font-size: 10px;
            line-height: 1.5;
          }

          .join-settings .join-copy-button {
            width: 100%;
            min-height: 38px;
            padding: 9px 12px;
            border-radius: 9px;
            font-size: 10px;
          }

          .join-settings .join-regenerate-button {
            width: 100%;
            min-height: 39px;
            padding: 9px 12px;
            border-radius: 9px;
            font-size: 10px;
          }

          .join-settings .join-invite-hint {
            font-size: 9px;
            line-height: 1.6;
          }

          .join-settings .join-requests-card {
            overflow: visible;
            border: none;
            border-top: 1px solid rgba(148, 163, 184, 0.13);
            border-bottom: 1px solid rgba(148, 163, 184, 0.13);
            border-radius: 0;
            background: transparent;
            box-shadow: none;
          }

          .join-settings .join-requests-heading {
            padding: 13px 0;
          }

          .join-settings .join-requests-heading h3 {
            font-size: 13px;
          }

          .join-settings .join-requests-heading p {
            margin-top: 4px;
            font-size: 10px;
          }

          .join-settings .join-pending-badge {
            padding: 5px 8px;
            font-size: 9px;
          }

          .join-settings .join-empty {
            padding: 23px 8px;
          }

          .join-settings .join-empty-icon {
            font-size: 29px;
          }

          .join-settings .join-empty h4 {
            margin-top: 9px;
            font-size: 12px;
          }

          .join-settings .join-empty p {
            margin-top: 4px;
            font-size: 10px;
          }

          .join-settings .join-request-list {
            border: none;
          }

          .join-settings .join-request-row {
            gap: 11px;
            padding: 13px 0;
            border-bottom: 1px solid rgba(148, 163, 184, 0.1);
          }

          .join-settings .join-request-avatar {
            width: 35px;
            height: 35px;
            font-size: 12px;
          }

          .join-settings .join-request-username {
            font-size: 11px;
          }

          .join-settings .join-request-date {
            margin-top: 4px;
            font-size: 9px;
          }

          .join-settings .join-actions {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 7px;
          }

          .join-settings .join-actions button {
            width: 100%;
            min-height: 36px;
            padding: 8px 10px;
            border-radius: 9px;
            font-size: 10px;
          }

          .join-settings .join-feedback {
            padding: 9px 11px;
            border-radius: 9px;
            font-size: 10px;
          }
        }

        @media (max-width: 360px) {
          .join-settings .join-visibility-option {
            padding: 9px;
          }

          .join-settings .join-visibility-description {
            font-size: 8px;
          }

          .join-settings .join-request-row {
            gap: 9px;
          }
        }
      `}</style>

      {/* Header */}
      <div className="join-heading">
        <h2 className="text-xl font-bold">
          Member Joining Settings
        </h2>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Control who can discover and join your community.
        </p>
      </div>

      {/* Visibility */}
      <section className="join-card space-y-5 rounded-2xl p-5 sm:p-6">
        <div>
          <h3 className="join-section-title font-semibold">
            Community Visibility
          </h3>
          <p className="join-section-description mt-1 text-sm text-[var(--text-secondary)]">
            Choose whether your community is publicly discoverable.
          </p>
        </div>

        <div className="join-visibility-grid grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() =>
              handleSettingChange({ visibility: "public" })
            }
            className={`join-visibility-option rounded-xl border p-4 text-left transition ${
              settings.visibility === "public"
                ? "border-cyan-500 text-cyan-500"
                : "hover:border-cyan-500"
            }`}
            style={{
              borderColor:
                settings.visibility === "public"
                  ? "#06b6d4"
                  : "var(--border)",
            }}
          >
            <span className="join-visibility-icon text-2xl">🌍</span>
            <p className="join-visibility-title mt-3 font-semibold">
              Public Community
            </p>
            <p className="join-visibility-description mt-1 text-xs text-[var(--text-secondary)]">
              Anyone can discover this community.
            </p>
          </button>

          <button
            type="button"
            onClick={() =>
              handleSettingChange({ visibility: "private" })
            }
            className={`join-visibility-option rounded-xl border p-4 text-left transition ${
              settings.visibility === "private"
                ? "border-cyan-500 text-cyan-500"
                : "hover:border-cyan-500"
            }`}
            style={{
              borderColor:
                settings.visibility === "private"
                  ? "#06b6d4"
                  : "var(--border)",
            }}
          >
            <span className="join-visibility-icon text-2xl">🔒</span>
            <p className="join-visibility-title mt-3 font-semibold">
              Private Community
            </p>
            <p className="join-visibility-description mt-1 text-xs text-[var(--text-secondary)]">
              Only invited or approved members can join.
            </p>
          </button>
        </div>
      </section>

      {/* Joining Controls */}
      <section className="join-card space-y-5 rounded-2xl p-5 sm:p-6">
        <div>
          <h3 className="join-section-title font-semibold">
            Joining Controls
          </h3>
          <p className="join-section-description mt-1 text-sm text-[var(--text-secondary)]">
            Configure how new members enter your community.
          </p>
        </div>

        <label className="join-control-row flex cursor-pointer items-start justify-between gap-4">
          <span>
            <span className="join-control-title block text-sm font-semibold">
              Allow New Members
            </span>
            <span className="join-control-description mt-1 block text-xs text-[var(--text-secondary)]">
              Let people request or join this community.
            </span>
          </span>

          <input
            type="checkbox"
            checked={settings.allowNewMembers}
            onChange={(event) =>
              handleSettingChange({
                allowNewMembers: event.target.checked,
              })
            }
            className="join-switch mt-1 h-5 w-5 shrink-0"
          />
        </label>

        <div
          className="border-t"
          style={{ borderColor: "var(--border)" }}
        />

        <label
          className={`join-control-row flex items-start justify-between gap-4 ${
            !settings.allowNewMembers ? "opacity-50" : "cursor-pointer"
          }`}
        >
          <span>
            <span className="join-control-title block text-sm font-semibold">
              Require Approval
            </span>
            <span className="join-control-description mt-1 block text-xs text-[var(--text-secondary)]">
              Review join requests before accepting new members.
            </span>
          </span>

          <input
            type="checkbox"
            checked={settings.requireApproval}
            disabled={!settings.allowNewMembers}
            onChange={(event) =>
              handleSettingChange({
                requireApproval: event.target.checked,
              })
            }
            className="join-switch mt-1 h-5 w-5 shrink-0"
          />
        </label>

        {!settings.allowNewMembers && (
          <p className="join-notice rounded-xl bg-amber-500/10 p-3 text-xs text-amber-500">
            New member joining is currently disabled.
          </p>
        )}
      </section>

      {/* Invitation Link */}
      <section className="join-card space-y-4 rounded-2xl p-5 sm:p-6">
        <div>
          <h3 className="join-section-title font-semibold">
            Invitation Link
          </h3>
          <p className="join-section-description mt-1 text-sm text-[var(--text-secondary)]">
            Share an invitation with people you want to invite.
          </p>
        </div>

        <div
          className="join-invite-box flex flex-col gap-3 rounded-xl border p-3 sm:flex-row sm:items-center"
          style={{
            backgroundColor: "var(--bg-secondary)",
            borderColor: "var(--border)",
          }}
        >
          <p className="join-invite-url min-w-0 flex-1 break-all text-sm">
            {settings.inviteCode
              ? `${window.location.origin}/communities?invite=${settings.inviteCode}`
              : "No invitation code available"}
          </p>

          <button
            type="button"
            onClick={handleCopyInvite}
            disabled={!settings.inviteCode}
            className="join-copy-button shrink-0 rounded-lg bg-cyan-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-cyan-700 disabled:opacity-40"
          >
            {copied ? "Copied" : "Copy Link"}
          </button>
        </div>

        <button
          type="button"
          onClick={onRegenerateInvite}
          className="join-regenerate-button rounded-xl border px-4 py-2.5 text-sm font-semibold transition hover:border-cyan-500 hover:text-cyan-500"
          style={{ borderColor: "var(--border)" }}
        >
          Generate New Invitation
        </button>

        <p className="join-invite-hint text-xs text-[var(--text-secondary)]">
          Generating a new invitation code may invalidate the previous invitation link.
        </p>
      </section>

      {/* Join Requests */}
      <section className="join-requests-card overflow-hidden rounded-2xl">
        <div
          className="join-requests-heading border-b p-5"
          style={{ borderColor: "var(--border)" }}
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="font-semibold">
                Pending Join Requests
              </h3>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Review people who want to join.
              </p>
            </div>

            <span className="join-pending-badge rounded-full bg-cyan-500/10 px-3 py-1.5 text-xs font-bold text-cyan-500">
              {requests.length} Pending
            </span>
          </div>
        </div>

        {requests.length === 0 ? (
          <div className="join-empty p-8 text-center">
            <p className="join-empty-icon text-4xl">📨</p>
            <h4 className="mt-3 font-semibold">
              No pending requests
            </h4>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              New membership requests will appear here.
            </p>
          </div>
        ) : (
          <div
            className="join-request-list divide-y"
            style={{ borderColor: "var(--border)" }}
          >
            {requests.map((request) => (
              <div
                key={request.id}
                className="join-request-row flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="join-request-avatar flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-cyan-500/10 font-bold text-cyan-500">
                    {request.username.charAt(0).toUpperCase()}
                  </div>

                  <div className="min-w-0">
                    <p className="join-request-username truncate text-sm font-semibold">
                      @{request.username}
                    </p>
                    <p className="join-request-date mt-1 text-xs text-[var(--text-secondary)]">
                      Requested{" "}
                      {new Date(request.requestedAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                <div className="join-actions flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={processingId === request.id}
                    onClick={() =>
                      handleRequestAction(request.id, "approve")
                    }
                    className="rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    Approve
                  </button>

                  <button
                    type="button"
                    disabled={processingId === request.id}
                    onClick={() =>
                      handleRequestAction(request.id, "reject")
                    }
                    className="rounded-lg border border-red-500/30 px-4 py-2.5 text-xs font-semibold text-red-500 hover:bg-red-500/10 disabled:opacity-50"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Feedback */}
      {success && (
        <p
          role="status"
          className="join-feedback rounded-xl bg-emerald-500/10 p-3 text-sm text-emerald-500"
        >
          {success}
        </p>
      )}
    </div>
  );
}

export default JoinSettings;

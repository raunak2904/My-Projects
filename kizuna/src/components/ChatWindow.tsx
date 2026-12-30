import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent, ChangeEvent, MouseEvent } from "react";
import type { Message, Conversation } from "../types/message";
import { getMediaUrl } from "../services/mediaStorage";
import {
  addGroupMembers,
  removeGroupMember,
  promoteGroupAdmin,
  demoteGroupAdmin,
  leaveGroupConversation,
} from "../services/messageService";
import { hasBlockingRelationship } from "../services/blockedUserService";

type TabIndicator = {
  left: number;
  width: number;
};

type ChatWindowProps = {
  messages: Message[];
  currentUsername: string;
  otherUsername: string;
  conversation?: Conversation;
  availableUsernames: string[];
  onGroupUpdated: (conversation: Conversation) => void;
  onLeaveGroup: () => void;
  onSendMessage: (text: string) => void;
  onSendImage: (file: File, caption: string) => Promise<void>;
  onEditMessage: (messageId: string, newText: string) => void;
  onDeleteMessageForMe: (messageId: string) => void;
  onDeleteMessageForEveryone: (messageId: string) => void;
  onBack: () => void;
};

function ChatWindow({
  messages,
  currentUsername,
  otherUsername,
  conversation,
  availableUsernames,
  onGroupUpdated,
  onLeaveGroup,
  onSendMessage,
  onSendImage,
  onEditMessage,
  onDeleteMessageForMe,
  onDeleteMessageForEveryone,
  onBack,
}: ChatWindowProps) {
  const [messageText, setMessageText] = useState("");
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [menuPlacement, setMenuPlacement] = useState<"above" | "below">("below");
  const [imageUrls, setImageUrls] = useState<Record<string, string>>({});
  const [sendingImage, setSendingImage] = useState(false);

  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imageCaption, setImageCaption] = useState("");

  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");

  const [showGroupInfo, setShowGroupInfo] = useState(false);
  const [showAddMembers, setShowAddMembers] = useState(false);
  const [memberSearch, setMemberSearch] = useState("");
  const [selectedNewMembers, setSelectedNewMembers] = useState<string[]>([]);

  const bottomRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);

  const isGroup = conversation?.type === "group";
  const groupName = conversation?.groupName || otherUsername;
  const memberCount = conversation?.participants.length ?? 0;

  const groupCreator = conversation?.createdBy;
  const groupAdmins = conversation?.admins ?? [];

  const isCreator =
    !!groupCreator &&
    groupCreator.toLowerCase() === currentUsername.toLowerCase();

  const isAdmin = groupAdmins.some(
    (admin) => admin.toLowerCase() === currentUsername.toLowerCase()
  );

  const canManageMembers = isAdmin;
  const canManageAdmins = isCreator;

  const availableToAdd = useMemo(() => {
    if (!conversation) return [];

    const query = memberSearch.trim().toLowerCase();

    return availableUsernames.filter((username) => {
      const alreadyMember = conversation.participants.some(
        (member) => member.toLowerCase() === username.toLowerCase()
      );

      const isCurrentUser =
        username.toLowerCase() === currentUsername.toLowerCase();

      const hasBlockedRelationship = hasBlockingRelationship(
        currentUsername,
        username
      );

      const matchesSearch =
        !query || username.toLowerCase().includes(query);

      return (
        !alreadyMember &&
        !isCurrentUser &&
        !hasBlockedRelationship &&
        matchesSearch
      );
    });
  }, [availableUsernames, conversation, currentUsername, memberSearch]);

  useEffect(() => {
    let active = true;
    const createdUrls: string[] = [];

    const loadImages = async () => {
      const entries = await Promise.all(
        messages
          .filter((message) => message.imageMediaId)
          .map(async (message) => {
            try {
              const url = await getMediaUrl(message.imageMediaId!);

              if (url) {
                createdUrls.push(url);
                return [message.id, url] as const;
              }
            } catch (error) {
              console.error("Unable to load chat image:", error);
            }

            return [message.id, ""] as const;
          })
      );

      if (active) {
        setImageUrls(Object.fromEntries(entries));
      } else {
        createdUrls.forEach((url) => URL.revokeObjectURL(url));
      }
    };

    void loadImages();

    return () => {
      active = false;
      createdUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [messages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  // Close an open menu when Escape is pressed.
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpenMenuId(null);
      }
    };

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, []);

  // Decide whether the menu should open above or below its trigger.
  const handleToggleMessageMenu = (
    event: MouseEvent<HTMLButtonElement>,
    messageId: string
  ) => {
    event.stopPropagation();

    if (openMenuId === messageId) {
      setOpenMenuId(null);
      return;
    }

    const container = messagesContainerRef.current;

    if (container) {
      const triggerRect = event.currentTarget.getBoundingClientRect();
      const containerRect = container.getBoundingClientRect();

      const spaceAbove = triggerRect.top - containerRect.top;
      const spaceBelow = containerRect.bottom - triggerRect.bottom;

      // The menu needs approximately 150px of vertical space.
      const shouldOpenAbove =
        spaceBelow < 150 && spaceAbove > spaceBelow;

      setMenuPlacement(shouldOpenAbove ? "above" : "below");
    }

    setOpenMenuId(messageId);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedMessage = messageText.trim();
    if (!trimmedMessage) return;

    onSendMessage(trimmedMessage);
    setMessageText("");
  };

  const handleImageChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      window.alert("Please select an image file.");
      event.target.value = "";
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      window.alert("Images must be 10 MB or smaller.");
      event.target.value = "";
      return;
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    setSelectedImage(file);
    setPreviewUrl(URL.createObjectURL(file));
    setImageCaption("");
  };

  const handleSendImage = async () => {
    if (!selectedImage || sendingImage) return;

    try {
      setSendingImage(true);

      await onSendImage(selectedImage, imageCaption.trim());

      setSelectedImage(null);
      setImageCaption("");
      setPreviewUrl(null);
    } finally {
      setSendingImage(false);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleCancelImage = () => {
    setSelectedImage(null);
    setImageCaption("");
    setPreviewUrl(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const startEditing = (message: Message) => {
    setEditingMessageId(message.id);
    setEditText(message.text);
    setOpenMenuId(null);
  };

  const cancelEditing = () => {
    setEditingMessageId(null);
    setEditText("");
  };

  const saveEditedMessage = (message: Message) => {
    const trimmedText = editText.trim();

    if (!trimmedText && !message.imageMediaId) return;

    onEditMessage(message.id, trimmedText);
    cancelEditing();
  };

  const handleAddMembers = () => {
    if (!conversation || selectedNewMembers.length === 0) return;

    try {
      const updated = addGroupMembers(
        conversation.id,
        currentUsername,
        selectedNewMembers
      );

      onGroupUpdated(updated);
      setSelectedNewMembers([]);
      setMemberSearch("");
      setShowAddMembers(false);

      window.alert("New members added successfully.");
    } catch (error) {
      window.alert(
        error instanceof Error
          ? error.message
          : "Unable to add members."
      );
    }
  };

  const handleRemoveMember = (username: string) => {
    if (!conversation) return;

    if (!window.confirm(`Remove @${username} from this group?`)) return;

    try {
      const updated = removeGroupMember(
        conversation.id,
        currentUsername,
        username
      );

      onGroupUpdated(updated);
    } catch (error) {
      window.alert(
        error instanceof Error
          ? error.message
          : "Unable to remove this member."
      );
    }
  };

  const handlePromoteAdmin = (username: string) => {
    if (!conversation) return;

    if (!window.confirm(`Make @${username} a group admin?`)) return;

    try {
      const updated = promoteGroupAdmin(
        conversation.id,
        currentUsername,
        username
      );

      onGroupUpdated(updated);
    } catch (error) {
      window.alert(
        error instanceof Error
          ? error.message
          : "Unable to promote this member."
      );
    }
  };

  const handleDemoteAdmin = (username: string) => {
    if (!conversation) return;

    if (!window.confirm(`Remove admin privileges from @${username}?`)) return;

    try {
      const updated = demoteGroupAdmin(
        conversation.id,
        currentUsername,
        username
      );

      onGroupUpdated(updated);
    } catch (error) {
      window.alert(
        error instanceof Error
          ? error.message
          : "Unable to demote this admin."
      );
    }
  };

  const handleLeaveGroup = () => {
    if (!conversation) return;

    const confirmation = isCreator
      ? "You are the group creator. If you leave, ownership will transfer to another member. Continue?"
      : "Are you sure you want to leave this group?";

    if (!window.confirm(confirmation)) return;

    try {
      leaveGroupConversation(conversation.id, currentUsername);
      setShowGroupInfo(false);
      onLeaveGroup();
    } catch (error) {
      window.alert(
        error instanceof Error
          ? error.message
          : "Unable to leave this group."
      );
    }
  };

  const toggleNewMember = (username: string) => {
    setSelectedNewMembers((previous) =>
      previous.some(
        (member) => member.toLowerCase() === username.toLowerCase()
      )
        ? previous.filter(
            (member) => member.toLowerCase() !== username.toLowerCase()
          )
        : [...previous, username]
    );
  };

  return (
    <section
      className="relative flex h-full min-h-0 flex-col"
      style={{
        backgroundColor: "var(--bg-secondary)",
        color: "var(--text-primary)",
      }}
    >
      {/* Chat Header */}
      <header
        className="flex items-center gap-3 border-b p-4"
        style={{ borderColor: "var(--border)" }}
      >
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to inbox"
          className="rounded-lg p-2 transition hover:bg-pink-500/10"
          style={{ color: "var(--text-secondary)" }}
        >
          <span className="text-xl">←</span>
        </button>

        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-pink-500 to-rose-600 font-bold text-white">
          {isGroup ? "👥" : otherUsername.charAt(0).toUpperCase()}
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="truncate text-base font-semibold leading-tight">
            {isGroup ? groupName : otherUsername}
          </h3>

          <p
            className="mt-1 text-xs"
            style={{ color: "var(--text-secondary)" }}
          >
            {isGroup
              ? `${memberCount} members · Group conversation`
              : "Personal conversation"}
          </p>
        </div>

        {isGroup && (
          <button
            type="button"
            onClick={() => setShowGroupInfo((previous) => !previous)}
            aria-label="Group information"
            title="Group information"
            className="rounded-xl border p-2.5 transition hover:border-pink-500 hover:bg-pink-500/10"
            style={{
              borderColor: "var(--border)",
              color: "var(--text-primary)",
            }}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              className="h-5 w-5"
            >
              <circle cx="12" cy="12" r="9" />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 11v5m0-8h.01"
              />
            </svg>
          </button>
        )}
      </header>

      {/* Group Information Panel */}
      {isGroup && showGroupInfo && conversation && (
        <div
          className="absolute inset-0 z-30 flex items-start justify-center overflow-y-auto p-4 pt-16"
          style={{ backgroundColor: "rgba(0,0,0,0.45)" }}
          onClick={() => setShowGroupInfo(false)}
        >
          <div
            className="w-full max-w-md overflow-hidden rounded-2xl border shadow-2xl"
            style={{
              backgroundColor: "var(--bg-card)",
              borderColor: "var(--border)",
            }}
            onClick={(event) => event.stopPropagation()}
          >
            <div
              className="flex items-center justify-between border-b p-5"
              style={{ borderColor: "var(--border)" }}
            >
              <h3 className="text-lg font-bold">Group Information</h3>

              <button
                type="button"
                onClick={() => setShowGroupInfo(false)}
                aria-label="Close group information"
                className="rounded-lg px-3 py-1 text-xl transition hover:bg-pink-500/10"
                style={{ color: "var(--text-secondary)" }}
              >
                ×
              </button>
            </div>

            <div className="p-5">
              <div className="flex flex-col items-center text-center">
                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-linear-to-br from-pink-500 to-rose-600 text-3xl text-white">
                  👥
                </div>

                <h4 className="mt-3 text-xl font-bold">{groupName}</h4>

                <p
                  className="mt-1 text-sm"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {memberCount} members
                </p>
              </div>

              {conversation.groupDescription && (
                <div className="mt-6">
                  <p className="text-xs font-semibold uppercase tracking-wider text-pink-500">
                    About
                  </p>

                  <p
                    className="mt-2 whitespace-pre-wrap text-sm"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {conversation.groupDescription}
                  </p>
                </div>
              )}

              {/* Members */}
              <div className="mt-6">
                <div className="mb-3 flex items-center justify-between">
                  <h4 className="font-semibold">Members</h4>

                  <span
                    className="text-xs"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {memberCount} total
                  </span>
                </div>

                <div className="max-h-72 space-y-2 overflow-y-auto">
                  {conversation.participants.map((username) => {
                    const isMemberAdmin = groupAdmins.some(
                      (admin) =>
                        admin.toLowerCase() === username.toLowerCase()
                    );

                    const isMemberCreator =
                      groupCreator?.toLowerCase() === username.toLowerCase();

                    const isSelf =
                      username.toLowerCase() === currentUsername.toLowerCase();

                    const canRemove =
                      canManageMembers &&
                      !isMemberCreator &&
                      (!isMemberAdmin || canManageAdmins) &&
                      !isSelf;

                    return (
                      <div
                        key={username}
                        className="flex items-center gap-3 rounded-xl p-3"
                        style={{ backgroundColor: "var(--bg-secondary)" }}
                      >
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-pink-500 to-rose-600 font-bold text-white">
                          {username.charAt(0).toUpperCase()}
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold">
                            @{username}
                            {isSelf && (
                              <span
                                className="ml-2 text-xs font-normal"
                                style={{ color: "var(--text-secondary)" }}
                              >
                                You
                              </span>
                            )}
                          </p>

                          {(isMemberCreator || isMemberAdmin) && (
                            <p className="mt-0.5 text-xs text-pink-500">
                              {isMemberCreator ? "Group creator" : "Admin"}
                            </p>
                          )}
                        </div>

                        {isMemberAdmin && (
                          <span className="rounded-full bg-pink-500/10 px-2 py-1 text-xs font-semibold text-pink-500">
                            Admin
                          </span>
                        )}

                        {canManageAdmins &&
                          isMemberAdmin &&
                          !isMemberCreator && (
                            <button
                              type="button"
                              onClick={() => handleDemoteAdmin(username)}
                              className="rounded-lg px-2 py-1 text-xs font-medium text-amber-500 transition hover:bg-amber-500/10"
                            >
                              Demote
                            </button>
                          )}

                        {canManageAdmins &&
                          !isMemberAdmin &&
                          !isMemberCreator && (
                            <button
                              type="button"
                              onClick={() => handlePromoteAdmin(username)}
                              className="rounded-lg px-2 py-1 text-xs font-medium text-pink-500 transition hover:bg-pink-500/10"
                            >
                              Make admin
                            </button>
                          )}

                        {canRemove && (
                          <button
                            type="button"
                            onClick={() => handleRemoveMember(username)}
                            className="rounded-lg px-2 py-1 text-xs font-medium text-red-500 transition hover:bg-red-500/10"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Add Members */}
              {canManageMembers && (
                <div className="mt-5">
                  {!showAddMembers ? (
                    <button
                      type="button"
                      onClick={() => setShowAddMembers(true)}
                      className="w-full rounded-xl border border-pink-500/40 px-4 py-3 text-sm font-semibold text-pink-500 transition hover:bg-pink-500/10"
                    >
                      + Add Members
                    </button>
                  ) : (
                    <div
                      className="rounded-xl border p-4"
                      style={{ borderColor: "var(--border)" }}
                    >
                      <div className="mb-3 flex items-center justify-between">
                        <h4 className="font-semibold">Add Members</h4>

                        <button
                          type="button"
                          onClick={() => {
                            setShowAddMembers(false);
                            setSelectedNewMembers([]);
                            setMemberSearch("");
                          }}
                          className="text-sm"
                          style={{ color: "var(--text-secondary)" }}
                        >
                          Cancel
                        </button>
                      </div>

                      <input
                        type="text"
                        value={memberSearch}
                        onChange={(event) => setMemberSearch(event.target.value)}
                        placeholder="Search usernames..."
                        className="mb-3 w-full rounded-xl border px-3 py-2.5 text-sm outline-none focus:border-pink-500"
                        style={{
                          backgroundColor: "var(--bg-secondary)",
                          borderColor: "var(--border)",
                          color: "var(--text-primary)",
                        }}
                      />

                      <div className="max-h-40 space-y-1 overflow-y-auto">
                        {availableToAdd.length > 0 ? (
                          availableToAdd.map((username) => {
                            const selected = selectedNewMembers.some(
                              (member) =>
                                member.toLowerCase() === username.toLowerCase()
                            );

                            return (
                              <button
                                key={username}
                                type="button"
                                onClick={() => toggleNewMember(username)}
                                className="flex w-full items-center gap-3 rounded-lg p-2 text-left transition hover:bg-pink-500/10"
                              >
                                <span
                                  className="flex h-5 w-5 items-center justify-center rounded border text-xs"
                                  style={{
                                    borderColor: selected
                                      ? "#db2777"
                                      : "var(--border)",
                                    backgroundColor: selected
                                      ? "#db2777"
                                      : "transparent",
                                    color: "#fff",
                                  }}
                                >
                                  {selected ? "✓" : ""}
                                </span>

                                <span className="text-sm">@{username}</span>
                              </button>
                            );
                          })
                        ) : (
                          <p
                            className="p-3 text-center text-sm"
                            style={{ color: "var(--text-secondary)" }}
                          >
                            No available users found.
                          </p>
                        )}
                      </div>

                      <p
                        className="mt-2 text-xs"
                        style={{ color: "var(--text-secondary)" }}
                      >
                        {selectedNewMembers.length} selected
                      </p>

                      <button
                        type="button"
                        onClick={handleAddMembers}
                        disabled={selectedNewMembers.length === 0}
                        className="mt-3 w-full rounded-xl bg-pink-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-pink-500 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        Add Selected Members
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Leave Group */}
              <button
                type="button"
                onClick={handleLeaveGroup}
                className="mt-5 w-full rounded-xl border border-red-500/30 px-4 py-3 text-sm font-semibold text-red-500 transition hover:bg-red-500/10"
              >
                Leave Group
              </button>

              <button
                type="button"
                onClick={() => setShowGroupInfo(false)}
                className="mt-3 w-full rounded-xl bg-pink-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-pink-500"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Messages */}
      <div
        ref={messagesContainerRef}
        className="flex-1 space-y-4 overflow-y-auto p-4"
        onClick={() => setOpenMenuId(null)}
      >
        {messages.length === 0 ? (
          <div
            className="flex h-full items-center justify-center text-center text-sm"
            style={{ color: "var(--text-secondary)" }}
          >
            {isGroup
              ? `Start the conversation in ${groupName}.`
              : `Start your conversation with ${otherUsername}.`}
          </div>
        ) : (
          messages.map((message) => {
            const isOwnMessage =
              message.senderUsername.toLowerCase() ===
              currentUsername.toLowerCase();

            const isEditing = editingMessageId === message.id;

            return (
              <div
                key={message.id}
                className={`flex ${
                  isOwnMessage ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className="relative max-w-[80%] rounded-2xl px-4 py-3"
                  style={{
                    backgroundColor: isOwnMessage
                      ? "#db2777"
                      : "var(--bg-card)",
                    color: isOwnMessage
                      ? "#ffffff"
                      : "var(--text-primary)",
                    border: isOwnMessage
                      ? "1px solid transparent"
                      : "1px solid var(--border)",
                    borderBottomRightRadius: isOwnMessage ? "4px" : undefined,
                    borderBottomLeftRadius: isOwnMessage ? undefined : "4px",
                  }}
                >
                  {isGroup && !isOwnMessage && (
                    <p className="mb-1 text-xs font-semibold text-pink-500">
                      @{message.senderUsername}
                    </p>
                  )}

                  {!isEditing && (
                    <div className="mb-1 flex items-center justify-end">
                      <button
                        type="button"
                        onClick={(event) =>
                          handleToggleMessageMenu(event, message.id)
                        }
                        className="rounded-md px-2 text-lg leading-none text-white/70 transition hover:bg-white/10 hover:text-white"
                        aria-label="Message options"
                        aria-expanded={openMenuId === message.id}
                        aria-haspopup="menu"
                      >
                        ⋯
                      </button>
                    </div>
                  )}

                  {message.imageMediaId &&
                    (imageUrls[message.id] ? (
                      <img
                        src={imageUrls[message.id]}
                        alt="Shared image"
                        className="mb-2 max-h-72 max-w-full rounded-xl object-contain"
                      />
                    ) : (
                      <p className="mb-2 text-xs opacity-70">
                        Image unavailable
                      </p>
                    ))}

                  {isEditing ? (
                    <div
                      onClick={(event) => event.stopPropagation()}
                      className="min-w-56 space-y-2"
                    >
                      <textarea
                        value={editText}
                        onChange={(event) => setEditText(event.target.value)}
                        autoFocus
                        rows={3}
                        placeholder="Edit your message..."
                        className="w-full resize-y rounded-lg border p-3 text-sm outline-none focus:border-pink-500"
                        style={{
                          backgroundColor: "var(--bg-secondary)",
                          borderColor: "var(--border)",
                          color: "var(--text-primary)",
                        }}
                      />

                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={cancelEditing}
                          className="rounded-lg px-3 py-2 text-xs transition hover:bg-white/10"
                        >
                          Cancel
                        </button>

                        <button
                          type="button"
                          onClick={() => saveEditedMessage(message)}
                          disabled={
                            !editText.trim() && !message.imageMediaId
                          }
                          className="rounded-lg bg-white px-3 py-2 text-xs font-semibold text-pink-700 transition hover:bg-slate-100 disabled:opacity-40"
                        >
                          Save
                        </button>
                      </div>
                    </div>
                  ) : (
                    message.text && (
                      <p className="whitespace-pre-wrap break-words text-sm">
                        {message.text}
                      </p>
                    )
                  )}

                  <p className="mt-1 text-right text-[10px] text-white/60">
                    {message.isEdited && !isEditing && (
                      <span className="mr-1 italic">Edited ·</span>
                    )}
                    {new Date(message.createdAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>

                  {openMenuId === message.id && (
                    <div
                      role="menu"
                      onClick={(event) => event.stopPropagation()}
                      className={`absolute z-20 w-48 overflow-hidden rounded-xl border py-1 shadow-xl transition-all duration-150 ${
                        isOwnMessage ? "right-2" : "left-2"
                      } ${
                        menuPlacement === "above"
                          ? "bottom-9 origin-bottom"
                          : "top-9 origin-top"
                      }`}
                      style={{
                        backgroundColor: "var(--bg-card)",
                        borderColor: "var(--border)",
                        animation: "chatMenuEnter 150ms ease-out",
                      }}
                    >
                      {isOwnMessage && (
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => startEditing(message)}
                          className="w-full px-4 py-3 text-left text-sm transition hover:bg-pink-500/10"
                        >
                          Edit message
                        </button>
                      )}

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          onDeleteMessageForMe(message.id);
                          setOpenMenuId(null);
                        }}
                        className="w-full px-4 py-3 text-left text-sm transition hover:bg-pink-500/10"
                      >
                        Delete for me
                      </button>

                      {isOwnMessage && (
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            if (
                              window.confirm(
                                "Unsend this message for everyone?"
                              )
                            ) {
                              onDeleteMessageForEveryone(message.id);
                            }

                            setOpenMenuId(null);
                          }}
                          className="w-full px-4 py-3 text-left text-sm text-red-500 transition hover:bg-red-500/10"
                        >
                          Delete for everyone
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}

        <div ref={bottomRef} />
      </div>

      {/* Image Preview and Caption */}
      {selectedImage && previewUrl && (
        <div
          className="border-t p-4"
          style={{
            backgroundColor: "var(--bg-card)",
            borderColor: "var(--border)",
          }}
        >
          <div className="mb-3 flex items-center justify-between">
            <p className="text-sm font-semibold">Send image</p>

            <button
              type="button"
              onClick={handleCancelImage}
              disabled={sendingImage}
              className="rounded-lg px-3 py-1 text-sm transition hover:bg-pink-500/10"
              style={{ color: "var(--text-secondary)" }}
            >
              Cancel ✕
            </button>
          </div>

          <img
            src={previewUrl}
            alt="Image preview"
            className="mb-3 max-h-48 max-w-full rounded-xl object-contain"
          />

          <input
            type="text"
            value={imageCaption}
            onChange={(event) => setImageCaption(event.target.value)}
            placeholder="Write a caption..."
            disabled={sendingImage}
            className="w-full rounded-xl border px-4 py-3 text-sm outline-none placeholder:text-slate-500 focus:border-pink-500"
            style={{
              backgroundColor: "var(--bg-secondary)",
              borderColor: "var(--border)",
              color: "var(--text-primary)",
            }}
          />

          <button
            type="button"
            onClick={() => void handleSendImage()}
            disabled={sendingImage}
            className="mt-3 w-full rounded-xl bg-pink-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-pink-500 disabled:opacity-50"
          >
            {sendingImage ? "Sending..." : "Send Image"}
          </button>
        </div>
      )}

      {/* Message Composer */}
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 border-t p-4"
        style={{ borderColor: "var(--border)" }}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleImageChange}
        />

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={sendingImage || !!selectedImage}
          aria-label="Attach image"
          title="Attach image"
          className="rounded-xl border px-3 py-3 text-lg transition hover:border-pink-500 hover:bg-pink-500/10 disabled:opacity-50"
          style={{
            backgroundColor: "var(--bg-card)",
            borderColor: "var(--border)",
            color: "var(--text-primary)",
          }}
        >
          📷
        </button>

        <input
          value={messageText}
          onChange={(event) => setMessageText(event.target.value)}
          placeholder={isGroup ? `Message ${groupName}...` : "Write a message..."}
          disabled={!!selectedImage || sendingImage}
          className="min-w-0 flex-1 rounded-xl border px-4 py-3 text-sm outline-none placeholder:text-slate-500 focus:border-pink-500 disabled:opacity-50"
          style={{
            backgroundColor: "var(--bg-card)",
            borderColor: "var(--border)",
            color: "var(--text-primary)",
          }}
        />

        <button
          type="submit"
          disabled={!messageText.trim() || sendingImage || !!selectedImage}
          className="rounded-xl bg-pink-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-pink-500 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Send
        </button>
      </form>

      <style>
        {`
          @keyframes chatMenuEnter {
            from {
              opacity: 0;
              transform: translateY(5px) scale(0.97);
            }
            to {
              opacity: 1;
              transform: translateY(0) scale(1);
            }
          }

          @media (prefers-reduced-motion: reduce) {
            @keyframes chatMenuEnter {
              from, to {
                opacity: 1;
                transform: none;
              }
            }
          }
        `}
      </style>
    </section>
  );
}

export default ChatWindow;

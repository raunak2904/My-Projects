
import { useEffect, useMemo, useState } from "react";
import ChatList from "../components/ChatList";
import ChatWindow from "../components/ChatWindow";
import MessagesSkeleton from "../components/MessagesSkeleton";

import {
  getConversations,
  getMessages,
  getUnreadMessageCount,
  markConversationAsRead,
  sendMessage,
  sendGroupMessage,
  createGroupConversation,
  editMessage,
  deleteMessageForMe,
  deleteMessageForEveryone,
  deleteConversationForMe,
  restoreConversationForMe,
} from "../services/messageService";

import { hasBlockingRelationship } from "../services/blockedUserService";

import {
  saveMediaFile,
  deleteMediaFile,
} from "../services/mediaStorage";

import { getRegisteredUsers } from "../services/authService";
import type { UserProfile } from "../services/authService";
import type { Conversation, Message } from "../types/message";

function getCurrentUsername(): string {
  try {
    const savedUser = sessionStorage.getItem("kizunaUser");

    if (!savedUser) return "";

    try {
      const user = JSON.parse(savedUser);
      const username =
        typeof user === "string" ? user : user?.username || "";

      return typeof username === "string"
        ? username.trim().toLowerCase()
        : "";
    } catch {
      return savedUser.trim().toLowerCase();
    }
  } catch {
    return "";
  }
}

function Messages() {
  const currentUsername = getCurrentUsername();

  const [conversations, setConversations] =
    useState<Conversation[]>([]);

  const [users, setUsers] = useState<UserProfile[]>([]);

  const [selectedConversation, setSelectedConversation] =
    useState<Conversation | null>(null);

  const [messages, setMessages] = useState<Message[]>([]);

  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  const [showCompose, setShowCompose] = useState(false);
  const [showCreateGroup, setShowCreateGroup] = useState(false);

  const [groupName, setGroupName] = useState("");
  const [groupDescription, setGroupDescription] = useState("");
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  const [memberSearch, setMemberSearch] = useState("");

  const [blockVersion, setBlockVersion] = useState(0);

  useEffect(() => {
    setConversations(getConversations());
    setUsers(getRegisteredUsers());

    const loadingTimer = window.setTimeout(() => {
      setIsLoading(false);
    }, 450);

    return () => window.clearTimeout(loadingTimer);
  }, []);

  const userConversations = useMemo(
    () =>
      conversations.filter(
        (conversation) =>
          conversation.participants.some(
            (participant) =>
              participant.toLowerCase() === currentUsername
          ) &&
          !conversation.hiddenFor?.some(
            (user) => user.toLowerCase() === currentUsername
          )
      ),
    [conversations, currentUsername]
  );

  const unreadCounts = useMemo(() => {
    const counts: Record<string, number> = {};

    userConversations.forEach((conversation) => {
      counts[conversation.id] = getUnreadMessageCount(
        conversation.id,
        currentUsername
      );
    });

    return counts;
  }, [userConversations, currentUsername, messages]);

  useEffect(() => {
    if (selectedConversation) {
      markConversationAsRead(
        selectedConversation.id,
        currentUsername
      );

      setMessages(
        getMessages(selectedConversation.id, currentUsername)
      );

      setConversations(getConversations());
    } else {
      setMessages([]);
    }
  }, [selectedConversation, currentUsername]);

  useEffect(() => {
    const refreshAfterBlockChange = () => {
      setBlockVersion((previous) => previous + 1);
      setConversations(getConversations());

      if (selectedConversation) {
        setMessages(
          getMessages(selectedConversation.id, currentUsername)
        );
      }
    };

    window.addEventListener(
      "kizunaBlockedUsersUpdated",
      refreshAfterBlockChange
    );

    window.addEventListener("storage", refreshAfterBlockChange);

    return () => {
      window.removeEventListener(
        "kizunaBlockedUsersUpdated",
        refreshAfterBlockChange
      );

      window.removeEventListener("storage", refreshAfterBlockChange);
    };
  }, [selectedConversation, currentUsername]);

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return [];

    return users.filter((user) => {
      const isNotCurrentUser =
        user.username.toLowerCase() !== currentUsername;

      const isNotBlocked =
        !hasBlockingRelationship(currentUsername, user.username);

      const matchesSearch =
        user.username.toLowerCase().includes(query) ||
        user.fullName.toLowerCase().includes(query);

      return isNotCurrentUser && isNotBlocked && matchesSearch;
    });
  }, [users, search, currentUsername, blockVersion]);

  const filteredGroupUsers = useMemo(() => {
    const query = memberSearch.trim().toLowerCase();

    return users.filter((user) => {
      const isNotCurrentUser =
        user.username.toLowerCase() !== currentUsername;

      const isNotBlocked =
        !hasBlockingRelationship(currentUsername, user.username);

      const matchesSearch =
        !query ||
        user.username.toLowerCase().includes(query) ||
        user.fullName.toLowerCase().includes(query);

      return isNotCurrentUser && isNotBlocked && matchesSearch;
    });
  }, [users, memberSearch, currentUsername, blockVersion]);

  const handleSelectUser = (user: UserProfile) => {
    if (
      hasBlockingRelationship(currentUsername, user.username)
    ) {
      window.alert(
        "You cannot start a personal conversation with this user while a blocking relationship exists."
      );
      return;
    }

    const existingConversation = conversations.find(
      (conversation) =>
        (conversation.type === "personal" ||
          conversation.type === undefined) &&
        conversation.participants.length === 2 &&
        conversation.participants.some(
          (participant) =>
            participant.toLowerCase() === currentUsername
        ) &&
        conversation.participants.some(
          (participant) =>
            participant.toLowerCase() === user.username.toLowerCase()
        )
    );

    if (existingConversation) {
      restoreConversationForMe(
        existingConversation.id,
        currentUsername
      );

      const restoredConversation = {
        ...existingConversation,
        hiddenFor: (existingConversation.hiddenFor || []).filter(
          (username) =>
            username.toLowerCase() !== currentUsername
        ),
      };

      setConversations(getConversations());
      setSelectedConversation(restoredConversation);
    } else {
      const newConversation: Conversation = {
        id: crypto.randomUUID(),
        participants: [currentUsername, user.username],
        type: "personal",
        lastMessage: "",
        lastMessageAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
      };

      setSelectedConversation(newConversation);
    }

    setSearch("");
    setShowCompose(false);
  };

  const toggleGroupMember = (username: string) => {
    setSelectedMembers((previous) =>
      previous.some(
        (member) =>
          member.toLowerCase() === username.toLowerCase()
      )
        ? previous.filter(
            (member) =>
              member.toLowerCase() !== username.toLowerCase()
          )
        : [...previous, username]
    );
  };

  const resetGroupForm = () => {
    setGroupName("");
    setGroupDescription("");
    setSelectedMembers([]);
    setMemberSearch("");
    setShowCreateGroup(false);
  };

  const handleCreateGroup = () => {
    if (!groupName.trim()) {
      window.alert("Please enter a group name.");
      return;
    }

    if (selectedMembers.length === 0) {
      window.alert("Please select at least one group member.");
      return;
    }

    try {
      const newGroup = createGroupConversation(
        groupName,
        currentUsername,
        selectedMembers,
        undefined,
        groupDescription
      );

      setConversations(getConversations());
      setSelectedConversation(newGroup);

      resetGroupForm();
      setShowCompose(false);
    } catch (error) {
      console.error("Unable to create group:", error);

      window.alert(
        error instanceof Error
          ? error.message
          : "Unable to create the group."
      );
    }
  };

  const getOtherUsername = () => {
    if (!selectedConversation) return "";

    return (
      selectedConversation.participants.find(
        (username) =>
          username.toLowerCase() !== currentUsername
      ) || ""
    );
  };

  const handleGroupUpdated = (updatedConversation: Conversation) => {
    setConversations(getConversations());
    setSelectedConversation(updatedConversation);
  };

  const handleLeaveGroup = () => {
    setSelectedConversation(null);
    setMessages([]);
    setConversations(getConversations());
  };

  const handleSendMessage = (text: string) => {
    if (!selectedConversation || !currentUsername) return;

    try {
      const newMessage =
        selectedConversation.type === "group"
          ? sendGroupMessage(
              selectedConversation.id,
              currentUsername,
              text
            )
          : sendMessage(
              selectedConversation.id,
              currentUsername,
              getOtherUsername(),
              text
            );

      setMessages((previous) => [...previous, newMessage]);
      setConversations(getConversations());
    } catch (error) {
      console.error("Unable to send message:", error);
      window.alert("Unable to send your message. Please try again.");
    }
  };

  const handleSendImage = async (
    file: File,
    caption: string
  ): Promise<void> => {
    if (!selectedConversation || !currentUsername) return;

    if (!file.type.startsWith("image/")) {
      window.alert("Please select a valid image.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      window.alert("Images must be 10 MB or smaller.");
      return;
    }

    if (
      selectedConversation.type !== "group" &&
      !getOtherUsername()
    ) {
      return;
    }

    const mediaId = crypto.randomUUID();

    try {
      await saveMediaFile(mediaId, file);

      const newMessage =
        selectedConversation.type === "group"
          ? sendGroupMessage(
              selectedConversation.id,
              currentUsername,
              caption,
              mediaId
            )
          : sendMessage(
              selectedConversation.id,
              currentUsername,
              getOtherUsername(),
              caption,
              mediaId
            );

      setMessages((previous) => [...previous, newMessage]);
      setConversations(getConversations());
    } catch (error) {
      await deleteMediaFile(mediaId).catch(() => undefined);

      console.error("Unable to send image:", error);
      window.alert("Unable to send this image. Please try again.");
    }
  };

  const handleEditMessage = (
    messageId: string,
    newText: string
  ) => {
    const updated = editMessage(
      messageId,
      currentUsername,
      newText
    );

    if (!updated) {
      window.alert("Unable to edit this message.");
      return;
    }

    if (selectedConversation) {
      setMessages(
        getMessages(selectedConversation.id, currentUsername)
      );

      setConversations(getConversations());
    }
  };

  const handleDeleteMessageForMe = (messageId: string) => {
    deleteMessageForMe(messageId, currentUsername);

    if (selectedConversation) {
      setMessages(
        getMessages(selectedConversation.id, currentUsername)
      );
    }
  };

  const handleDeleteMessageForEveryone = (messageId: string) => {
    if (!selectedConversation) return;

    const deleted = deleteMessageForEveryone(
      messageId,
      currentUsername
    );

    if (deleted) {
      setMessages(
        getMessages(selectedConversation.id, currentUsername)
      );

      setConversations(getConversations());
    }
  };

  const handleDeleteConversation = (conversationId: string) => {
    deleteConversationForMe(conversationId, currentUsername);

    setConversations(getConversations());

    if (selectedConversation?.id === conversationId) {
      setSelectedConversation(null);
      setMessages([]);
    }
  };

  const closeCompose = () => {
    setShowCompose(false);
    setSearch("");
  };

  if (!currentUsername) {
    return (
      <main
        className="kizuna-messages-page mx-auto min-h-screen max-w-7xl px-4 py-10"
        style={{
          backgroundColor: "var(--bg-primary)",
          color: "var(--text-primary)",
        }}
      >
        <h1 className="text-3xl font-bold">Messages</h1>

        <div
          className="mt-6 rounded-2xl border p-8 text-center"
          style={{
            backgroundColor: "var(--bg-card)",
            borderColor: "var(--border)",
            color: "var(--text-secondary)",
          }}
        >
          Please log in to access your messages.
        </div>
      </main>
    );
  }

  return (
    <main
      className="kizuna-messages-page mx-auto min-h-screen w-full max-w-7xl px-4 py-6 md:px-6 md:py-8"
      style={{
        backgroundColor: "var(--bg-primary)",
        color: "var(--text-primary)",
      }}
    >
      <style>{`
        .kizuna-messages-page {
          --messages-purple: #873cff;
          --messages-purple-bright: #963fff;
          --messages-purple-soft: rgba(135, 60, 255, 0.13);
          --messages-purple-border: rgba(135, 60, 255, 0.28);
        }

        .kizuna-messages-page button:focus-visible,
        .kizuna-messages-page input:focus-visible,
        .kizuna-messages-page textarea:focus-visible {
          outline: 2px solid var(--messages-purple-bright);
          outline-offset: 2px;
        }

        .kizuna-messages-shell {
          height: 690px;
          min-height: 520px;
          background: var(--bg-primary);
          border: 1px solid var(--border);
          border-radius: 22px;
          overflow: hidden;
        }

        .kizuna-messages-inbox {
          width: 100%;
          max-width: 850px;
          margin: 0 auto;
          height: 100%;
        }

        .messages-compose-overlay {
          background: rgba(0, 0, 0, 0.68);
          backdrop-filter: blur(9px);
        }

        .messages-compose-panel {
          width: min(100%, 510px);
          max-height: min(680px, 88dvh);
          overflow-y: auto;
          background: var(--bg-card);
          border: 1px solid var(--border);
          border-radius: 24px;
          box-shadow: 0 24px 80px rgba(0, 0, 0, 0.4);
        }

        .messages-compose-input,
        .messages-group-input {
          width: 100%;
          border: 1px solid var(--border);
          border-radius: 13px;
          background: var(--bg-secondary);
          color: var(--text-primary);
          outline: none;
          transition: border-color 160ms ease, box-shadow 160ms ease;
        }

        .messages-compose-input {
          min-height: 48px;
          padding: 0 15px;
        }

        .messages-group-input {
          padding: 12px 14px;
        }

        .messages-compose-input:focus,
        .messages-group-input:focus {
          border-color: var(--messages-purple);
          box-shadow: 0 0 0 3px var(--messages-purple-soft);
        }

        .messages-compose-user {
          display: flex;
          width: 100%;
          align-items: center;
          gap: 12px;
          padding: 11px;
          border-radius: 13px;
          text-align: left;
          transition: background 150ms ease;
        }

        .messages-compose-user:hover {
          background: var(--messages-purple-soft);
        }

        .messages-compose-avatar {
          display: flex;
          width: 43px;
          height: 43px;
          flex-shrink: 0;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          border-radius: 50%;
          background: linear-gradient(135deg, #7134ed, #963cff);
          color: white;
          font-weight: 700;
        }

        .messages-compose-avatar img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .messages-primary-button {
          min-height: 43px;
          padding: 0 17px;
          border-radius: 12px;
          background: linear-gradient(135deg, #7134ed, #963cff);
          color: white;
          font-size: 13px;
          font-weight: 700;
          transition: filter 150ms ease, transform 150ms ease;
        }

        .messages-primary-button:hover:not(:disabled) {
          filter: brightness(1.12);
          transform: translateY(-1px);
        }

        .messages-primary-button:disabled {
          cursor: not-allowed;
          opacity: 0.45;
        }

        .messages-secondary-button {
          min-height: 43px;
          padding: 0 16px;
          border: 1px solid var(--border);
          border-radius: 12px;
          color: var(--text-secondary);
          font-size: 13px;
          font-weight: 650;
        }

        .messages-modal-overlay {
          background: rgba(0, 0, 0, 0.68);
          backdrop-filter: blur(9px);
        }

        .messages-group-modal {
          background: var(--bg-card);
          border: 1px solid var(--border);
          color: var(--text-primary);
        }

        .messages-user-result {
          transition: background 150ms ease;
        }

        .messages-user-result:hover {
          background: var(--messages-purple-soft);
        }

        .messages-user-avatar {
          background: linear-gradient(135deg, #7134ed, #963cff);
          color: white;
        }

        .messages-selected-member {
          background: var(--messages-purple-soft);
          color: #b58aff;
        }

        @media (max-width: 767px) {
          .kizuna-messages-page {
            min-height: 0;
            padding: 10px 14px calc(94px + env(safe-area-inset-bottom));
            overflow: visible;
          }

          .kizuna-messages-shell {
            height: calc(100dvh - 165px);
            min-height: 430px;
            max-height: 850px;
            border: 0;
            border-radius: 0;
            overflow: hidden;
          }

          .kizuna-messages-inbox {
            max-width: none;
          }

          .messages-compose-overlay,
          .messages-modal-overlay {
            align-items: flex-end;
            padding: 0;
          }

          .messages-compose-panel {
            width: 100%;
            max-width: none;
            max-height: 88dvh;
            padding-bottom: calc(18px + env(safe-area-inset-bottom));
            border-radius: 25px 25px 0 0;
            border-bottom: 0;
            animation: messagesSheetEnter 220ms ease-out both;
          }

          .messages-group-modal {
            width: 100%;
            max-width: none;
            max-height: 88dvh;
            padding: 22px 18px calc(22px + env(safe-area-inset-bottom));
            border-radius: 25px 25px 0 0;
            border-bottom: 0;
            animation: messagesSheetEnter 220ms ease-out both;
          }

          .messages-modal-actions {
            position: sticky;
            bottom: 0;
            padding-top: 12px;
            background: var(--bg-card);
          }

          .messages-modal-actions button {
            min-height: 44px;
          }
        }

        @keyframes messagesSheetEnter {
          from {
            opacity: 0.7;
            transform: translateY(22px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .messages-compose-panel,
          .messages-group-modal {
            animation: none !important;
          }

          .kizuna-messages-page * {
            transition: none !important;
          }
        }
      `}</style>

      <div
        className={`kizuna-messages-shell ${
          selectedConversation ? "" : "messages-content-enter"
        }`}
      >
        {selectedConversation ? (
          <div className="h-full">
            <ChatWindow
              messages={messages}
              currentUsername={currentUsername}
              otherUsername={
                selectedConversation.type === "group"
                  ? selectedConversation.groupName || "Group Chat"
                  : getOtherUsername() || "Unknown User"
              }
              conversation={selectedConversation}
              availableUsernames={users.map((user) => user.username)}
              onGroupUpdated={handleGroupUpdated}
              onLeaveGroup={handleLeaveGroup}
              onSendMessage={handleSendMessage}
              onSendImage={handleSendImage}
              onEditMessage={handleEditMessage}
              onDeleteMessageForMe={handleDeleteMessageForMe}
              onDeleteMessageForEveryone={handleDeleteMessageForEveryone}
              onBack={() => setSelectedConversation(null)}
            />
          </div>
        ) : (
          <div className="kizuna-messages-inbox flex h-full min-h-0 flex-col">
            {isLoading ? (
              <div className="min-h-0 flex-1 overflow-y-auto">
                <MessagesSkeleton />
              </div>
            ) : (
              <ChatList
                conversations={userConversations}
                currentUsername={currentUsername}
                selectedConversationId={null}
                unreadCounts={unreadCounts}
                onSelectConversation={setSelectedConversation}
                onDeleteConversation={handleDeleteConversation}
                onCompose={() => setShowCompose(true)}
              />
            )}
          </div>
        )}
      </div>

      {showCompose && (
        <div
          className="messages-compose-overlay fixed inset-0 z-50 flex items-center justify-center p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              closeCompose();
            }
          }}
        >
          <div
            className="messages-compose-panel p-5 md:p-6"
            role="dialog"
            aria-modal="true"
            aria-labelledby="messages-compose-title"
          >
            <div className="mb-5 flex items-center justify-between gap-3">
              <div>
                <h2
                  id="messages-compose-title"
                  className="text-xl font-bold"
                >
                  New Message
                </h2>
                <p
                  className="mt-1 text-sm"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Find someone to start a conversation.
                </p>
              </div>

              <button
                type="button"
                onClick={closeCompose}
                aria-label="Close new message"
                className="flex h-9 w-9 items-center justify-center rounded-full text-xl transition hover:bg-white/5"
                style={{ color: "var(--text-secondary)" }}
              >
                ×
              </button>
            </div>

            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by name or username..."
              className="messages-compose-input"
              autoFocus
            />

            <div className="mt-4 max-h-72 space-y-1 overflow-y-auto">
              {search.trim() ? (
                filteredUsers.length > 0 ? (
                  filteredUsers.map((user) => (
                    <button
                      key={user.username}
                      type="button"
                      onClick={() => handleSelectUser(user)}
                      className="messages-compose-user"
                    >
                      <div className="messages-compose-avatar">
                        {user.profileImage ? (
                          <img src={user.profileImage} alt="" />
                        ) : (
                          user.fullName.charAt(0).toUpperCase()
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">
                          {user.fullName}
                        </p>
                        <p
                          className="mt-0.5 truncate text-xs"
                          style={{ color: "var(--text-secondary)" }}
                        >
                          @{user.username}
                        </p>
                      </div>

                      <span
                        className="text-sm"
                        style={{ color: "#a879ff" }}
                      >
                        →
                      </span>
                    </button>
                  ))
                ) : (
                  <p
                    className="p-6 text-center text-sm"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    No users found.
                  </p>
                )
              ) : (
                <p
                  className="p-6 text-center text-sm"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Search for a person by their name or username.
                </p>
              )}
            </div>

            <div
              className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4"
              style={{ borderColor: "var(--border)" }}
            >
              <p
                className="text-xs"
                style={{ color: "var(--text-secondary)" }}
              >
                Want to chat with multiple people?
              </p>

              <button
                type="button"
                onClick={() => {
                  closeCompose();
                  setShowCreateGroup(true);
                }}
                className="messages-primary-button"
              >
                + Create Group
              </button>
            </div>
          </div>
        </div>
      )}

      {showCreateGroup && (
        <div
          className="messages-modal-overlay fixed inset-0 z-50 flex items-center justify-center p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              resetGroupForm();
            }
          }}
        >
          <div
            className="messages-group-modal max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl p-6 shadow-2xl"
            role="dialog"
            aria-modal="true"
            aria-labelledby="messages-group-title"
          >
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2
                  id="messages-group-title"
                  className="text-xl font-bold"
                >
                  Create a Group
                </h2>

                <p
                  className="mt-1 text-sm"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Bring people together on Kizuna.
                </p>
              </div>

              <button
                type="button"
                onClick={resetGroupForm}
                className="rounded-lg px-3 py-2 text-xl transition hover:bg-white/5"
                aria-label="Close group creation"
              >
                ×
              </button>
            </div>

            <label className="mb-2 block text-sm font-medium">
              Group Name
            </label>

            <input
              type="text"
              value={groupName}
              onChange={(event) => setGroupName(event.target.value)}
              placeholder="Enter a group name"
              maxLength={50}
              className="messages-group-input mb-5"
            />

            <label className="mb-2 block text-sm font-medium">
              Description
              <span
                className="ml-2 font-normal"
                style={{ color: "var(--text-secondary)" }}
              >
                (Optional)
              </span>
            </label>

            <textarea
              value={groupDescription}
              onChange={(event) =>
                setGroupDescription(event.target.value)
              }
              placeholder="What's this group about?"
              maxLength={200}
              rows={3}
              className="messages-group-input mb-5 resize-none"
            />

            <div className="mb-3 flex items-center justify-between">
              <label className="text-sm font-medium">
                Add Members
              </label>

              <span
                className="text-xs"
                style={{ color: "var(--text-secondary)" }}
              >
                {selectedMembers.length} selected
              </span>
            </div>

            <input
              type="search"
              value={memberSearch}
              onChange={(event) =>
                setMemberSearch(event.target.value)
              }
              placeholder="Search people..."
              className="messages-group-input mb-3"
            />

            <div
              className="max-h-56 space-y-1 overflow-y-auto rounded-xl border p-2"
              style={{ borderColor: "var(--border)" }}
            >
              {filteredGroupUsers.length > 0 ? (
                filteredGroupUsers.map((user) => {
                  const isSelected = selectedMembers.some(
                    (member) =>
                      member.toLowerCase() ===
                      user.username.toLowerCase()
                  );

                  return (
                    <button
                      key={user.username}
                      type="button"
                      onClick={() =>
                        toggleGroupMember(user.username)
                      }
                      className="messages-user-result flex w-full items-center gap-3 rounded-xl p-3 text-left"
                    >
                      {user.profileImage ? (
                        <img
                          src={user.profileImage}
                          alt={user.fullName}
                          className="h-10 w-10 rounded-full object-cover"
                        />
                      ) : (
                        <div className="messages-user-avatar flex h-10 w-10 items-center justify-center rounded-full font-semibold">
                          {user.fullName.charAt(0).toUpperCase()}
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">
                          {user.fullName}
                        </p>

                        <p
                          className="truncate text-xs"
                          style={{ color: "var(--text-secondary)" }}
                        >
                          @{user.username}
                        </p>
                      </div>

                      <span
                        className="flex h-5 w-5 items-center justify-center rounded-md border text-xs"
                        style={
                          isSelected
                            ? {
                                borderColor: "#873cff",
                                backgroundColor: "#873cff",
                                color: "#fff",
                              }
                            : { borderColor: "var(--border)" }
                        }
                      >
                        {isSelected ? "✓" : ""}
                      </span>
                    </button>
                  );
                })
              ) : (
                <p
                  className="p-5 text-center text-sm"
                  style={{ color: "var(--text-secondary)" }}
                >
                  No users found.
                </p>
              )}
            </div>

            {selectedMembers.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {selectedMembers.map((username) => (
                  <button
                    key={username}
                    type="button"
                    onClick={() => toggleGroupMember(username)}
                    className="messages-selected-member rounded-full px-3 py-1.5 text-xs font-medium"
                  >
                    @{username} ×
                  </button>
                ))}
              </div>
            )}

            <div className="messages-modal-actions mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={resetGroupForm}
                className="messages-secondary-button"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleCreateGroup}
                disabled={
                  !groupName.trim() || selectedMembers.length === 0
                }
                className="messages-primary-button"
              >
                Create Group
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default Messages;

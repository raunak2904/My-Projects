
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

  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [groupDescription, setGroupDescription] = useState("");
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  const [memberSearch, setMemberSearch] = useState("");

  // Forces both search lists to recalculate after block changes.
  const [blockVersion, setBlockVersion] = useState(0);

  useEffect(() => {
    const conversationsData = getConversations();
    const usersData = getRegisteredUsers();

    setConversations(conversationsData);
    setUsers(usersData);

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

  // Refresh conversations, visible messages and search results
  // whenever a block or unblock action happens.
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

    window.addEventListener(
      "storage",
      refreshAfterBlockChange
    );

    return () => {
      window.removeEventListener(
        "kizunaBlockedUsersUpdated",
        refreshAfterBlockChange
      );

      window.removeEventListener(
        "storage",
        refreshAfterBlockChange
      );
    };
  }, [selectedConversation, currentUsername]);

  // Personal message search excludes users involved in a block.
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

  // The same restriction applies when selecting members for a new group.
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
    // Extra protection against selecting a user from stale search results.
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
            participant.toLowerCase() ===
            user.username.toLowerCase()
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

  if (!currentUsername) {
    return (
      <main
        className="mx-auto min-h-screen max-w-7xl px-4 py-10"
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
      className="mx-auto min-h-screen max-w-7xl px-4 py-8 md:px-6"
      style={{
        backgroundColor: "var(--bg-primary)",
        color: "var(--text-primary)",
      }}
    >
      <style>
        {`
          @keyframes messagesContentEnter {
            from {
              opacity: 0;
              transform: translateY(6px);
            }
            to {
              opacity: 1;
              transform: translateY(0);
            }
          }

          .messages-content-enter {
            animation: messagesContentEnter 450ms
              cubic-bezier(0.22, 1, 0.36, 1) both;
          }

          @media (prefers-reduced-motion: reduce) {
            .messages-content-enter {
              animation: none;
            }
          }
        `}
      </style>

      <div className="mb-7">
        <span className="text-sm font-semibold uppercase tracking-[0.2em] text-pink-500">
          Stay Connected
        </span>

        <h1 className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">
          Messages
        </h1>

        <p
          className="mt-2 text-sm md:text-base"
          style={{ color: "var(--text-secondary)" }}
        >
          Connect and chat with people on Kizuna.
        </p>
      </div>

      <div
        className="h-[650px] overflow-hidden rounded-2xl border shadow-xl"
        style={{
          backgroundColor: "var(--bg-card)",
          borderColor: "var(--border)",
        }}
      >
        {!selectedConversation ? (
          <div className="mx-auto flex h-full max-w-2xl flex-col">
            <div
              className="border-b p-5"
              style={{ borderColor: "var(--border)" }}
            >
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-semibold">New Message</h2>

                <button
                  type="button"
                  onClick={() => setShowCreateGroup(true)}
                  className="rounded-xl bg-pink-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-pink-700"
                >
                  + Create Group
                </button>
              </div>

              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search people by name or username..."
                className="w-full rounded-xl border px-4 py-3 text-sm outline-none transition focus:border-pink-500"
                style={{
                  backgroundColor: "var(--bg-secondary)",
                  borderColor: "var(--border)",
                  color: "var(--text-primary)",
                }}
              />

              {search.trim() && (
                <div className="mt-3 max-h-52 space-y-1 overflow-y-auto">
                  {filteredUsers.length > 0 ? (
                    filteredUsers.map((user) => (
                      <button
                        key={user.username}
                        type="button"
                        onClick={() => handleSelectUser(user)}
                        className="flex w-full items-center gap-3 rounded-xl p-3 text-left transition hover:bg-pink-500/10"
                      >
                        {user.profileImage ? (
                          <img
                            src={user.profileImage}
                            alt={user.fullName}
                            className="h-10 w-10 rounded-full object-cover"
                          />
                        ) : (
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-pink-600 font-semibold text-white">
                            {user.fullName.charAt(0).toUpperCase()}
                          </div>
                        )}

                        <div>
                          <p className="text-sm font-medium">
                            {user.fullName}
                          </p>

                          <p
                            className="text-xs"
                            style={{ color: "var(--text-secondary)" }}
                          >
                            @{user.username}
                          </p>
                        </div>
                      </button>
                    ))
                  ) : (
                    <p
                      className="p-3 text-center text-sm"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      No users found.
                    </p>
                  )}
                </div>
              )}
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto">
              {isLoading ? (
                <MessagesSkeleton />
              ) : (
                <div className="messages-content-enter">
                  <ChatList
                    conversations={userConversations}
                    currentUsername={currentUsername}
                    selectedConversationId={null}
                    unreadCounts={unreadCounts}
                    onSelectConversation={setSelectedConversation}
                    onDeleteConversation={handleDeleteConversation}
                  />
                </div>
              )}
            </div>
          </div>
        ) : (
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
        )}
      </div>

      {/* Create Group Modal */}
      {showCreateGroup && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              resetGroupForm();
            }
          }}
        >
          <div
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border p-6 shadow-2xl"
            style={{
              backgroundColor: "var(--bg-card)",
              borderColor: "var(--border)",
              color: "var(--text-primary)",
            }}
          >
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold">Create a Group</h2>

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
                className="rounded-lg px-3 py-2 text-xl transition hover:bg-pink-500/10"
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
              className="mb-5 w-full rounded-xl border px-4 py-3 text-sm outline-none transition focus:border-pink-500"
              style={{
                backgroundColor: "var(--bg-secondary)",
                borderColor: "var(--border)",
                color: "var(--text-primary)",
              }}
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
              className="mb-5 w-full resize-none rounded-xl border px-4 py-3 text-sm outline-none transition focus:border-pink-500"
              style={{
                backgroundColor: "var(--bg-secondary)",
                borderColor: "var(--border)",
                color: "var(--text-primary)",
              }}
            />

            <div className="mb-3 flex items-center justify-between">
              <label className="text-sm font-medium">Add Members</label>

              <span
                className="text-xs"
                style={{ color: "var(--text-secondary)" }}
              >
                {selectedMembers.length} selected
              </span>
            </div>

            <input
              type="text"
              value={memberSearch}
              onChange={(event) =>
                setMemberSearch(event.target.value)
              }
              placeholder="Search people..."
              className="mb-3 w-full rounded-xl border px-4 py-3 text-sm outline-none transition focus:border-pink-500"
              style={{
                backgroundColor: "var(--bg-secondary)",
                borderColor: "var(--border)",
                color: "var(--text-primary)",
              }}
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
                      className="flex w-full items-center gap-3 rounded-xl p-3 text-left transition hover:bg-pink-500/10"
                    >
                      {user.profileImage ? (
                        <img
                          src={user.profileImage}
                          alt={user.fullName}
                          className="h-10 w-10 rounded-full object-cover"
                        />
                      ) : (
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-pink-600 font-semibold text-white">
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
                        className={`flex h-5 w-5 items-center justify-center rounded-md border text-xs ${
                          isSelected
                            ? "border-pink-600 bg-pink-600 text-white"
                            : ""
                        }`}
                        style={
                          isSelected
                            ? undefined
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
                    className="rounded-full bg-pink-500/10 px-3 py-1.5 text-xs font-medium text-pink-500 transition hover:bg-pink-500/20"
                  >
                    @{username} ×
                  </button>
                ))}
              </div>
            )}

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={resetGroupForm}
                className="rounded-xl border px-4 py-2.5 text-sm font-semibold transition hover:bg-pink-500/10"
                style={{ borderColor: "var(--border)" }}
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleCreateGroup}
                disabled={
                  !groupName.trim() || selectedMembers.length === 0
                }
                className="rounded-xl bg-pink-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-pink-700 disabled:cursor-not-allowed disabled:opacity-50"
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

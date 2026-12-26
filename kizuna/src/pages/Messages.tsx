
import { useEffect, useMemo, useState } from "react";
import ChatList from "../components/ChatList";
import ChatWindow from "../components/ChatWindow";
import {
  getConversations,
  getMessages,
  getUnreadMessageCount,
  markConversationAsRead,
  sendMessage,
  editMessage,
  deleteMessageForMe,
  deleteMessageForEveryone,
  deleteConversationForMe,
  restoreConversationForMe,
} from "../services/messageService";
import {
  saveMediaFile,
  deleteMediaFile,
} from "../services/mediaStorage";
import { getRegisteredUsers } from "../services/authService";
import type { UserProfile } from "../services/authService";
import type { Conversation, Message } from "../types/message";

function getCurrentUsername(): string {
  try {
    const savedUser =
      localStorage.getItem("kizunaUser") ||
      sessionStorage.getItem("kizunaUser");

    if (!savedUser) return "";

    try {
      const user = JSON.parse(savedUser);
      return typeof user === "string"
        ? user
        : user?.username || "";
    } catch {
      return savedUser;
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

  useEffect(() => {
    setConversations(getConversations());
    setUsers(getRegisteredUsers());
  }, []);

  const userConversations = useMemo(
    () =>
      conversations.filter(
        (conversation) =>
          conversation.participants.some(
            (participant) =>
              participant.toLowerCase() ===
              currentUsername.toLowerCase()
          ) &&
          !conversation.hiddenFor?.some(
            (user) =>
              user.toLowerCase() === currentUsername.toLowerCase()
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

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return [];

    return users.filter((user) => {
      const isNotCurrentUser =
        user.username.toLowerCase() !==
        currentUsername.toLowerCase();

      const matchesSearch =
        user.username.toLowerCase().includes(query) ||
        user.fullName.toLowerCase().includes(query);

      return isNotCurrentUser && matchesSearch;
    });
  }, [users, search, currentUsername]);

  const handleSelectUser = (user: UserProfile) => {
    const existingConversation = conversations.find(
      (conversation) =>
        conversation.participants.some(
          (participant) =>
            participant.toLowerCase() ===
            currentUsername.toLowerCase()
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
            username.toLowerCase() !== currentUsername.toLowerCase()
        ),
      };

      setConversations(getConversations());
      setSelectedConversation(restoredConversation);
    } else {
      const newConversation: Conversation = {
        id: crypto.randomUUID(),
        participants: [currentUsername, user.username],
        lastMessage: "",
        lastMessageAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
      };

      setSelectedConversation(newConversation);
    }

    setSearch("");
  };

  const getOtherUsername = () => {
    if (!selectedConversation) return "";

    return (
      selectedConversation.participants.find(
        (username) =>
          username.toLowerCase() !== currentUsername.toLowerCase()
      ) || ""
    );
  };

  const handleSendMessage = (text: string) => {
    if (!selectedConversation || !currentUsername) return;

    const otherUsername = getOtherUsername();
    if (!otherUsername) return;

    const newMessage = sendMessage(
      selectedConversation.id,
      currentUsername,
      otherUsername,
      text
    );

    setMessages((previous) => [...previous, newMessage]);
    setConversations(getConversations());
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

    const otherUsername = getOtherUsername();
    if (!otherUsername) return;

    const mediaId = crypto.randomUUID();

    try {
      await saveMediaFile(mediaId, file);

      const newMessage = sendMessage(
        selectedConversation.id,
        currentUsername,
        otherUsername,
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
      {/* Page Heading */}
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

      {/* Messages Container */}
      <div
        className="h-[650px] overflow-hidden rounded-2xl border shadow-xl"
        style={{
          backgroundColor: "var(--bg-card)",
          borderColor: "var(--border)",
        }}
      >
        {!selectedConversation ? (
          <div className="mx-auto flex h-full max-w-2xl flex-col">
            {/* New Message Search */}
            <div
              className="border-b p-5"
              style={{ borderColor: "var(--border)" }}
            >
              <h2 className="mb-4 text-lg font-semibold">
                New Message
              </h2>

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
                <div
                  className="mt-3 max-h-52 space-y-1 overflow-y-auto"
                >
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

            {/* Conversation List */}
            <div className="min-h-0 flex-1 overflow-y-auto">
              <ChatList
                conversations={userConversations}
                currentUsername={currentUsername}
                selectedConversationId={null}
                unreadCounts={unreadCounts}
                onSelectConversation={setSelectedConversation}
                onDeleteConversation={handleDeleteConversation}
              />
            </div>
          </div>
        ) : (
          <div className="h-full">
            <ChatWindow
              messages={messages}
              currentUsername={currentUsername}
              otherUsername={
                selectedConversation.participants.find(
                  (username) =>
                    username.toLowerCase() !==
                    currentUsername.toLowerCase()
                ) || "Unknown User"
              }
              onSendMessage={handleSendMessage}
              onSendImage={handleSendImage}
              onEditMessage={handleEditMessage}
              onDeleteMessageForMe={handleDeleteMessageForMe}
              onDeleteMessageForEveryone={
                handleDeleteMessageForEveryone
              }
              onBack={() => setSelectedConversation(null)}
            />
          </div>
        )}
      </div>
    </main>
  );
}

export default Messages;


import { useMemo, useState } from "react";
import type { Conversation } from "../types/message";
import { getConversationPreview } from "../services/messageService";
import { getRegisteredUsers } from "../services/authService";

type ChatFilter = "all" | "people" | "groups";

type ChatListProps = {
  conversations: Conversation[];
  currentUsername: string;
  selectedConversationId: string | null;
  unreadCounts: Record<string, number>;
  onSelectConversation: (conversation: Conversation) => void;
  onDeleteConversation: (conversationId: string) => void;
  onCompose: () => void;
};

function formatMessageDate(dateString: string): string {
  if (!dateString) return "";

  const date = new Date(dateString);

  if (Number.isNaN(date.getTime())) return "";

  const now = new Date();

  if (date.toDateString() === now.toDateString()) {
    return date.toLocaleTimeString([], {
      hour: "numeric",
      minute: "2-digit",
    });
  }

  const yesterday = new Date();
  yesterday.setDate(now.getDate() - 1);

  if (date.toDateString() === yesterday.toDateString()) {
    return "Yesterday";
  }

  return date.toLocaleDateString([], {
    day: "numeric",
    month: "short",
  });
}

function ChatList({
  conversations,
  currentUsername,
  selectedConversationId,
  unreadCounts,
  onSelectConversation,
  onDeleteConversation,
  onCompose,
}: ChatListProps) {
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState<ChatFilter>("all");

  const users = useMemo(() => getRegisteredUsers(), []);

  const getOtherUser = (conversation: Conversation) =>
    conversation.participants.find(
      (username) =>
        username.toLowerCase() !== currentUsername.toLowerCase()
    ) || "Unknown User";

  const getConversationName = (conversation: Conversation) =>
    conversation.type === "group"
      ? conversation.groupName?.trim() || "Group Chat"
      : getOtherUser(conversation);

  const getProfile = (username: string) =>
    users.find(
      (user) => user.username.toLowerCase() === username.toLowerCase()
    );

  const sortedConversations = useMemo(
    () =>
      conversations
        .map((conversation) => ({
          conversation,
          preview: getConversationPreview(conversation, currentUsername),
        }))
        .sort(
          (a, b) =>
            new Date(b.preview.lastMessageAt || 0).getTime() -
            new Date(a.preview.lastMessageAt || 0).getTime()
        ),
    [conversations, currentUsername]
  );

  const filteredConversations = useMemo(() => {
    const query = search.trim().toLowerCase();

    return sortedConversations.filter(({ conversation, preview }) => {
      const isGroup = conversation.type === "group";

      if (activeFilter === "people" && isGroup) return false;
      if (activeFilter === "groups" && !isGroup) return false;

      if (!query) return true;

      const name = getConversationName(conversation).toLowerCase();
      const username = getOtherUser(conversation).toLowerCase();
      const message = (preview.lastMessage || "").toLowerCase();

      return (
        name.includes(query) ||
        username.includes(query) ||
        message.includes(query)
      );
    });
  }, [sortedConversations, activeFilter, search, currentUsername]);

  const handleDelete = (conversation: Conversation) => {
    const conversationName = getConversationName(conversation);

    const confirmed = window.confirm(
      `Delete your conversation with ${conversationName}? This will only remove it from your inbox and hide its messages for you.`
    );

    if (confirmed) {
      onDeleteConversation(conversation.id);
    }
  };

  return (
    <aside className="kizuna-chat-list flex h-full min-h-0 flex-col">
      <style>{`
        .kizuna-chat-list {
          --chat-purple: #873cff;
          --chat-purple-bright: #963fff;
          --chat-purple-soft: rgba(135, 60, 255, 0.13);
          --chat-divider: rgba(148, 163, 184, 0.11);
          background: var(--bg-primary);
          color: var(--text-primary);
        }

        .kizuna-chat-list-header {
          padding: 25px 28px 18px;
        }

        .kizuna-chat-list-title {
          font-size: 27px;
          line-height: 1.2;
          font-weight: 750;
          letter-spacing: -0.035em;
        }

        .kizuna-chat-compose {
          display: flex;
          width: 43px;
          height: 43px;
          align-items: center;
          justify-content: center;
          border: 1px solid rgba(135, 60, 255, 0.28);
          border-radius: 14px;
          color: var(--text-primary);
          transition: background 160ms ease, border-color 160ms ease,
            transform 160ms ease;
        }

        .kizuna-chat-compose:hover {
          background: var(--chat-purple-soft);
          border-color: rgba(150, 63, 255, 0.65);
          transform: translateY(-1px);
        }

        .kizuna-chat-search-wrap {
          padding: 0 28px 20px;
        }

        .kizuna-chat-search {
          width: 100%;
          height: 52px;
          padding: 0 17px 0 46px;
          border: 1px solid transparent;
          border-radius: 17px;
          outline: none;
          background: var(--bg-secondary);
          color: var(--text-primary);
          font-size: 14px;
          transition: border-color 160ms ease, box-shadow 160ms ease;
        }

        .kizuna-chat-search::placeholder {
          color: var(--text-secondary);
          opacity: 0.85;
        }

        .kizuna-chat-search:focus {
          border-color: rgba(135, 60, 255, 0.65);
          box-shadow: 0 0 0 3px rgba(135, 60, 255, 0.1);
        }

        .kizuna-chat-filter-bar {
          display: flex;
          gap: 9px;
          padding: 0 28px 17px;
        }

        .kizuna-chat-filter {
          min-width: 88px;
          height: 39px;
          padding: 0 19px;
          border-radius: 999px;
          background: var(--bg-secondary);
          color: var(--text-secondary);
          font-size: 13px;
          font-weight: 650;
          transition: background 160ms ease, color 160ms ease;
        }

        .kizuna-chat-filter[aria-pressed="true"] {
          background: linear-gradient(135deg, #7134ed, #983cff);
          color: #fff;
          box-shadow: 0 5px 18px rgba(135, 60, 255, 0.2);
        }

        .kizuna-chat-list-scroll {
          scrollbar-width: thin;
          scrollbar-color: var(--border) transparent;
        }

        .kizuna-chat-row {
          min-height: 91px;
          padding: 0 28px;
          border-bottom: 1px solid var(--chat-divider);
          background: transparent;
          transition: background 150ms ease;
        }

        .kizuna-chat-row:hover {
          background: rgba(135, 60, 255, 0.045);
        }

        .kizuna-chat-row-selected {
          background: rgba(135, 60, 255, 0.09);
        }

        .kizuna-chat-select {
          min-height: 90px;
          padding: 13px 0;
        }

        .kizuna-chat-avatar {
          width: 54px;
          height: 54px;
          overflow: hidden;
          border: 1px solid rgba(255, 255, 255, 0.1);
          background: linear-gradient(145deg, #39205d, #211b38);
          color: #fff;
          font-size: 18px;
          font-weight: 700;
        }

        .kizuna-chat-avatar img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .kizuna-chat-avatar-group {
          background: linear-gradient(145deg, #7134ed, #963cff);
        }

        .kizuna-chat-name {
          color: var(--text-primary);
          font-size: 15px;
          line-height: 1.4;
          font-weight: 650;
        }

        .kizuna-chat-date {
          color: var(--text-secondary);
          font-size: 12px;
        }

        .kizuna-chat-preview {
          color: var(--text-secondary);
          font-size: 13px;
          line-height: 1.5;
        }

        .kizuna-chat-unread {
          min-width: 23px;
          height: 23px;
          padding: 0 6px;
          border-radius: 50%;
          background: linear-gradient(135deg, #7134ed, #963cff);
          color: white;
          font-size: 11px;
          box-shadow: 0 3px 12px rgba(135, 60, 255, 0.22);
        }

        .kizuna-chat-delete {
          width: 34px;
          height: 34px;
          flex-shrink: 0;
          border-radius: 10px;
          color: var(--text-secondary);
          opacity: 0;
          transition: opacity 150ms ease, background 150ms ease,
            color 150ms ease;
        }

        .kizuna-chat-row:hover .kizuna-chat-delete,
        .kizuna-chat-delete:focus-visible {
          opacity: 1;
        }

        .kizuna-chat-delete:hover {
          background: rgba(239, 68, 68, 0.1);
          color: #f87171;
        }

        .kizuna-chat-list-empty {
          padding: 52px 24px;
          color: var(--text-secondary);
        }

        .kizuna-chat-empty-icon {
          width: 54px;
          height: 54px;
          border: 1px solid rgba(135, 60, 255, 0.24);
          border-radius: 18px;
          background: var(--chat-purple-soft);
          color: #a879ff;
        }

        @media (max-width: 767px) {
          .kizuna-chat-list {
            background: transparent;
          }

          .kizuna-chat-list-header {
            padding: 12px 4px 17px;
          }

          .kizuna-chat-list-title {
            font-size: 27px;
          }

          .kizuna-chat-compose {
            width: 42px;
            height: 42px;
            border: 0;
            background: transparent;
          }

          .kizuna-chat-search-wrap {
            padding: 0 4px 18px;
          }

          .kizuna-chat-search {
            height: 52px;
            border-radius: 18px;
            font-size: 14px;
          }

          .kizuna-chat-filter-bar {
            gap: 9px;
            padding: 0 4px 16px;
          }

          .kizuna-chat-filter {
            min-width: 0;
            height: 40px;
            padding: 0 21px;
            font-size: 13px;
          }

          .kizuna-chat-row {
            min-height: 91px;
            padding: 0 4px;
          }

          .kizuna-chat-select {
            min-height: 90px;
            padding: 13px 0;
          }

          .kizuna-chat-avatar {
            width: 54px;
            height: 54px;
            font-size: 17px;
          }

          .kizuna-chat-name {
            font-size: 14px;
          }

          .kizuna-chat-date {
            font-size: 11px;
          }

          .kizuna-chat-preview {
            font-size: 12px;
          }

          .kizuna-chat-delete {
            width: 30px;
            height: 30px;
            margin-left: 4px;
            opacity: 1;
          }

          .kizuna-chat-list-scroll {
            overscroll-behavior: contain;
            scrollbar-width: none;
          }

          .kizuna-chat-list-scroll::-webkit-scrollbar {
            display: none;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .kizuna-chat-list *,
          .kizuna-chat-list *::before,
          .kizuna-chat-list *::after {
            transition: none !important;
          }
        }
      `}</style>

      <div className="kizuna-chat-list-header flex items-center justify-between">
        <h2 className="kizuna-chat-list-title">Messages</h2>

        <button
          type="button"
          onClick={onCompose}
          className="kizuna-chat-compose"
          aria-label="Compose a new message"
          title="New message"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-6 w-6"
            aria-hidden="true"
          >
            <path d="M12 20h9" />
            <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z" />
          </svg>
        </button>
      </div>

      <div className="kizuna-chat-search-wrap">
        <div className="relative">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2"
            style={{ color: "var(--text-secondary)" }}
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-4-4" />
          </svg>

          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search conversations..."
            aria-label="Search conversations"
            className="kizuna-chat-search"
          />
        </div>
      </div>

      <div className="kizuna-chat-filter-bar" aria-label="Filter conversations">
        {(["all", "people", "groups"] as const).map((filter) => (
          <button
            key={filter}
            type="button"
            aria-pressed={activeFilter === filter}
            onClick={() => setActiveFilter(filter)}
            className="kizuna-chat-filter"
          >
            {filter === "all"
              ? "All"
              : filter === "people"
                ? "People"
                : "Groups"}
          </button>
        ))}
      </div>

      <div className="kizuna-chat-list-scroll min-h-0 flex-1 overflow-y-auto">
        {filteredConversations.length === 0 ? (
          <div className="kizuna-chat-list-empty text-center text-sm">
            <div className="kizuna-chat-empty-icon mx-auto mb-3 flex items-center justify-center">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                className="h-6 w-6"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M7 10h10M7 14h6m8-2a9 9 0 0 1-13.4 7.8L3 21l1.2-4.2A9 9 0 1 1 21 12Z"
                />
              </svg>
            </div>

            <p className="font-semibold" style={{ color: "var(--text-primary)" }}>
              {search.trim()
                ? "No matching conversations"
                : activeFilter === "groups"
                  ? "No group conversations yet"
                  : activeFilter === "people"
                    ? "No personal conversations yet"
                    : "No conversations yet"}
            </p>

            <p className="mt-1 text-xs">
              {search.trim()
                ? "Try another name or message."
                : "Start a conversation and connect with someone."}
            </p>
          </div>
        ) : (
          filteredConversations.map(({ conversation, preview }) => {
            const isGroup = conversation.type === "group";
            const otherUsername = getOtherUser(conversation);
            const conversationName = getConversationName(conversation);
            const profile = !isGroup ? getProfile(otherUsername) : undefined;
            const isSelected = selectedConversationId === conversation.id;
            const unreadCount = unreadCounts[conversation.id] || 0;
            const hasUnread = unreadCount > 0;

            return (
              <div
                key={conversation.id}
                className={`kizuna-chat-row group flex items-center ${
                  isSelected ? "kizuna-chat-row-selected" : ""
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectConversation(conversation)}
                  aria-label={`Open conversation with ${conversationName}`}
                  aria-current={isSelected ? "true" : undefined}
                  className="kizuna-chat-select flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <div
                    className={`kizuna-chat-avatar flex shrink-0 items-center justify-center rounded-full ${
                      isGroup ? "kizuna-chat-avatar-group" : ""
                    }`}
                  >
                    {isGroup ? (
                      <svg
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        className="h-7 w-7"
                        aria-hidden="true"
                      >
                        <path d="M16 11a3 3 0 1 0-2.8-4A3 3 0 0 0 16 11ZM8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm0 2c-2.7 0-6 1.3-6 3.5V19h12v-2.5C14 14.3 10.7 13 8 13Zm8 0c-.4 0-.9 0-1.4.1 1.2.9 1.9 2 1.9 3.4V19h6v-2.5c0-2.2-3.3-3.5-6.5-3.5Z" />
                      </svg>
                    ) : profile?.profileImage ? (
                      <img src={profile.profileImage} alt="" />
                    ) : (
                      conversationName.charAt(0).toUpperCase()
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-3">
                      <p
                        className={`kizuna-chat-name truncate ${
                          hasUnread ? "font-bold" : ""
                        }`}
                      >
                        {conversationName}
                      </p>

                      <span
                        className={`kizuna-chat-date shrink-0 ${
                          hasUnread ? "font-semibold" : ""
                        }`}
                        style={
                          hasUnread
                            ? { color: "#a879ff" }
                            : undefined
                        }
                      >
                        {formatMessageDate(preview.lastMessageAt)}
                      </span>
                    </div>

                    <div className="mt-1 flex items-center justify-between gap-2">
                      <p
                        className="kizuna-chat-preview min-w-0 flex-1 truncate"
                        style={
                          hasUnread
                            ? {
                                color: "var(--text-primary)",
                                fontWeight: 600,
                              }
                            : undefined
                        }
                      >
                        {preview.lastMessage || "Start chatting"}
                      </p>

                      {hasUnread && (
                        <span className="kizuna-chat-unread flex shrink-0 items-center justify-center font-bold">
                          {unreadCount > 99 ? "99+" : unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  title="Delete conversation"
                  aria-label={`Delete conversation with ${conversationName}`}
                  onClick={() => handleDelete(conversation)}
                  className="kizuna-chat-delete flex items-center justify-center"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-5 w-5"
                    aria-hidden="true"
                  >
                    <path d="M3 6h18M8 6V4h8v2m-11 0 1 14h12l1-14M10 11v5m4-5v5" />
                  </svg>
                </button>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}

export default ChatList;

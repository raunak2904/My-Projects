
import type { Conversation } from "../types/message";
import { getConversationPreview } from "../services/messageService";

type ChatListProps = {
  conversations: Conversation[];
  currentUsername: string;
  selectedConversationId: string | null;
  unreadCounts: Record<string, number>;
  onSelectConversation: (conversation: Conversation) => void;
  onDeleteConversation: (conversationId: string) => void;
};

function formatMessageDate(dateString: string): string {
  if (!dateString) return "";

  const date = new Date(dateString);

  if (Number.isNaN(date.getTime())) return "";

  const now = new Date();

  if (date.toDateString() === now.toDateString()) {
    return date.toLocaleTimeString([], {
      hour: "2-digit",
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
}: ChatListProps) {
  const getOtherUser = (conversation: Conversation) =>
    conversation.participants.find(
      (username) =>
        username.toLowerCase() !== currentUsername.toLowerCase()
    ) || "Unknown User";

  const getConversationName = (conversation: Conversation) =>
    conversation.type === "group"
      ? conversation.groupName?.trim() || "Group Chat"
      : getOtherUser(conversation);

  const sortedConversations = conversations
    .map((conversation) => ({
      conversation,
      preview: getConversationPreview(conversation, currentUsername),
    }))
    .sort(
      (a, b) =>
        new Date(b.preview.lastMessageAt || 0).getTime() -
        new Date(a.preview.lastMessageAt || 0).getTime()
    );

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
    <aside
      className="kizuna-chat-list flex h-full flex-col border-r"
      style={{
        backgroundColor: "var(--bg-secondary)",
        borderColor: "var(--border)",
        color: "var(--text-primary)",
      }}
    >
      <div
        className="kizuna-chat-list-heading border-b p-5"
        style={{ borderColor: "var(--border)" }}
      >
        <h2 className="text-xl font-bold">Messages</h2>

        <p
          className="mt-1 text-sm"
          style={{ color: "var(--text-secondary)" }}
        >
          Your conversations
        </p>
      </div>

      <div className="kizuna-chat-list-scroll min-h-0 flex-1 overflow-y-auto">
        {sortedConversations.length === 0 ? (
          <div
            className="kizuna-chat-list-empty p-6 text-center text-sm"
            style={{ color: "var(--text-secondary)" }}
          >
            <div className="kizuna-chat-empty-icon mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl">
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

            <p className="font-semibold">No conversations yet</p>
            <p className="mt-1 text-xs">
              Start a conversation and connect with someone.
            </p>
          </div>
        ) : (
          sortedConversations.map(({ conversation, preview }) => {
            const conversationName = getConversationName(conversation);
            const isGroup = conversation.type === "group";
            const isSelected =
              selectedConversationId === conversation.id;
            const unreadCount = unreadCounts[conversation.id] || 0;
            const hasUnread = unreadCount > 0;

            return (
              <div
                key={conversation.id}
                className={`kizuna-chat-row group flex items-center border-b transition ${
                  isSelected ? "kizuna-chat-row-selected" : ""
                }`}
                style={{
                  borderColor: "var(--border)",
                  backgroundColor: isSelected
                    ? "color-mix(in srgb, var(--accent) 12%, var(--bg-card))"
                    : "transparent",
                }}
              >
                <button
                  type="button"
                  onClick={() => onSelectConversation(conversation)}
                  aria-label={`Open conversation with ${conversationName}`}
                  className="kizuna-chat-select min-w-0 flex-1 p-4 text-left"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`kizuna-chat-avatar flex h-11 w-11 shrink-0 items-center justify-center rounded-full font-bold ${
                        isGroup ? "kizuna-chat-avatar-group" : ""
                      }`}
                    >
                      {isGroup
                        ? "👥"
                        : conversationName.charAt(0).toUpperCase()}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p
                          className={`kizuna-chat-name truncate ${
                            hasUnread ? "font-bold" : "font-semibold"
                          }`}
                        >
                          {conversationName}
                        </p>

                        <span
                          className={`kizuna-chat-date shrink-0 text-xs ${
                            hasUnread ? "font-semibold" : ""
                          }`}
                          style={{
                            color: hasUnread
                              ? "#83b8b0"
                              : "var(--text-secondary)",
                          }}
                        >
                          {formatMessageDate(preview.lastMessageAt)}
                        </span>
                      </div>

                      <div className="mt-1 flex items-center justify-between gap-2">
                        <p
                          className="kizuna-chat-preview truncate text-sm"
                          style={{
                            color: hasUnread
                              ? "var(--text-primary)"
                              : "var(--text-secondary)",
                            fontWeight: hasUnread ? 600 : 400,
                          }}
                        >
                          {preview.lastMessage || "Start chatting"}
                        </p>

                        {hasUnread && (
                          <span className="kizuna-chat-unread flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-xs font-bold">
                            {unreadCount > 99 ? "99+" : unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  title="Delete conversation"
                  aria-label={`Delete conversation with ${conversationName}`}
                  onClick={() => handleDelete(conversation)}
                  className="kizuna-chat-delete mr-3 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 opacity-100 transition hover:bg-red-500/10 hover:text-red-400 sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    className="h-5 w-5"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M3 6h18M8 6V4h8v2m-11 0 1 14h12l1-14M10 11v5m4-5v5"
                    />
                  </svg>
                </button>
              </div>
            );
          })
        )}
      </div>

      <style>{`
        .kizuna-chat-list {
          --chat-accent: #78aaa3;
          --chat-accent-soft: rgba(120, 170, 163, 0.10);
          --chat-accent-border: rgba(120, 170, 163, 0.22);
        }

        @media (max-width: 639px) {
          .kizuna-chat-list {
            border-right: 0;
            background: transparent !important;
          }

          .kizuna-chat-list-heading {
            display: none;
          }

          .kizuna-chat-list-scroll {
            overscroll-behavior: contain;
            scrollbar-width: none;
          }

          .kizuna-chat-list-scroll::-webkit-scrollbar {
            display: none;
          }

          .kizuna-chat-row {
            min-height: 82px;
            border-bottom: 1px solid rgba(148, 163, 184, 0.08);
            background: transparent !important;
            transition:
              background-color 180ms ease,
              border-color 180ms ease;
          }

          .kizuna-chat-row-selected {
            background: var(--chat-accent-soft) !important;
            border-bottom-color: var(--chat-accent-border);
          }

          .kizuna-chat-select {
            min-height: 80px;
            padding: 14px 12px;
            -webkit-tap-highlight-color: transparent;
          }

          .kizuna-chat-avatar {
            width: 49px;
            height: 49px;
            border: 1px solid rgba(131, 184, 178, 0.24);
            background: linear-gradient(
              145deg,
              #315b5a,
              #203b43
            );
            color: #e0f1ed;
            font-size: 17px;
            box-shadow: 0 4px 14px rgba(0, 0, 0, 0.14);
          }

          .kizuna-chat-avatar-group {
            background: linear-gradient(
              145deg,
              #344d57,
              #253c48
            );
            font-size: 19px;
          }

          .kizuna-chat-name {
            color: var(--text-primary);
            font-size: 13px;
            line-height: 1.45;
            letter-spacing: -0.01em;
          }

          .kizuna-chat-date {
            font-size: 10px;
            line-height: 1.4;
          }

          .kizuna-chat-preview {
            max-width: 100%;
            font-size: 11px;
            line-height: 1.55;
          }

          .kizuna-chat-unread {
            min-width: 19px;
            height: 19px;
            border-radius: 7px;
            padding: 0 5px;
            background: #78aaa3;
            color: #102323;
            font-size: 10px;
            box-shadow: 0 2px 8px rgba(120, 170, 163, 0.14);
          }

          .kizuna-chat-delete {
            width: 34px;
            height: 34px;
            margin-right: 9px;
            border: 1px solid rgba(131, 184, 178, 0.12);
            border-radius: 11px;
            color: #81918f;
            background: rgba(131, 184, 178, 0.055);
          }

          .kizuna-chat-delete:active {
            background: rgba(239, 68, 68, 0.12);
            color: #f87171;
          }

          .kizuna-chat-list-empty {
            padding: 48px 22px;
            color: var(--text-secondary);
          }

          .kizuna-chat-empty-icon {
            width: 54px;
            height: 54px;
            border: 1px solid rgba(131, 184, 178, 0.18);
            border-radius: 18px;
            background: rgba(131, 184, 178, 0.08);
            color: #83b8b0;
          }

          .kizuna-chat-list-empty p:first-of-type {
            color: var(--text-primary);
            font-size: 13px;
          }

          .kizuna-chat-list-empty p:last-of-type {
            max-width: 220px;
            margin-left: auto;
            margin-right: auto;
            line-height: 1.6;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .kizuna-chat-row,
          .kizuna-chat-delete {
            transition: none;
          }
        }
      `}</style>
    </aside>
  );
}

export default ChatList;

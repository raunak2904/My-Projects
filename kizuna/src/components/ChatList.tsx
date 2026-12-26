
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

  const getMessagePreview = (
    conversation: Conversation,
    lastMessage: string
  ) => {
    if (!lastMessage) return "Start chatting";

    if (conversation.type !== "group") return lastMessage;

    const sender = conversation.participants.length
      ? conversation
      : null;

    // Group messages display the sender before the message.
    // The sender is retrieved from the latest message below.
    return lastMessage;
  };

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
      className="flex h-full flex-col border-r"
      style={{
        backgroundColor: "var(--bg-secondary)",
        borderColor: "var(--border)",
        color: "var(--text-primary)",
      }}
    >
      <div
        className="border-b p-5"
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

      <div className="flex-1 overflow-y-auto">
        {sortedConversations.length === 0 ? (
          <div
            className="p-6 text-center text-sm"
            style={{ color: "var(--text-secondary)" }}
          >
            No conversations yet.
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
                className="group flex items-center border-b transition hover:bg-pink-500/5"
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
                  className="min-w-0 flex-1 p-4 text-left"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-pink-500 to-rose-600 font-bold text-white">
                      {isGroup
                        ? "👥"
                        : conversationName.charAt(0).toUpperCase()}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p
                          className={`truncate ${
                            hasUnread
                              ? "font-bold"
                              : "font-semibold"
                          }`}
                        >
                          {conversationName}
                        </p>

                        <span
                          className={`shrink-0 text-xs ${
                            hasUnread
                              ? "font-semibold text-pink-500"
                              : ""
                          }`}
                          style={
                            hasUnread
                              ? undefined
                              : { color: "var(--text-secondary)" }
                          }
                        >
                          {formatMessageDate(preview.lastMessageAt)}
                        </span>
                      </div>

                      <div className="mt-1 flex items-center justify-between gap-2">
                        <p
                          className="truncate text-sm"
                          style={{
                            color: hasUnread
                              ? "var(--text-primary)"
                              : "var(--text-secondary)",
                            fontWeight: hasUnread ? 600 : 400,
                          }}
                        >
                          {getMessagePreview(
                            conversation,
                            preview.lastMessage
                          )}
                        </p>

                        {hasUnread && (
                          <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-pink-500 px-1.5 text-xs font-bold text-white">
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
                  className="mr-3 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 opacity-100 transition hover:bg-red-500/10 hover:text-red-400 sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    className="h-5 w-5"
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
    </aside>
  );
}

export default ChatList;

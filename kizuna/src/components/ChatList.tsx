
import type { Conversation } from "../types/message";
import { getConversationPreview } from "../services/messageService";

type ChatListProps = {
  conversations: Conversation[];
  currentUsername: string;
  selectedConversationId: string | null;
  unreadCounts: Record<string, number>;
  onSelectConversation: (conversation: Conversation) => void;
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
}: ChatListProps) {
  const getOtherUser = (conversation: Conversation) =>
    conversation.participants.find(
      (username) =>
        username.toLowerCase() !== currentUsername.toLowerCase()
    ) || "Unknown User";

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

  return (
    <aside className="flex h-full flex-col border-r border-white/10 bg-slate-950/70">
      <div className="border-b border-white/10 p-5">
        <h2 className="text-xl font-bold">Messages</h2>
        <p className="mt-1 text-sm text-slate-400">
          Your conversations
        </p>
      </div>

      <div className="flex-1 overflow-y-auto">
        {sortedConversations.length === 0 ? (
          <div className="p-6 text-center text-sm text-slate-400">
            No conversations yet.
          </div>
        ) : (
          sortedConversations.map(({ conversation, preview }) => {
            const otherUser = getOtherUser(conversation);
            const isSelected =
              selectedConversationId === conversation.id;
            const unreadCount = unreadCounts[conversation.id] || 0;
            const hasUnread = unreadCount > 0;

            return (
              <button
                key={conversation.id}
                type="button"
                onClick={() => onSelectConversation(conversation)}
                className={`w-full border-b border-white/5 p-4 text-left transition hover:bg-white/5 ${
                  isSelected ? "bg-indigo-500/15" : ""
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-indigo-500 to-purple-600 font-bold text-white">
                    {otherUser.charAt(0).toUpperCase()}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p
                        className={`truncate ${
                          hasUnread
                            ? "font-bold text-white"
                            : "font-semibold text-slate-200"
                        }`}
                      >
                        {otherUser}
                      </p>

                      <span
                        className={`shrink-0 text-xs ${
                          hasUnread
                            ? "font-medium text-indigo-400"
                            : "text-slate-500"
                        }`}
                      >
                        {formatMessageDate(preview.lastMessageAt)}
                      </span>
                    </div>

                    <div className="mt-1 flex items-center justify-between gap-2">
                      <p
                        className={`truncate text-sm ${
                          hasUnread
                            ? "font-semibold text-slate-200"
                            : "text-slate-400"
                        }`}
                      >
                        {preview.lastMessage || "Start chatting"}
                      </p>

                      {hasUnread && (
                        <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-indigo-500 px-1.5 text-xs font-bold text-white">
                          {unreadCount > 99 ? "99+" : unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </aside>
  );
}

export default ChatList;

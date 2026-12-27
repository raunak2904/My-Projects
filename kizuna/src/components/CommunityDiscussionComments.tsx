
import { useState } from "react";
import type { Comment as CommentType } from "../types/post";

type Props = {
  comments: CommentType[];
  onChange: (comments: CommentType[]) => void;
  canInteract: boolean;
  discussionAuthor: CommentType["author"];
};

type SavedUser = {
  username?: string;
  fullName?: string;
  profileImage?: string;
};

function getCurrentUser(): SavedUser {
  try {
    const saved =
      localStorage.getItem("kizunaUser") ||
      sessionStorage.getItem("kizunaUser");

    if (!saved) return {};

    const parsed = JSON.parse(saved);

    if (typeof parsed === "string") {
      return { username: parsed, fullName: parsed };
    }

    return parsed ?? {};
  } catch {
    return {};
  }
}

function formatDate(date: string): string {
  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "";

  return parsed.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

function canEdit(createdAt: string): boolean {
  const created = new Date(createdAt).getTime();

  return (
    !Number.isNaN(created) &&
    Date.now() - created <= 20 * 60 * 1000
  );
}

function getInitial(name: string): string {
  return name.trim().charAt(0).toUpperCase() || "?";
}

function countReplies(items: CommentType[]): number {
  return items.reduce(
    (total, item) =>
      total + 1 + countReplies(item.replies || []),
    0
  );
}

function updateReplyTree(
  items: CommentType[],
  replyId: string,
  updater: (reply: CommentType) => CommentType
): CommentType[] {
  return items.map((item) => {
    if (item.id === replyId) {
      return updater(item);
    }

    return {
      ...item,
      replies: updateReplyTree(
        item.replies || [],
        replyId,
        updater
      ),
    };
  });
}

function removeReplyTree(
  items: CommentType[],
  replyId: string
): CommentType[] {
  return items
    .filter((item) => item.id !== replyId)
    .map((item) => ({
      ...item,
      replies: removeReplyTree(
        item.replies || [],
        replyId
      ),
    }));
}

function addNestedReply(
  items: CommentType[],
  parentId: string,
  newReply: CommentType
): CommentType[] {
  return items.map((item) => {
    if (item.id === parentId) {
      return {
        ...item,
        replies: [...(item.replies || []), newReply],
      };
    }

    return {
      ...item,
      replies: addNestedReply(
        item.replies || [],
        parentId,
        newReply
      ),
    };
  });
}

function CommunityDiscussionComments({
  comments,
  onChange,
  canInteract,
  discussionAuthor,
}: Props) {
  const user = getCurrentUser();
  const username = user.username || "";
  const fullName = user.fullName || username;

  const [replyText, setReplyText] = useState("");
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [showRootReplyBox, setShowRootReplyBox] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState("");

  const isOwnReply = (reply: CommentType) =>
    reply.author.username.toLowerCase() === username.toLowerCase();

  const startReply = (
    parentId: string | null,
    targetUsername: string
  ) => {
    if (!canInteract || !username) return;

    setReplyText(`@${targetUsername} `);
    setReplyingTo(parentId);
    setShowRootReplyBox(parentId === null);
    setEditingId(null);
  };

  const cancelReply = () => {
    setReplyText("");
    setReplyingTo(null);
    setShowRootReplyBox(false);
  };

  const createReply = () => {
    const content = replyText.trim();

    if (!content || !username || !canInteract) return;

    const newReply: CommentType = {
      id: crypto.randomUUID(),
      author: {
        fullName,
        username,
        ...(user.profileImage
          ? { profileImage: user.profileImage }
          : {}),
      },
      content,
      createdAt: new Date().toISOString(),
      likes: 0,
      likedBy: [],
      replies: [],
    };

    if (replyingTo) {
      onChange(
        addNestedReply(comments, replyingTo, newReply)
      );
    } else {
      onChange([...comments, newReply]);
    }

    cancelReply();
  };

  const toggleLike = (reply: CommentType) => {
    if (!canInteract || !username) return;

    const likedBy = reply.likedBy || [];
    const alreadyLiked = likedBy.some(
      (name) => name.toLowerCase() === username.toLowerCase()
    );

    onChange(
      updateReplyTree(comments, reply.id, (item) => ({
        ...item,
        likedBy: alreadyLiked
          ? likedBy.filter(
              (name) =>
                name.toLowerCase() !== username.toLowerCase()
            )
          : [...likedBy, username],
        likes: Math.max(
          0,
          item.likes + (alreadyLiked ? -1 : 1)
        ),
      }))
    );
  };

  const startEditing = (reply: CommentType) => {
    if (!isOwnReply(reply) || !canEdit(reply.createdAt)) return;

    setEditingId(reply.id);
    setEditingText(reply.content);
    cancelReply();
  };

  const saveEdit = (replyId: string) => {
    const content = editingText.trim();

    if (!content) return;

    onChange(
      updateReplyTree(comments, replyId, (reply) => ({
        ...reply,
        content,
        editedAt: new Date().toISOString(),
      }))
    );

    setEditingId(null);
    setEditingText("");
  };

  const deleteReply = (replyId: string) => {
    if (!window.confirm("Delete this reply and its nested replies?")) {
      return;
    }

    onChange(removeReplyTree(comments, replyId));
  };

  const renderReplyBox = () => (
    <div className="mt-3">
      <textarea
        value={replyText}
        onChange={(event) => setReplyText(event.target.value)}
        rows={3}
        maxLength={2000}
        autoFocus
        placeholder="Write your reply..."
        className="w-full resize-y rounded-xl border px-3 py-2.5 text-sm outline-none focus:border-cyan-500"
        style={{
          backgroundColor: "var(--bg-secondary)",
          borderColor: "var(--border)",
          color: "var(--text-primary)",
        }}
      />

      <div className="mt-2 flex justify-end gap-2">
        <button
          type="button"
          onClick={cancelReply}
          className="rounded-lg border px-3 py-2 text-xs font-semibold"
          style={{ borderColor: "var(--border)" }}
        >
          Cancel
        </button>

        <button
          type="button"
          onClick={createReply}
          disabled={!replyText.trim()}
          className="rounded-lg bg-cyan-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-cyan-700 disabled:opacity-50"
        >
          Send Reply
        </button>
      </div>
    </div>
  );

  const renderReplies = (
    items: CommentType[],
    depth = 0
  ): React.ReactNode =>
    items.map((reply) => {
      const own = isOwnReply(reply);
      const liked = (reply.likedBy || []).some(
        (name) => name.toLowerCase() === username.toLowerCase()
      );
      const editing = editingId === reply.id;
      const displayName =
        reply.author.fullName || reply.author.username;

      return (
        <div
          key={reply.id}
          className="mt-5 border-l-2 pl-4 sm:pl-5"
          style={{ borderColor: "var(--border)" }}
        >
          <div className="flex items-start gap-3">
            {reply.author.profileImage ? (
              <img
                src={reply.author.profileImage}
                alt={displayName}
                className="h-9 w-9 shrink-0 rounded-full object-cover"
              />
            ) : (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-cyan-500/10 text-sm font-bold text-cyan-500">
                {getInitial(displayName)}
              </div>
            )}

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="text-sm font-semibold">
                  {displayName}
                </span>

                <span
                  className="text-xs"
                  style={{ color: "var(--text-secondary)" }}
                >
                  @{reply.author.username}
                </span>

                <span
                  className="text-xs"
                  style={{ color: "var(--text-secondary)" }}
                >
                  · {formatDate(reply.createdAt)}
                </span>

                {reply.editedAt && (
                  <span
                    className="text-xs"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    · Edited
                  </span>
                )}
              </div>

              {editing ? (
                <div className="mt-3">
                  <textarea
                    value={editingText}
                    onChange={(event) =>
                      setEditingText(event.target.value)
                    }
                    rows={3}
                    maxLength={2000}
                    autoFocus
                    className="w-full resize-y rounded-xl border px-3 py-2.5 text-sm outline-none focus:border-cyan-500"
                    style={{
                      backgroundColor: "var(--bg-secondary)",
                      borderColor: "var(--border)",
                      color: "var(--text-primary)",
                    }}
                  />

                  <div className="mt-2 flex gap-2">
                    <button
                      type="button"
                      onClick={() => saveEdit(reply.id)}
                      disabled={!editingText.trim()}
                      className="rounded-lg bg-cyan-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
                    >
                      Save
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(null);
                        setEditingText("");
                      }}
                      className="rounded-lg border px-3 py-2 text-xs font-semibold"
                      style={{ borderColor: "var(--border)" }}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed">
                  {reply.content}
                </p>
              )}

              {!editing && (
                <div className="mt-2 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => toggleLike(reply)}
                    disabled={!canInteract}
                    className={`text-xs font-semibold transition hover:text-pink-500 disabled:opacity-50 ${
                      liked ? "text-pink-500" : ""
                    }`}
                    style={{
                      color: liked ? undefined : "var(--text-secondary)",
                    }}
                  >
                    {liked ? "♥" : "♡"} {reply.likes}
                  </button>

                  {canInteract && (
                    <button
                      type="button"
                      onClick={() =>
                        startReply(reply.id, reply.author.username)
                      }
                      className="text-xs font-semibold transition hover:text-cyan-500"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      Reply
                    </button>
                  )}

                  {own && canEdit(reply.createdAt) && (
                    <button
                      type="button"
                      onClick={() => startEditing(reply)}
                      className="text-xs font-semibold transition hover:text-cyan-500"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      Edit
                    </button>
                  )}

                  {own && (
                    <button
                      type="button"
                      onClick={() => deleteReply(reply.id)}
                      className="text-xs font-semibold text-red-500 transition hover:text-red-400"
                    >
                      Delete
                    </button>
                  )}
                </div>
              )}

              {replyingTo === reply.id && renderReplyBox()}

              {reply.replies && reply.replies.length > 0 && (
                <div>{renderReplies(reply.replies, depth + 1)}</div>
              )}
            </div>
          </div>
        </div>
      );
    });

  const totalReplies = countReplies(comments);

  return (
    <section
      className="mt-5 border-t pt-5"
      style={{ borderColor: "var(--border)" }}
    >
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-bold">
          Replies ({totalReplies})
        </h3>

        {canInteract && (
          <button
            type="button"
            onClick={() =>
              startReply(null, discussionAuthor.username)
            }
            className="rounded-lg bg-cyan-500/10 px-3 py-2 text-xs font-semibold text-cyan-500 transition hover:bg-cyan-500/20"
          >
            ↩ Reply
          </button>
        )}
      </div>

      {showRootReplyBox && renderReplyBox()}

      {!canInteract && (
        <p
          className="mt-3 text-xs"
          style={{ color: "var(--text-secondary)" }}
        >
          Join this community to reply to discussions.
        </p>
      )}

      {comments.length > 0 ? (
        <div className="mt-4">
          {renderReplies(comments)}
        </div>
      ) : (
        !showRootReplyBox && (
          <p
            className="mt-4 text-center text-sm"
            style={{ color: "var(--text-secondary)" }}
          >
            No replies yet. Be the first to reply.
          </p>
        )
      )}
    </section>
  );
}

export default CommunityDiscussionComments;

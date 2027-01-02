
import { useState } from "react";
import type { ReactNode } from "react";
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
  const username = user.username?.trim() || "";
  const fullName = user.fullName?.trim() || username;

  const [replyText, setReplyText] = useState("");
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [showRootReplyBox, setShowRootReplyBox] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState("");

  const isOwnReply = (reply: CommentType) =>
    Boolean(username) &&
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
    setEditingText("");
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

    const alreadyLiked = (reply.likedBy || []).some(
      (name) => name.toLowerCase() === username.toLowerCase()
    );

    onChange(
      updateReplyTree(comments, reply.id, (item) => {
        const currentLikedBy = item.likedBy || [];

        return {
          ...item,
          likedBy: alreadyLiked
            ? currentLikedBy.filter(
                (name) =>
                  name.toLowerCase() !== username.toLowerCase()
              )
            : [...currentLikedBy, username],
          likes: Math.max(
            0,
            item.likes + (alreadyLiked ? -1 : 1)
          ),
        };
      })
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

    if (editingId === replyId) {
      setEditingId(null);
      setEditingText("");
    }

    if (replyingTo === replyId) {
      cancelReply();
    }
  };

  const renderReplyBox = () => (
    <div className="kdc-composer">
      <textarea
        value={replyText}
        onChange={(event) => setReplyText(event.target.value)}
        rows={3}
        maxLength={2000}
        autoFocus
        placeholder="Write your reply..."
        aria-label="Write your reply"
      />

      <div className="kdc-composer-footer">
        <span>{replyText.length}/2000</span>

        <div className="kdc-composer-actions">
          <button
            type="button"
            onClick={cancelReply}
            className="kdc-button kdc-button-secondary"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={createReply}
            disabled={!replyText.trim()}
            className="kdc-button kdc-button-primary"
          >
            Send Reply
          </button>
        </div>
      </div>
    </div>
  );

  const renderReplies = (
    items: CommentType[],
    depth = 0
  ): ReactNode =>
    items.map((reply) => {
      const own = isOwnReply(reply);

      const liked = (reply.likedBy || []).some(
        (name) => name.toLowerCase() === username.toLowerCase()
      );

      const editing = editingId === reply.id;

      const displayName =
        reply.author.fullName || reply.author.username;

      const nestedDepth = Math.min(depth, 2);

      return (
        <div
          key={reply.id}
          className={`kdc-reply ${depth > 0 ? "kdc-nested-reply" : ""}`}
          style={{
            marginLeft:
              nestedDepth === 0
                ? 0
                : `min(${nestedDepth * 15}px, 8vw)`,
          }}
        >
          <div className="kdc-reply-content">
            {reply.author.profileImage ? (
              <img
                src={reply.author.profileImage}
                alt={displayName}
                className="kdc-avatar"
                loading="lazy"
              />
            ) : (
              <div className="kdc-avatar kdc-avatar-fallback">
                {getInitial(displayName)}
              </div>
            )}

            <div className="kdc-reply-body">
              <div className="kdc-author-line">
                <span className="kdc-author-name">
                  {displayName}
                </span>

                <span className="kdc-username">
                  @{reply.author.username}
                </span>

                <span className="kdc-date">
                  {formatDate(reply.createdAt)}
                </span>

                {reply.editedAt && (
                  <span className="kdc-edited">
                    Edited
                  </span>
                )}
              </div>

              {editing ? (
                <div className="kdc-edit-box">
                  <textarea
                    value={editingText}
                    onChange={(event) =>
                      setEditingText(event.target.value)
                    }
                    rows={3}
                    maxLength={2000}
                    autoFocus
                    aria-label="Edit reply"
                  />

                  <div className="kdc-edit-actions">
                    <button
                      type="button"
                      onClick={() => saveEdit(reply.id)}
                      disabled={!editingText.trim()}
                      className="kdc-button kdc-button-primary"
                    >
                      Save
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(null);
                        setEditingText("");
                      }}
                      className="kdc-button kdc-button-secondary"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <p className="kdc-message">
                  {reply.content}
                </p>
              )}

              {!editing && (
                <div className="kdc-actions">
                  <button
                    type="button"
                    onClick={() => toggleLike(reply)}
                    disabled={!canInteract}
                    className={`kdc-action ${
                      liked ? "kdc-liked" : ""
                    }`}
                    aria-label={liked ? "Unlike reply" : "Like reply"}
                    aria-pressed={liked}
                  >
                    <span>{liked ? "♥" : "♡"}</span>
                    {reply.likes}
                  </button>

                  {canInteract && (
                    <button
                      type="button"
                      onClick={() =>
                        startReply(reply.id, reply.author.username)
                      }
                      className="kdc-action"
                    >
                      Reply
                    </button>
                  )}

                  {own && canEdit(reply.createdAt) && (
                    <button
                      type="button"
                      onClick={() => startEditing(reply)}
                      className="kdc-action"
                    >
                      Edit
                    </button>
                  )}

                  {own && (
                    <button
                      type="button"
                      onClick={() => deleteReply(reply.id)}
                      className="kdc-action kdc-delete-action"
                    >
                      Delete
                    </button>
                  )}
                </div>
              )}

              {replyingTo === reply.id && renderReplyBox()}

              {reply.replies && reply.replies.length > 0 && (
                <div className="kdc-nested-list">
                  {renderReplies(reply.replies, depth + 1)}
                </div>
              )}
            </div>
          </div>
        </div>
      );
    });

  const totalReplies = countReplies(comments);

  return (
    <section className="kizuna-discussion-comments">
      <div className="kdc-heading">
        <div>
          <h3>Discussion replies</h3>
          <span>{totalReplies} replies</span>
        </div>

        {canInteract && (
          <button
            type="button"
            onClick={() =>
              startReply(null, discussionAuthor.username)
            }
            className="kdc-root-reply"
          >
            <span aria-hidden="true">↩</span>
            Reply
          </button>
        )}
      </div>

      {showRootReplyBox && renderReplyBox()}

      {!canInteract && (
        <p className="kdc-notice">
          Join this community to reply to discussions.
        </p>
      )}

      {comments.length > 0 ? (
        <div className="kdc-reply-list">
          {renderReplies(comments)}
        </div>
      ) : (
        !showRootReplyBox && (
          <div className="kdc-empty">
            <span className="kdc-empty-icon">✦</span>
            <p>No replies yet</p>
            <span>Be the first to join the conversation.</span>
          </div>
        )
      )}

      <style>{`
        .kizuna-discussion-comments {
          --kdc-accent: #78aaa3;
          --kdc-accent-soft: rgba(120, 170, 163, 0.12);
          --kdc-muted: var(--text-secondary);
          margin-top: 22px;
          padding-top: 19px;
          border-top: 1px solid var(--border);
          color: var(--text-primary);
          min-width: 0;
        }

        .kdc-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 17px;
        }

        .kdc-heading h3 {
          margin: 0;
          font-size: 14px;
          font-weight: 750;
          letter-spacing: -0.2px;
        }

        .kdc-heading > div > span {
          display: block;
          margin-top: 4px;
          color: var(--kdc-muted);
          font-size: 11px;
        }

        .kdc-root-reply {
          min-height: 38px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          padding: 8px 13px;
          border: 1px solid rgba(120, 170, 163, 0.2);
          border-radius: 11px;
          color: var(--kdc-accent);
          background: var(--kdc-accent-soft);
          font-size: 12px;
          font-weight: 700;
          transition: background 150ms ease;
        }

        .kdc-root-reply:hover {
          background: rgba(120, 170, 163, 0.2);
        }

        .kdc-notice {
          margin: 12px 0;
          padding: 12px 14px;
          border: 1px solid var(--border);
          border-radius: 12px;
          color: var(--kdc-muted);
          background: var(--bg-secondary);
          font-size: 12px;
          line-height: 1.5;
        }

        .kdc-reply-list {
          display: flex;
          flex-direction: column;
          gap: 16px;
          min-width: 0;
        }

        .kdc-reply {
          position: relative;
          min-width: 0;
        }

        .kdc-reply-content {
          display: flex;
          align-items: flex-start;
          gap: 11px;
          min-width: 0;
        }

        .kdc-avatar {
          width: 35px;
          height: 35px;
          flex-shrink: 0;
          border: 1px solid rgba(120, 170, 163, 0.3);
          border-radius: 50%;
          object-fit: cover;
          background: var(--bg-secondary);
        }

        .kdc-avatar-fallback {
          display: grid;
          place-items: center;
          color: var(--kdc-accent);
          background: var(--kdc-accent-soft);
          font-size: 13px;
          font-weight: 750;
        }

        .kdc-reply-body {
          min-width: 0;
          flex: 1;
        }

        .kdc-author-line {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 4px 8px;
          min-width: 0;
        }

        .kdc-author-name {
          color: var(--text-primary);
          font-size: 12px;
          font-weight: 750;
        }

        .kdc-username,
        .kdc-date,
        .kdc-edited {
          color: var(--kdc-muted);
          font-size: 10px;
        }

        .kdc-edited {
          padding: 2px 6px;
          border-radius: 5px;
          background: var(--bg-secondary);
        }

        .kdc-message {
          margin: 7px 0 0;
          color: var(--text-primary);
          font-size: 13px;
          line-height: 1.65;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
        }

        .kdc-actions {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 5px 15px;
          margin-top: 8px;
        }

        .kdc-action {
          min-height: 30px;
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 4px 2px;
          border: 0;
          color: var(--kdc-muted);
          background: transparent;
          font-size: 11px;
          font-weight: 650;
          cursor: pointer;
          transition: color 150ms ease;
        }

        .kdc-action:hover:not(:disabled) {
          color: var(--kdc-accent);
        }

        .kdc-action:disabled {
          cursor: not-allowed;
          opacity: 0.5;
        }

        .kdc-action span {
          font-size: 15px;
        }

        .kdc-action.kdc-liked {
          color: #e47c91;
        }

        .kdc-action.kdc-delete-action {
          color: #d98787;
        }

        .kdc-nested-list {
          display: flex;
          flex-direction: column;
          gap: 13px;
          margin-top: 13px;
          padding-left: 11px;
          border-left: 1px solid rgba(120, 170, 163, 0.2);
        }

        .kdc-composer,
        .kdc-edit-box {
          margin-top: 12px;
          padding: 12px;
          border: 1px solid var(--border);
          border-radius: 14px;
          background: var(--bg-secondary);
        }

        .kdc-composer textarea,
        .kdc-edit-box textarea {
          width: 100%;
          min-height: 75px;
          display: block;
          resize: vertical;
          padding: 10px 11px;
          border: 1px solid var(--border);
          border-radius: 10px;
          outline: none;
          color: var(--text-primary);
          background: var(--bg-card);
          font-family: inherit;
          font-size: 13px;
          line-height: 1.5;
        }

        .kdc-composer textarea:focus,
        .kdc-edit-box textarea:focus {
          border-color: var(--kdc-accent);
          box-shadow: 0 0 0 3px rgba(120, 170, 163, 0.1);
        }

        .kdc-composer-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          margin-top: 10px;
        }

        .kdc-composer-footer > span {
          color: var(--kdc-muted);
          font-size: 10px;
        }

        .kdc-composer-actions,
        .kdc-edit-actions {
          display: flex;
          align-items: center;
          justify-content: flex-end;
          flex-wrap: wrap;
          gap: 7px;
        }

        .kdc-edit-actions {
          margin-top: 9px;
        }

        .kdc-button {
          min-height: 35px;
          padding: 8px 12px;
          border: 1px solid transparent;
          border-radius: 9px;
          font-family: inherit;
          font-size: 11px;
          font-weight: 700;
          cursor: pointer;
          transition: background 150ms ease, opacity 150ms ease;
        }

        .kdc-button:disabled {
          cursor: not-allowed;
          opacity: 0.45;
        }

        .kdc-button-primary {
          color: #10201f;
          background: var(--kdc-accent);
        }

        .kdc-button-primary:hover:not(:disabled) {
          background: #91bdb5;
        }

        .kdc-button-secondary {
          border-color: var(--border);
          color: var(--text-secondary);
          background: transparent;
        }

        .kdc-button-secondary:hover {
          background: var(--bg-card);
        }

        .kdc-empty {
          display: flex;
          flex-direction: column;
          align-items: center;
          padding: 25px 12px;
          border: 1px dashed var(--border);
          border-radius: 14px;
          background: var(--bg-secondary);
          text-align: center;
        }

        .kdc-empty-icon {
          display: grid;
          width: 35px;
          height: 35px;
          place-items: center;
          margin-bottom: 9px;
          border-radius: 50%;
          color: var(--kdc-accent);
          background: var(--kdc-accent-soft);
          font-size: 17px;
        }

        .kdc-empty p {
          margin: 0;
          color: var(--text-primary);
          font-size: 12px;
          font-weight: 700;
        }

        .kdc-empty > span:last-child {
          margin-top: 5px;
          color: var(--kdc-muted);
          font-size: 11px;
        }

        .kizuna-discussion-comments button:focus-visible {
          outline: 2px solid var(--kdc-accent);
          outline-offset: 3px;
        }

        @media (max-width: 480px) {
          .kizuna-discussion-comments {
            margin-top: 18px;
            padding-top: 16px;
          }

          .kdc-heading {
            margin-bottom: 14px;
          }

          .kdc-reply-content {
            gap: 9px;
          }

          .kdc-avatar {
            width: 32px;
            height: 32px;
          }

          .kdc-author-line {
            gap: 3px 6px;
          }

          .kdc-actions {
            gap: 3px 13px;
          }

          .kdc-action {
            min-height: 34px;
          }

          .kdc-nested-list {
            padding-left: 8px;
          }

          .kdc-composer {
            padding: 10px;
          }
        }

        @media (max-width: 350px) {
          .kdc-heading h3 {
            font-size: 13px;
          }

          .kdc-root-reply {
            padding: 7px 10px;
          }

          .kdc-username,
          .kdc-date {
            font-size: 9px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .kizuna-discussion-comments *,
          .kizuna-discussion-comments *::before,
          .kizuna-discussion-comments *::after {
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>
    </section>
  );
}

export default CommunityDiscussionComments;

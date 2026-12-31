
import { useState } from "react";
import type { Comment as CommentType } from "../types/post";

import {
  addComment,
  updateComment,
  deleteComment,
  addReply,
  updateReply,
  deleteReply,
  toggleCommentLike,
  getPosts,
} from "../services/postService";

import { createNotification } from "../services/notificationService";

type CommentsProps = {
  postId: string;
  comments: CommentType[];
};

type LoggedInUser = {
  fullName: string;
  username: string;
  profileImage?: string;
};

function getLoggedInUser(): LoggedInUser | null {
  try {
    const savedUser = sessionStorage.getItem("kizunaUser");

    if (!savedUser) return null;

    return JSON.parse(savedUser) as LoggedInUser;
  } catch {
    return null;
  }
}

function Comments({ postId, comments }: CommentsProps) {
  const [newComment, setNewComment] = useState("");
  const [error, setError] = useState("");

  const [currentUsername] = useState(
    () => getLoggedInUser()?.username ?? null
  );

  const [editingCommentId, setEditingCommentId] =
    useState<string | null>(null);

  const [editedContent, setEditedContent] = useState("");

  const [showDeleteConfirmation, setShowDeleteConfirmation] =
    useState<string | null>(null);

  const [replyingTo, setReplyingTo] =
    useState<string | null>(null);

  const [replyContent, setReplyContent] = useState("");

  const [editingReplyId, setEditingReplyId] =
    useState<string | null>(null);

  const [editedReplyContent, setEditedReplyContent] = useState("");

  const [showDeleteReplyConfirmation, setShowDeleteReplyConfirmation] =
    useState<{
      commentId: string;
      replyId: string;
    } | null>(null);

  function refreshPosts() {
    window.dispatchEvent(new Event("kizunaPostsUpdated"));
  }

  function isCommentAuthor(comment: CommentType) {
    return currentUsername === comment.author.username;
  }

  function isReplyAuthor(reply: CommentType) {
    return currentUsername === reply.author.username;
  }

  function canEditComment(comment: CommentType) {
    const elapsedTime =
      Date.now() - new Date(comment.createdAt).getTime();

    return elapsedTime >= 0 && elapsedTime <= 20 * 60 * 1000;
  }

  function canEditReply(reply: CommentType) {
    const elapsedTime =
      Date.now() - new Date(reply.createdAt).getTime();

    return elapsedTime >= 0 && elapsedTime <= 20 * 60 * 1000;
  }

  function notifyPostAuthor(user: LoggedInUser, message: string) {
    try {
      const post = getPosts().find((item) => item.id === postId);

      if (!post) return;

      createNotification({
        recipientUsername: post.author.username,
        actorUsername: user.username,
        actorName: user.fullName || user.username,
        ...(user.profileImage
          ? { actorProfileImage: user.profileImage }
          : {}),
        type: "comment",
        message,
        targetId: postId,
        targetType: "post",
      });
    } catch {
      // Notification failure should not prevent the comment from being saved.
    }
  }

  function notifyCommentAuthor(user: LoggedInUser, comment: CommentType) {
    try {
      createNotification({
        recipientUsername: comment.author.username,
        actorUsername: user.username,
        actorName: user.fullName || user.username,
        ...(user.profileImage
          ? { actorProfileImage: user.profileImage }
          : {}),
        type: "reply",
        message: "replied to your comment.",
        targetId: comment.id,
        targetType: "comment",
      });
    } catch {
      // Notification failure should not prevent the reply from being saved.
    }
  }

  function handleAddComment() {
    if (!newComment.trim()) return;

    try {
      const user = getLoggedInUser();

      if (!user) {
        setError("Please log in to comment.");
        return;
      }

      const comment: CommentType = {
        id: crypto.randomUUID(),
        author: {
          fullName: user.fullName,
          username: user.username,
          ...(user.profileImage && {
            profileImage: user.profileImage,
          }),
        },
        content: newComment.trim(),
        createdAt: new Date().toISOString(),
        likes: 0,
        likedBy: [],
        replies: [],
      };

      addComment(postId, comment);
      notifyPostAuthor(user, "commented on your post.");
      refreshPosts();

      setNewComment("");
      setError("");
    } catch {
      setError("Unable to add your comment. Please try again.");
    }
  }

  function handleEditComment(comment: CommentType) {
    if (!canEditComment(comment)) {
      setError("The 20-minute editing period has expired.");
      return;
    }

    setEditingCommentId(comment.id);
    setEditedContent(comment.content);
    setError("");
  }

  function handleSaveEdit(comment: CommentType) {
    if (!canEditComment(comment)) {
      setError("The 20-minute editing period has expired.");
      setEditingCommentId(null);
      return;
    }

    if (!editedContent.trim()) {
      setError("Comment cannot be empty.");
      return;
    }

    updateComment(postId, comment.id, editedContent.trim());
    refreshPosts();

    setEditingCommentId(null);
    setEditedContent("");
    setError("");
  }

  function handleDeleteComment(commentId: string) {
    deleteComment(postId, commentId);
    refreshPosts();

    setShowDeleteConfirmation(null);
    setError("");
  }

  function handleAddReply(commentId: string) {
    if (!replyContent.trim()) return;

    try {
      const user = getLoggedInUser();

      if (!user) {
        setError("Please log in to reply.");
        return;
      }

      const originalComment = comments.find(
        (comment) => comment.id === commentId
      );

      const reply: CommentType = {
        id: crypto.randomUUID(),
        author: {
          fullName: user.fullName,
          username: user.username,
          ...(user.profileImage && {
            profileImage: user.profileImage,
          }),
        },
        content: replyContent.trim(),
        createdAt: new Date().toISOString(),
        likes: 0,
        likedBy: [],
        replies: [],
      };

      addReply(postId, commentId, reply);

      if (originalComment) {
        notifyCommentAuthor(user, originalComment);
      }

      refreshPosts();

      setReplyContent("");
      setReplyingTo(null);
      setError("");
    } catch {
      setError("Unable to add your reply. Please try again.");
    }
  }

  function handleEditReply(reply: CommentType) {
    if (!canEditReply(reply)) {
      setError("The 20-minute editing period has expired.");
      return;
    }

    setEditingReplyId(reply.id);
    setEditedReplyContent(reply.content);
    setError("");
  }

  function handleSaveReplyEdit(commentId: string, reply: CommentType) {
    if (!canEditReply(reply)) {
      setError("The 20-minute editing period has expired.");
      setEditingReplyId(null);
      return;
    }

    if (!editedReplyContent.trim()) {
      setError("Reply cannot be empty.");
      return;
    }

    updateReply(
      postId,
      commentId,
      reply.id,
      editedReplyContent.trim()
    );

    refreshPosts();

    setEditingReplyId(null);
    setEditedReplyContent("");
    setError("");
  }

  function handleDeleteReply(commentId: string, replyId: string) {
    deleteReply(postId, commentId, replyId);
    refreshPosts();

    setShowDeleteReplyConfirmation(null);
    setError("");
  }

  function handleToggleCommentLike(commentId: string) {
    if (!currentUsername) {
      setError("Please log in to like comments.");
      return;
    }

    toggleCommentLike(postId, commentId, currentUsername);
    refreshPosts();
  }

  function handleToggleReplyLike(commentId: string, replyId: string) {
    if (!currentUsername) {
      setError("Please log in to like replies.");
      return;
    }

    toggleCommentLike(postId, commentId, currentUsername, replyId);
    refreshPosts();
  }

  function ProfileImage({
    author,
  }: {
    author: CommentType["author"];
  }) {
    return (
      <div
        className="h-9 w-9 shrink-0 overflow-hidden rounded-full p-[1.5px] sm:h-9 sm:w-9"
        style={{
          background:
            "linear-gradient(135deg, #78AAA3, #A3C4B5, #83B8C2)",
        }}
      >
        {author.profileImage ? (
          <img
            src={author.profileImage}
            alt={author.fullName}
            className="h-full w-full rounded-full object-cover"
          />
        ) : (
          <div
            className="flex h-full w-full items-center justify-center rounded-full text-xs font-bold"
            style={{
              backgroundColor: "var(--bg-secondary)",
              color: "#A3C4B5",
            }}
          >
            {author.fullName.charAt(0).toUpperCase()}
          </div>
        )}
      </div>
    );
  }

  const inputClass =
    "min-w-0 w-full flex-1 rounded-xl border bg-[var(--bg-secondary)] px-4 py-3 text-sm text-[var(--text-primary)] outline-none transition placeholder:text-[var(--text-secondary)] focus:ring-2";

  const editInputClass =
    "w-full rounded-xl border bg-[var(--bg-secondary)] p-3 text-sm text-[var(--text-primary)] outline-none transition focus:ring-2";

  const cancelButtonClass =
    "rounded-lg px-3 py-2 text-xs font-medium text-[var(--text-secondary)] transition hover:bg-[var(--bg-secondary)]";

  const seaGlassButtonClass =
    "rounded-lg px-4 py-2 text-xs font-semibold transition hover:brightness-110 active:scale-[0.98]";

  const modalClass =
    "w-full max-w-sm rounded-2xl border bg-[var(--bg-card)] p-5 shadow-2xl sm:p-6";

  const seaGlassStyle = {
    borderColor: "rgba(120,170,163,0.45)",
    outlineColor: "#78AAA3",
  };

  const primaryButtonStyle = {
    backgroundColor: "#78AAA3",
    color: "#0B1118",
  };

  return (
    <section className="mt-4 min-w-0 text-[var(--text-primary)] sm:mt-4">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-sm font-bold tracking-tight sm:text-base">
          Comments
          <span
            className="ml-2 rounded-full px-2 py-0.5 text-xs font-semibold"
            style={{
              backgroundColor: "rgba(120,170,163,0.13)",
              color: "#A3C4B5",
            }}
          >
            {comments.length}
          </span>
        </h3>
      </div>

      {/* Add Comment */}
      <div className="flex min-w-0 flex-col gap-2.5 sm:flex-row sm:gap-3">
        <input
          type="text"
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") handleAddComment();
          }}
          placeholder="Share your thoughts..."
          className={inputClass}
          style={seaGlassStyle}
        />

        <button
          onClick={handleAddComment}
          disabled={!newComment.trim()}
          className="min-h-11 w-full shrink-0 rounded-xl px-5 py-2.5 text-sm font-semibold transition hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 sm:min-h-0 sm:w-auto"
          style={primaryButtonStyle}
        >
          Comment
        </button>
      </div>

      {error && (
        <p
          role="alert"
          className="mt-3 rounded-lg px-3 py-2 text-xs"
          style={{
            backgroundColor: "rgba(239,68,68,0.08)",
            color: "#F87171",
          }}
        >
          {error}
        </p>
      )}

      {/* Comments List */}
      <div className="mt-5 min-w-0 space-y-5">
        {comments.map((comment) => (
          <div key={comment.id} className="min-w-0">
            <div className="flex min-w-0 items-start gap-2.5 sm:gap-3">
              <ProfileImage author={comment.author} />

              <div
                className="min-w-0 flex-1 rounded-2xl border p-3.5 sm:p-4"
                style={{
                  backgroundColor: "var(--bg-secondary)",
                  borderColor: "var(--border)",
                }}
              >
                <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="text-sm font-semibold">
                    {comment.author.fullName}
                  </span>

                  <span className="text-xs text-[var(--text-secondary)]">
                    @{comment.author.username}
                  </span>
                </div>

                {editingCommentId === comment.id ? (
                  <div className="mt-3">
                    <textarea
                      value={editedContent}
                      onChange={(e) => setEditedContent(e.target.value)}
                      rows={3}
                      className={editInputClass}
                      style={seaGlassStyle}
                    />

                    <div className="mt-3 flex justify-end gap-2">
                      <button
                        onClick={() => {
                          setEditingCommentId(null);
                          setEditedContent("");
                        }}
                        className={cancelButtonClass}
                      >
                        Cancel
                      </button>

                      <button
                        onClick={() => handleSaveEdit(comment)}
                        className={seaGlassButtonClass}
                        style={primaryButtonStyle}
                      >
                        Save
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-[var(--text-secondary)]">
                      {comment.content}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="text-[11px] text-[var(--text-secondary)]">
                        {new Date(comment.createdAt).toLocaleString("en-IN")}
                        {comment.editedAt && " · Edited"}
                      </span>

                      <button
                        onClick={() => handleToggleCommentLike(comment.id)}
                        aria-label="Like comment"
                        className={`min-h-8 px-1 text-xs transition ${
                          (comment.likedBy ?? []).includes(currentUsername ?? "")
                            ? "text-pink-500"
                            : "text-[var(--text-secondary)] hover:text-pink-500"
                        }`}
                      >
                        ♥ {comment.likes ?? 0}
                      </button>

                      <button
                        onClick={() => {
                          setReplyingTo(
                            replyingTo === comment.id ? null : comment.id
                          );
                          setReplyContent("");
                        }}
                        className="min-h-8 px-1 text-xs font-medium transition hover:opacity-80"
                        style={{ color: "#A3C4B5" }}
                      >
                        Reply
                      </button>

                      {isCommentAuthor(comment) &&
                        canEditComment(comment) && (
                          <button
                            onClick={() => handleEditComment(comment)}
                            className="min-h-8 px-1 text-xs font-medium transition hover:opacity-80"
                            style={{ color: "#83B8C2" }}
                          >
                            Edit
                          </button>
                        )}

                      {isCommentAuthor(comment) && (
                        <button
                          onClick={() =>
                            setShowDeleteConfirmation(comment.id)
                          }
                          className="min-h-8 px-1 text-xs font-medium text-red-400 transition hover:text-red-300"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Reply Input */}
            {replyingTo === comment.id && (
              <div className="ml-11 mt-3 flex min-w-0 flex-col gap-2 sm:ml-12 sm:flex-row">
                <input
                  type="text"
                  value={replyContent}
                  onChange={(e) => setReplyContent(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      handleAddReply(comment.id);
                    }
                  }}
                  placeholder={`Reply to ${comment.author.fullName}...`}
                  className="min-h-11 min-w-0 w-full flex-1 rounded-xl border bg-[var(--bg-secondary)] px-3 py-2.5 text-sm text-[var(--text-primary)] outline-none transition placeholder:text-[var(--text-secondary)] focus:ring-2"
                  style={seaGlassStyle}
                />

                <button
                  onClick={() => handleAddReply(comment.id)}
                  disabled={!replyContent.trim()}
                  className="min-h-11 w-full shrink-0 rounded-xl px-4 py-2 text-xs font-semibold transition hover:brightness-110 disabled:opacity-40 sm:w-auto"
                  style={primaryButtonStyle}
                >
                  Send reply
                </button>
              </div>
            )}

            {/* Replies */}
            {(comment.replies ?? []).length > 0 && (
              <div
                className="ml-5 mt-4 space-y-3 border-l-2 pl-3 sm:ml-10 sm:pl-4"
                style={{ borderColor: "rgba(120,170,163,0.28)" }}
              >
                {(comment.replies ?? []).map((reply) => (
                  <div
                    key={reply.id}
                    className="flex min-w-0 items-start gap-2.5"
                  >
                    <ProfileImage author={reply.author} />

                    <div
                      className="min-w-0 flex-1 rounded-2xl border p-3 sm:p-3.5"
                      style={{
                        backgroundColor: "var(--bg-card)",
                        borderColor: "var(--border)",
                      }}
                    >
                      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="text-sm font-semibold">
                          {reply.author.fullName}
                        </span>

                        <span className="text-xs text-[var(--text-secondary)]">
                          @{reply.author.username}
                        </span>
                      </div>

                      {editingReplyId === reply.id ? (
                        <div className="mt-3">
                          <textarea
                            value={editedReplyContent}
                            onChange={(e) =>
                              setEditedReplyContent(e.target.value)
                            }
                            rows={2}
                            className={editInputClass}
                            style={seaGlassStyle}
                          />

                          <div className="mt-3 flex justify-end gap-2">
                            <button
                              onClick={() => {
                                setEditingReplyId(null);
                                setEditedReplyContent("");
                              }}
                              className={cancelButtonClass}
                            >
                              Cancel
                            </button>

                            <button
                              onClick={() =>
                                handleSaveReplyEdit(comment.id, reply)
                              }
                              className={seaGlassButtonClass}
                              style={primaryButtonStyle}
                            >
                              Save
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-[var(--text-secondary)]">
                            {reply.content}
                          </p>

                          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
                            <span className="text-[11px] text-[var(--text-secondary)]">
                              {new Date(reply.createdAt).toLocaleString("en-IN")}
                              {reply.editedAt && " · Edited"}
                            </span>

                            <button
                              onClick={() =>
                                handleToggleReplyLike(comment.id, reply.id)
                              }
                              aria-label="Like reply"
                              className={`min-h-8 px-1 text-xs transition ${
                                (reply.likedBy ?? []).includes(currentUsername ?? "")
                                  ? "text-pink-500"
                                  : "text-[var(--text-secondary)] hover:text-pink-500"
                              }`}
                            >
                              ♥ {reply.likes ?? 0}
                            </button>

                            {isReplyAuthor(reply) &&
                              canEditReply(reply) && (
                                <button
                                  onClick={() => handleEditReply(reply)}
                                  className="min-h-8 px-1 text-xs font-medium transition hover:opacity-80"
                                  style={{ color: "#83B8C2" }}
                                >
                                  Edit
                                </button>
                              )}

                            {isReplyAuthor(reply) && (
                              <button
                                onClick={() =>
                                  setShowDeleteReplyConfirmation({
                                    commentId: comment.id,
                                    replyId: reply.id,
                                  })
                                }
                                className="min-h-8 px-1 text-xs font-medium text-red-400 transition hover:text-red-300"
                              >
                                Delete
                              </button>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Delete Comment Confirmation */}
            {showDeleteConfirmation === comment.id && (
              <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 px-4 py-6 backdrop-blur-sm">
                <div
                  className={modalClass}
                  style={{ borderColor: "var(--border)" }}
                >
                  <h2 className="text-lg font-bold">
                    Delete this comment?
                  </h2>

                  <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                    Are you sure you want to delete this comment?
                    This action cannot be undone.
                  </p>

                  <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end sm:gap-3">
                    <button
                      onClick={() => setShowDeleteConfirmation(null)}
                      className="min-h-11 w-full rounded-xl px-4 py-2 text-sm font-medium text-[var(--text-secondary)] transition hover:bg-[var(--bg-secondary)] sm:w-auto"
                    >
                      Cancel
                    </button>

                    <button
                      onClick={() => handleDeleteComment(comment.id)}
                      className="min-h-11 w-full rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-500 sm:w-auto"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Delete Reply Confirmation */}
            {showDeleteReplyConfirmation?.commentId === comment.id && (
              <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 px-4 py-6 backdrop-blur-sm">
                <div
                  className={modalClass}
                  style={{ borderColor: "var(--border)" }}
                >
                  <h2 className="text-lg font-bold">
                    Delete this reply?
                  </h2>

                  <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                    Are you sure you want to delete this reply?
                    This action cannot be undone.
                  </p>

                  <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end sm:gap-3">
                    <button
                      onClick={() => setShowDeleteReplyConfirmation(null)}
                      className="min-h-11 w-full rounded-xl px-4 py-2 text-sm font-medium text-[var(--text-secondary)] transition hover:bg-[var(--bg-secondary)] sm:w-auto"
                    >
                      Cancel
                    </button>

                    <button
                      onClick={() =>
                        handleDeleteReply(
                          comment.id,
                          showDeleteReplyConfirmation.replyId
                        )
                      }
                      className="min-h-11 w-full rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-500 sm:w-auto"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

export default Comments;

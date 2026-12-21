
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
} from "../services/postService";

type CommentsProps = {
  postId: string;
  comments: CommentType[];
};

type LoggedInUser = {
  fullName: string;
  username: string;
  profileImage?: string;
};

function Comments({ postId, comments }: CommentsProps) {
  const [newComment, setNewComment] = useState("");
  const [error, setError] = useState("");

  // Logged-in user
  const [currentUsername] = useState(() => {
    try {
      const savedUser = localStorage.getItem("kizunaUser");

      if (!savedUser) return null;

      const user = JSON.parse(savedUser) as {
        username: string;
      };

      return user.username;
    } catch {
      return null;
    }
  });

  // Comment states
  const [editingCommentId, setEditingCommentId] =
    useState<string | null>(null);

  const [editedContent, setEditedContent] = useState("");

  const [showDeleteConfirmation, setShowDeleteConfirmation] =
    useState<string | null>(null);

  // Reply states
  const [replyingTo, setReplyingTo] =
    useState<string | null>(null);

  const [replyContent, setReplyContent] = useState("");

  const [editingReplyId, setEditingReplyId] =
    useState<string | null>(null);

  const [editedReplyContent, setEditedReplyContent] =
    useState("");

  const [showDeleteReplyConfirmation, setShowDeleteReplyConfirmation] =
    useState<{
      commentId: string;
      replyId: string;
    } | null>(null);

  // Refresh other components
  function refreshPosts() {
    window.dispatchEvent(new Event("kizunaPostsUpdated"));
  }

  // Ownership checks
  function isCommentAuthor(comment: CommentType) {
    return currentUsername === comment.author.username;
  }

  function isReplyAuthor(reply: CommentType) {
    return currentUsername === reply.author.username;
  }

  // 20-minute editing deadline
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

  // Add comment
  function handleAddComment() {
    if (!newComment.trim()) return;

    try {
      const savedUser = localStorage.getItem("kizunaUser");

      if (!savedUser) {
        setError("Please log in to comment.");
        return;
      }

      const user = JSON.parse(savedUser) as LoggedInUser;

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
      refreshPosts();

      setNewComment("");
      setError("");
    } catch {
      setError("Unable to add your comment. Please try again.");
    }
  }

  // Edit comment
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

  // Delete comment
  function handleDeleteComment(commentId: string) {
    deleteComment(postId, commentId);
    refreshPosts();

    setShowDeleteConfirmation(null);
    setError("");
  }

  // Add reply
  function handleAddReply(commentId: string) {
    if (!replyContent.trim()) return;

    try {
      const savedUser = localStorage.getItem("kizunaUser");

      if (!savedUser) {
        setError("Please log in to reply.");
        return;
      }

      const user = JSON.parse(savedUser) as LoggedInUser;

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
      refreshPosts();

      setReplyContent("");
      setReplyingTo(null);
      setError("");
    } catch {
      setError("Unable to add your reply. Please try again.");
    }
  }

  // Edit reply
  function handleEditReply(reply: CommentType) {
    if (!canEditReply(reply)) {
      setError("The 20-minute editing period has expired.");
      return;
    }

    setEditingReplyId(reply.id);
    setEditedReplyContent(reply.content);
    setError("");
  }

  function handleSaveReplyEdit(
    commentId: string,
    reply: CommentType
  ) {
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

  // Delete reply
  function handleDeleteReply(commentId: string, replyId: string) {
    deleteReply(postId, commentId, replyId);
    refreshPosts();

    setShowDeleteReplyConfirmation(null);
    setError("");
  }

  // Like comment
  function handleToggleCommentLike(commentId: string) {
    if (!currentUsername) {
      setError("Please log in to like comments.");
      return;
    }

    toggleCommentLike(postId, commentId, currentUsername);
    refreshPosts();
  }

  // Like reply
  function handleToggleReplyLike(commentId: string, replyId: string) {
    if (!currentUsername) {
      setError("Please log in to like replies.");
      return;
    }

    toggleCommentLike(
      postId,
      commentId,
      currentUsername,
      replyId
    );

    refreshPosts();
  }

  // Reusable profile image
  function ProfileImage({
    author,
  }: {
    author: CommentType["author"];
  }) {
    return author.profileImage ? (
      <img
        src={author.profileImage}
        alt={author.fullName}
        className="h-9 w-9 shrink-0 rounded-full object-cover"
      />
    ) : (
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-violet-600 text-sm font-bold text-white">
        {author.fullName.charAt(0).toUpperCase()}
      </div>
    );
  }

  return (
    <section className="mt-4">

      {/* Comments Heading */}
      <h3 className="mb-3 font-semibold text-white">
        Comments ({comments.length})
      </h3>

      {/* Add Comment */}
      <div className="flex gap-3">

        <input
          type="text"
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") handleAddComment();
          }}
          placeholder="Write a comment..."
          className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none focus:border-violet-500"
        />

        <button
          onClick={handleAddComment}
          disabled={!newComment.trim()}
          className="rounded-xl bg-violet-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Comment
        </button>

      </div>

      {/* Error Message */}
      {error && (
        <p className="mt-2 text-sm text-red-400">
          {error}
        </p>
      )}

      {/* Display Comments */}
      <div className="mt-4 space-y-4">

        {comments.map((comment) => (

          <div key={comment.id}>

            {/* Main Comment */}
            <div className="flex items-start gap-3">

              <ProfileImage author={comment.author} />

              <div className="min-w-0 flex-1 rounded-xl bg-slate-950 p-3">

                {/* Author */}
                <div className="flex flex-wrap items-center gap-2">

                  <span className="text-sm font-semibold text-white">
                    {comment.author.fullName}
                  </span>

                  <span className="text-xs text-gray-500">
                    @{comment.author.username}
                  </span>

                </div>

                {/* Comment Editing */}
                {editingCommentId === comment.id ? (

                  <div className="mt-3">

                    <textarea
                      value={editedContent}
                      onChange={(e) => setEditedContent(e.target.value)}
                      rows={3}
                      className="w-full rounded-lg border border-slate-700 bg-slate-900 p-3 text-sm text-white outline-none focus:border-violet-500"
                    />

                    <div className="mt-2 flex justify-end gap-2">

                      <button
                        onClick={() => {
                          setEditingCommentId(null);
                          setEditedContent("");
                        }}
                        className="rounded-lg px-3 py-1.5 text-xs text-gray-300 hover:bg-slate-800"
                      >
                        Cancel
                      </button>

                      <button
                        onClick={() => handleSaveEdit(comment)}
                        className="rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-violet-500"
                      >
                        Save
                      </button>

                    </div>

                  </div>

                ) : (

                  <>
                    <p className="mt-1 whitespace-pre-wrap break-words text-sm text-gray-300">
                      {comment.content}
                    </p>

                    {/* Comment Actions */}
                    <div className="mt-2 flex flex-wrap items-center gap-3">

                      <span className="text-xs text-gray-500">
                        {new Date(comment.createdAt).toLocaleString("en-IN")}
                        {comment.editedAt && " · Edited"}
                      </span>

                      <button
                        onClick={() => handleToggleCommentLike(comment.id)}
                        className={`text-xs ${
                          (comment.likedBy ?? []).includes(currentUsername ?? "")
                            ? "text-pink-400"
                            : "text-gray-400 hover:text-pink-400"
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
                        className="text-xs text-violet-400 hover:text-violet-300"
                      >
                        Reply
                      </button>

                      {isCommentAuthor(comment) &&
                        canEditComment(comment) && (
                          <button
                            onClick={() => handleEditComment(comment)}
                            className="text-xs text-violet-400 hover:text-violet-300"
                          >
                            Edit
                          </button>
                        )}

                      {isCommentAuthor(comment) && (
                        <button
                          onClick={() =>
                            setShowDeleteConfirmation(comment.id)
                          }
                          className="text-xs text-red-400 hover:text-red-300"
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
              <div className="ml-12 mt-3 flex gap-2">

                <input
                  type="text"
                  value={replyContent}
                  onChange={(e) => setReplyContent(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      handleAddReply(comment.id);
                    }
                  }}
                  placeholder="Write a reply..."
                  className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-violet-500"
                />

                <button
                  onClick={() => handleAddReply(comment.id)}
                  disabled={!replyContent.trim()}
                  className="rounded-lg bg-violet-600 px-3 py-2 text-xs font-medium text-white hover:bg-violet-500 disabled:opacity-40"
                >
                  Send
                </button>

              </div>
            )}

            {/* Display Replies */}
            {(comment.replies ?? []).length > 0 && (

              <div className="ml-10 mt-3 space-y-3 border-l border-slate-800 pl-4">

                {(comment.replies ?? []).map((reply) => (

                  <div key={reply.id} className="flex items-start gap-3">

                    <ProfileImage author={reply.author} />

                    <div className="min-w-0 flex-1 rounded-xl bg-slate-900 p-3">

                      {/* Reply Author */}
                      <div className="flex flex-wrap items-center gap-2">

                        <span className="text-sm font-semibold text-white">
                          {reply.author.fullName}
                        </span>

                        <span className="text-xs text-gray-500">
                          @{reply.author.username}
                        </span>

                      </div>

                      {/* Reply Editing */}
                      {editingReplyId === reply.id ? (

                        <div className="mt-3">

                          <textarea
                            value={editedReplyContent}
                            onChange={(e) =>
                              setEditedReplyContent(e.target.value)
                            }
                            rows={2}
                            className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-sm text-white outline-none focus:border-violet-500"
                          />

                          <div className="mt-2 flex justify-end gap-2">

                            <button
                              onClick={() => {
                                setEditingReplyId(null);
                                setEditedReplyContent("");
                              }}
                              className="rounded-lg px-3 py-1.5 text-xs text-gray-300 hover:bg-slate-800"
                            >
                              Cancel
                            </button>

                            <button
                              onClick={() =>
                                handleSaveReplyEdit(comment.id, reply)
                              }
                              className="rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-violet-500"
                            >
                              Save
                            </button>

                          </div>

                        </div>

                      ) : (

                        <>
                          <p className="mt-1 whitespace-pre-wrap break-words text-sm text-gray-300">
                            {reply.content}
                          </p>

                          {/* Reply Actions */}
                          <div className="mt-2 flex flex-wrap items-center gap-3">

                            <span className="text-xs text-gray-500">
                              {new Date(reply.createdAt).toLocaleString("en-IN")}
                              {reply.editedAt && " · Edited"}
                            </span>

                            <button
                              onClick={() =>
                                handleToggleReplyLike(comment.id, reply.id)
                              }
                              className={`text-xs ${
                                (reply.likedBy ?? []).includes(currentUsername ?? "")
                                  ? "text-pink-400"
                                  : "text-gray-400 hover:text-pink-400"
                              }`}
                            >
                              ♥ {reply.likes ?? 0}
                            </button>

                            {isReplyAuthor(reply) &&
                              canEditReply(reply) && (
                                <button
                                  onClick={() => handleEditReply(reply)}
                                  className="text-xs text-violet-400 hover:text-violet-300"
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
                                className="text-xs text-red-400 hover:text-red-300"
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

              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4">

                <div className="w-full max-w-sm rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">

                  <h2 className="text-lg font-semibold text-white">
                    Delete this comment?
                  </h2>

                  <p className="mt-3 text-sm text-gray-400">
                    Are you sure you want to delete this comment?
                    This action cannot be undone.
                  </p>

                  <div className="mt-6 flex justify-end gap-3">

                    <button
                      onClick={() => setShowDeleteConfirmation(null)}
                      className="rounded-lg px-4 py-2 text-sm text-gray-300 hover:bg-slate-800"
                    >
                      Cancel
                    </button>

                    <button
                      onClick={() => handleDeleteComment(comment.id)}
                      className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-500"
                    >
                      Delete
                    </button>

                  </div>

                </div>

              </div>
            )}

            {/* Delete Reply Confirmation */}
            {showDeleteReplyConfirmation?.commentId === comment.id && (

              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4">

                <div className="w-full max-w-sm rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">

                  <h2 className="text-lg font-semibold text-white">
                    Delete this reply?
                  </h2>

                  <p className="mt-3 text-sm text-gray-400">
                    Are you sure you want to delete this reply?
                    This action cannot be undone.
                  </p>

                  <div className="mt-6 flex justify-end gap-3">

                    <button
                      onClick={() => setShowDeleteReplyConfirmation(null)}
                      className="rounded-lg px-4 py-2 text-sm text-gray-300 hover:bg-slate-800"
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
                      className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-500"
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

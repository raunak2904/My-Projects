
import type { Post, Comment, PostMedia } from "../types/post";

const POSTS_KEY = "kizunaPosts";

type UpdatedPostData = {
  content: string;
  media: PostMedia[];
  hashtags: string[];
};

// Get all posts
export function getPosts(): Post[] {
  try {
    const savedPosts = localStorage.getItem(POSTS_KEY);

    return savedPosts ? (JSON.parse(savedPosts) as Post[]) : [];
  } catch {
    return [];
  }
}

// Save all posts
export function savePosts(posts: Post[]): void {
  localStorage.setItem(POSTS_KEY, JSON.stringify(posts));
}

// Create a new post
export function createPost(post: Post): void {
  const existingPosts = getPosts();

  const updatedPosts = [post, ...existingPosts];

  savePosts(updatedPosts);
}

// Update an existing post
export function updatePost(
  postId: string,
  updatedData: string | UpdatedPostData
): void {
  const existingPosts = getPosts();

  const updatedPosts = existingPosts.map((post) => {
    if (post.id !== postId) return post;

    // Backward-compatible caption-only update
    if (typeof updatedData === "string") {
      return {
        ...post,
        content: updatedData,
        editedAt: new Date().toISOString(),
      };
    }

    // Complete post update
    return {
      ...post,
      content: updatedData.content,
      media: updatedData.media,
      hashtags: updatedData.hashtags,
      editedAt: new Date().toISOString(),
    };
  });

  savePosts(updatedPosts);
}

// Delete a post
export function deletePost(postId: string): void {
  const existingPosts = getPosts();

  const updatedPosts = existingPosts.filter(
    (post) => post.id !== postId
  );

  savePosts(updatedPosts);
}

// Toggle Like and Unlike on a post
export function toggleLike(
  postId: string,
  username: string
): void {
  const existingPosts = getPosts();

  const updatedPosts = existingPosts.map((post) => {
    if (post.id !== postId) return post;

    const likedBy = post.likedBy ?? [];

    if (likedBy.includes(username)) {
      return {
        ...post,
        likes: Math.max(0, post.likes - 1),
        likedBy: likedBy.filter(
          (user) => user !== username
        ),
      };
    }

    return {
      ...post,
      likes: post.likes + 1,
      likedBy: [...likedBy, username],
    };
  });

  savePosts(updatedPosts);
}

// Add a comment to a post
export function addComment(
  postId: string,
  comment: Comment
): void {
  const existingPosts = getPosts();

  const updatedPosts = existingPosts.map((post) => {
    if (post.id !== postId) return post;

    const commentList = post.commentList ?? [];

    return {
      ...post,
      commentList: [...commentList, comment],
      comments: commentList.length + 1,
    };
  });

  savePosts(updatedPosts);
}

// Add a reply to a comment
export function addReply(
  postId: string,
  commentId: string,
  reply: Comment
): void {
  const existingPosts = getPosts();

  const updatedPosts = existingPosts.map((post) => {
    if (post.id !== postId) return post;

    const commentList = (post.commentList ?? []).map((comment) => {
      if (comment.id !== commentId) return comment;

      return {
        ...comment,
        replies: [...(comment.replies ?? []), reply],
      };
    });

    return {
      ...post,
      commentList,
    };
  });

  savePosts(updatedPosts);
}

// Update an existing reply
export function updateReply(
  postId: string,
  commentId: string,
  replyId: string,
  updatedContent: string
): void {
  const existingPosts = getPosts();

  const updatedPosts = existingPosts.map((post) => {
    if (post.id !== postId) return post;

    const commentList = (post.commentList ?? []).map((comment) => {
      if (comment.id !== commentId) return comment;

      const replies = (comment.replies ?? []).map((reply) => {
        if (reply.id !== replyId) return reply;

        return {
          ...reply,
          content: updatedContent,
          editedAt: new Date().toISOString(),
        };
      });

      return {
        ...comment,
        replies,
      };
    });

    return {
      ...post,
      commentList,
    };
  });

  savePosts(updatedPosts);
}

// Delete an existing reply
export function deleteReply(
  postId: string,
  commentId: string,
  replyId: string
): void {
  const existingPosts = getPosts();

  const updatedPosts = existingPosts.map((post) => {
    if (post.id !== postId) return post;

    const commentList = (post.commentList ?? []).map((comment) => {
      if (comment.id !== commentId) return comment;

      return {
        ...comment,
        replies: (comment.replies ?? []).filter(
          (reply) => reply.id !== replyId
        ),
      };
    });

    return {
      ...post,
      commentList,
    };
  });

  savePosts(updatedPosts);
}

// Like or unlike a comment or reply
export function toggleCommentLike(
  postId: string,
  commentId: string,
  username: string,
  replyId?: string
): void {
  const existingPosts = getPosts();

  const updatedPosts = existingPosts.map((post) => {
    if (post.id !== postId) return post;

    const commentList = (post.commentList ?? []).map((comment) => {
      if (comment.id !== commentId) return comment;

      if (!replyId) {
        const likedBy = comment.likedBy ?? [];
        const alreadyLiked = likedBy.includes(username);

        return {
          ...comment,
          likes: alreadyLiked
            ? Math.max(0, (comment.likes ?? 0) - 1)
            : (comment.likes ?? 0) + 1,
          likedBy: alreadyLiked
            ? likedBy.filter((user) => user !== username)
            : [...likedBy, username],
        };
      }

      const replies = (comment.replies ?? []).map((reply) => {
        if (reply.id !== replyId) return reply;

        const likedBy = reply.likedBy ?? [];
        const alreadyLiked = likedBy.includes(username);

        return {
          ...reply,
          likes: alreadyLiked
            ? Math.max(0, (reply.likes ?? 0) - 1)
            : (reply.likes ?? 0) + 1,
          likedBy: alreadyLiked
            ? likedBy.filter((user) => user !== username)
            : [...likedBy, username],
        };
      });

      return {
        ...comment,
        replies,
      };
    });

    return {
      ...post,
      commentList,
    };
  });

  savePosts(updatedPosts);
}

// Edit an existing comment
export function updateComment(
  postId: string,
  commentId: string,
  updatedContent: string
): void {
  const existingPosts = getPosts();

  const updatedPosts = existingPosts.map((post) => {
    if (post.id !== postId) return post;

    const commentList = (post.commentList ?? []).map((comment) =>
      comment.id === commentId
        ? {
            ...comment,
            content: updatedContent,
            editedAt: new Date().toISOString(),
          }
        : comment
    );

    return {
      ...post,
      commentList,
    };
  });

  savePosts(updatedPosts);
}

// Delete a comment
export function deleteComment(
  postId: string,
  commentId: string
): void {
  const existingPosts = getPosts();

  const updatedPosts = existingPosts.map((post) => {
    if (post.id !== postId) return post;

    const commentList = (post.commentList ?? []).filter(
      (comment) => comment.id !== commentId
    );

    return {
      ...post,
      commentList,
      comments: commentList.length,
    };
  });

  savePosts(updatedPosts);
}

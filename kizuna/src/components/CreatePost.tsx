
import { useCallback, useState } from "react";
import { createPost } from "../services/postService";
import {
  saveMediaFile,
  deleteMediaFile,
} from "../services/mediaStorage";
import type { Post, PostMedia } from "../types/post";
import MediaUploader from "./MediaUploader";
import CaptionEditor from "./CaptionEditor";

type LoggedInUser = {
  fullName: string;
  username: string;
  profileImage?: string;
};

// Get logged-in user from either storage
function getLoggedInUser(): LoggedInUser | null {
  try {
    const savedUser =
      localStorage.getItem("kizunaUser") ||
      sessionStorage.getItem("kizunaUser");

    if (!savedUser) return null;

    return JSON.parse(savedUser) as LoggedInUser;
  } catch {
    return null;
  }
}

function CreatePost() {
  const [postText, setPostText] = useState("");
  const [hashtags, setHashtags] = useState<string[]>([]);
  const [media, setMedia] = useState<PostMedia[]>([]);
  const [files, setFiles] = useState<File[]>([]);

  const [error, setError] = useState("");
  const [isPublishing, setIsPublishing] = useState(false);
  const [uploaderKey, setUploaderKey] = useState(0);

  // Receive selected media and actual files from MediaUploader
  const handleMediaChange = useCallback(
    (updatedMedia: PostMedia[], selectedFiles: File[]) => {
      setMedia(updatedMedia);
      setFiles(selectedFiles);
    },
    []
  );

  async function handlePost() {
    const cleanedCaption = postText.trim();

    if (!cleanedCaption && media.length === 0) {
      setError("Please add a caption, photo or video.");
      return;
    }

    if (isPublishing) return;

    setIsPublishing(true);
    setError("");

    const savedMediaIds: string[] = [];

    try {
      const user = getLoggedInUser();

      if (!user) {
        setError("Please log in to create a post.");
        return;
      }

      if (!user.fullName || !user.username) {
        setError("Your account information is incomplete.");
        return;
      }

      // Save every selected file in IndexedDB
      const storedMedia: PostMedia[] = [];

      for (let index = 0; index < media.length; index++) {
        const item = media[index];
        const file = files[index];

        if (!item || !file) {
          throw new Error("Some selected media files are missing.");
        }

        await saveMediaFile(item.id, file);
        savedMediaIds.push(item.id);

        storedMedia.push({
          ...item,
          url: `indexeddb:${item.id}`,
        });
      }

      // Create the complete post
      const newPost: Post = {
        id: crypto.randomUUID(),

        author: {
          fullName: user.fullName,
          username: user.username,
          ...(user.profileImage && {
            profileImage: user.profileImage,
          }),
        },

        content: cleanedCaption,
        media: storedMedia,
        hashtags,
        createdAt: new Date().toISOString(),
        likes: 0,
        comments: 0,
      };

      createPost(newPost);

      window.dispatchEvent(new Event("kizunaPostsUpdated"));

      // Reset the form after successful publishing
      setPostText("");
      setHashtags([]);
      setMedia([]);
      setFiles([]);
      setUploaderKey((previous) => previous + 1);
      setError("");
    } catch (publishError) {
      console.error("Unable to publish post:", publishError);

      // Clean up files if publishing fails
      await Promise.allSettled(
        savedMediaIds.map((id) => deleteMediaFile(id))
      );

      setError("Unable to publish your post. Please try again.");
    } finally {
      setIsPublishing(false);
    }
  }

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
      <h2 className="mb-4 text-lg font-semibold text-white">
        Create a Post
      </h2>

      {/* Caption and Hashtags */}
      <CaptionEditor
        caption={postText}
        hashtags={hashtags}
        onCaptionChange={setPostText}
        onHashtagsChange={setHashtags}
      />

      {/* Photos and Videos */}
      <MediaUploader
        key={uploaderKey}
        onMediaChange={handleMediaChange}
      />

      {/* Error Message */}
      {error && (
        <p className="mt-3 whitespace-pre-line text-sm text-red-400">
          {error}
        </p>
      )}

      {/* Publish Button */}
      <div className="mt-6 flex items-center justify-between gap-3">
        <p className="text-sm text-slate-400">
          Share your moments with Kizuna.
        </p>

        <button
          type="button"
          onClick={handlePost}
          disabled={
            isPublishing ||
            (!postText.trim() && media.length === 0)
          }
          className="shrink-0 rounded-xl bg-violet-600 px-6 py-2 font-medium text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isPublishing ? "Publishing..." : "Publish Post"}
        </button>
      </div>
    </section>
  );
}

export default CreatePost;

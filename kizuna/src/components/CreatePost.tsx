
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

      setPostText("");
      setHashtags([]);
      setMedia([]);
      setFiles([]);
      setUploaderKey((previous) => previous + 1);
      setError("");
    } catch (publishError) {
      console.error("Unable to publish post:", publishError);

      await Promise.allSettled(
        savedMediaIds.map((id) => deleteMediaFile(id))
      );

      setError("Unable to publish your post. Please try again.");
    } finally {
      setIsPublishing(false);
    }
  }

  return (
    <section
      className="rounded-2xl border p-5 transition-colors duration-300"
      style={{
        backgroundColor: "var(--bg-card)",
        borderColor: "var(--border)",
        color: "var(--text-primary)",
      }}
    >
      <h2
        className="mb-4 text-lg font-semibold"
        style={{ color: "var(--text-primary)" }}
      >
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
        <p className="mt-3 whitespace-pre-line text-sm text-red-500">
          {error}
        </p>
      )}

      {/* Publish Button */}
      <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p
          className="text-sm"
          style={{ color: "var(--text-secondary)" }}
        >
          Share your moments with Kizuna.
        </p>

        <button
          type="button"
          onClick={handlePost}
          disabled={
            isPublishing ||
            (!postText.trim() && media.length === 0)
          }
          className="shrink-0 rounded-xl px-6 py-2.5 font-medium text-white transition duration-200 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-40"
          style={{
            backgroundColor: "var(--accent)",
          }}
        >
          {isPublishing ? "Publishing..." : "Publish Post"}
        </button>
      </div>
    </section>
  );
}

export default CreatePost;

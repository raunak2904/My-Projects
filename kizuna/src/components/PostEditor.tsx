import { useCallback, useState } from "react";
import type { Post, PostMedia } from "../types/post";
import MediaUploader from "./MediaUploader";
import CaptionEditor from "./CaptionEditor";

type PostEditorProps = {
  post: Post;
  onSave: (updatedPost: {
    content: string;
    media: PostMedia[];
    hashtags: string[];
    files: File[];
  }) => void;
  onCancel: () => void;
};

function PostEditor({
  post,
  onSave,
  onCancel,
}: PostEditorProps) {
  const [caption, setCaption] = useState(post.content);

  const [hashtags, setHashtags] = useState<string[]>(
    post.hashtags ?? []
  );

  const [media, setMedia] = useState<PostMedia[]>(
    post.media ?? []
  );

  const [files, setFiles] = useState<File[]>([]);

  // Receive updated media and actual files from MediaUploader.
  const handleMediaChange = useCallback(
    (updatedMedia: PostMedia[], selectedFiles: File[]) => {
      setMedia(updatedMedia);
      setFiles(selectedFiles);
    },
    []
  );

  function handleSave() {
    const cleanedCaption = caption.trim();

    if (!cleanedCaption && media.length === 0) {
      alert("Please add a caption, photo or video before saving.");
      return;
    }

    onSave({
      content: cleanedCaption,
      media,
      hashtags,
      files,
    });
  }

  return (
    <div className="mt-4 rounded-2xl border border-slate-700 bg-slate-900/60 p-4">
      <h3 className="mb-4 text-lg font-semibold text-white">
        Edit Post
      </h3>

      {/* Caption and Hashtags */}
      <CaptionEditor
        caption={caption}
        hashtags={hashtags}
        onCaptionChange={setCaption}
        onHashtagsChange={setHashtags}
      />

      {/* Photos and Videos */}
      <MediaUploader
        existingMedia={post.media ?? []}
        onMediaChange={handleMediaChange}
      />

      {/* Save and Cancel */}
      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-xl border border-slate-600 px-5 py-2.5 text-sm font-medium text-gray-300 transition hover:bg-slate-800"
        >
          Cancel
        </button>

        <button
          type="button"
          onClick={handleSave}
          className="rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-violet-500"
        >
          Save Changes
        </button>
      </div>
    </div>
  );
}

export default PostEditor;

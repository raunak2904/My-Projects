
import { useEffect, useRef, useState } from "react";
import type { FormEvent, ChangeEvent } from "react";
import type { Message } from "../types/message";
import { getMediaUrl } from "../services/mediaStorage";

type ChatWindowProps = {
  messages: Message[];
  currentUsername: string;
  otherUsername: string;
  onSendMessage: (text: string) => void;
  onSendImage: (file: File, caption: string) => Promise<void>;
  onEditMessage: (messageId: string, newText: string) => void;
  onDeleteMessageForMe: (messageId: string) => void;
  onDeleteMessageForEveryone: (messageId: string) => void;
  onBack: () => void;
};

function ChatWindow({
  messages,
  currentUsername,
  otherUsername,
  onSendMessage,
  onSendImage,
  onEditMessage,
  onDeleteMessageForMe,
  onDeleteMessageForEveryone,
  onBack,
}: ChatWindowProps) {
  const [messageText, setMessageText] = useState("");
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [imageUrls, setImageUrls] = useState<Record<string, string>>({});
  const [sendingImage, setSendingImage] = useState(false);

  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imageCaption, setImageCaption] = useState("");

  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");

  const bottomRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    const createdUrls: string[] = [];

    const loadImages = async () => {
      const entries = await Promise.all(
        messages
          .filter((message) => message.imageMediaId)
          .map(async (message) => {
            try {
              const url = await getMediaUrl(message.imageMediaId!);

              if (url) {
                createdUrls.push(url);
                return [message.id, url] as const;
              }
            } catch (error) {
              console.error("Unable to load chat image:", error);
            }

            return [message.id, ""] as const;
          })
      );

      if (active) {
        setImageUrls(Object.fromEntries(entries));
      } else {
        createdUrls.forEach((url) => URL.revokeObjectURL(url));
      }
    };

    void loadImages();

    return () => {
      active = false;
      createdUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [messages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedMessage = messageText.trim();
    if (!trimmedMessage) return;

    onSendMessage(trimmedMessage);
    setMessageText("");
  };

  const handleImageChange = (
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      window.alert("Please select an image file.");
      event.target.value = "";
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      window.alert("Images must be 10 MB or smaller.");
      event.target.value = "";
      return;
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    setSelectedImage(file);
    setPreviewUrl(URL.createObjectURL(file));
    setImageCaption("");
  };

  const handleSendImage = async () => {
    if (!selectedImage || sendingImage) return;

    try {
      setSendingImage(true);

      await onSendImage(selectedImage, imageCaption.trim());

      setSelectedImage(null);
      setImageCaption("");
      setPreviewUrl(null);
    } finally {
      setSendingImage(false);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleCancelImage = () => {
    setSelectedImage(null);
    setImageCaption("");
    setPreviewUrl(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const startEditing = (message: Message) => {
    setEditingMessageId(message.id);
    setEditText(message.text);
    setOpenMenuId(null);
  };

  const cancelEditing = () => {
    setEditingMessageId(null);
    setEditText("");
  };

  const saveEditedMessage = (message: Message) => {
    const trimmedText = editText.trim();

    if (!trimmedText && !message.imageMediaId) return;

    onEditMessage(message.id, trimmedText);
    cancelEditing();
  };

  return (
    <section className="flex h-full min-h-0 flex-col bg-slate-900/60">
      <header className="flex items-center gap-3 border-b border-white/10 p-4">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to inbox"
          className="rounded-lg p-2 text-slate-300 transition hover:bg-white/10 hover:text-white"
        >
          <span className="text-xl">←</span>
        </button>

        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-linear-to-br from-indigo-500 to-purple-600 font-bold text-white">
          {otherUsername.charAt(0).toUpperCase()}
        </div>

        <div>
          <h3 className="font-semibold">{otherUsername}</h3>
          <p className="text-xs text-slate-400">
            Personal conversation
          </p>
        </div>
      </header>

      <div
        className="flex-1 space-y-4 overflow-y-auto p-4"
        onClick={() => setOpenMenuId(null)}
      >
        {messages.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-slate-400">
            Start your conversation with {otherUsername}.
          </div>
        ) : (
          messages.map((message) => {
            const isOwnMessage =
              message.senderUsername.toLowerCase() ===
              currentUsername.toLowerCase();

            const isEditing = editingMessageId === message.id;

            return (
              <div
                key={message.id}
                className={`flex ${
                  isOwnMessage ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`relative max-w-[80%] rounded-2xl px-4 py-3 ${
                    isOwnMessage
                      ? "rounded-br-sm bg-indigo-600 text-white"
                      : "rounded-bl-sm border border-white/10 bg-slate-800 text-white"
                  }`}
                >
                  {!isEditing && (
                    <div className="mb-1 flex items-center justify-end">
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          setOpenMenuId(
                            openMenuId === message.id ? null : message.id
                          );
                        }}
                        className="rounded-md px-2 text-lg leading-none text-white/70 transition hover:bg-white/10 hover:text-white"
                        aria-label="Message options"
                      >
                        ⋯
                      </button>
                    </div>
                  )}

                  {message.imageMediaId &&
                    (imageUrls[message.id] ? (
                      <img
                        src={imageUrls[message.id]}
                        alt="Shared image"
                        className="mb-2 max-h-72 max-w-full rounded-xl object-contain"
                      />
                    ) : (
                      <p className="mb-2 text-xs text-white/60">
                        Image unavailable
                      </p>
                    ))}

                  {isEditing ? (
                    <div
                      onClick={(event) => event.stopPropagation()}
                      className="min-w-56 space-y-2"
                    >
                      <textarea
                        value={editText}
                        onChange={(event) => setEditText(event.target.value)}
                        autoFocus
                        rows={3}
                        placeholder="Edit your message..."
                        className="w-full resize-y rounded-lg border border-white/20 bg-slate-950/50 p-3 text-sm text-white outline-none focus:border-white/50"
                      />

                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={cancelEditing}
                          className="rounded-lg px-3 py-2 text-xs text-white/80 transition hover:bg-white/10"
                        >
                          Cancel
                        </button>

                        <button
                          type="button"
                          onClick={() => saveEditedMessage(message)}
                          disabled={
                            !editText.trim() && !message.imageMediaId
                          }
                          className="rounded-lg bg-white px-3 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-slate-100 disabled:opacity-40"
                        >
                          Save
                        </button>
                      </div>
                    </div>
                  ) : (
                    message.text && (
                      <p className="whitespace-pre-wrap break-words text-sm">
                        {message.text}
                      </p>
                    )
                  )}

                  <p className="mt-1 text-right text-[10px] text-white/60">
                    {message.isEdited && !isEditing && (
                      <span className="mr-1 italic">Edited ·</span>
                    )}
                    {new Date(message.createdAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>

                  {openMenuId === message.id && (
                    <div
                      onClick={(event) => event.stopPropagation()}
                      className={`absolute top-9 z-20 w-48 overflow-hidden rounded-xl border border-white/10 bg-slate-950 py-1 shadow-xl ${
                        isOwnMessage ? "right-2" : "left-2"
                      }`}
                    >
                      {isOwnMessage && (
                        <button
                          type="button"
                          onClick={() => startEditing(message)}
                          className="w-full px-4 py-3 text-left text-sm text-white transition hover:bg-white/10"
                        >
                          Edit message
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          onDeleteMessageForMe(message.id);
                          setOpenMenuId(null);
                        }}
                        className="w-full px-4 py-3 text-left text-sm text-white transition hover:bg-white/10"
                      >
                        Delete for me
                      </button>

                      {isOwnMessage && (
                        <button
                          type="button"
                          onClick={() => {
                            if (
                              window.confirm(
                                "Unsend this message for everyone?"
                              )
                            ) {
                              onDeleteMessageForEveryone(message.id);
                            }

                            setOpenMenuId(null);
                          }}
                          className="w-full px-4 py-3 text-left text-sm text-red-400 transition hover:bg-white/10"
                        >
                          Delete for everyone
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}

        <div ref={bottomRef} />
      </div>

      {selectedImage && previewUrl && (
        <div className="border-t border-white/10 bg-slate-950 p-4">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-sm font-semibold text-white">
              Send image
            </p>

            <button
              type="button"
              onClick={handleCancelImage}
              disabled={sendingImage}
              className="rounded-lg px-3 py-1 text-sm text-slate-400 hover:bg-white/10 hover:text-white disabled:opacity-50"
            >
              Cancel ✕
            </button>
          </div>

          <img
            src={previewUrl}
            alt="Image preview"
            className="mb-3 max-h-48 max-w-full rounded-xl object-contain"
          />

          <input
            type="text"
            value={imageCaption}
            onChange={(event) => setImageCaption(event.target.value)}
            placeholder="Write a caption..."
            disabled={sendingImage}
            className="w-full rounded-xl border border-white/10 bg-slate-900 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-indigo-500"
          />

          <button
            type="button"
            onClick={() => void handleSendImage()}
            disabled={sendingImage}
            className="mt-3 w-full rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-50"
          >
            {sendingImage ? "Sending..." : "Send Image"}
          </button>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 border-t border-white/10 p-4"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleImageChange}
        />

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={sendingImage || !!selectedImage}
          aria-label="Attach image"
          title="Attach image"
          className="rounded-xl border border-white/10 bg-slate-800 px-3 py-3 text-lg text-slate-200 transition hover:bg-slate-700 disabled:opacity-50"
        >
          📷
        </button>

        <input
          value={messageText}
          onChange={(event) => setMessageText(event.target.value)}
          placeholder="Write a message..."
          disabled={!!selectedImage || sendingImage}
          className="min-w-0 flex-1 rounded-xl border border-white/10 bg-slate-950 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-indigo-500 disabled:opacity-50"
        />

        <button
          type="submit"
          disabled={!messageText.trim() || sendingImage || !!selectedImage}
          className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Send
        </button>
      </form>
    </section>
  );
}

export default ChatWindow;

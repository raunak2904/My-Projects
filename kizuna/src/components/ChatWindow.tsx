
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
    <section
      className="flex h-full min-h-0 flex-col"
      style={{
        backgroundColor: "var(--bg-secondary)",
        color: "var(--text-primary)",
      }}
    >
      {/* Chat Header */}
      <header
        className="flex items-center gap-3 border-b p-4"
        style={{ borderColor: "var(--border)" }}
      >
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to inbox"
          className="rounded-lg p-2 transition hover:bg-pink-500/10"
          style={{ color: "var(--text-secondary)" }}
        >
          <span className="text-xl">←</span>
        </button>

        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-linear-to-br from-pink-500 to-rose-600 font-bold text-white">
          {otherUsername.charAt(0).toUpperCase()}
        </div>

        <div>
          <h3 className="font-semibold">{otherUsername}</h3>
          <p
            className="text-xs"
            style={{ color: "var(--text-secondary)" }}
          >
            Personal conversation
          </p>
        </div>
      </header>

      {/* Messages */}
      <div
        className="flex-1 space-y-4 overflow-y-auto p-4"
        onClick={() => setOpenMenuId(null)}
      >
        {messages.length === 0 ? (
          <div
            className="flex h-full items-center justify-center text-sm"
            style={{ color: "var(--text-secondary)" }}
          >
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
                  className="relative max-w-[80%] rounded-2xl px-4 py-3"
                  style={{
                    backgroundColor: isOwnMessage
                      ? "#db2777"
                      : "var(--bg-card)",
                    color: isOwnMessage ? "#ffffff" : "var(--text-primary)",
                    border: isOwnMessage
                      ? "1px solid transparent"
                      : "1px solid var(--border)",
                    borderBottomRightRadius: isOwnMessage ? "4px" : undefined,
                    borderBottomLeftRadius: isOwnMessage ? undefined : "4px",
                  }}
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
                      <p className="mb-2 text-xs opacity-70">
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
                        className="w-full resize-y rounded-lg border p-3 text-sm outline-none focus:border-pink-500"
                        style={{
                          backgroundColor: "var(--bg-secondary)",
                          borderColor: "var(--border)",
                          color: "var(--text-primary)",
                        }}
                      />

                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={cancelEditing}
                          className="rounded-lg px-3 py-2 text-xs transition hover:bg-white/10"
                        >
                          Cancel
                        </button>

                        <button
                          type="button"
                          onClick={() => saveEditedMessage(message)}
                          disabled={
                            !editText.trim() && !message.imageMediaId
                          }
                          className="rounded-lg bg-white px-3 py-2 text-xs font-semibold text-pink-700 transition hover:bg-slate-100 disabled:opacity-40"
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

                  {/* Message Options */}
                  {openMenuId === message.id && (
                    <div
                      onClick={(event) => event.stopPropagation()}
                      className={`absolute top-9 z-20 w-48 overflow-hidden rounded-xl border py-1 shadow-xl ${
                        isOwnMessage ? "right-2" : "left-2"
                      }`}
                      style={{
                        backgroundColor: "var(--bg-card)",
                        borderColor: "var(--border)",
                      }}
                    >
                      {isOwnMessage && (
                        <button
                          type="button"
                          onClick={() => startEditing(message)}
                          className="w-full px-4 py-3 text-left text-sm transition hover:bg-pink-500/10"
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
                        className="w-full px-4 py-3 text-left text-sm transition hover:bg-pink-500/10"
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
                          className="w-full px-4 py-3 text-left text-sm text-red-500 transition hover:bg-red-500/10"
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

      {/* Image Preview and Caption */}
      {selectedImage && previewUrl && (
        <div
          className="border-t p-4"
          style={{
            backgroundColor: "var(--bg-card)",
            borderColor: "var(--border)",
          }}
        >
          <div className="mb-3 flex items-center justify-between">
            <p className="text-sm font-semibold">Send image</p>

            <button
              type="button"
              onClick={handleCancelImage}
              disabled={sendingImage}
              className="rounded-lg px-3 py-1 text-sm transition hover:bg-pink-500/10"
              style={{ color: "var(--text-secondary)" }}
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
            className="w-full rounded-xl border px-4 py-3 text-sm outline-none placeholder:text-slate-500 focus:border-pink-500"
            style={{
              backgroundColor: "var(--bg-secondary)",
              borderColor: "var(--border)",
              color: "var(--text-primary)",
            }}
          />

          <button
            type="button"
            onClick={() => void handleSendImage()}
            disabled={sendingImage}
            className="mt-3 w-full rounded-xl bg-pink-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-pink-500 disabled:opacity-50"
          >
            {sendingImage ? "Sending..." : "Send Image"}
          </button>
        </div>
      )}

      {/* Message Composer */}
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 border-t p-4"
        style={{ borderColor: "var(--border)" }}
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
          className="rounded-xl border px-3 py-3 text-lg transition hover:border-pink-500 hover:bg-pink-500/10 disabled:opacity-50"
          style={{
            backgroundColor: "var(--bg-card)",
            borderColor: "var(--border)",
            color: "var(--text-primary)",
          }}
        >
          📷
        </button>

        <input
          value={messageText}
          onChange={(event) => setMessageText(event.target.value)}
          placeholder="Write a message..."
          disabled={!!selectedImage || sendingImage}
          className="min-w-0 flex-1 rounded-xl border px-4 py-3 text-sm outline-none placeholder:text-slate-500 focus:border-pink-500 disabled:opacity-50"
          style={{
            backgroundColor: "var(--bg-card)",
            borderColor: "var(--border)",
            color: "var(--text-primary)",
          }}
        />

        <button
          type="submit"
          disabled={!messageText.trim() || sendingImage || !!selectedImage}
          className="rounded-xl bg-pink-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-pink-500 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Send
        </button>
      </form>
    </section>
  );
}

export default ChatWindow;

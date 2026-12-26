
import type { Message, Conversation } from "../types/message";

const CONVERSATIONS_KEY = "kizunaConversations";
const MESSAGES_KEY = "kizunaMessages";

function readMessages(): Message[] {
  try {
    return JSON.parse(
      localStorage.getItem(MESSAGES_KEY) || "[]"
    ) as Message[];
  } catch {
    return [];
  }
}

export function getConversations(): Conversation[] {
  try {
    return JSON.parse(
      localStorage.getItem(CONVERSATIONS_KEY) || "[]"
    ) as Conversation[];
  } catch {
    return [];
  }
}

export function getMessages(
  conversationId: string,
  username?: string
): Message[] {
  return readMessages()
    .filter((message) => {
      if (message.conversationId !== conversationId) return false;

      if (
        username &&
        message.deletedFor?.some(
          (user) => user.toLowerCase() === username.toLowerCase()
        )
      ) {
        return false;
      }

      return true;
    })
    .sort(
      (a, b) =>
        new Date(a.createdAt).getTime() -
        new Date(b.createdAt).getTime()
    );
}

export function getConversationPreview(
  conversation: Conversation,
  username: string
): { lastMessage: string; lastMessageAt: string } {
  const conversationMessages = readMessages().filter(
    (message) => message.conversationId === conversation.id
  );

  if (conversationMessages.length === 0) {
    return {
      lastMessage: conversation.lastMessage,
      lastMessageAt: conversation.lastMessageAt,
    };
  }

  const visibleMessages = conversationMessages
    .filter(
      (message) =>
        !message.deletedFor?.some(
          (user) => user.toLowerCase() === username.toLowerCase()
        )
    )
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() -
        new Date(a.createdAt).getTime()
    );

  const latestMessage = visibleMessages[0];

  return {
    lastMessage: latestMessage
      ? latestMessage.text || (latestMessage.imageMediaId ? "📷 Photo" : "")
      : "",
    lastMessageAt: latestMessage?.createdAt || "",
  };
}

export function getUnreadMessageCount(
  conversationId: string,
  username: string
): number {
  return readMessages().filter(
    (message) =>
      message.conversationId === conversationId &&
      message.receiverUsername.toLowerCase() === username.toLowerCase() &&
      !message.isRead &&
      !message.deletedFor?.some(
        (user) => user.toLowerCase() === username.toLowerCase()
      )
  ).length;
}

export function markConversationAsRead(
  conversationId: string,
  username: string
): void {
  const messages = readMessages();

  const updatedMessages = messages.map((message) => {
    const isIncoming =
      message.conversationId === conversationId &&
      message.receiverUsername.toLowerCase() === username.toLowerCase();

    return isIncoming ? { ...message, isRead: true } : message;
  });

  localStorage.setItem(MESSAGES_KEY, JSON.stringify(updatedMessages));
}

function updateConversationPreview(conversationId: string): void {
  const conversations = getConversations();
  const messages = readMessages();

  const conversation = conversations.find(
    (item) => item.id === conversationId
  );

  if (!conversation) return;

  const latestMessage = messages
    .filter((message) => message.conversationId === conversationId)
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() -
        new Date(a.createdAt).getTime()
    )[0];

  conversation.lastMessage = latestMessage
    ? latestMessage.text || (latestMessage.imageMediaId ? "📷 Photo" : "")
    : "";

  conversation.lastMessageAt =
    latestMessage?.createdAt || conversation.createdAt;

  localStorage.setItem(
    CONVERSATIONS_KEY,
    JSON.stringify(conversations)
  );
}

export function deleteConversationForMe(
  conversationId: string,
  username: string
): void {
  const conversations = getConversations();

  const updatedConversations = conversations.map((conversation) => {
    if (conversation.id !== conversationId) return conversation;

    const alreadyHidden = conversation.hiddenFor?.some(
      (user) => user.toLowerCase() === username.toLowerCase()
    );

    if (alreadyHidden) return conversation;

    return {
      ...conversation,
      hiddenFor: [...(conversation.hiddenFor || []), username],
    };
  });

  localStorage.setItem(
    CONVERSATIONS_KEY,
    JSON.stringify(updatedConversations)
  );

  const messages = readMessages();

  const updatedMessages = messages.map((message) => {
    if (message.conversationId !== conversationId) return message;

    const alreadyDeleted = message.deletedFor?.some(
      (user) => user.toLowerCase() === username.toLowerCase()
    );

    if (alreadyDeleted) return message;

    return {
      ...message,
      deletedFor: [...(message.deletedFor || []), username],
    };
  });

  localStorage.setItem(MESSAGES_KEY, JSON.stringify(updatedMessages));
}

export function restoreConversationForMe(
  conversationId: string,
  username: string
): void {
  const conversations = getConversations();

  const updatedConversations = conversations.map((conversation) => {
    if (conversation.id !== conversationId) return conversation;

    return {
      ...conversation,
      hiddenFor: (conversation.hiddenFor || []).filter(
        (user) => user.toLowerCase() !== username.toLowerCase()
      ),
    };
  });

  localStorage.setItem(
    CONVERSATIONS_KEY,
    JSON.stringify(updatedConversations)
  );
}

export function editMessage(
  messageId: string,
  senderUsername: string,
  newText: string
): boolean {
  const messages = readMessages();

  const messageIndex = messages.findIndex(
    (item) => item.id === messageId
  );

  if (messageIndex === -1) return false;

  const message = messages[messageIndex];

  if (!message) return false;

  if (
    message.senderUsername.toLowerCase() !==
    senderUsername.toLowerCase()
  ) {
    return false;
  }

  const trimmedText = newText.trim();

  if (!trimmedText && !message.imageMediaId) {
    return false;
  }

  const updatedMessage: Message = {
    ...message,
    text: trimmedText,
    isEdited: true,
  };

  messages[messageIndex] = updatedMessage;

  localStorage.setItem(MESSAGES_KEY, JSON.stringify(messages));

  updateConversationPreview(message.conversationId);

  return true;
}

export function deleteMessageForMe(
  messageId: string,
  username: string
): void {
  const messages = readMessages();

  const updatedMessages = messages.map((message) => {
    if (message.id !== messageId) return message;

    const alreadyDeleted = message.deletedFor?.some(
      (user) => user.toLowerCase() === username.toLowerCase()
    );

    if (alreadyDeleted) return message;

    return {
      ...message,
      deletedFor: [...(message.deletedFor || []), username],
    };
  });

  localStorage.setItem(MESSAGES_KEY, JSON.stringify(updatedMessages));
}

export function deleteMessageForEveryone(
  messageId: string,
  senderUsername: string
): boolean {
  const messages = readMessages();

  const targetMessage = messages.find(
    (message) => message.id === messageId
  );

  if (
    !targetMessage ||
    targetMessage.senderUsername.toLowerCase() !==
      senderUsername.toLowerCase()
  ) {
    return false;
  }

  const updatedMessages = messages.filter(
    (message) => message.id !== messageId
  );

  localStorage.setItem(MESSAGES_KEY, JSON.stringify(updatedMessages));

  updateConversationPreview(targetMessage.conversationId);

  return true;
}

export function sendMessage(
  conversationId: string,
  senderUsername: string,
  receiverUsername: string,
  text: string,
  imageMediaId?: string
): Message {
  const trimmedText = text.trim();

  if (!trimmedText && !imageMediaId) {
    throw new Error("A message must contain text or an image.");
  }

  const message: Message = {
    id: crypto.randomUUID(),
    conversationId,
    senderUsername,
    receiverUsername,
    text: trimmedText,
    createdAt: new Date().toISOString(),
    isRead: false,
    ...(imageMediaId ? { imageMediaId } : {}),
  };

  const messages = readMessages();
  messages.push(message);

  localStorage.setItem(MESSAGES_KEY, JSON.stringify(messages));

  const conversations = getConversations();

  const existing = conversations.find(
    (conversation) => conversation.id === conversationId
  );

  const previewText =
    message.text || (imageMediaId ? "📷 Photo" : "");

  if (existing) {
    existing.lastMessage = previewText;
    existing.lastMessageAt = message.createdAt;
  } else {
    conversations.push({
      id: conversationId,
      participants: [senderUsername, receiverUsername],
      lastMessage: previewText,
      lastMessageAt: message.createdAt,
      createdAt: message.createdAt,
    });
  }

  localStorage.setItem(
    CONVERSATIONS_KEY,
    JSON.stringify(conversations)
  );

  return message;
}


import type { Message, Conversation } from "../types/message";
import { hasBlockingRelationship, isUserBlocked } from "./blockedUserService";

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

function saveMessages(messages: Message[]): void {
  localStorage.setItem(MESSAGES_KEY, JSON.stringify(messages));
}

function saveConversations(conversations: Conversation[]): void {
  localStorage.setItem(
    CONVERSATIONS_KEY,
    JSON.stringify(conversations)
  );
}

function sameUsername(first: string, second: string): boolean {
  return first.trim().toLowerCase() === second.trim().toLowerCase();
}

function isHiddenForUser(
  conversation: Conversation,
  username: string
): boolean {
  return conversation.hiddenFor?.some((user) =>
    sameUsername(user, username)
  ) ?? false;
}

function isDeletedForUser(
  message: Message,
  username: string
): boolean {
  return message.deletedFor?.some((user) =>
    sameUsername(user, username)
  ) ?? false;
}

/**
 * A blocked sender's personal messages are hidden from the blocker.
 * Group messages are deliberately excluded from this rule.
 */
function isBlockedDirectMessageForUser(
  message: Message,
  username: string,
  conversation?: Conversation
): boolean {
  if (!username || !message.senderUsername) return false;

  if (conversation?.type === "group") return false;

  if (sameUsername(message.senderUsername, username)) {
    return false;
  }

  return isUserBlocked(username, message.senderUsername);
}

function findGroupConversation(
  conversationId: string
): {
  conversations: Conversation[];
  conversation: Conversation;
} {
  const conversations = getConversations();

  const conversation = conversations.find(
    (item) => item.id === conversationId
  );

  if (!conversation || conversation.type !== "group") {
    throw new Error("Group conversation not found.");
  }

  return { conversations, conversation };
}

function ensureGroupMember(
  conversation: Conversation,
  username: string
): void {
  const isMember = conversation.participants.some((member) =>
    sameUsername(member, username)
  );

  if (!isMember) {
    throw new Error("You are not a member of this group.");
  }
}

function ensureGroupAdmin(
  conversation: Conversation,
  username: string
): void {
  ensureGroupMember(conversation, username);

  const isAdmin = conversation.admins?.some((admin) =>
    sameUsername(admin, username)
  );

  if (!isAdmin) {
    throw new Error("Only group admins can perform this action.");
  }
}

function ensureGroupCreator(
  conversation: Conversation,
  username: string
): void {
  ensureGroupMember(conversation, username);

  if (
    !conversation.createdBy ||
    !sameUsername(conversation.createdBy, username)
  ) {
    throw new Error("Only the group creator can perform this action.");
  }
}

/* --------------------------------------------------
   MESSAGE RETRIEVAL
-------------------------------------------------- */

export function getMessages(
  conversationId: string,
  username?: string
): Message[] {
  const conversation = getConversations().find(
    (item) => item.id === conversationId
  );

  return readMessages()
    .filter((message) => {
      if (message.conversationId !== conversationId) return false;

      if (username) {
        if (isDeletedForUser(message, username)) {
          return false;
        }

        if (
          isBlockedDirectMessageForUser(
            message,
            username,
            conversation
          )
        ) {
          return false;
        }
      }

      return true;
    })
    .sort(
      (a, b) =>
        new Date(a.createdAt).getTime() -
        new Date(b.createdAt).getTime()
    );
}

/* --------------------------------------------------
   CONVERSATION PREVIEW
-------------------------------------------------- */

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
    .filter((message) => {
      if (isDeletedForUser(message, username)) return false;

      if (
        isBlockedDirectMessageForUser(
          message,
          username,
          conversation
        )
      ) {
        return false;
      }

      return true;
    })
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() -
        new Date(a.createdAt).getTime()
    );

  const latestMessage = visibleMessages[0];

  // Do not fall back to the shared preview here.
  // It could contain a message hidden by the block.
  if (!latestMessage) {
    return {
      lastMessage: "",
      lastMessageAt: "",
    };
  }

  const messageContent =
    latestMessage.text ||
    (latestMessage.imageMediaId ? "📷 Photo" : "");

  if (conversation.type === "group") {
    return {
      lastMessage: latestMessage.senderUsername
        ? `${latestMessage.senderUsername}: ${messageContent}`
        : messageContent,
      lastMessageAt: latestMessage.createdAt,
    };
  }

  return {
    lastMessage: messageContent,
    lastMessageAt: latestMessage.createdAt,
  };
}

/* --------------------------------------------------
   UNREAD MESSAGE COUNT
-------------------------------------------------- */

export function getUnreadMessageCount(
  conversationId: string,
  username: string
): number {
  const conversation = getConversations().find(
    (item) => item.id === conversationId
  );

  return readMessages().filter((message) => {
    if (message.conversationId !== conversationId) return false;

    if (
      message.senderUsername &&
      sameUsername(message.senderUsername, username)
    ) {
      return false;
    }

    if (isDeletedForUser(message, username)) return false;

    if (
      isBlockedDirectMessageForUser(
        message,
        username,
        conversation
      )
    ) {
      return false;
    }

    if (conversation?.type === "group") {
      const isRecipient = message.recipientUsernames?.some((user) =>
        sameUsername(user, username)
      );

      const hasRead = message.readBy?.some((user) =>
        sameUsername(user, username)
      );

      return Boolean(isRecipient && !hasRead);
    }

    return (
      sameUsername(message.receiverUsername, username) &&
      !message.isRead
    );
  }).length;
}

/* --------------------------------------------------
   MARK CONVERSATION AS READ
-------------------------------------------------- */

export function markConversationAsRead(
  conversationId: string,
  username: string
): void {
  const conversations = getConversations();

  const conversation = conversations.find(
    (item) => item.id === conversationId
  );

  const messages = readMessages();

  const updatedMessages = messages.map((message) => {
    if (message.conversationId !== conversationId) {
      return message;
    }

    if (
      message.senderUsername &&
      sameUsername(message.senderUsername, username)
    ) {
      return message;
    }

    if (isDeletedForUser(message, username)) {
      return message;
    }

    if (
      isBlockedDirectMessageForUser(
        message,
        username,
        conversation
      )
    ) {
      return message;
    }

    if (conversation?.type === "group") {
      const isRecipient = message.recipientUsernames?.some((user) =>
        sameUsername(user, username)
      );

      if (!isRecipient) return message;

      const alreadyRead = message.readBy?.some((user) =>
        sameUsername(user, username)
      );

      if (alreadyRead) return message;

      return {
        ...message,
        readBy: [...(message.readBy || []), username],
      };
    }

    if (!sameUsername(message.receiverUsername, username)) {
      return message;
    }

    return { ...message, isRead: true };
  });

  saveMessages(updatedMessages);
}

/* --------------------------------------------------
   UPDATE SHARED CONVERSATION PREVIEW
-------------------------------------------------- */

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
    ? latestMessage.text ||
      (latestMessage.imageMediaId ? "📷 Photo" : "")
    : "";

  conversation.lastMessageAt =
    latestMessage?.createdAt || conversation.createdAt;

  saveConversations(conversations);
}

/* --------------------------------------------------
   GROUP CONVERSATION CREATION
-------------------------------------------------- */

export function createGroupConversation(
  groupName: string,
  creatorUsername: string,
  memberUsernames: string[],
  groupImage?: string,
  groupDescription?: string
): Conversation {
  const trimmedName = groupName.trim();

  if (!trimmedName) {
    throw new Error("Please enter a group name.");
  }

  if (!creatorUsername.trim()) {
    throw new Error("A group creator is required.");
  }

  const participants = [
    creatorUsername,
    ...memberUsernames,
  ].filter((username, index, users) => {
    if (!username.trim()) return false;

    return users.findIndex((user) =>
      sameUsername(user, username)
    ) === index;
  });

  if (participants.length < 2) {
    throw new Error("A group must have at least two members.");
  }

  // A user cannot create a group to invite someone
  // with whom they have a blocking relationship.
  const blockedInvite = participants
    .slice(1)
    .find((member) =>
      hasBlockingRelationship(creatorUsername, member)
    );

  if (blockedInvite) {
    throw new Error(
      "You cannot create a group that invites a user involved in a blocking relationship with you."
    );
  }

  const createdAt = new Date().toISOString();

  const conversation: Conversation = {
    id: crypto.randomUUID(),
    participants,
    type: "group",
    groupName: trimmedName,
    createdBy: creatorUsername,
    admins: [creatorUsername],
    lastMessage: "Group created",
    lastMessageAt: createdAt,
    createdAt,
    ...(groupImage ? { groupImage } : {}),
    ...(groupDescription?.trim()
      ? { groupDescription: groupDescription.trim() }
      : {}),
  };

  const conversations = getConversations();
  conversations.push(conversation);

  saveConversations(conversations);

  return conversation;
}

/* --------------------------------------------------
   GROUP MEMBER MANAGEMENT
-------------------------------------------------- */

export function addGroupMembers(
  conversationId: string,
  actingUsername: string,
  memberUsernames: string[]
): Conversation {
  const { conversations, conversation } =
    findGroupConversation(conversationId);

  ensureGroupAdmin(conversation, actingUsername);

  const newMembers = memberUsernames
    .map((username) => username.trim())
    .filter((username) => {
      if (!username) return false;

      return !conversation.participants.some((member) =>
        sameUsername(member, username)
      );
    })
    .filter((username, index, users) =>
      users.findIndex((user) =>
        sameUsername(user, username)
      ) === index
    );

  if (newMembers.length === 0) {
    throw new Error("Select at least one new member.");
  }

  const blockedInvite = newMembers.find((member) =>
    hasBlockingRelationship(actingUsername, member)
  );

  if (blockedInvite) {
    throw new Error(
      "You cannot invite a user involved in a blocking relationship with you."
    );
  }

  conversation.participants = [
    ...conversation.participants,
    ...newMembers,
  ];

  saveConversations(conversations);

  return conversation;
}

export function removeGroupMember(
  conversationId: string,
  actingUsername: string,
  memberUsername: string
): Conversation {
  const { conversations, conversation } =
    findGroupConversation(conversationId);

  ensureGroupAdmin(conversation, actingUsername);

  const targetMember = conversation.participants.find((member) =>
    sameUsername(member, memberUsername)
  );

  if (!targetMember) {
    throw new Error("This user is not a member of the group.");
  }

  if (
    conversation.createdBy &&
    sameUsername(conversation.createdBy, targetMember)
  ) {
    throw new Error("The group creator cannot be removed.");
  }

  const targetIsAdmin = conversation.admins?.some((admin) =>
    sameUsername(admin, targetMember)
  );

  if (
    targetIsAdmin &&
    !sameUsername(conversation.createdBy || "", actingUsername)
  ) {
    throw new Error("Only the group creator can remove another admin.");
  }

  conversation.participants = conversation.participants.filter(
    (member) => !sameUsername(member, targetMember)
  );

  conversation.admins = (conversation.admins || []).filter(
    (admin) => !sameUsername(admin, targetMember)
  );

  saveConversations(conversations);

  return conversation;
}

export function promoteGroupAdmin(
  conversationId: string,
  actingUsername: string,
  memberUsername: string
): Conversation {
  const { conversations, conversation } =
    findGroupConversation(conversationId);

  ensureGroupCreator(conversation, actingUsername);

  ensureGroupMember(conversation, memberUsername);

  const admins = conversation.admins || [];

  if (
    admins.some((admin) =>
      sameUsername(admin, memberUsername)
    )
  ) {
    throw new Error("This member is already an admin.");
  }

  conversation.admins = [...admins, memberUsername];

  saveConversations(conversations);

  return conversation;
}

export function demoteGroupAdmin(
  conversationId: string,
  actingUsername: string,
  memberUsername: string
): Conversation {
  const { conversations, conversation } =
    findGroupConversation(conversationId);

  ensureGroupCreator(conversation, actingUsername);

  if (
    conversation.createdBy &&
    sameUsername(conversation.createdBy, memberUsername)
  ) {
    throw new Error("The group creator cannot be demoted.");
  }

  const isAdmin = conversation.admins?.some((admin) =>
    sameUsername(admin, memberUsername)
  );

  if (!isAdmin) {
    throw new Error("This member is not an admin.");
  }

  conversation.admins = (conversation.admins || []).filter(
    (admin) => !sameUsername(admin, memberUsername)
  );

  saveConversations(conversations);

  return conversation;
}

export function leaveGroupConversation(
  conversationId: string,
  username: string
): Conversation | null {
  const { conversations, conversation } =
    findGroupConversation(conversationId);

  ensureGroupMember(conversation, username);

  const remainingMembers = conversation.participants.filter(
    (member) => !sameUsername(member, username)
  );

  if (remainingMembers.length === 0) {
    const updatedConversations = conversations.filter(
      (item) => item.id !== conversationId
    );

    const updatedMessages = readMessages().filter(
      (message) => message.conversationId !== conversationId
    );

    saveConversations(updatedConversations);
    saveMessages(updatedMessages);

    return null;
  }

  conversation.participants = remainingMembers;

  conversation.admins = (conversation.admins || []).filter(
    (admin) => !sameUsername(admin, username)
  );

  if (
    conversation.createdBy &&
    sameUsername(conversation.createdBy, username)
  ) {
    const nextOwner =
      remainingMembers.find((member) =>
        conversation.admins?.some((admin) =>
          sameUsername(admin, member)
        )
      ) || remainingMembers[0];

    if (!nextOwner) {
      throw new Error("Unable to transfer group ownership.");
    }

    conversation.createdBy = nextOwner;

    const alreadyAdmin = conversation.admins?.some((admin) =>
      sameUsername(admin, nextOwner)
    );

    if (!alreadyAdmin) {
      conversation.admins = [
        ...(conversation.admins || []),
        nextOwner,
      ];
    }
  }

  saveConversations(conversations);

  return conversation;
}

/* --------------------------------------------------
   PERSONAL MESSAGE SENDING
-------------------------------------------------- */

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

  const conversations = getConversations();

  const existing = conversations.find(
    (conversation) => conversation.id === conversationId
  );

  if (existing?.type === "group") {
    throw new Error(
      "Use sendGroupMessage to send messages in a group."
    );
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

  saveMessages(messages);

  const previewText =
    message.text || (imageMediaId ? "📷 Photo" : "");

  if (existing) {
    existing.lastMessage = previewText;
    existing.lastMessageAt = message.createdAt;
  } else {
    conversations.push({
      id: conversationId,
      participants: [senderUsername, receiverUsername],
      type: "personal",
      lastMessage: previewText,
      lastMessageAt: message.createdAt,
      createdAt: message.createdAt,
    });
  }

  saveConversations(conversations);

  // Deliberately do not reject a message because of a block.
  // The receiver's getMessages / preview filters decide visibility.

  return message;
}

/* --------------------------------------------------
   GROUP MESSAGE SENDING
-------------------------------------------------- */

export function sendGroupMessage(
  conversationId: string,
  senderUsername: string,
  text: string,
  imageMediaId?: string
): Message {
  const trimmedText = text.trim();

  if (!trimmedText && !imageMediaId) {
    throw new Error("A message must contain text or an image.");
  }

  const conversations = getConversations();

  const conversation = conversations.find(
    (item) => item.id === conversationId
  );

  if (!conversation || conversation.type !== "group") {
    throw new Error("Group conversation not found.");
  }

  ensureGroupMember(conversation, senderUsername);

  const recipients = conversation.participants.filter(
    (username) => !sameUsername(username, senderUsername)
  );

  const message: Message = {
    id: crypto.randomUUID(),
    conversationId,
    senderUsername,
    receiverUsername: "",
    recipientUsernames: recipients,
    readBy: [],
    text: trimmedText,
    createdAt: new Date().toISOString(),
    isRead: false,
    ...(imageMediaId ? { imageMediaId } : {}),
  };

  const messages = readMessages();
  messages.push(message);

  saveMessages(messages);

  conversation.lastMessage =
    message.text || (imageMediaId ? "📷 Photo" : "");

  conversation.lastMessageAt = message.createdAt;

  saveConversations(conversations);

  return message;
}

/* --------------------------------------------------
   CONVERSATION DELETION AND RESTORATION
-------------------------------------------------- */

export function deleteConversationForMe(
  conversationId: string,
  username: string
): void {
  const conversations = getConversations();

  const updatedConversations = conversations.map((conversation) => {
    if (conversation.id !== conversationId) return conversation;

    if (isHiddenForUser(conversation, username)) {
      return conversation;
    }

    return {
      ...conversation,
      hiddenFor: [...(conversation.hiddenFor || []), username],
    };
  });

  saveConversations(updatedConversations);

  const messages = readMessages();

  const updatedMessages = messages.map((message) => {
    if (message.conversationId !== conversationId) return message;

    if (isDeletedForUser(message, username)) {
      return message;
    }

    return {
      ...message,
      deletedFor: [...(message.deletedFor || []), username],
    };
  });

  saveMessages(updatedMessages);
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
        (user) => !sameUsername(user, username)
      ),
    };
  });

  saveConversations(updatedConversations);
}

/* --------------------------------------------------
   MESSAGE EDITING
-------------------------------------------------- */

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

  if (!sameUsername(message.senderUsername, senderUsername)) {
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

  saveMessages(messages);
  updateConversationPreview(message.conversationId);

  return true;
}

/* --------------------------------------------------
   MESSAGE DELETION
-------------------------------------------------- */

export function deleteMessageForMe(
  messageId: string,
  username: string
): void {
  const messages = readMessages();

  const updatedMessages = messages.map((message) => {
    if (message.id !== messageId) return message;

    if (isDeletedForUser(message, username)) {
      return message;
    }

    return {
      ...message,
      deletedFor: [...(message.deletedFor || []), username],
    };
  });

  saveMessages(updatedMessages);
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
    !sameUsername(targetMessage.senderUsername, senderUsername)
  ) {
    return false;
  }

  const updatedMessages = messages.filter(
    (message) => message.id !== messageId
  );

  saveMessages(updatedMessages);
  updateConversationPreview(targetMessage.conversationId);

  return true;
}

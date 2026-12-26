
export type Message = {
  id: string;
  conversationId: string;
  senderUsername: string;

  // Personal Chat compatibility
  receiverUsername: string;

  // Group Chat support
  recipientUsernames?: string[];
  readBy?: string[];

  text: string;
  createdAt: string;
  isRead: boolean;

  deletedFor?: string[];
  imageMediaId?: string;
  isEdited?: boolean;
};

export type Conversation = {
  id: string;
  participants: string[];

  // Conversation type
  type?: "personal" | "group";

  // Group information
  groupName?: string;
  groupImage?: string;
  groupDescription?: string;
  createdBy?: string;
  admins?: string[];

  // Existing conversation information
  lastMessage: string;
  lastMessageAt: string;
  createdAt: string;
  hiddenFor?: string[];
};

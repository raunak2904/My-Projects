
export type Message = {
  id: string;
  conversationId: string;
  senderUsername: string;
  receiverUsername: string;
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
  lastMessage: string;
  lastMessageAt: string;
  createdAt: string;
  hiddenFor?: string[];
};

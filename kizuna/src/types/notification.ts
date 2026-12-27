export type NotificationType =
  | "follow"
  | "like"
  | "comment"
  | "reply"
  | "community"
  | "message"
  | "group_message";

export type Notification = {
  id: string;
  recipientUsername: string;
  actorUsername: string;
  actorName: string;
  actorProfileImage?: string;
  type: NotificationType;
  message: string;
  targetId?: string;
  targetType?: "post" | "comment" | "community" | "conversation";
  isRead: boolean;
  createdAt: string;
};
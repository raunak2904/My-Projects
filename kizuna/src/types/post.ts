export type PostMedia = {
  id: string;
  type: "image" | "video";
  url: string;
  name: string;
};

export type Comment = {
  id: string;

  author: {
    fullName: string;
    username: string;
    profileImage?: string;
  };

  content: string;

  createdAt: string;

  editedAt?: string;

  likes: number;

  likedBy?: string[];

  replies?: Comment[];
};

export type Post = {
  id: string;

  author: {
    fullName: string;
    username: string;
    profileImage?: string;
  };

  content: string;

  media: PostMedia[];

  hashtags?: string[];

  createdAt: string;

  editedAt?: string;

  likes: number;

  likedBy?: string[];

  comments: number;

  commentList?: Comment[];
};

import { useEffect, useMemo, useState } from "react";
import type { ChangeEvent } from "react";
import type { Comment as CommentType } from "../types/post";
import CommunityDiscussionComments from "../components/CommunityDiscussionComments";
import CommunitySettings from "./settings/community/CommunitySettings";
import type { CommunitySettingsCommunity } from "./settings/community/CommunitySettings";

type Community = {
  id: string;
  name: string;
  description: string;
  category: string;
  createdBy: string;
  members: string[];
  createdAt: string;
  logo?: string;
};

type CommunityDiscussion = {
  id: string;
  communityId: string;
  author: {
    fullName: string;
    username: string;
    profileImage?: string;
  };
  text: string;
  createdAt: string;
  editedAt?: string;
  likes: string[];
  comments: CommentType[];
};

type CommunityMessage = {
  id: string;
  communityId: string;
  sender: string;
  text: string;
  createdAt: string;
};

type CommunityTab = "discussions" | "chat" | "members";

const STORAGE_KEY = "kizunaCommunities";
const DISCUSSIONS_KEY = "kizunaCommunityDiscussions";
const MESSAGES_KEY = "kizunaCommunityMessages";
const MAX_LOGO_SIZE = 1024 * 1024;

const categories = [
  {
    name: "Gaming",
    icon: "🎮",
    color: "blue",
    description: "Meet gamers, discuss your favourite games and find people to play with.",
    members: "Explore gaming",
  },
  {
    name: "Movies & Entertainment",
    icon: "🎬",
    color: "pink",
    description: "Share reviews, discuss stories and enjoy entertainment together.",
    members: "Explore entertainment",
  },
  {
    name: "Technology",
    icon: "💻",
    color: "cyan",
    description: "Explore technology, programming, innovation and new ideas.",
    members: "Explore technology",
  },
  {
    name: "Music",
    icon: "🎵",
    color: "emerald",
    description: "Discover artists, share playlists and talk about your favourite music.",
    members: "Explore music",
  },
  {
    name: "Sports",
    icon: "🏏",
    color: "orange",
    description: "Discuss matches, celebrate teams and connect with fellow fans.",
    members: "Explore sports",
  },
  {
    name: "Lifestyle",
    icon: "🌱",
    color: "yellow",
    description: "Share experiences, hobbies, creativity and everyday moments.",
    members: "Explore lifestyle",
  },
];

const colorStyles: Record<string, { icon: string; hover: string; accent: string }> = {
  blue: {
    icon: "bg-blue-500/10",
    hover: "hover:border-blue-500/50",
    accent: "text-blue-500",
  },
  pink: {
    icon: "bg-pink-500/10",
    hover: "hover:border-pink-500/50",
    accent: "text-pink-500",
  },
  cyan: {
    icon: "bg-cyan-500/10",
    hover: "hover:border-cyan-500/50",
    accent: "text-cyan-500",
  },
  emerald: {
    icon: "bg-emerald-500/10",
    hover: "hover:border-emerald-500/50",
    accent: "text-emerald-500",
  },
  orange: {
    icon: "bg-orange-500/10",
    hover: "hover:border-orange-500/50",
    accent: "text-orange-500",
  },
  yellow: {
    icon: "bg-yellow-500/10",
    hover: "hover:border-yellow-500/50",
    accent: "text-yellow-500",
  },
};

type SavedUser = {
  username?: string;
  fullName?: string;
  profileImage?: string;
};

function getCurrentUser(): SavedUser {
  try {
    const saved =
      localStorage.getItem("kizunaUser") ||
      sessionStorage.getItem("kizunaUser");

    if (!saved) return {};

    try {
      const user = JSON.parse(saved);

      if (typeof user === "string") {
        return { username: user, fullName: user };
      }

      return user ?? {};
    } catch {
      return { username: saved, fullName: saved };
    }
  } catch {
    return {};
  }
}

function readArray<T>(
  key: string,
  validate: (item: unknown) => item is T
): T[] {
  try {
    const saved = localStorage.getItem(key);
    if (!saved) return [];

    const parsed: unknown = JSON.parse(saved);
    if (!Array.isArray(parsed)) return [];

    return parsed.filter(validate);
  } catch {
    return [];
  }
}

function isCommunity(item: unknown): item is Community {
  if (typeof item !== "object" || item === null) return false;

  const community = item as Record<string, unknown>;

  return (
    typeof community.id === "string" &&
    typeof community.name === "string" &&
    typeof community.description === "string" &&
    typeof community.category === "string" &&
    typeof community.createdBy === "string" &&
    Array.isArray(community.members) &&
    community.members.every((member) => typeof member === "string") &&
    typeof community.createdAt === "string" &&
    (community.logo === undefined || typeof community.logo === "string")
  );
}

function normalizeComment(item: unknown): CommentType | null {
  if (typeof item !== "object" || item === null) return null;

  const comment = item as Record<string, unknown>;
  const author =
    typeof comment.author === "object" && comment.author !== null
      ? (comment.author as Record<string, unknown>)
      : {};

  const username =
    typeof author.username === "string"
      ? author.username
      : typeof comment.author === "string"
        ? comment.author
        : "unknown";

  const replies = Array.isArray(comment.replies)
    ? comment.replies
        .map(normalizeComment)
        .filter((reply): reply is CommentType => reply !== null)
    : [];

  const likedBy = Array.isArray(comment.likedBy)
    ? comment.likedBy.filter((name): name is string => typeof name === "string")
    : [];

  return {
    id: typeof comment.id === "string" ? comment.id : crypto.randomUUID(),
    author: {
      username,
      fullName:
        typeof author.fullName === "string" ? author.fullName : username,
      ...(typeof author.profileImage === "string"
        ? { profileImage: author.profileImage }
        : {}),
    },
    content:
      typeof comment.content === "string"
        ? comment.content
        : typeof comment.text === "string"
          ? comment.text
          : "",
    createdAt:
      typeof comment.createdAt === "string"
        ? comment.createdAt
        : new Date().toISOString(),
    ...(typeof comment.editedAt === "string"
      ? { editedAt: comment.editedAt }
      : {}),
    likes:
      typeof comment.likes === "number"
        ? comment.likes
        : likedBy.length,
    likedBy,
    replies,
  };
}

function normalizeDiscussion(item: unknown): CommunityDiscussion | null {
  if (typeof item !== "object" || item === null) return null;

  const discussion = item as Record<string, unknown>;

  if (
    typeof discussion.id !== "string" ||
    typeof discussion.communityId !== "string" ||
    typeof discussion.text !== "string" ||
    typeof discussion.createdAt !== "string"
  ) {
    return null;
  }

  const author =
    typeof discussion.author === "object" && discussion.author !== null
      ? (discussion.author as Record<string, unknown>)
      : {};

  const username =
    typeof author.username === "string"
      ? author.username
      : typeof discussion.author === "string"
        ? discussion.author
        : "unknown";

  const likes = Array.isArray(discussion.likes)
    ? discussion.likes.filter((like): like is string => typeof like === "string")
    : [];

  const comments = Array.isArray(discussion.comments)
    ? discussion.comments
        .map(normalizeComment)
        .filter((comment): comment is CommentType => comment !== null)
    : [];

  return {
    id: discussion.id,
    communityId: discussion.communityId,
    author: {
      username,
      fullName:
        typeof author.fullName === "string" ? author.fullName : username,
      ...(typeof author.profileImage === "string"
        ? { profileImage: author.profileImage }
        : {}),
    },
    text: discussion.text,
    createdAt: discussion.createdAt,
    ...(typeof discussion.editedAt === "string"
      ? { editedAt: discussion.editedAt }
      : {}),
    likes,
    comments,
  };
}

function readDiscussions(): CommunityDiscussion[] {
  try {
    const saved = localStorage.getItem(DISCUSSIONS_KEY);
    if (!saved) return [];

    const parsed: unknown = JSON.parse(saved);
    if (!Array.isArray(parsed)) return [];

    return parsed
      .map(normalizeDiscussion)
      .filter((item): item is CommunityDiscussion => item !== null);
  } catch {
    return [];
  }
}

function isCommunityMessage(item: unknown): item is CommunityMessage {
  if (typeof item !== "object" || item === null) return false;

  const message = item as Record<string, unknown>;

  return (
    typeof message.id === "string" &&
    typeof message.communityId === "string" &&
    typeof message.sender === "string" &&
    typeof message.text === "string" &&
    typeof message.createdAt === "string"
  );
}

function formatDate(date: string): string {
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "";

  return parsed.toLocaleString([], {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

function canEdit(createdAt: string): boolean {
  const created = new Date(createdAt).getTime();

  return (
    !Number.isNaN(created) &&
    Date.now() - created <= 20 * 60 * 1000
  );
}

function Communities() {
  const currentUser = getCurrentUser();
  const currentUsername = currentUser.username || "";

  const [communities, setCommunities] = useState<Community[]>(() =>
    readArray(STORAGE_KEY, isCommunity)
  );

  const [discussions, setDiscussions] = useState<CommunityDiscussion[]>(() =>
    readDiscussions()
  );

  const [messages, setMessages] = useState<CommunityMessage[]>(() =>
    readArray(MESSAGES_KEY, isCommunityMessage)
  );

  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [selectedCommunityId, setSelectedCommunityId] = useState<string | null>(null);
  const [activeCommunityTab, setActiveCommunityTab] =
    useState<CommunityTab>("discussions");

  const [showCreateModal, setShowCreateModal] = useState(false);

  // Community Settings screen visibility
  const [showCommunitySettings, setShowCommunitySettings] = useState(false);

  const [communityName, setCommunityName] = useState("");
  const [communityDescription, setCommunityDescription] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Gaming");
  const [communityLogo, setCommunityLogo] = useState("");
  const [error, setError] = useState("");

  const [discussionText, setDiscussionText] = useState("");
  const [editingDiscussionId, setEditingDiscussionId] = useState<string | null>(null);
  const [editingDiscussionText, setEditingDiscussionText] = useState("");
  const [chatText, setChatText] = useState("");

  const selectedCommunity =
    communities.find((community) => community.id === selectedCommunityId) ?? null;

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(communities));
    } catch (storageError) {
      console.error("Unable to save communities:", storageError);
    }
  }, [communities]);

  useEffect(() => {
    try {
      localStorage.setItem(DISCUSSIONS_KEY, JSON.stringify(discussions));
    } catch (storageError) {
      console.error("Unable to save community discussions:", storageError);
    }
  }, [discussions]);

  useEffect(() => {
    try {
      localStorage.setItem(MESSAGES_KEY, JSON.stringify(messages));
    } catch (storageError) {
      console.error("Unable to save community messages:", storageError);
    }
  }, [messages]);

  useEffect(() => {
    if (!selectedCommunityId) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !showCommunitySettings) {
        setSelectedCommunityId(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedCommunityId, showCommunitySettings]);

  const activeCategoryDetails = categories.find(
    (category) => category.name === activeCategory
  );

  const selectedCommunityDiscussions = useMemo(() => {
    if (!selectedCommunityId) return [];

    return discussions
      .filter((post) => post.communityId === selectedCommunityId)
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  }, [discussions, selectedCommunityId]);

  const selectedCommunityMessages = useMemo(() => {
    if (!selectedCommunityId) return [];

    return messages
      .filter((message) => message.communityId === selectedCommunityId)
      .sort(
        (a, b) =>
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );
  }, [messages, selectedCommunityId]);

  const categoryCommunities = useMemo(() => {
    if (!activeCategory) return [];

    const query = search.trim().toLowerCase();

    return communities.filter((community) => {
      const belongsToCategory = community.category === activeCategory;

      const matchesSearch =
        !query ||
        community.name.toLowerCase().includes(query) ||
        community.description.toLowerCase().includes(query) ||
        community.createdBy.toLowerCase().includes(query);

      return belongsToCategory && matchesSearch;
    });
  }, [communities, activeCategory, search]);

  const isMember = (community: Community) =>
    community.members.some(
      (member) => member.toLowerCase() === currentUsername.toLowerCase()
    );

  const isCreator = (community: Community) =>
    community.createdBy.toLowerCase() === currentUsername.toLowerCase();

  // Save changes made in Community Settings to the existing community record.
  const handleUpdateCommunitySettings = (
    updates: Partial<CommunitySettingsCommunity>
  ) => {
    if (!selectedCommunity || !isCreator(selectedCommunity)) return;

    setCommunities((previous) =>
      previous.map((community) => {
        if (community.id !== selectedCommunity.id) return community;

        const updatedCommunity: Community = {
          ...community,
          ...updates,
        };

        // An empty logo means the creator removed the existing logo.
        if (updates.logo === "") {
          delete updatedCommunity.logo;
        }

        return updatedCommunity;
      })
    );
  };

  const handleCommunityLogoChange = (
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image.");
      return;
    }

    if (file.size > MAX_LOGO_SIZE) {
      setError("Community logo must be smaller than 1 MB.");
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result === "string") {
        setCommunityLogo(reader.result);
        setError("");
      }
    };

    reader.onerror = () => {
      setError("Unable to read this image. Please try another one.");
    };

    reader.readAsDataURL(file);
  };

  const handleCreateCommunity = () => {
    const trimmedName = communityName.trim();
    const trimmedDescription = communityDescription.trim();

    if (!currentUsername) {
      setError("Please log in before creating a community.");
      return;
    }

    if (trimmedName.length < 3) {
      setError("Community name must contain at least 3 characters.");
      return;
    }

    if (trimmedName.length > 40) {
      setError("Community name cannot exceed 40 characters.");
      return;
    }

    if (!trimmedDescription) {
      setError("Please add a community description.");
      return;
    }

    if (trimmedDescription.length > 200) {
      setError("Description cannot exceed 200 characters.");
      return;
    }

    const alreadyExists = communities.some(
      (community) =>
        community.name.toLowerCase() === trimmedName.toLowerCase()
    );

    if (alreadyExists) {
      setError("A community with this name already exists.");
      return;
    }

    const newCommunity: Community = {
      id: crypto.randomUUID(),
      name: trimmedName,
      description: trimmedDescription,
      category: selectedCategory,
      createdBy: currentUsername,
      members: [currentUsername],
      createdAt: new Date().toISOString(),
      ...(communityLogo ? { logo: communityLogo } : {}),
    };

    setCommunities((previous) => [newCommunity, ...previous]);

    setCommunityName("");
    setCommunityDescription("");
    setSelectedCategory("Gaming");
    setCommunityLogo("");
    setError("");
    setShowCreateModal(false);
  };

  const handleJoinCommunity = (communityId: string) => {
    if (!currentUsername) {
      window.alert("Please log in to join a community.");
      return;
    }

    setCommunities((previous) =>
      previous.map((community) => {
        if (community.id !== communityId) return community;

        const alreadyJoined = community.members.some(
          (member) => member.toLowerCase() === currentUsername.toLowerCase()
        );

        if (alreadyJoined) return community;

        return {
          ...community,
          members: [...community.members, currentUsername],
        };
      })
    );
  };

  const handleLeaveCommunity = (communityId: string) => {
    if (!currentUsername) {
      window.alert("Please log in to manage your communities.");
      return;
    }

    const community = communities.find((item) => item.id === communityId);

    if (community && isCreator(community)) {
      window.alert("The community creator cannot leave their own community.");
      return;
    }

    setCommunities((previous) =>
      previous.map((community) => {
        if (community.id !== communityId) return community;

        return {
          ...community,
          members: community.members.filter(
            (member) => member.toLowerCase() !== currentUsername.toLowerCase()
          ),
        };
      })
    );

    if (selectedCommunityId === communityId) {
      setSelectedCommunityId(null);
    }
  };

  const handleCreateDiscussion = () => {
    if (!selectedCommunity || !currentUsername) return;

    if (!isMember(selectedCommunity)) {
      window.alert("Join this community to start a discussion.");
      return;
    }

    const text = discussionText.trim();
    if (!text) return;

    const newDiscussion: CommunityDiscussion = {
      id: crypto.randomUUID(),
      communityId: selectedCommunity.id,
      author: {
        username: currentUsername,
        fullName: currentUser.fullName || currentUsername,
        ...(currentUser.profileImage
          ? { profileImage: currentUser.profileImage }
          : {}),
      },
      text,
      createdAt: new Date().toISOString(),
      likes: [],
      comments: [],
    };

    setDiscussions((previous) => [newDiscussion, ...previous]);
    setDiscussionText("");
  };

  const handleToggleLike = (discussionId: string) => {
    if (!selectedCommunity || !isMember(selectedCommunity)) {
      window.alert("Join this community to like discussions.");
      return;
    }

    setDiscussions((previous) =>
      previous.map((post) => {
        if (post.id !== discussionId) return post;

        const alreadyLiked = post.likes.some(
          (username) => username.toLowerCase() === currentUsername.toLowerCase()
        );

        return {
          ...post,
          likes: alreadyLiked
            ? post.likes.filter(
                (username) => username.toLowerCase() !== currentUsername.toLowerCase()
              )
            : [...post.likes, currentUsername],
        };
      })
    );
  };

  const handleUpdateDiscussionComments = (
    discussionId: string,
    comments: CommentType[]
  ) => {
    setDiscussions((previous) =>
      previous.map((post) =>
        post.id === discussionId ? { ...post, comments } : post
      )
    );
  };

  const handleStartEditDiscussion = (post: CommunityDiscussion) => {
    if (
      post.author.username.toLowerCase() !== currentUsername.toLowerCase() ||
      !canEdit(post.createdAt)
    ) {
      return;
    }

    setEditingDiscussionId(post.id);
    setEditingDiscussionText(post.text);
  };

  const handleSaveDiscussionEdit = (discussionId: string) => {
    const text = editingDiscussionText.trim();
    if (!text) return;

    setDiscussions((previous) =>
      previous.map((post) =>
        post.id === discussionId
          ? { ...post, text, editedAt: new Date().toISOString() }
          : post
      )
    );

    setEditingDiscussionId(null);
    setEditingDiscussionText("");
  };

  const handleDeleteDiscussion = (discussionId: string) => {
    const post = discussions.find((item) => item.id === discussionId);

    if (
      !post ||
      post.author.username.toLowerCase() !== currentUsername.toLowerCase()
    ) {
      return;
    }

    if (!window.confirm("Delete this discussion and all its replies?")) return;

    setDiscussions((previous) =>
      previous.filter((item) => item.id !== discussionId)
    );
  };

  const handleSendMessage = () => {
    if (!selectedCommunity || !currentUsername) return;

    if (!isMember(selectedCommunity)) {
      window.alert("Join this community to participate in its chat.");
      return;
    }

    const text = chatText.trim();
    if (!text) return;

    const newMessage: CommunityMessage = {
      id: crypto.randomUUID(),
      communityId: selectedCommunity.id,
      sender: currentUsername,
      text,
      createdAt: new Date().toISOString(),
    };

    setMessages((previous) => [...previous, newMessage]);
    setChatText("");
  };

  const closeCreateModal = () => {
    setShowCreateModal(false);
    setCommunityName("");
    setCommunityDescription("");
    setSelectedCategory("Gaming");
    setCommunityLogo("");
    setError("");
  };

  const openCommunity = (communityId: string) => {
    setSelectedCommunityId(communityId);
    setActiveCommunityTab("discussions");
    setDiscussionText("");
    setChatText("");
    setEditingDiscussionId(null);
    setShowCommunitySettings(false);
  };

  const getCommunityStyles = (categoryName: string) => {
    const category = categories.find((item) => item.name === categoryName);

    return {
      category,
      styles: colorStyles[category?.color || "blue"] ?? colorStyles.blue!,
    };
  };

  const renderCommunityCard = (community: Community) => {
    const { category, styles } = getCommunityStyles(community.category);
    const creator = isCreator(community);
    const joined = isMember(community);

    return (
      <article
        key={community.id}
        className={`community-card rounded-2xl border p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${styles.hover}`}
        style={{
          backgroundColor: "var(--bg-card)",
          borderColor: "var(--border)",
        }}
      >
        <div className="mb-5 flex items-center justify-between">
          <div className={`flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl text-2xl ${styles.icon}`}>
            {community.logo ? (
              <img
                src={community.logo}
                alt={`${community.name} logo`}
                className="h-full w-full object-cover"
              />
            ) : (
              category?.icon || "🌐"
            )}
          </div>

          {creator ? (
            <span className="rounded-full bg-cyan-500/10 px-3 py-1 text-xs font-semibold text-cyan-500">
              Creator
            </span>
          ) : joined ? (
            <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-500">
              Joined
            </span>
          ) : null}
        </div>

        <h3 className="text-xl font-bold">{community.name}</h3>

        <p
          className="mt-2 min-h-12 text-sm leading-relaxed"
          style={{ color: "var(--text-secondary)" }}
        >
          {community.description}
        </p>

        <div
          className="mt-5 flex items-center justify-between border-t pt-4 text-sm"
          style={{
            borderColor: "var(--border)",
            color: "var(--text-secondary)",
          }}
        >
          <span>{community.category}</span>
          <span>
            {community.members.length}{" "}
            {community.members.length === 1 ? "member" : "members"}
          </span>
        </div>

        <p className="mt-3 text-xs" style={{ color: "var(--text-secondary)" }}>
          Created by @{community.createdBy}
        </p>

        <div className="community-actions mt-5 flex gap-2">
          <button
            type="button"
            onClick={() => openCommunity(community.id)}
            className="flex-1 rounded-xl border px-3 py-2.5 text-sm font-semibold transition hover:border-cyan-500 hover:text-cyan-500"
            style={{ borderColor: "var(--border)" }}
          >
            Open Community
          </button>

          {!creator &&
            (joined ? (
              <button
                type="button"
                onClick={() => handleLeaveCommunity(community.id)}
                aria-label={`Leave ${community.name}`}
                className="rounded-xl border px-3 py-2.5 text-sm font-semibold transition hover:border-red-500 hover:bg-red-500/10 hover:text-red-500"
                style={{ borderColor: "var(--border)" }}
              >
                Leave
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleJoinCommunity(community.id)}
                className="rounded-xl bg-cyan-600 px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-cyan-700"
              >
                Join
              </button>
            ))}
        </div>
      </article>
    );
  };

  return (
    <main
      className="kizuna-communities min-h-screen px-4 py-12 transition-colors duration-300 sm:px-6 md:py-16"
      style={{
        backgroundColor: "var(--bg-primary)",
        color: "var(--text-primary)",
      }}
    >
      <style>{`
        @media (max-width: 639px) {
          .kizuna-communities { padding: 24px 14px 112px !important; }
          .kizuna-communities .community-page-content { width: 100%; }
          .kizuna-communities h1 { font-size: 30px; line-height: 1.16; letter-spacing: -0.8px; }
          .kizuna-communities h2 { font-size: 21px; line-height: 1.3; }
          .kizuna-communities h3 { font-size: 17px; line-height: 1.35; }
          .kizuna-communities p { overflow-wrap: anywhere; }
          .kizuna-communities button { min-height: 42px; -webkit-tap-highlight-color: transparent; }
          .kizuna-communities button:focus-visible,
          .kizuna-communities input:focus-visible,
          .kizuna-communities textarea:focus-visible {
            outline: 2px solid #78AAA3; outline-offset: 3px;
          }
          .kizuna-communities [class*="text-cyan-500"] { color: #83B8C2 !important; }
          .kizuna-communities [class*="bg-cyan-600"] { background-color: #78AAA3 !important; color: #10201E !important; }
          .kizuna-communities [class*="bg-cyan-700"] { background-color: #689A93 !important; color: #10201E !important; }
          .kizuna-communities [class*="bg-cyan-500/10"],
          .kizuna-communities [class*="bg-cyan-500/5"],
          .kizuna-communities [class*="bg-emerald-500/10"] {
            background-color: rgba(120, 170, 163, 0.14) !important;
          }
          .kizuna-communities [class*="text-emerald-500"] { color: #A3C4B5 !important; }
          .kizuna-communities [class*="border-cyan-500"] { border-color: #78AAA3 !important; }
          .kizuna-communities [class*="focus:border-cyan-500"]:focus { border-color: #78AAA3 !important; }
          .kizuna-communities [class*="hover:text-cyan-500"]:hover { color: #83B8C2 !important; }
          .kizuna-communities [class*="hover:border-cyan-500"]:hover { border-color: #78AAA3 !important; }
          .kizuna-communities > .community-page-content > div > .mb-10 { margin-bottom: 28px; gap: 18px; }
          .kizuna-communities .community-create-trigger { width: 100%; }
          .kizuna-communities .community-category-grid,
          .kizuna-communities .community-list-grid { grid-template-columns: minmax(0, 1fr); gap: 13px; }
          .kizuna-communities .community-category-card { padding: 19px; border-radius: 20px; }
          .kizuna-communities .community-category-card .category-icon { width: 48px; height: 48px; border-radius: 15px; font-size: 26px; }
          .kizuna-communities .community-category-card .category-footer { margin-top: 18px; padding-top: 14px; gap: 8px; }
          .kizuna-communities .community-card { padding: 18px; border-radius: 20px; }
          .kizuna-communities .community-actions { gap: 8px; }
          .kizuna-communities .community-actions button { padding-left: 10px; padding-right: 10px; font-size: 12px; }
          .kizuna-communities .category-header { align-items: flex-start; gap: 15px; }
          .kizuna-communities .category-header-main { flex-wrap: wrap; gap: 12px; }
          .kizuna-communities .category-create-button { width: 100%; }
          .kizuna-communities .community-search { padding: 13px 15px; border-radius: 16px; }
          .kizuna-communities .community-detail-hero { padding: 19px; border-radius: 21px; }
          .kizuna-communities .community-detail-heading { gap: 12px; }
          .kizuna-communities .community-detail-heading h1 { font-size: 25px; }
          .kizuna-communities .community-detail-action { width: 100%; }
          .kizuna-communities .community-tabs {
            display: flex; flex-wrap: nowrap; gap: 7px; margin-bottom: 22px;
            padding-bottom: 10px; overflow-x: auto; overscroll-behavior-x: contain;
            scrollbar-width: none; -webkit-overflow-scrolling: touch;
          }
          .kizuna-communities .community-tabs::-webkit-scrollbar { display: none; }
          .kizuna-communities .community-tabs button {
            flex: 0 0 auto; padding: 10px 13px; white-space: nowrap;
            font-size: 12px; border-radius: 13px;
          }
          .kizuna-communities .discussion-composer,
          .kizuna-communities .discussion-card { padding: 17px; border-radius: 19px; }
          .kizuna-communities textarea,
          .kizuna-communities input { font-size: 16px; }
          .kizuna-communities .discussion-publish-row { align-items: center; }
          .kizuna-communities .discussion-publish-button { padding: 10px 14px; font-size: 12px; }
          .kizuna-communities .discussion-author-row { gap: 9px; }
          .kizuna-communities .discussion-author-actions button { padding: 7px 8px; }
          .kizuna-communities .community-chat-panel { border-radius: 20px; }
          .kizuna-communities .community-chat-window { height: min(58dvh, 480px); min-height: 320px; }
          .kizuna-communities .community-chat-messages { padding: 14px; }
          .kizuna-communities .community-chat-composer { padding: 12px; }
          .kizuna-communities .community-chat-composer textarea { min-height: 44px; padding: 11px 12px; }
          .kizuna-communities .community-member-row { padding: 13px; border-radius: 16px; }
          .kizuna-communities .community-member-badges { gap: 5px; }
          .kizuna-communities .community-member-badges span { padding: 5px 8px; font-size: 10px; }
          .kizuna-communities .community-empty-state { padding: 28px 18px; border-radius: 19px; }
          .kizuna-communities .community-create-overlay { align-items: flex-end; padding: 0; }
          .kizuna-communities .community-create-panel {
            width: 100%; max-width: none; max-height: 90dvh;
            padding: 22px 18px calc(22px + env(safe-area-inset-bottom));
            border-radius: 24px 24px 0 0; border-bottom: 0;
            animation: community-sheet-enter 220ms ease-out;
          }
          .kizuna-communities .community-create-actions {
            display: grid; grid-template-columns: 1fr 1.4fr; gap: 9px;
          }
          .kizuna-communities .community-create-actions button { padding-left: 10px; padding-right: 10px; font-size: 12px; }
          .kizuna-communities .community-category-options { gap: 8px; }
          .kizuna-communities .community-category-options button { min-width: 0; padding: 10px; }
          @keyframes community-sheet-enter {
            from { transform: translateY(24px); opacity: 0.7; }
            to { transform: translateY(0); opacity: 1; }
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .kizuna-communities *,
          .kizuna-communities *::before,
          .kizuna-communities *::after {
            animation-duration: 0.01ms !important;
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>

      {showCommunitySettings && selectedCommunity && isCreator(selectedCommunity) ? (
        <CommunitySettings
          community={selectedCommunity}
          onClose={() => setShowCommunitySettings(false)}
          onUpdate={handleUpdateCommunitySettings}
        />
      ) : (
        <>
          <div className="community-page-content mx-auto max-w-7xl">
            {!selectedCommunity ? (
              <>
                <div className="mb-10 flex flex-wrap items-end justify-between gap-5 sm:mb-12">
                  <div>
                    <span className="text-sm font-semibold uppercase tracking-[0.2em] text-cyan-500">
                      Find Your People
                    </span>

                    <h1 className="mt-4 text-4xl font-bold tracking-tight sm:text-5xl">
                      Find your community.
                      <span className="mt-2 block text-cyan-500">
                        Belong somewhere.
                      </span>
                    </h1>

                    <p
                      className="mt-5 max-w-2xl text-base leading-relaxed md:text-lg"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      Connect with people who share your interests, discover new
                      communities and create meaningful bonds.
                    </p>
                  </div>

                  {!activeCategory && (
                    <button
                      type="button"
                      onClick={() => {
                        if (!currentUsername) {
                          window.alert("Please log in to create a community.");
                          return;
                        }

                        setSelectedCategory("Gaming");
                        setShowCreateModal(true);
                      }}
                      className="community-create-trigger rounded-xl bg-cyan-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-cyan-600/10 transition duration-300 hover:-translate-y-0.5 hover:bg-cyan-700"
                    >
                      + Create Community
                    </button>
                  )}
                </div>

                {!activeCategory ? (
                  <>
                    <div className="mb-7">
                      <h2 className="text-2xl font-bold">Explore interests</h2>
                      <p
                        className="mt-2 text-sm"
                        style={{ color: "var(--text-secondary)" }}
                      >
                        Choose a category to discover the communities inside it.
                      </p>
                    </div>

                    <div className="community-category-grid grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
                      {categories.map((category) => {
                        const styles =
                          colorStyles[category.color] ?? colorStyles.blue!;

                        const communityCount = communities.filter(
                          (community) => community.category === category.name
                        ).length;

                        return (
                          <button
                            key={category.name}
                            type="button"
                            onClick={() => {
                              setActiveCategory(category.name);
                              setSearch("");
                            }}
                            className={`community-category-card group w-full rounded-2xl border p-6 text-left transition-all duration-300 hover:-translate-y-1 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 sm:p-7 ${styles.hover}`}
                            style={{
                              backgroundColor: "var(--bg-card)",
                              borderColor: "var(--border)",
                            }}
                          >
                            <div className="mb-6 flex items-center justify-between">
                              <div className={`category-icon flex h-14 w-14 items-center justify-center rounded-2xl text-3xl ${styles.icon}`}>
                                {category.icon}
                              </div>

                              <span className={`text-2xl transition duration-300 group-hover:-translate-y-1 group-hover:translate-x-1 ${styles.accent}`}>
                                ↗
                              </span>
                            </div>

                            <h3 className="text-xl font-bold">{category.name}</h3>

                            <p
                              className="mt-3 min-h-14 text-sm leading-relaxed"
                              style={{ color: "var(--text-secondary)" }}
                            >
                              {category.description}
                            </p>

                            <div
                              className="category-footer mt-7 flex items-center justify-between border-t pt-5"
                              style={{ borderColor: "var(--border)" }}
                            >
                              <span className={`text-sm font-semibold ${styles.accent}`}>
                                {category.members}
                                <span className="ml-2 inline-block transition-transform duration-300 group-hover:translate-x-1">
                                  →
                                </span>
                              </span>

                              <span
                                className="text-xs"
                                style={{ color: "var(--text-secondary)" }}
                              >
                                {communityCount}{" "}
                                {communityCount === 1 ? "community" : "communities"}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </>
                ) : (
                  <section>
                    <div className="category-header mb-8 flex flex-wrap items-center justify-between gap-4">
                      <div className="category-header-main flex items-center gap-4">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveCategory(null);
                            setSearch("");
                          }}
                          className="rounded-xl border px-4 py-2.5 text-sm font-semibold transition hover:border-cyan-500 hover:text-cyan-500"
                          style={{ borderColor: "var(--border)" }}
                        >
                          ← All categories
                        </button>

                        <div className="flex items-center gap-3">
                          <div className={`flex h-12 w-12 items-center justify-center rounded-xl text-2xl ${colorStyles[activeCategoryDetails?.color || "blue"]?.icon || "bg-blue-500/10"}`}>
                            {activeCategoryDetails?.icon || "🌐"}
                          </div>

                          <div>
                            <h2 className="text-2xl font-bold">{activeCategory}</h2>
                            <p
                              className="text-sm"
                              style={{ color: "var(--text-secondary)" }}
                            >
                              {categoryCommunities.length}{" "}
                              {categoryCommunities.length === 1 ? "community" : "communities"}
                            </p>
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          if (!currentUsername) {
                            window.alert("Please log in to create a community.");
                            return;
                          }

                          setSelectedCategory(activeCategory);
                          setShowCreateModal(true);
                        }}
                        className="category-create-button rounded-xl bg-cyan-600 px-5 py-3 text-sm font-semibold text-white transition duration-300 hover:-translate-y-0.5 hover:bg-cyan-700"
                      >
                        + Create in {activeCategory}
                      </button>
                    </div>

                    <p
                      className="mb-6 max-w-2xl text-sm leading-relaxed"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      {activeCategoryDetails?.description}
                    </p>

                    <div
                      className="community-search mb-8 flex items-center gap-3 rounded-2xl border px-5 py-4 focus-within:border-cyan-500 focus-within:ring-2 focus-within:ring-cyan-500/10"
                      style={{
                        backgroundColor: "var(--bg-card)",
                        borderColor: "var(--border)",
                      }}
                    >
                      <span className="text-xl" aria-hidden="true">🔎</span>

                      <input
                        type="text"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder={`Search ${activeCategory} communities...`}
                        aria-label={`Search ${activeCategory} communities`}
                        className="w-full bg-transparent text-sm outline-none placeholder:text-[var(--text-secondary)]"
                        style={{ color: "var(--text-primary)" }}
                      />
                    </div>

                    {categoryCommunities.length > 0 ? (
                      <div className="community-list-grid grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                        {categoryCommunities.map(renderCommunityCard)}
                      </div>
                    ) : (
                      <div
                        className="community-empty-state rounded-2xl border p-10 text-center"
                        style={{
                          backgroundColor: "var(--bg-card)",
                          borderColor: "var(--border)",
                        }}
                      >
                        <div className="text-4xl">
                          {activeCategoryDetails?.icon || "🌐"}
                        </div>

                        <h3 className="mt-4 text-lg font-semibold">
                          {search.trim()
                            ? "No matching communities"
                            : `No ${activeCategory} communities yet`}
                        </h3>

                        <p
                          className="mt-2 text-sm"
                          style={{ color: "var(--text-secondary)" }}
                        >
                          {search.trim()
                            ? "Try a different search term."
                            : `Be the first to create a community in ${activeCategory}.`}
                        </p>

                        {!search.trim() && (
                          <button
                            type="button"
                            onClick={() => {
                              if (!currentUsername) {
                                window.alert("Please log in to create a community.");
                                return;
                              }

                              setSelectedCategory(activeCategory);
                              setShowCreateModal(true);
                            }}
                            className="mt-6 rounded-xl bg-cyan-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-cyan-700"
                          >
                            + Create the first community
                          </button>
                        )}
                      </div>
                    )}
                  </section>
                )}
              </>
            ) : (
              <section>
                <button
                  type="button"
                  onClick={() => setSelectedCommunityId(null)}
                  className="mb-7 rounded-xl border px-4 py-2.5 text-sm font-semibold transition hover:border-cyan-500 hover:text-cyan-500"
                  style={{ borderColor: "var(--border)" }}
                >
                  ← Back to communities
                </button>

                <div
                  className="community-detail-hero mb-8 rounded-2xl border p-6 sm:p-8"
                  style={{
                    backgroundColor: "var(--bg-card)",
                    borderColor: "var(--border)",
                  }}
                >
                  <div className="flex flex-wrap items-start justify-between gap-5">
                    <div className="community-detail-heading flex items-start gap-4">
                      <div className={`flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl text-3xl ${getCommunityStyles(selectedCommunity.category).styles.icon}`}>
                        {selectedCommunity.logo ? (
                          <img
                            src={selectedCommunity.logo}
                            alt={`${selectedCommunity.name} logo`}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          getCommunityStyles(selectedCommunity.category).category?.icon || "🌐"
                        )}
                      </div>

                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-cyan-500">
                          {selectedCommunity.category}
                        </p>

                        <h1 className="mt-2 text-2xl font-bold sm:text-3xl">
                          {selectedCommunity.name}
                        </h1>

                        <p
                          className="mt-2 max-w-2xl text-sm leading-relaxed"
                          style={{ color: "var(--text-secondary)" }}
                        >
                          {selectedCommunity.description}
                        </p>

                        <p
                          className="mt-3 text-xs"
                          style={{ color: "var(--text-secondary)" }}
                        >
                          Created by @{selectedCommunity.createdBy} ·{" "}
                          {selectedCommunity.members.length}{" "}
                          {selectedCommunity.members.length === 1 ? "member" : "members"}
                        </p>
                      </div>
                    </div>

                    {!isMember(selectedCommunity) ? (
                      <button
                        type="button"
                        onClick={() => handleJoinCommunity(selectedCommunity.id)}
                        className="community-detail-action rounded-xl bg-cyan-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-cyan-700"
                      >
                        + Join Community
                      </button>
                    ) : !isCreator(selectedCommunity) ? (
                      <button
                        type="button"
                        onClick={() => handleLeaveCommunity(selectedCommunity.id)}
                        className="community-detail-action rounded-xl border px-5 py-3 text-sm font-semibold transition hover:border-red-500 hover:text-red-500"
                        style={{ borderColor: "var(--border)" }}
                      >
                        Leave Community
                      </button>
                    ) : (
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="rounded-full bg-cyan-500/10 px-4 py-2 text-sm font-semibold text-cyan-500">
                          Your community
                        </span>

                        <button
                          type="button"
                          onClick={() => setShowCommunitySettings(true)}
                          className="community-detail-action rounded-xl border px-5 py-3 text-sm font-semibold transition hover:border-cyan-500 hover:text-cyan-500"
                          style={{ borderColor: "var(--border)" }}
                        >
                          ⚙ Community Settings
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div
                  className="community-tabs mb-8 flex flex-wrap gap-2 border-b pb-3"
                  style={{ borderColor: "var(--border)" }}
                >
                  {(
                    [
                      { id: "discussions", label: "Discussions", icon: "💬" },
                      { id: "chat", label: "Community Chat", icon: "🗨️" },
                      { id: "members", label: "Members", icon: "👥" },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveCommunityTab(tab.id)}
                      className={`rounded-xl px-4 py-3 text-sm font-semibold transition ${
                        activeCommunityTab === tab.id
                          ? "bg-cyan-500/10 text-cyan-500"
                          : "hover:bg-cyan-500/5"
                      }`}
                      style={{
                        color:
                          activeCommunityTab === tab.id
                            ? undefined
                            : "var(--text-secondary)",
                      }}
                    >
                      <span className="mr-2">{tab.icon}</span>
                      {tab.label}
                    </button>
                  ))}
                </div>

                {activeCommunityTab === "discussions" && (
                  <section className="mx-auto max-w-4xl">
                    {isMember(selectedCommunity) ? (
                      <div
                        className="discussion-composer mb-7 rounded-2xl border p-5 sm:p-6"
                        style={{
                          backgroundColor: "var(--bg-card)",
                          borderColor: "var(--border)",
                        }}
                      >
                        <h2 className="text-lg font-bold">Start a discussion</h2>

                        <textarea
                          value={discussionText}
                          onChange={(event) => setDiscussionText(event.target.value)}
                          placeholder="Share something with your community..."
                          rows={4}
                          maxLength={2000}
                          className="mt-4 w-full resize-y rounded-xl border px-4 py-3 text-sm outline-none transition focus:border-cyan-500"
                          style={{
                            backgroundColor: "var(--bg-secondary)",
                            borderColor: "var(--border)",
                            color: "var(--text-primary)",
                          }}
                        />

                        <div className="discussion-publish-row mt-3 flex items-center justify-between gap-3">
                          <span
                            className="text-xs"
                            style={{ color: "var(--text-secondary)" }}
                          >
                            {discussionText.length}/2000
                          </span>

                          <button
                            type="button"
                            onClick={handleCreateDiscussion}
                            disabled={!discussionText.trim()}
                            className="discussion-publish-button rounded-xl bg-cyan-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            Publish Discussion
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div
                        className="mb-7 rounded-2xl border p-6 text-center"
                        style={{
                          backgroundColor: "var(--bg-card)",
                          borderColor: "var(--border)",
                        }}
                      >
                        <h2 className="font-bold">Join the conversation</h2>
                        <p
                          className="mt-2 text-sm"
                          style={{ color: "var(--text-secondary)" }}
                        >
                          Join this community to publish and interact with discussions.
                        </p>
                      </div>
                    )}

                    <div className="space-y-5">
                      {selectedCommunityDiscussions.length > 0 ? (
                        selectedCommunityDiscussions.map((post) => {
                          const liked = post.likes.some(
                            (username) =>
                              username.toLowerCase() === currentUsername.toLowerCase()
                          );

                          const ownPost =
                            post.author.username.toLowerCase() ===
                            currentUsername.toLowerCase();

                          const isEditing = editingDiscussionId === post.id;

                          return (
                            <article
                              key={post.id}
                              className="discussion-card rounded-2xl border p-5 sm:p-6"
                              style={{
                                backgroundColor: "var(--bg-card)",
                                borderColor: "var(--border)",
                              }}
                            >
                              <div className="discussion-author-row flex items-start justify-between gap-3">
                                <div className="flex min-w-0 items-center gap-3">
                                  {post.author.profileImage ? (
                                    <img
                                      src={post.author.profileImage}
                                      alt={post.author.fullName}
                                      className="h-11 w-11 shrink-0 rounded-full object-cover"
                                    />
                                  ) : (
                                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-cyan-500/10 font-bold text-cyan-500">
                                      {(post.author.fullName || post.author.username)
                                        .charAt(0)
                                        .toUpperCase()}
                                    </div>
                                  )}

                                  <div className="min-w-0">
                                    <p className="truncate text-sm font-semibold">
                                      {post.author.fullName}
                                    </p>
                                    <p
                                      className="mt-1 text-xs"
                                      style={{ color: "var(--text-secondary)" }}
                                    >
                                      @{post.author.username} · {formatDate(post.createdAt)}
                                      {post.editedAt ? " · Edited" : ""}
                                    </p>
                                  </div>
                                </div>

                                {ownPost && !isEditing && (
                                  <div className="discussion-author-actions flex shrink-0 items-center gap-1">
                                    {canEdit(post.createdAt) && (
                                      <button
                                        type="button"
                                        onClick={() => handleStartEditDiscussion(post)}
                                        className="rounded-lg px-3 py-2 text-xs font-semibold transition hover:bg-cyan-500/10 hover:text-cyan-500"
                                      >
                                        Edit
                                      </button>
                                    )}

                                    <button
                                      type="button"
                                      onClick={() => handleDeleteDiscussion(post.id)}
                                      className="rounded-lg px-3 py-2 text-xs font-semibold text-red-500 transition hover:bg-red-500/10"
                                    >
                                      Delete
                                    </button>
                                  </div>
                                )}
                              </div>

                              {isEditing ? (
                                <div className="mt-5">
                                  <textarea
                                    value={editingDiscussionText}
                                    onChange={(event) =>
                                      setEditingDiscussionText(event.target.value)
                                    }
                                    rows={4}
                                    maxLength={2000}
                                    autoFocus
                                    className="w-full resize-y rounded-xl border px-4 py-3 text-sm outline-none focus:border-cyan-500"
                                    style={{
                                      backgroundColor: "var(--bg-secondary)",
                                      borderColor: "var(--border)",
                                      color: "var(--text-primary)",
                                    }}
                                  />

                                  <div className="mt-3 flex justify-end gap-2">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingDiscussionId(null);
                                        setEditingDiscussionText("");
                                      }}
                                      className="rounded-lg border px-4 py-2 text-xs font-semibold"
                                      style={{ borderColor: "var(--border)" }}
                                    >
                                      Cancel
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleSaveDiscussionEdit(post.id)}
                                      disabled={!editingDiscussionText.trim()}
                                      className="rounded-lg bg-cyan-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
                                    >
                                      Save Changes
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <p className="mt-5 whitespace-pre-wrap text-sm leading-relaxed">
                                  {post.text}
                                </p>
                              )}

                              <div
                                className="mt-5 flex items-center border-t pt-4"
                                style={{ borderColor: "var(--border)" }}
                              >
                                <button
                                  type="button"
                                  onClick={() => handleToggleLike(post.id)}
                                  disabled={!isMember(selectedCommunity)}
                                  className={`rounded-lg px-3 py-2 text-sm font-semibold transition hover:bg-pink-500/10 disabled:cursor-not-allowed disabled:opacity-60 ${
                                    liked ? "text-pink-500" : ""
                                  }`}
                                  style={{
                                    color: liked ? undefined : "var(--text-secondary)",
                                  }}
                                >
                                  {liked ? "♥" : "♡"} {post.likes.length}{" "}
                                  {post.likes.length === 1 ? "Like" : "Likes"}
                                </button>
                              </div>

                              <CommunityDiscussionComments
                                comments={post.comments}
                                onChange={(comments) =>
                                  handleUpdateDiscussionComments(post.id, comments)
                                }
                                canInteract={isMember(selectedCommunity)}
                                discussionAuthor={post.author}
                              />
                            </article>
                          );
                        })
                      ) : (
                        <div
                          className="community-empty-state rounded-2xl border p-10 text-center"
                          style={{
                            backgroundColor: "var(--bg-card)",
                            borderColor: "var(--border)",
                          }}
                        >
                          <div className="text-4xl">💬</div>
                          <h3 className="mt-4 text-lg font-bold">No discussions yet</h3>
                          <p
                            className="mt-2 text-sm"
                            style={{ color: "var(--text-secondary)" }}
                          >
                            Be the first to start a conversation in this community.
                          </p>
                        </div>
                      )}
                    </div>
                  </section>
                )}

                {activeCommunityTab === "chat" && (
                  <section className="mx-auto max-w-4xl">
                    <div
                      className="community-chat-panel overflow-hidden rounded-2xl border"
                      style={{
                        backgroundColor: "var(--bg-card)",
                        borderColor: "var(--border)",
                      }}
                    >
                      <div
                        className="border-b p-5"
                        style={{ borderColor: "var(--border)" }}
                      >
                        <h2 className="font-bold">Community Chat</h2>
                        <p
                          className="mt-1 text-xs"
                          style={{ color: "var(--text-secondary)" }}
                        >
                          Chat with members of {selectedCommunity.name}
                        </p>
                      </div>

                      <div className="community-chat-window flex h-[420px] flex-col">
                        <div className="community-chat-messages flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
                          {selectedCommunityMessages.length > 0 ? (
                            selectedCommunityMessages.map((message) => {
                              const ownMessage =
                                message.sender.toLowerCase() ===
                                currentUsername.toLowerCase();

                              return (
                                <div
                                  key={message.id}
                                  className={`flex ${ownMessage ? "justify-end" : "justify-start"}`}
                                >
                                  <div className="max-w-[85%] sm:max-w-[75%]">
                                    {!ownMessage && (
                                      <p
                                        className="mb-1 ml-1 text-xs font-semibold"
                                        style={{ color: "var(--text-secondary)" }}
                                      >
                                        @{message.sender}
                                      </p>
                                    )}

                                    <div
                                      className={`rounded-2xl px-4 py-3 ${
                                        ownMessage
                                          ? "rounded-br-md bg-cyan-600 text-white"
                                          : "rounded-bl-md"
                                      }`}
                                      style={
                                        ownMessage
                                          ? undefined
                                          : { backgroundColor: "var(--bg-secondary)" }
                                      }
                                    >
                                      <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
                                        {message.text}
                                      </p>

                                      <p
                                        className={`mt-2 text-[10px] ${
                                          ownMessage ? "text-white/70" : ""
                                        }`}
                                        style={
                                          ownMessage
                                            ? undefined
                                            : { color: "var(--text-secondary)" }
                                        }
                                      >
                                        {formatDate(message.createdAt)}
                                      </p>
                                    </div>
                                  </div>
                                </div>
                              );
                            })
                          ) : (
                            <div className="flex h-full flex-col items-center justify-center text-center">
                              <div className="text-4xl">🗨️</div>
                              <h3 className="mt-4 font-semibold">
                                Welcome to the community chat
                              </h3>
                              <p
                                className="mt-2 text-sm"
                                style={{ color: "var(--text-secondary)" }}
                              >
                                Start a conversation with other members.
                              </p>
                            </div>
                          )}
                        </div>

                        {isMember(selectedCommunity) ? (
                          <div
                            className="community-chat-composer border-t p-4 sm:p-5"
                            style={{ borderColor: "var(--border)" }}
                          >
                            <div className="flex items-end gap-3">
                              <textarea
                                value={chatText}
                                onChange={(event) => setChatText(event.target.value)}
                                onKeyDown={(event) => {
                                  if (event.key === "Enter" && !event.shiftKey) {
                                    event.preventDefault();
                                    handleSendMessage();
                                  }
                                }}
                                placeholder="Write a message..."
                                rows={1}
                                maxLength={2000}
                                className="max-h-28 min-h-11 flex-1 resize-y rounded-xl border px-4 py-3 text-sm outline-none transition focus:border-cyan-500"
                                style={{
                                  backgroundColor: "var(--bg-secondary)",
                                  borderColor: "var(--border)",
                                  color: "var(--text-primary)",
                                }}
                              />

                              <button
                                type="button"
                                onClick={handleSendMessage}
                                disabled={!chatText.trim()}
                                aria-label="Send community message"
                                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-cyan-600 text-white transition hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                ➤
                              </button>
                            </div>

                            <p
                              className="mt-2 text-[11px]"
                              style={{ color: "var(--text-secondary)" }}
                            >
                              Press Enter to send · Shift + Enter for a new line
                            </p>
                          </div>
                        ) : (
                          <div
                            className="border-t p-5 text-center"
                            style={{ borderColor: "var(--border)" }}
                          >
                            <p
                              className="text-sm"
                              style={{ color: "var(--text-secondary)" }}
                            >
                              Join this community to participate in its chat.
                            </p>

                            <button
                              type="button"
                              onClick={() => handleJoinCommunity(selectedCommunity.id)}
                              className="mt-3 rounded-xl bg-cyan-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-cyan-700"
                            >
                              + Join Community
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </section>
                )}

                {activeCommunityTab === "members" && (
                  <section className="mx-auto max-w-3xl">
                    <div className="mb-5 flex items-center justify-between">
                      <h2 className="text-xl font-bold">Community Members</h2>
                      <span
                        className="text-sm"
                        style={{ color: "var(--text-secondary)" }}
                      >
                        {selectedCommunity.members.length}{" "}
                        {selectedCommunity.members.length === 1 ? "member" : "members"}
                      </span>
                    </div>

                    <div className="space-y-3">
                      {selectedCommunity.members.map((username, index) => {
                        const creator =
                          username.toLowerCase() ===
                          selectedCommunity.createdBy.toLowerCase();

                        const isCurrentUser =
                          username.toLowerCase() === currentUsername.toLowerCase();

                        return (
                          <div
                            key={`${username}-${index}`}
                            className="community-member-row flex items-center gap-3 rounded-xl border p-4"
                            style={{
                              backgroundColor: "var(--bg-card)",
                              borderColor: "var(--border)",
                            }}
                          >
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-cyan-500/10 font-bold text-cyan-500">
                              {username.trim().charAt(0).toUpperCase() || "?"}
                            </div>

                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold">
                                @{username}
                              </p>
                              <p
                                className="mt-1 text-xs"
                                style={{ color: "var(--text-secondary)" }}
                              >
                                {creator ? "Community creator" : "Community member"}
                              </p>
                            </div>

                            <div className="community-member-badges flex flex-wrap justify-end gap-2">
                              {creator && (
                                <span className="rounded-full bg-cyan-500/10 px-3 py-1 text-xs font-semibold text-cyan-500">
                                  Creator
                                </span>
                              )}

                              {isCurrentUser && (
                                <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-500">
                                  You
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                )}
              </section>
            )}
          </div>

          {showCreateModal && (
            <div
              className="community-create-overlay fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
              onClick={(event) => {
                if (event.target === event.currentTarget) {
                  closeCreateModal();
                }
              }}
            >
              <div
                className="community-create-panel max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border p-6 shadow-2xl"
                style={{
                  backgroundColor: "var(--bg-card)",
                  borderColor: "var(--border)",
                  color: "var(--text-primary)",
                }}
              >
                <div className="mb-6 flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-bold">Create a Community</h2>
                    <p
                      className="mt-1 text-sm"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      Start a space for people who share your interests.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={closeCreateModal}
                    aria-label="Close community creation"
                    className="rounded-lg px-3 py-2 text-xl transition hover:bg-cyan-500/10"
                  >
                    ×
                  </button>
                </div>

                <label className="mb-2 block text-sm font-medium">
                  Community Name
                </label>

                <input
                  type="text"
                  value={communityName}
                  onChange={(event) => {
                    setCommunityName(event.target.value);
                    setError("");
                  }}
                  placeholder="Give your community a name"
                  maxLength={40}
                  className="mb-5 w-full rounded-xl border px-4 py-3 text-sm outline-none transition focus:border-cyan-500"
                  style={{
                    backgroundColor: "var(--bg-secondary)",
                    borderColor: "var(--border)",
                    color: "var(--text-primary)",
                  }}
                />

                <div className="mb-2 flex items-center justify-between">
                  <label className="text-sm font-medium">Description</label>
                  <span
                    className="text-xs"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {communityDescription.length}/200
                  </span>
                </div>

                <textarea
                  value={communityDescription}
                  onChange={(event) => {
                    setCommunityDescription(event.target.value);
                    setError("");
                  }}
                  placeholder="Tell people what your community is about..."
                  maxLength={200}
                  rows={4}
                  className="mb-5 w-full resize-none rounded-xl border px-4 py-3 text-sm outline-none transition focus:border-cyan-500"
                  style={{
                    backgroundColor: "var(--bg-secondary)",
                    borderColor: "var(--border)",
                    color: "var(--text-primary)",
                  }}
                />

                <div className="mb-6">
                  <label className="mb-3 block text-sm font-medium">
                    Community Logo{" "}
                    <span style={{ color: "var(--text-secondary)" }}>
                      (Optional)
                    </span>
                  </label>

                  <div className="flex items-center gap-4">
                    <div
                      className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border"
                      style={{
                        backgroundColor: "var(--bg-secondary)",
                        borderColor: "var(--border)",
                      }}
                    >
                      {communityLogo ? (
                        <img
                          src={communityLogo}
                          alt="Community logo preview"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="text-3xl">
                          {categories.find(
                            (item) => item.name === selectedCategory
                          )?.icon || "🌐"}
                        </span>
                      )}
                    </div>

                    <div className="min-w-0">
                      <label
                        className="inline-flex cursor-pointer items-center rounded-xl border px-4 py-2.5 text-sm font-semibold transition hover:border-cyan-500 hover:text-cyan-500"
                        style={{ borderColor: "var(--border)" }}
                      >
                        {communityLogo ? "Change Logo" : "Upload Photo"}
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleCommunityLogoChange}
                          className="hidden"
                        />
                      </label>

                      {communityLogo && (
                        <button
                          type="button"
                          onClick={() => {
                            setCommunityLogo("");
                            setError("");
                          }}
                          className="ml-3 text-sm font-medium text-red-500"
                        >
                          Remove
                        </button>
                      )}

                      <p
                        className="mt-2 text-xs"
                        style={{ color: "var(--text-secondary)" }}
                      >
                        Image formats · Maximum size 1 MB
                      </p>
                    </div>
                  </div>
                </div>

                <label className="mb-2 block text-sm font-medium">
                  Choose a Category
                </label>

                <div className="community-category-options grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {categories.map((category) => {
                    const isSelected = selectedCategory === category.name;

                    return (
                      <button
                        key={category.name}
                        type="button"
                        onClick={() => setSelectedCategory(category.name)}
                        className={`rounded-xl border p-3 text-left transition ${
                          isSelected
                            ? "border-cyan-500 bg-cyan-500/10"
                            : "hover:border-cyan-500/50"
                        }`}
                        style={{
                          borderColor: isSelected ? undefined : "var(--border)",
                        }}
                      >
                        <div className="text-xl">{category.icon}</div>
                        <p className="mt-2 text-xs font-semibold">
                          {category.name}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {error && (
                  <p
                    role="alert"
                    className="mt-4 rounded-xl bg-red-500/10 p-3 text-sm text-red-500"
                  >
                    {error}
                  </p>
                )}

                <div className="community-create-actions mt-7 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={closeCreateModal}
                    className="rounded-xl border px-4 py-2.5 text-sm font-semibold transition hover:bg-cyan-500/10"
                    style={{ borderColor: "var(--border)" }}
                  >
                    Cancel
                  </button>

                  <button
                    type="button"
                    onClick={handleCreateCommunity}
                    className="rounded-xl bg-cyan-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-cyan-700"
                  >
                    Create Community
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </main>
  );
}

export default Communities;
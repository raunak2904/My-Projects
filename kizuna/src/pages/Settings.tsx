
import { Link, Route, Routes } from "react-router-dom";

import NotificationsSettings from "./settings/NotificationsSettings";
import MessageSettings from "./settings/MessageSettings";
import SettingsPlaceholder from "./settings/SettingsPlaceholder";
import ProfilePrivacy from "./settings/ProfilePrivacy";
import CloseFriends from "./settings/CloseFriends";
import BlockedUsers from "./settings/BlockedUsers";
import Storysettings from "./settings/StorySettings";

import AboutUs from "./settings/AboutUs";
import PrivacyPolicy from "./settings/PrivacyPolicy";
import TermsOfService from "./settings/TermsOfService";
import Contact from "./settings/Contact";

const settingsGroups = [
  {
    title: "General",
    items: [
      {
        title: "Edit profile",
        description: "Manage your personal information.",
        path: "/edit-profile",
      },
      {
        title: "Notifications",
        description: "Choose what notifications you receive.",
        path: "/settings/notifications",
      },
    ],
  },
  {
    title: "Who can see your content",
    items: [
      {
        title: "Profile privacy",
        description: "Control who can see your profile.",
        path: "/settings/profile-privacy",
      },
      {
        title: "Close Friends",
        description: "Manage your Close Friends list.",
        path: "/settings/close-friends",
      },
      {
        title: "Blocked users",
        description: "Manage accounts you've blocked.",
        path: "/settings/blocked-users",
      },
      {
        title: "Story, live and location",
        description: "Manage your story and location visibility.",
        path: "/settings/story",
      },
    ],
  },
  {
    title: "How others can interact with you",
    items: [
      {
        title: "Messages and story replies",
        description: "Control who can message and reply to you.",
        path: "/settings/messages",
      },
      {
        title: "Tags and mentions",
        description: "Choose who can tag or mention you.",
        path: "/settings/tags-and-mentions",
      },
      {
        title: "Comments",
        description: "Manage who can comment on your content.",
        path: "/settings/comments",
      },
      {
        title: "Sharing",
        description: "Manage sharing permissions.",
        path: "/settings/sharing",
      },
      {
        title: "Restricted users",
        description: "Manage restricted accounts.",
        path: "/settings/restricted-users",
      },
    ],
  },
  {
    title: "About Kizuna",
    items: [
      {
        title: "About Us",
        description: "Learn about Kizuna and our vision.",
        path: "/settings/about-us",
      },
      {
        title: "Privacy Policy",
        description: "Understand how Kizuna handles your information.",
        path: "/settings/privacy-policy",
      },
      {
        title: "Terms of Service",
        description: "Read the terms for using Kizuna.",
        path: "/settings/terms-of-service",
      },
      {
        title: "Contact",
        description: "Get in touch with the Kizuna team.",
        path: "/settings/contact",
      },
    ],
  },
];

function SettingsHome() {
  return (
    <main className="min-h-screen px-4 py-10 sm:px-8">
      <div className="mx-auto max-w-3xl">
        <div className="mb-10">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-violet-500">
            Your account
          </p>

          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Settings
          </h1>

          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Manage your account, privacy and preferences.
          </p>
        </div>

        <div className="space-y-10">
          {settingsGroups.map((group) => (
            <section key={group.title}>
              <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">
                {group.title}
              </h2>

              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                {group.items.map((item, index) => (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`group flex items-center justify-between gap-4 px-5 py-4 transition hover:bg-slate-50 dark:hover:bg-slate-800/70 ${
                      index !== group.items.length - 1
                        ? "border-b border-slate-100 dark:border-slate-800"
                        : ""
                    }`}
                  >
                    <div>
                      <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                        {item.title}
                      </h3>

                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {item.description}
                      </p>
                    </div>

                    <span className="text-xl text-slate-400 transition group-hover:translate-x-1 group-hover:text-violet-500">
                      →
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}

function Settings() {
  return (
    <Routes>
      <Route index element={<SettingsHome />} />

      <Route path="notifications" element={<NotificationsSettings />} />
      <Route path="messages" element={<MessageSettings />} />
      <Route path="profile-privacy" element={<ProfilePrivacy />} />
      <Route path="close-friends" element={<CloseFriends />} />
      <Route path="blocked-users" element={<BlockedUsers />} />
      <Route path="story" element={<Storysettings />} />

      <Route path="about-us" element={<AboutUs />} />
      <Route path="privacy-policy" element={<PrivacyPolicy />} />
      <Route path="terms-of-service" element={<TermsOfService />} />
      <Route path="contact" element={<Contact />} />

      <Route
        path="*"
        element={
          <SettingsPlaceholder
            title="Settings"
            description="This setting is coming soon."
          />
        }
      />
    </Routes>
  );
}

export default Settings;

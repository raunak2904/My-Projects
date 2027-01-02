
import { useEffect, useState } from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import DashboardLayout from "./components/dashboard/DashboardLayout";

import Home from "./pages/Home";
import Watch from "./pages/Watch";
import WatchPartyRoom from "./pages/WatchPartyRoom";
import Discover from "./pages/Discover";
import Communities from "./pages/Communities";
import Profile from "./pages/Profile";

import Login from "./pages/auth/Login";
import Signup from "./pages/auth/Signup";
import ForgotPassword from "./pages/auth/ForgotPassword";

import EditProfile from "./pages/EditProfile";
import Messages from "./pages/Messages";
import Notifications from "./pages/Notifications";
import Settings from "./pages/Settings";

function getLoggedInStatus() {
  try {
    const user = JSON.parse(
      sessionStorage.getItem("kizunaUser") || "{}"
    );

    return Boolean(user.username);
  } catch {
    return false;
  }
}

function AppContent() {
  const location = useLocation();
  const [isLoggedIn, setIsLoggedIn] = useState(getLoggedInStatus);

  useEffect(() => {
    const syncAuthentication = () => {
      setIsLoggedIn(getLoggedInStatus());
    };

    window.addEventListener("kizunaAuthChanged", syncAuthentication);
    window.addEventListener("storage", syncAuthentication);

    return () => {
      window.removeEventListener("kizunaAuthChanged", syncAuthentication);
      window.removeEventListener("storage", syncAuthentication);
    };
  }, []);

  const isAuthPage =
    location.pathname === "/login" ||
    location.pathname === "/signup" ||
    location.pathname === "/forgot-password";

  const isWatchPartyRoom = location.pathname.startsWith("/watch/party/");

  const showDashboard = isLoggedIn && !isAuthPage && !isWatchPartyRoom;

  // Public Navbar should not appear on authentication pages.
  const showPublicNavbar = !isLoggedIn && !isAuthPage;

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{
        background: "var(--bg-primary)",
        color: "var(--text-primary)",
      }}
    >

      {showDashboard ? (
        <DashboardLayout>
          <main className="min-w-0">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/watch" element={<Watch />} />
              <Route path="/discover" element={<Discover />} />
              <Route path="/communities" element={<Communities />} />
              <Route path="/messages" element={<Messages />} />
              <Route path="/notifications" element={<Notifications />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/profile/:username" element={<Profile />} />
              <Route path="/settings/*" element={<Settings />} />
              <Route path="/edit-profile" element={<EditProfile />} />
            </Routes>
          </main>
        </DashboardLayout>
      ) : (
        <main className="flex-1">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/watch" element={<Watch />} />
            <Route path="/watch/party/:partyId" element={<WatchPartyRoom />} />
            <Route path="/discover" element={<Discover />} />
            <Route path="/communities" element={<Communities />} />
            <Route path="/messages" element={<Messages />} />
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/profile/:username" element={<Profile />} />
            <Route path="/settings/*" element={<Settings />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/edit-profile" element={<EditProfile />} />
          </Routes>
        </main>
      )}
    </div>
  );
}

function App() {
  return <AppContent />;
}

export default App;

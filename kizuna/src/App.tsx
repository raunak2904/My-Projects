import { Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import Watch from "./pages/Watch";
import WatchPartyRoom from "./pages/WatchPartyRoom";
import Discover from "./pages/Discover";
import Communities from "./pages/Communities";
import Footer from "./components/Footer";
import Profile from "./pages/Profile";
import Login from "./pages/auth/Login";
import Signup from "./pages/auth/Signup";
import ForgotPassword from "./pages/auth/ForgotPassword";
import EditProfile from "./pages/EditProfile";
import Messages from "./pages/Messages";

function App() {
  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-linear-to-br from-slate-950 via-[#111027] to-slate-950 text-white">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/watch" element={<Watch />} />
          <Route
            path="/watch/party/:partyId"
            element={<WatchPartyRoom />}
          />
          <Route path="/discover" element={<Discover />} />
          <Route path="/communities" element={<Communities />} />
          <Route path="/messages" element={<Messages />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/edit-profile" element={<EditProfile />} />
        </Routes>
      </main>

      <Footer />
    </>
  );
}

export default App;

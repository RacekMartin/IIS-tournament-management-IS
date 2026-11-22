import { useState } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import Sidebar from "./Sidebar";
import UserMenu from "./UserMenu";
import { useInboxEventsViewModel } from "../viewmodels/useInboxEventsViewModel.js";
import { useAuth } from "../contexts/AuthContext.js";
import "./layout.css";
import { makeApiRequest } from "../services/apiClient.js";

export default function Layout() {
  const navigate = useNavigate();
  const { currentUser, clearAuth } = useAuth();

  // Incremented whenever new inbox messages arrive, so the Inbox view refetches.
  const [refreshSignal, setRefreshSignal] = useState(0);

  const { unreadCount, setUnreadCount } = useInboxEventsViewModel({
    onNewMessage: () => setRefreshSignal((n) => n + 1),
  });
  const signOut = async () => {
    clearAuth();
    await makeApiRequest("/auth/logout", {
      method: "POST",
      credentials: "include"
    });
    navigate("/tournaments");
  };

  return (
    <div className="shell">
      <Sidebar unreadCount={unreadCount} isAuthenticated={currentUser !== null} />

      <div className="shell__main">
        <header className="topbar">
          {currentUser ? (
            <UserMenu
              username={`${currentUser.firstName} ${currentUser.lastName}`}
              onProfile={() => navigate(`/profile/${currentUser.id}`)}
              onSignOut={signOut}
            />
          ) : (
            <button
              type="button"
              className="topbar__login"
              onClick={() => navigate("/login")}
            >
              Log in
            </button>
          )}
        </header>

        <main className="shell__view">
          <Outlet
            context={{
              currentUser,
              userId: currentUser?.id,
              refreshSignal,
              onMarkedSeen: (count: number) => setUnreadCount(count),
            }}
          />
        </main>
      </div>
    </div>
  );
}

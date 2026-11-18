import { useState } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import Sidebar from "./Sidebar";
import UserMenu from "./UserMenu";
import { useInboxEventsViewModel } from "../viewmodels/useInboxEventsViewModel.js";
import { useAuthViewModel } from "../viewmodels/useAuthViewModel.js";
import "./layout.css";

export default function Layout() {
  const navigate = useNavigate();
  const { currentUser } = useAuthViewModel();

  // Incremented whenever new inbox messages arrive, so the Inbox view refetches.
  const [refreshSignal, setRefreshSignal] = useState(0);

  const { unreadCount, setUnreadCount } = useInboxEventsViewModel({
    onNewMessage: () => setRefreshSignal((n) => n + 1),
  });
  const signOut = () => {
    /* clear session, then: */
    // navigate to login page
    // navigate("/login");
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

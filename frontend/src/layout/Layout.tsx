import { useState } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import Sidebar from "./Sidebar";
import UserMenu from "./UserMenu";
import { useInboxEvents } from "../hooks/useInboxEvents";
import "./layout.css";

export default function Layout() {
  const navigate = useNavigate();

  // TODO: add login and stuff
  const user = { username: "username"};

  // TODO: replace with the real logged-in user id once auth exists.
  const userId = 19;

  // Incremented whenever new inbox messages arrive, so the Inbox view refetches.
  const [refreshSignal, setRefreshSignal] = useState(0);

  const { unreadCount, setUnreadCount } = useInboxEvents({
    userId,
    onNewMessage: () => setRefreshSignal((n) => n + 1),
  });
  const signOut = () => {
    /* clear session, then: */
    // navigate to login page
    // navigate("/login");
  };

  return (
    <div className="shell">
      <Sidebar unreadCount={unreadCount} />

      <div className="shell__main">
        <header className="topbar">
          <UserMenu
            username={user.username}
            onProfile={() => navigate("/profile")}
            onSignOut={signOut}
          />
        </header>

        <main className="shell__view">
          <Outlet
            context={{
              userId,
              refreshSignal,
              onMarkedSeen: (count: number) => setUnreadCount(count),
            }}
          />
        </main>
      </div>
    </div>
  );
}


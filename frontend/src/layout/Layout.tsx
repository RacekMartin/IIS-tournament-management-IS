import { useEffect, useState } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import Sidebar from "./Sidebar";
import UserMenu from "./UserMenu";
import { useInboxEvents } from "../hooks/useInboxEvents";
import { apiFetch } from "../lib/api.js";
import type { CurrentUser } from "../lib/auth.js";
import "./layout.css";

const API_BASE = "http://localhost:8000/api/v1";

export default function Layout() {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadCurrentUser() {
      try {
        const response = await apiFetch(`${API_BASE}/auth/me`);
        if (response.status === 401) return;
        if (!response.ok) throw new Error(`Could not load the current user (${response.status}).`);

        const { data }: { data: CurrentUser } = await response.json();
        if (!cancelled) setCurrentUser(data);
      } catch (error) {
        console.error("Could not determine the current user", error);
      }
    }

    void loadCurrentUser();
    return () => {
      cancelled = true;
    };
  }, []);

  // Incremented whenever new inbox messages arrive, so the Inbox view refetches.
  const [refreshSignal, setRefreshSignal] = useState(0);

  const { unreadCount, setUnreadCount } = useInboxEvents({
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

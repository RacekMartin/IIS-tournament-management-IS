import { Outlet, useNavigate } from "react-router-dom";
import Sidebar from "./Sidebar";
import UserMenu from "./UserMenu";
import "./layout.css";

export default function Layout() {
  const navigate = useNavigate();

  // TODO: add login and stuff
  const user = { username: "username"};
  const unreadCount = 3;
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
          <Outlet />
        </main>
      </div>
    </div>
  );
}


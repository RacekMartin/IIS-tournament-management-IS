import { Inbox, Swords, Trophy, Users, type LucideIcon } from "lucide-react";
import { NavLink } from "react-router-dom";
import "./layout.css";

type NavItem = { to: string; label: string; icon: LucideIcon };

const ITEMS: NavItem[] = [
  { to: "/tournaments", label: "Tournaments", icon: Trophy },
  { to: "/users", label: "Users", icon: Users },
  { to: "/matches", label: "My matches", icon: Swords },
  { to: "/inbox", label: "Inbox", icon: Inbox },
];

type SidebarProps = {
  /** Number shown as a badge on the Inbox link. Hidden when 0. */
  unreadCount?: number;
  isAuthenticated?: boolean;
};

export default function Sidebar({ unreadCount = 0, isAuthenticated = false }: SidebarProps) {
  const visibleItems = ITEMS.filter((item) => item.to !== "/inbox" || isAuthenticated);

  return (
    <aside className="sidebar">
      <div className="sidebar__brand">
        IIS
      </div>

      <nav aria-label="Main">
        <ul className="sidebar__list">
          {visibleItems.map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                className={({ isActive }) =>
                  "sidebar__link" + (isActive ? " sidebar__link--active" : "")
                }
              >
                <Icon size={20} strokeWidth={1.8} aria-hidden="true" />
                <span>{label}</span>
                {to === "/inbox" && unreadCount > 0 && (
                  <span className="sidebar__badge" aria-label={`${unreadCount} unread`}>
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  );
}

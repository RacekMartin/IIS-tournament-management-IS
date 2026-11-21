import { ShieldCheck } from "lucide-react";
import type { User } from "../../models/user.js";
import "./users.css";

type UserCardProps = {
  user: User;
  onOpen: () => void;
};

export default function UserCard({ user, onOpen }: UserCardProps) {
  // Differentiate between admin and regular-user cards
  const isAdmin = user.isAdmin;
  const cardClass = "user-card" + (isAdmin ? " user-card-admin" : "");

  return (
    <button type="button" className={cardClass} onClick={onOpen}>
      {isAdmin && (
        <span className="user-admin-icon" title="Admin">
          <ShieldCheck size={22} />
        </span>
      )}

      <span className="user-avatar">{user.firstName.charAt(0).toUpperCase()}</span>
      <span className="user-name">{user.firstName}</span>
      <span className="user-name">{user.lastName}</span>
    </button>
  );
}
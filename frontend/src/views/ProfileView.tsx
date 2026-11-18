import { useEffect, useState } from "react";
import { useOutletContext, useParams } from "react-router-dom";
import { Pencil, Save, ShieldCheck, Trash2, Undo2 } from "lucide-react";
import { Button, IconButton, LinkButton, ConfirmModal } from "../components/ui";
import "./views.css";
import { apiErrorMessage } from "../lib/errors.js";
import { apiFetch } from "../lib/api.js";
import type { CurrentUser } from "../lib/auth.js";

const API_BASE = "http://localhost:8000/api/v1";

export type UserStat = {
  tournamentId: number;
  tournamentName: string;
  position: number | null;
};

type User = {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  isAdmin?: boolean;
  isDeleted?: boolean;
};

export default function ProfileView() {
  const { userId } = useParams<{ userId: string }>();
  const { currentUser } = useOutletContext<{ currentUser: CurrentUser | null }>();

  const [user, setUser] = useState<User | null>(null);
  const [stats, setStats] = useState<UserStat[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Edit mode for the profile fields (first name, last name, email).
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState({ firstName: "", lastName: "", email: "" });

  // Confirmation dialog for destructive actions.
  const [confirm, setConfirm] = useState<{ message: string; action: () => void } | null>(null);
  const askConfirm = (message: string, action: () => void) => setConfirm({ message, action });
  const closeConfirm = () => setConfirm(null);
  const confirmOk = () => {
    confirm?.action();
    setConfirm(null);
  };

  useEffect(() => {
    if (!userId) return;

    let cancelled = false; // ignore the result if we unmounted/navigated away

    async function load() {
      try {
        setLoading(true);
        setError(null);

        // 1) Fetch the user info
        const res = await apiFetch(`${API_BASE}/users/${userId}`);
        if (!res.ok) throw new Error(`Request failed: ${res.status}`);

        // Responses are wrapped in `{ data }` by the backend.
        const { data }: { data: User } = await res.json();
        if (cancelled) return;

        setUser(data);

        // 2) Fetch the user's tournament stats
        const statsRes = await apiFetch(`${API_BASE}/users/${userId}/stats`);
        if (statsRes.ok) {
          const { data: statsData }: { data: UserStat[] } = await statsRes.json();
          if (!cancelled) setStats(statsData);
        }
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Something went wrong");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [userId]); // re-fetch whenever the id in the URL changes

  const startEdit = () => {
    if (!user) return;
    setDraft({ firstName: user.firstName, lastName: user.lastName, email: user.email });
    setIsEditing(true);
  };

  const saveEdit = async () => {
    if (!user) return;

    try {
      const res = await apiFetch(`${API_BASE}/users/${user.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(apiErrorMessage(body, `Save failed: ${res.status}`));
      }

      const { data: updated }: { data: User } = await res.json();
      setUser(updated);         
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    }
    setIsEditing(false);
  };

  const cancelEdit = () => {
    setIsEditing(false);
  };

  const makeAdmin = async () => {
    if (!user) return;
 
    try {
      const res = await apiFetch(`${API_BASE}/users/${user.id}/make-admin`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" }
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(apiErrorMessage(body, `Request failed: ${res.status}`));
      }

      const { data: updated }: { data: User } = await res.json();
      setUser(updated);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    }
  }

  const deleteUser = async () => {
    if (!user) return;
    
    try {
      const res = await apiFetch(`${API_BASE}/users/${user.id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" }
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(apiErrorMessage(body, `Request failed: ${res.status}`));
      }

      const { data: updated }: { data: User } = await res.json();
      setUser(updated);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    }
  }

  // Confirmation wrappers for destructive/significant actions.
  const confirmSaveEdit = () => askConfirm("Save these changes to the profile?", saveEdit);
  const confirmMakeAdmin = () => askConfirm("Make this user an admin?", makeAdmin);
  const confirmDeleteUser = () =>
    askConfirm("Are you sure you want to delete this profile? This cannot be undone.", deleteUser);


  if (loading) return <p className="profile">Loading…</p>;
  if (error) return <p className="view__empty profile">{error}</p>;
  if (!user) return <p className="view__empty profile">User not found.</p>;

  const canEditProfile = currentUser !== null && (currentUser.id === user.id || currentUser.isAdmin);
  const canDeleteProfile = canEditProfile;

  return (
    <div className="view__body profile">
      <div className="user__top">
        <div className="user__fields">
          <div className="title-row">
            {isEditing ? (
              <>
                <IconButton icon={Save} label="Save changes" size="sm" onClick={confirmSaveEdit} />
                <IconButton icon={Undo2} label="Undo changes" size="sm" onClick={cancelEdit} />
              </>
            ) : (
              <>
                <h1>
                  {user.firstName} {user.lastName}
                  {user.isDeleted ? " - Deleted" : ""}
                </h1>
                {canEditProfile && !user.isDeleted && (
                  <IconButton icon={Pencil} label="Edit user" size="sm" onClick={startEdit} />
                )}
              </>
            )}
          </div>

          {isEditing ? (
            <>
              <input
                className="user__input"
                type="text"
                value={draft.firstName}
                placeholder="First name"
                aria-label="First name"
                onChange={(e) => setDraft((d) => ({ ...d, firstName: e.target.value }))}
              />
              <input
                className="user__input"
                type="text"
                value={draft.lastName}
                placeholder="Last name"
                aria-label="Last name"
                onChange={(e) => setDraft((d) => ({ ...d, lastName: e.target.value }))}
              />
              <input
                className="user__input"
                type="email"
                value={draft.email}
                placeholder="Email"
                aria-label="Email"
                onChange={(e) => setDraft((d) => ({ ...d, email: e.target.value }))}
              />
            </>
          ) : (
            <div className="user__email">{user.email}</div>
          )}
        </div>

        <div className="actions">
          {currentUser?.isAdmin && !user.isAdmin && !user.isDeleted && <Button icon={ShieldCheck} onClick={confirmMakeAdmin}>Make admin</Button>}
          {
            canDeleteProfile && !user.isDeleted &&
            <IconButton icon={Trash2} onClick={confirmDeleteUser} label="Delete user" />

          }
        </div>
      </div>

      <section className="user__stats">
        <h2>Stats</h2>
        {stats.length === 0 ? (
          <p className="view__empty">No stats yet.</p>
        ) : (
          <ul className="list">
            {stats.map((s) => (
              <li key={s.tournamentId} className="stat">
                <LinkButton>{s.tournamentName}</LinkButton>
                <span className="stat__pos">
                  {s.position != null ? `Pos. ${s.position}` : "Unranked"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <ConfirmModal
        open={confirm !== null}
        message={confirm?.message ?? ""}
        onConfirm={confirmOk}
        onClose={closeConfirm}
      />
    </div>
  );
}
